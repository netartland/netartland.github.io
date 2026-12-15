// Handles the two issue forms, so artists can join without using git.
//
// "Join netart.land" (label: join)
//   The referrer comments /approve, and the entry is added to main.
// "Apply to netart.land" (label: open-call)
//   Any listed artist comments /adopt, and the applicant joins as a new seed.
// "Update your entry" (label: update)
//   An artist adds or removes works, or changes their bio or support link.
//
// The GitHub username of whoever opened the issue becomes the entry's "github".

const fs = require('fs');
const { config, lower, loadEntries, checkEntry, invitesLeft, parseIssueForm, parseWorks } = require('./lib');
const { gh, all, writeFile, upsertComment, comment, closeIssue, ensureLabel, deploy } = require('./github');

const event = JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'));
const eventName = process.env.GITHUB_EVENT_NAME;

function entryFromIssue(issue, kind) {
  const f = parseIssueForm(issue.body);
  const entry = { name: f['Your name'] || '', github: issue.user.login };
  if (kind === 'join') {
    entry.referred_by = (f['Who referred you?'] || '').replace(/^@/, '').trim();
    entry.joined_via = 'referral';
    entry.joined = new Date().toISOString().slice(0, 10);
  } else {
    entry.joined_via = 'open-call';
    entry.joined = new Date().toISOString().slice(0, 10);
  }
  if (f['About you']) entry.bio = f['About you'].replace(/\s+/g, ' ');
  entry.works = parseWorks(f['Your works']);
  if (f['Support link']) entry.support = f['Support link'];
  return entry;
}

const toFile = (entry) => `${JSON.stringify(entry, null, 2)}\n`;

async function onJoin(issue, entries, newComment) {
  const entry = entryFromIssue(issue, 'join');
  const u = lower(entry.github);
  const referrer = lower(entry.referred_by);
  const problems = [];
  if (entries.has(u)) problems.push(`@${entry.github} is already in netart.land. To change your entry, edit sites/${u}.json.`);
  problems.push(...checkEntry(entry, u).map((p) => p.replace(`sites/${u}.json: `, '')));
  if (referrer && !entries.has(referrer)) problems.push(`${entry.referred_by} isn't in netart.land, so they can't refer you. Without a referral, use the open call instead.`);
  else if (referrer && invitesLeft(referrer, entries) <= 0) problems.push(`${entry.referred_by} has no invites left right now.`);

  if (problems.length) {
    return upsertComment(issue.number, `Almost there. Edit this issue to fix:\n\n${problems.map((p) => `- ${p}`).join('\n')}`);
  }

  const approving = newComment && /^\/approve\b/m.test(newComment.body) && lower(newComment.user.login) === referrer;
  if (!approving) {
    return upsertComment(issue.number, `@${entry.referred_by}, @${entry.github} would like to join netart.land with your referral. If you'd like to bring them in, comment \`/approve\` on this issue. It uses one of your invites (you have ${invitesLeft(referrer, entries)} left).`);
  }

  await writeFile(`sites/${u}.json`, toFile(entry), `Welcome ${entry.name}, referred by ${entry.referred_by} (#${issue.number})`);
  await comment(issue.number, `🌱 Welcome to netart.land, @${entry.github}! Your entry is live in a minute or two. To change it later, edit \`sites/${u}.json\`.`);
  await closeIssue(issue.number);
  await deploy();
}

async function onOpenCall(issue, entries, newComment) {
  const entry = entryFromIssue(issue, 'open-call');
  const u = lower(entry.github);
  const problems = [];
  if (entries.has(u)) problems.push(`@${entry.github} is already in netart.land.`);
  problems.push(
    ...checkEntry({ ...entry, welcomed_by: 'someone' }, u).map((p) => p.replace(`sites/${u}.json: `, '')),
  );

  // Applying again too soon after an earlier application closed.
  if (eventName === 'issues' && event.action === 'opened') {
    const since = new Date();
    since.setMonth(since.getMonth() - config.reapply_months);
    const earlier = await all(`/repos/{repo}/issues?state=closed&labels=open-call&creator=${encodeURIComponent(issue.user.login)}`);
    if (earlier.some((i) => i.number !== issue.number && i.state_reason === 'not_planned' && new Date(i.closed_at) > since)) {
      await comment(issue.number, `Thanks for applying again! Applications can be made once every ${config.reapply_months} months, so please try again a little later.`);
      return closeIssue(issue.number, 'not_planned');
    }
  }

  if (problems.length) {
    return upsertComment(issue.number, `Thanks for applying! Edit this issue to fix:\n\n${problems.map((p) => `- ${p}`).join('\n')}`);
  }

  const adopter = newComment && /^\/adopt\b/m.test(newComment.body) ? lower(newComment.user.login) : null;
  if (adopter) {
    if (!entries.has(adopter)) return; // only listed artists can adopt; ignore anyone else
    if (adopter === u) return;
    if (invitesLeft(adopter, entries) <= 0) {
      return comment(issue.number, `@${newComment.user.login}, you have no invites left right now, so this adoption didn't go through.`);
    }
    const final = { ...entry, welcomed_by: entries.get(adopter).github };
    const order = ['name', 'github', 'joined_via', 'welcomed_by', 'joined', 'bio', 'works', 'support'];
    const sorted = Object.fromEntries(order.filter((k) => final[k] !== undefined).map((k) => [k, final[k]]));
    await writeFile(`sites/${u}.json`, toFile(sorted), `Welcome ${entry.name}, a new seed welcomed by ${final.welcomed_by} (#${issue.number})`);
    await comment(issue.number, `🌱 Welcome to netart.land, @${entry.github}! @${final.welcomed_by} adopted you from the open call, and you start a new branch of the map as a seed. Your entry is live in a minute or two.`);
    await closeIssue(issue.number);
    return deploy();
  }

  return upsertComment(issue.number, `Thanks for applying to netart.land! Your application is on the open call page for ${config.open_call_days} days. Any artist in netart.land can bring you in by commenting \`/adopt\` here.`);
}

