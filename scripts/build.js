// Builds the site into _site/: the pages in web/, the artists' hosted folders,
// thumbnails, and data.json describing the whole web.
// Run locally with: node scripts/build.js, then open _site/index.html through any local server.

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { ROOT, loadEntries, checkAll, parentOf, lower } = require('./lib');

// When an artist joined: the "joined" date in their entry, or else the date git first saw their file.
function joinedDate(entry) {
  if (entry.joined) return entry.joined;
  try {
    const out = execFileSync('git', ['log', '--diff-filter=A', '--format=%cs', '--', `sites/${entry._file}`], { cwd: ROOT, encoding: 'utf8' });
    const dates = out.trim().split('\n').filter(Boolean);
    return dates.length ? dates[dates.length - 1] : null;
  } catch {
    return null;
  }
}

const OUT = path.join(ROOT, '_site');

const errors = checkAll(loadEntries());
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
fs.cpSync(path.join(ROOT, 'web'), OUT, { recursive: true });
fs.cpSync(path.join(ROOT, 'artists'), path.join(OUT, 'artists'), { recursive: true });
fs.cpSync(path.join(ROOT, 'sites', 'thumbs'), path.join(OUT, 'thumbs'), { recursive: true });
fs.writeFileSync(path.join(OUT, '.nojekyll'), '');

// Give the service worker a new name on every build, so installed apps pick up the new files.
const sw = path.join(OUT, 'sw.js');
fs.writeFileSync(sw, fs.readFileSync(sw, 'utf8').replace("'netartland-__BUILD__'", `'netartland-${Date.now().toString(36)}'`));

const linksFile = path.join(ROOT, 'data', 'links.json');
const links = fs.existsSync(linksFile) ? JSON.parse(fs.readFileSync(linksFile, 'utf8')) : {};
const entries = loadEntries();

const artists = [...entries.entries()]
  .map(([id, e]) => ({
    id,
    name: e.name,
    github: e.github,
    joined_via: e.joined_via,
    joined: joinedDate(e),
    parent: parentOf(e),
    bio: e.bio || '',
    thumbnail: e.thumbnail ? `thumbs/${e.thumbnail}` : '',
    support: e.support || '',
    works: e.works.map((w) => {
      const link = links[w.url] || {};
      return {
        title: w.title,
        url: w.url.startsWith('/') ? w.url.slice(1) : w.url,
        year: w.year || null,
        dead: !!link.dead,
        archive: link.dead ? `https://web.archive.org/web/${w.url}` : '',
      };
    }),
    children: [...entries.entries()].filter(([, c]) => parentOf(c) === id).map(([cid]) => cid),
  }))
  .sort((a, b) => lower(a.name).localeCompare(lower(b.name)));

fs.writeFileSync(path.join(OUT, 'data.json'), JSON.stringify({ built: new Date().toISOString(), artists }, null, 2));
console.log(`✓ built ${artists.length} artists into _site/`);
