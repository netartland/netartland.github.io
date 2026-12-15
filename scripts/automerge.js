// Merges pull requests that follow netart.land's rules, with no person pressing the button.
//
// Runs from main's own copy of this script (never code from the pull request), and reads
// the pull request's files through the API, so a pull request can't change the rules it's judged by.
//
// A pull request merges when:
//  - it only touches one artist's own space: sites/<u>.json, sites/thumbs/<u>.*, artists/<u>/
//  - joining: it adds sites/<u>.json as a referral, the referrer has an invite left,
//    and the referrer approved the pull request (or opened it themselves)
//  - editing: it comes from that artist's account, or that artist approved it
//  - every check passes: the entry, thumbnail size and hosted folder size
// Anything else is left for the org owners.

const { config, lower, loadEntries, checkEntry, invitesLeft, ownerOfPath } = require('./lib');
const { gh, all, readFile, upsertComment, deploy } = require('./github');

const LIMIT_HOSTED = config.hosted_size_limit_mb * 1024 * 1024;
const LIMIT_THUMB = config.thumbnail_size_limit_kb * 1024;

async function latestReviews(number) {
  const reviews = await all(`/repos/{repo}/pulls/${number}/reviews`);
  const byUser = new Map();
  for (const r of reviews) if (r.state !== 'COMMENTED') byUser.set(lower(r.user.login), r.state);
  return byUser;
}

async function judge(pr, entries) {
  const files = await all(`/repos/{repo}/pulls/${pr.number}/files`);
  const paths = files.flatMap((f) => [f.filename, f.previous_filename].filter(Boolean));
  const owners = new Set(paths.map(ownerOfPath));
  if (owners.has(null) || owners.size !== 1) {
    return { wait: 'This pull request changes files outside a single artist\'s own space, so an org owner will review it.' };
  }
  const entryMoved = files.some(
    (f) => (f.status === 'removed' || f.status === 'renamed') && [f.filename, f.previous_filename].some((p) => /^sites\/[^/]+\.json$/i.test(p || '')),
  );
  if (entryMoved) return { wait: 'Removing or renaming an entry is done by the org owners, so one of them will review this.' };

  const u = [...owners][0];
  const author = lower(pr.user.login);
  const reviews = await latestReviews(pr.number);
  const problems = [];
  const sha = pr.head.sha;

  // The entry as it would be after merging.
  const entryFile = files.find((f) => lower(f.filename) === `sites/${u}.json`);
  const current = entries.get(u);
  let entry = current;
  if (entryFile) {
    const f = await readFile(entryFile.filename, sha);
    try {
      entry = JSON.parse(f.text);
    } catch (e) {
      return { problems: [`sites/${u}.json is not valid JSON: ${e.message}`] };
    }
    problems.push(...checkEntry(entry, u));
  }
  if (!entry) return { problems: [`To host files or add a thumbnail, first join netart.land with sites/${u}.json.`] };

  // Sizes, measured from the pull request's own tree.
  const tree = await gh('GET', `/repos/{repo}/git/trees/${sha}?recursive=1`);
  const hosted = tree.tree.filter((t) => t.type === 'blob' && lower(t.path).startsWith(`artists/${u}/`));
  const hostedSize = hosted.reduce((n, t) => n + t.size, 0);
  if (hostedSize > LIMIT_HOSTED) problems.push(`artists/${u}/ is ${(hostedSize / 1048576).toFixed(1)} MB, over the ${config.hosted_size_limit_mb} MB limit.`);
  if (entry.thumbnail) {
    const thumb = tree.tree.find((t) => t.path === `sites/thumbs/${entry.thumbnail}`);
    if (!thumb) problems.push(`The thumbnail ${entry.thumbnail} is missing from sites/thumbs/.`);
    else if (thumb.size > LIMIT_THUMB) problems.push(`sites/thumbs/${entry.thumbnail} is over ${config.thumbnail_size_limit_kb} KB.`);
    if (lower(entry.thumbnail.replace(/\.[^.]+$/, '')) !== u) problems.push(`Name your thumbnail after your username, e.g. ${u}.gif.`);
  }

  if (!current) {
    // Joining.
    if (entry.joined_via !== 'referral') {
      problems.push('A pull request can only add an artist by referral. Without a referral, use the open call (Issues → "Apply to netart.land").');
      return { problems };
    }
    const referrer = lower(entry.referred_by);
    if (!entries.has(referrer)) problems.push(`${entry.referred_by} isn't in netart.land yet, so they can't refer anyone.`);
    else if (invitesLeft(referrer, entries) <= 0) problems.push(`${entry.referred_by} has no invites left right now.`);
    if (problems.length) return { problems };
    const approved = author === referrer || reviews.get(referrer) === 'APPROVED';
    if (!approved) {
      return { wait: `Waiting for @${entry.referred_by} to approve this pull request (Files changed → Review changes → Approve). It merges by itself once they do.` };
    }
  } else {
    // Editing your own entry or folder.
    if (entryFile) {
      for (const key of ['joined_via', 'referred_by', 'welcomed_by', 'joined']) {
        if (lower(entry[key]) !== lower(current[key])) problems.push(`"${key}" records how you joined and can't be changed.`);
      }
    }
    if (problems.length) return { problems };
    const approved = author === u || reviews.get(u) === 'APPROVED';
    if (!approved) return { wait: `Only @${current.github} can change their own space. Waiting for them to approve this pull request.` };
  }

  if (problems.length) return { problems };
  return { merge: true, u, joining: !current, entry };
}

async function main() {
  const entries = loadEntries();
  const prs = await all('/repos/{repo}/pulls?state=open');
  let merged = 0;

  for (const pr of prs) {
    if (pr.draft || pr.base.ref !== 'main') continue;
    try {
      const verdict = await judge(pr, entries);
      if (verdict.merge) {
        const title = verdict.joining
          ? `Welcome ${verdict.entry.name}, referred by ${verdict.entry.referred_by} (#${pr.number})`
          : `${verdict.u}: ${pr.title} (#${pr.number})`;
        await gh('PUT', `/repos/{repo}/pulls/${pr.number}/merge`, { merge_method: 'squash', commit_title: title, sha: pr.head.sha });
        await upsertComment(pr.number, verdict.joining ? `🌱 Welcome to netart.land! Your entry is merged and the site is updating.` : `✓ Merged. The site is updating.`);
        if (verdict.joining) entries.set(verdict.u, verdict.entry);
        merged++;
        console.log(`merged #${pr.number}`);
      } else if (verdict.problems) {
        await upsertComment(pr.number, `This pull request can't merge yet:\n\n${verdict.problems.map((p) => `- ${p}`).join('\n')}\n\nPush a fix and it will be checked again.`);
        console.log(`#${pr.number}: problems`);
      } else {
        await upsertComment(pr.number, verdict.wait);
        console.log(`#${pr.number}: waiting`);
      }
    } catch (e) {
      console.error(`#${pr.number}: ${e.message}`);
    }
  }
  if (merged) await deploy();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