async function onUpdate(issue, entries) {
  const u = lower(issue.user.login);
  const current = entries.get(u);
  if (!current) {
    return upsertComment(issue.number, `@${issue.user.login} isn't in netart.land yet, so there's no entry to update. To join, ask an artist to invite you, or apply to the open call.`);
  }
  const f = parseIssueForm(issue.body);
  const entry = JSON.parse(JSON.stringify(current));
  delete entry._file;
  const changes = [];

  const removals = String(f['Remove works'] || '').split('\n').map((l) => lower(l.trim())).filter(Boolean);
  if (removals.length) {
    const before = entry.works.length;
    entry.works = entry.works.filter((w) => !removals.includes(lower(w.title)) && !removals.includes(lower(w.url)));
    const removed = before - entry.works.length;
    if (removed) changes.push(`removed ${removed} ${removed === 1 ? 'work' : 'works'}`);
  }
  const added = parseWorks(f['Add works']);
  if (added.length) {
    entry.works.push(...added);
    changes.push(`added ${added.length} ${added.length === 1 ? 'work' : 'works'}`);
  }
  if (f['New about you']) {
    entry.bio = f['New about you'].replace(/\s+/g, ' ');
    changes.push('changed your bio');
  }
  const support = (f['New support link'] || '').trim();
  if (support) {
    if (lower(support) === 'none') delete entry.support;
    else entry.support = support;
    changes.push(lower(support) === 'none' ? 'removed your support link' : 'changed your support link');
  }

  const problems = checkEntry(entry, u).map((p) => p.replace(`sites/${u}.json: `, ''));
  if (removals.length && !changes.some((c) => c.startsWith('removed') && c.includes('work'))) {
    problems.push("None of the works to remove matched a title or link in your entry.");
  }
  if (!changes.length && !problems.length) problems.push('Nothing to change: fill in at least one field.');
  if (problems.length) {
    return upsertComment(issue.number, `This update can't be made yet. Edit this issue to fix:\n\n${problems.map((p) => `- ${p}`).join('\n')}`);
  }

  await writeFile(`sites/${u}.json`, toFile(entry), `${current.name}: ${changes.join(', ')} (#${issue.number})`);
  await comment(issue.number, `✓ Done: ${changes.join(', ')}. The site updates in a minute or two.`);
  await closeIssue(issue.number);
  await deploy();
}

async function main() {
  await ensureLabel('join', '7b61ff', 'Joining by referral');
  await ensureLabel('open-call', '2bb673', 'Applying without a referral');
  await ensureLabel('update', 'cccccc', 'An artist updating their entry');

  const issue = event.issue;
  if (!issue || issue.pull_request || issue.state !== 'open') return;
  const labels = issue.labels.map((l) => l.name);
  const newComment = eventName === 'issue_comment' ? event.comment : null;
  if (newComment && newComment.user.type === 'Bot') return;

  // The forms set the label, but only once the label exists, so also recognize them by title.
  let kind = labels.includes('join') ? 'join' : labels.includes('open-call') ? 'open-call' : null;
  if (!kind && /^join:/i.test(issue.title)) kind = 'join';
  if (!kind && /^apply:/i.test(issue.title)) kind = 'open-call';
  if (!kind && labels.includes('update')) kind = 'update';
  if (!kind && /^update:/i.test(issue.title)) kind = 'update';
  if (!kind) return;
  if (!labels.includes(kind)) await gh('POST', `/repos/{repo}/issues/${issue.number}/labels`, { labels: [kind] });

  const entries = loadEntries();
  if (kind === 'join') await onJoin(issue, entries, newComment);
  else if (kind === 'update') { if (!newComment) await onUpdate(issue, entries); }
  else await onOpenCall(issue, entries, newComment);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
