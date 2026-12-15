// Shared rules for netart.land: loading entries, checking them, counting invites.
// No dependencies, so it runs on any Node 20+ without npm install.

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const config = JSON.parse(fs.readFileSync(path.join(ROOT, 'config.json'), 'utf8'));

const USERNAME = /^[a-z0-9](?:[a-z0-9]|-(?=[a-z0-9])){0,38}$/i;
const JOINED_VIA = ['seed', 'referral', 'open-call'];
const THUMB = /^[a-z0-9-]+\.(gif|png|jpe?g|webp)$/i;

const lower = (s) => String(s || '').toLowerCase();

// Load every sites/<username>.json into a map keyed by lowercase username.
function loadEntries(dir = path.join(ROOT, 'sites')) {
  const entries = new Map();
  for (const file of fs.readdirSync(dir)) {
    if (!file.endsWith('.json') || file.startsWith('_')) continue;
    const raw = fs.readFileSync(path.join(dir, file), 'utf8');
    let entry;
    try {
      entry = JSON.parse(raw);
    } catch (e) {
      throw new Error(`sites/${file}: not valid JSON (${e.message})`);
    }
    entry._file = file;
    entries.set(lower(file.replace(/\.json$/, '')), entry);
  }
  return entries;
}

function isUrl(value, { allowRelative = false } = {}) {
  if (allowRelative && typeof value === 'string' && /^\/artists\/[a-z0-9-]+\//i.test(value)) return true;
  try {
    const u = new URL(value);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

// Check one entry on its own. Returns a list of problems (empty if fine).
function checkEntry(entry, fileUsername) {
  const errors = [];
  const where = `sites/${fileUsername}.json`;
  if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return [`${where}: must be a JSON object`];

  if (typeof entry.name !== 'string' || !entry.name.trim()) errors.push(`${where}: "name" is required`);
  if (!USERNAME.test(entry.github || '')) errors.push(`${where}: "github" must be a GitHub username`);
  else if (lower(entry.github) !== lower(fileUsername)) errors.push(`${where}: file name must match "github" (${entry.github}.json)`);

  if (!JOINED_VIA.includes(entry.joined_via)) errors.push(`${where}: "joined_via" must be one of ${JOINED_VIA.join(', ')}`);
  if (entry.joined_via === 'referral' && !USERNAME.test(entry.referred_by || '')) errors.push(`${where}: referrals need "referred_by"`);
  if (entry.joined_via === 'open-call' && !USERNAME.test(entry.welcomed_by || '')) errors.push(`${where}: open-call artists need "welcomed_by"`);
  if (entry.joined_via !== 'referral' && entry.referred_by) errors.push(`${where}: only referrals have "referred_by"`);
  if (entry.joined_via !== 'open-call' && entry.welcomed_by) errors.push(`${where}: only open-call artists have "welcomed_by"`);

  if (!Array.isArray(entry.works) || entry.works.length === 0) {
    errors.push(`${where}: "works" needs at least one work`);
  } else {
    entry.works.forEach((w, i) => {
      if (!w || typeof w.title !== 'string' || !w.title.trim()) errors.push(`${where}: works[${i}] needs a "title"`);
      if (!w || !isUrl(w.url, { allowRelative: true })) errors.push(`${where}: works[${i}] needs a valid "url"`);
      else if (w.url.startsWith('/artists/') && !lower(w.url).startsWith(`/artists/${lower(fileUsername)}/`))
        errors.push(`${where}: works[${i}] can only point to your own folder, /artists/${fileUsername}/`);
      if (w && w.year !== undefined && !Number.isInteger(w.year)) errors.push(`${where}: works[${i}].year must be a number`);
    });
  }

  if (entry.joined !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(entry.joined)) errors.push(`${where}: "joined" must be a date like 2026-12-15`);
  if (entry.bio !== undefined && typeof entry.bio !== 'string') errors.push(`${where}: "bio" must be text`);
  if (entry.bio && entry.bio.length > 280) errors.push(`${where}: "bio" is longer than 280 characters`);
  if (entry.support && !isUrl(entry.support)) errors.push(`${where}: "support" must be a link`);
  if (entry.thumbnail && !THUMB.test(entry.thumbnail)) errors.push(`${where}: "thumbnail" must be an image file name in sites/thumbs/`);
  return errors;
}

// Who brought this artist in (referrer or adopter), or null for seeds.
function parentOf(entry) {
  return lower(entry.referred_by || entry.welcomed_by) || null;
}

// How many invites an artist has left.
function invitesLeft(username, entries) {
  const me = lower(username);
  const children = [...entries.entries()].filter(([, e]) => parentOf(e) === me).map(([u]) => u);
  let total = config.invites_per_artist;
  if (config.invites_regrow) {
    // One invite comes back for each artist you brought in who has brought someone in too.
    total += children.filter((c) => [...entries.values()].some((e) => parentOf(e) === c)).length;
  }
  return total - children.length;
}

// Check the whole web: every entry, every link between entries, every invite count.
function checkAll(entries) {
  const errors = [];
  for (const [u, e] of entries) {
    errors.push(...checkEntry(e, u));
    const parent = parentOf(e);
    if (parent && !entries.has(parent)) errors.push(`sites/${u}.json: ${parent} is not in netart.land`);
    if (parent === u) errors.push(`sites/${u}.json: you can't refer yourself`);
    if (e.thumbnail) {
      const p = path.join(ROOT, 'sites', 'thumbs', e.thumbnail);
      if (!fs.existsSync(p)) errors.push(`sites/${u}.json: thumbnail ${e.thumbnail} is missing from sites/thumbs/`);
      else if (fs.statSync(p).size > config.thumbnail_size_limit_kb * 1024)
        errors.push(`sites/thumbs/${e.thumbnail}: larger than ${config.thumbnail_size_limit_kb} KB`);
    }
  }
  for (const u of entries.keys()) {
    if (invitesLeft(u, entries) < 0) errors.push(`${u} has brought in more artists than their invites allow`);
  }
  // Every hosted folder must belong to a listed artist and stay under the size limit.
  const artistsDir = path.join(ROOT, 'artists');
  if (fs.existsSync(artistsDir)) {
    for (const folder of fs.readdirSync(artistsDir)) {
      const full = path.join(artistsDir, folder);
      if (!fs.statSync(full).isDirectory()) continue;
      if (!entries.has(lower(folder))) errors.push(`artists/${folder}/: no artist named ${folder} in sites/`);
      const size = folderSize(full);
      if (size > config.hosted_size_limit_mb * 1024 * 1024)
        errors.push(`artists/${folder}/: ${(size / 1048576).toFixed(1)} MB, over the ${config.hosted_size_limit_mb} MB limit`);
    }
  }
  return errors;
}

function folderSize(dir) {
  let total = 0;
  for (const name of fs.readdirSync(dir)) {
    const p = path.join(dir, name);
    const s = fs.statSync(p);
    total += s.isDirectory() ? folderSize(p) : s.size;
  }
  return total;
}

// Which artist a changed path belongs to, or null if it's outside artist-owned paths.
function ownerOfPath(file) {
  let m = file.match(/^sites\/([a-z0-9-]+)\.json$/i);
  if (m && !m[1].startsWith('_')) return lower(m[1]);
  m = file.match(/^sites\/thumbs\/([a-z0-9-]+)\.[a-z]+$/i);
  if (m) return lower(m[1]);
  m = file.match(/^artists\/([a-z0-9-]+)\//i);
  if (m) return lower(m[1]);
  return null;
}

// Read the fields of a GitHub issue form ("### Label\n\nvalue" sections).
function parseIssueForm(body) {
  const fields = {};
  const parts = String(body || '').split(/^### /m).slice(1);
  for (const part of parts) {
    const nl = part.indexOf('\n');
    const label = part.slice(0, nl).trim();
    let value = part.slice(nl + 1).trim();
    if (value === '_No response_') value = '';
    fields[label] = value;
  }
  return fields;
}

// Works typed into an issue form, one per line: "title | url | year".
function parseWorks(text) {
  return String(text || '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [title, url, year] = line.split('|').map((s) => s && s.trim());
      const work = url ? { title, url } : { title: title, url: title };
      if (year && /^\d{4}$/.test(year)) work.year = Number(year);
      return work;
    });
}

module.exports = {
  ROOT, config, lower, loadEntries, checkEntry, checkAll, invitesLeft, parentOf,
  ownerOfPath, parseIssueForm, parseWorks, USERNAME,
};
