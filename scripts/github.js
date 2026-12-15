// A tiny GitHub REST client for the Actions scripts. Uses the workflow's GITHUB_TOKEN.

const API = process.env.GITHUB_API_URL || 'https://api.github.com';
const REPO = process.env.GITHUB_REPOSITORY; // "netartland/netartland.github.io"
const TOKEN = process.env.GITHUB_TOKEN;
const BOT_MARK = '<!-- netartland-bot -->';

async function gh(method, route, body) {
  const res = await fetch(`${API}${route.replace('{repo}', REPO)}`, {
    method,
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'netartland-bot',
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 204) return null;
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) {
    const err = new Error(`${method} ${route} → ${res.status}: ${data && data.message}`);
    err.status = res.status;
    throw err;
  }
  return data;
}

// Fetch every page of a list endpoint.
async function all(route) {
  const out = [];
  for (let page = 1; ; page++) {
    const sep = route.includes('?') ? '&' : '?';
    const items = await gh('GET', `${route}${sep}per_page=100&page=${page}`);
    out.push(...items);
    if (items.length < 100) return out;
  }
}

async function readFile(path, ref) {
  try {
    const f = await gh('GET', `/repos/{repo}/contents/${path}?ref=${encodeURIComponent(ref)}`);
    return { text: Buffer.from(f.content, 'base64').toString('utf8'), sha: f.sha, size: f.size };
  } catch (e) {
    if (e.status === 404) return null;
    throw e;
  }
}

// Create or update a file on main in one commit.
async function writeFile(path, text, message) {
  const existing = await readFile(path, 'main');
  return gh('PUT', `/repos/{repo}/contents/${path}`, {
    message,
    content: Buffer.from(text).toString('base64'),
    branch: 'main',
    sha: existing ? existing.sha : undefined,
  });
}

const comment = (number, body) => gh('POST', `/repos/{repo}/issues/${number}/comments`, { body: `${BOT_MARK}\n${body}` });

// Keep one bot comment per issue or PR, editing it instead of posting again.
async function upsertComment(number, body) {
  const comments = await all(`/repos/{repo}/issues/${number}/comments`);
  const mine = comments.find((c) => c.body && c.body.startsWith(BOT_MARK));
  const full = `${BOT_MARK}\n${body}`;
  if (!mine) return gh('POST', `/repos/{repo}/issues/${number}/comments`, { body: full });
  if (mine.body !== full) return gh('PATCH', `/repos/{repo}/issues/comments/${mine.id}`, { body: full });
  return mine;
}

const closeIssue = (number, reason = 'completed') =>
  gh('PATCH', `/repos/{repo}/issues/${number}`, { state: 'closed', state_reason: reason });

async function ensureLabel(name, color, description) {
  try {
    await gh('GET', `/repos/{repo}/labels/${encodeURIComponent(name)}`);
  } catch (e) {
    if (e.status !== 404) throw e;
    await gh('POST', '/repos/{repo}/labels', { name, color, description });
  }
}

// Changes made with GITHUB_TOKEN don't start other workflows, so start the deploy directly.
const deploy = () => gh('POST', '/repos/{repo}/actions/workflows/deploy.yml/dispatches', { ref: 'main' });

module.exports = { gh, all, readFile, writeFile, comment, upsertComment, closeIssue, ensureLabel, deploy, REPO };
