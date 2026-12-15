// Daily tidy-up, so nothing waits forever:
//  - join issues nobody approved within join_window_days
//  - open-call applications nobody adopted within open_call_days
//  - artist pull requests with no activity for stale_pr_days
// Pull requests that touch anything outside an artist's own space are left for the org owners.

const { config, ownerOfPath } = require('./lib');
const { gh, all, comment, closeIssue } = require('./github');

const daysAgo = (n) => Date.now() - n * 24 * 60 * 60 * 1000;

async function main() {
  const joins = await all('/repos/{repo}/issues?state=open&labels=join');
  for (const issue of joins) {
    if (issue.pull_request || new Date(issue.created_at) > daysAgo(config.join_window_days)) continue;
    await comment(issue.number, `This referral wasn't approved within ${config.join_window_days} days, so it's closing for now. You're welcome to open a new one, or to apply through the open call.`);
    await closeIssue(issue.number, 'not_planned');
    console.log(`closed join #${issue.number}`);
  }

  const applications = await all('/repos/{repo}/issues?state=open&labels=open-call');
  for (const issue of applications) {
    if (issue.pull_request || new Date(issue.created_at) > daysAgo(config.open_call_days)) continue;
    await comment(issue.number, `Nobody adopted this application within ${config.open_call_days} days, so it's closing for now. Thank you for applying. You can apply again after ${config.reapply_months} months.`);
    await closeIssue(issue.number, 'not_planned');
    console.log(`closed application #${issue.number}`);
  }

  const updates = await all('/repos/{repo}/issues?state=open&labels=update');
  for (const issue of updates) {
    if (issue.pull_request || new Date(issue.created_at) > daysAgo(config.join_window_days)) continue;
    await comment(issue.number, `This update couldn't be made and has been waiting ${config.join_window_days} days, so it's closing. You can open a new one any time.`);
    await closeIssue(issue.number, 'not_planned');
    console.log(`closed update #${issue.number}`);
  }

  const prs = await all('/repos/{repo}/pulls?state=open');
  for (const pr of prs) {
    if (new Date(pr.updated_at) > daysAgo(config.stale_pr_days)) continue;
    const files = await all(`/repos/{repo}/pulls/${pr.number}/files`);
    if (files.some((f) => ownerOfPath(f.filename) === null)) continue;
    await comment(pr.number, `This pull request has had no activity for ${config.stale_pr_days} days, so it's closing. You can reopen it or start a new one any time.`);
    await gh('PATCH', `/repos/{repo}/pulls/${pr.number}`, { state: 'closed' });
    console.log(`closed stale PR #${pr.number}`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
