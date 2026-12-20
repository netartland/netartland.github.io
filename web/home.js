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

fetch('data.json')
  .then((r) => r.json())
  .then(({ artists }) => {
    showNews(artists);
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
