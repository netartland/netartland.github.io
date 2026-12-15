// Weekly: checks every work's link and saves new works to the Wayback Machine.
// Results go in data/links.json, which the site uses to mark dead links and point to archived copies.

const fs = require('fs');
const path = require('path');
const { ROOT, config, loadEntries } = require('./lib');

const FILE = path.join(ROOT, 'data', 'links.json');
const ARCHIVES_PER_RUN = 20; // be gentle with the Wayback Machine
const today = new Date().toISOString().slice(0, 10);

async function get(url, ms) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    const res = await fetch(url, { redirect: 'follow', signal: ctrl.signal, headers: { 'User-Agent': 'netartland-linkcheck' } });
    return res.status;
  } catch {
    return 0;
  } finally {
    clearTimeout(timer);
  }
}

// Some sites refuse bots with 401/403/429, which doesn't mean the site is gone.
const looksDead = (status) => status === 0 || status === 404 || status === 410 || status >= 500;

async function main() {
  const links = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : {};
  const urls = new Set();
  for (const entry of loadEntries().values()) {
    for (const w of entry.works || []) if (/^https?:\/\//.test(w.url)) urls.add(w.url);
  }

  let archived = 0;
  for (const url of urls) {
    const record = links[url] || {};
    const status = await get(url, 20000);
    if (looksDead(status)) {
      record.failing_since = record.failing_since || today;
    } else {
      delete record.failing_since;
      record.last_ok = today;
    }
    const days = record.failing_since ? (Date.parse(today) - Date.parse(record.failing_since)) / 86400000 : 0;
    record.dead = days >= config.dead_link_days;

    if (!record.archived && !record.failing_since && archived < ARCHIVES_PER_RUN) {
      const saved = await get(`https://web.archive.org/save/${url}`, 90000);
      if (saved && saved < 400) record.archived = today;
      archived++;
    }
    links[url] = record;
    console.log(`${record.dead ? 'dead' : record.failing_since ? 'failing' : 'ok'}  ${url}`);
  }

  // Forget links that are no longer in any entry.
  for (const url of Object.keys(links)) if (!urls.has(url)) delete links[url];

  const sorted = Object.fromEntries(Object.keys(links).sort().map((k) => [k, links[k]]));
  fs.writeFileSync(FILE, `${JSON.stringify(sorted, null, 2)}\n`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
