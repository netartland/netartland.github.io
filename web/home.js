// The about page: install help and the latest news (who joined, who added work).

// Chrome, Edge and Android offer an install prompt; show a button for it.
let installPrompt = null;
const installButton = document.getElementById('install');
addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  installPrompt = e;
  installButton.hidden = false;
});
installButton.addEventListener('click', async () => {
  if (!installPrompt) return;
  installPrompt.prompt();
  await installPrompt.userChoice;
  installPrompt = null;
  installButton.hidden = true;
});
addEventListener('appinstalled', () => { installButton.hidden = true; });

// List this device's install steps first.
const ua = navigator.userAgent;
const device = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)
  ? 'ios'
  : /Android/.test(ua)
    ? 'android'
    : /Macintosh/.test(ua) && /Safari/.test(ua) && !/Chrome|Chromium|Edg/.test(ua)
      ? 'mac-safari'
      : 'desktop';
const mine = document.querySelector(`.install-steps [data-device="${device}"]`);
if (mine) mine.classList.add('yours');

// The latest news.
function ago(date) {
  const days = Math.floor((Date.now() - Date.parse(`${date}T12:00:00`)) / 86400000);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 14) return `${days} days ago`;
  if (days < 60) return `${Math.round(days / 7)} weeks ago`;
  if (days < 730) return `${Math.round(days / 30)} months ago`;
  return `${Math.round(days / 365)} years ago`;
}

fetch('data.json')
  .then((r) => r.json())
  .then(({ artists }) => {
    if (!artists.length) return;
    const box = document.getElementById('recent');
    const byId = new Map(artists.map((a) => [a.id, a]));
    const link = (a) => {
      const el = document.createElement('a');
      // Straight to their art: the first work that's still online.
      const w = a.works.find((x) => !x.dead) || a.works.find((x) => x.archive) || a.works[0];
      el.href = w ? (w.dead && w.archive ? w.archive : w.url) : `artist.html#${a.id}`;
      el.textContent = a.name;
      return el;
    };
    box.querySelector('.count').textContent = `${artists.length} ${artists.length === 1 ? 'artist' : 'artists'} in netart.land`;
    // The latest news: artists joining and artists adding new works, newest first.
    const news = [
      ...artists.filter((a) => a.joined).map((a) => ({ date: a.joined, a, kind: 'joined' })),
      ...artists.flatMap((a) => a.works.filter((w) => w.added).map((w) => ({ date: w.added, a, w, kind: 'work' }))),
    ].sort((x, y) => y.date.localeCompare(x.date) || (x.kind === 'work' ? -1 : 0) - (y.kind === 'work' ? -1 : 0)).slice(0, 5);
    const list = box.querySelector('ol');
    for (const { a, w, kind, date } of news) {
      const li = document.createElement('li');
      li.append(link(a));
      if (kind === 'work') {
        const work = document.createElement('a');
        work.href = w.url;
        work.textContent = w.title;
        li.append(' added ', work);
      } else {
        const parent = a.parent && byId.get(a.parent);
        if (a.joined_via === 'seed') li.append(' joined · founding seed');
        else if (parent) li.append(' joined · ', a.joined_via === 'open-call' ? 'welcomed by ' : 'referred by ', link(parent));
        else li.append(' joined');
      }
      const when = document.createElement('span');
      when.className = 'when';
      when.textContent = ` · ${ago(date)}`;
      li.append(when);
      list.append(li);
    }
    box.hidden = false;
    listEveryone(artists);
  })
  .catch(() => {});

// Everyone: every artist's name, with a search box. Each name opens that artist's profile, where they sit on the map.
function listEveryone(artists) {
  const list = document.getElementById('everyone');
  const search = document.getElementById('search');
  const count = document.getElementById('search-count');
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const avatar = (a) => {
    const cls = `avatar${!a.parent || a.joined_via === 'open-call' ? ' seed' : ''}`;
    return a.avatar
      ? `<img class="${cls}" src="${esc(a.avatar)}" alt="" loading="lazy">`
      : `<span class="${cls}" aria-hidden="true">${esc((a.name || a.github || '?').trim().charAt(0).toUpperCase())}</span>`;
  };
  list.innerHTML = [...artists]
    .sort((x, y) => x.name.localeCompare(y.name))
    .map((a) => `<li data-find="${esc(`${a.name} ${a.github} ${a.bio || ''}`.toLowerCase())}"><a href="artist.html#${esc(a.id)}">${avatar(a)}<span>${esc(a.name)}</span></a></li>`)
    .join('');
  const filter = () => {
    const words = search.value.toLowerCase().split(/\s+/).filter(Boolean);
    let shown = 0;
    for (const li of list.children) {
      const hit = words.every((w) => li.dataset.find.includes(w));
      li.hidden = !hit;
      if (hit) shown++;
    }
    count.textContent = words.length ? `${shown} of ${artists.length}` : `${artists.length} ${artists.length === 1 ? 'artist' : 'artists'}`;
  };
  search.addEventListener('input', filter);
  filter();
  if (location.hash === '#everyone') document.getElementById('list').scrollIntoView();
}
