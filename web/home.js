// The homepage: install help and the recently joined list.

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

// Recently joined.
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
      el.href = `web.html#${a.id}`;
      el.textContent = a.name;
      return el;
    };
    box.querySelector('.count').textContent = `${artists.length} ${artists.length === 1 ? 'artist' : 'artists'} in netart.land`;
    const latest = artists.filter((a) => a.joined).sort((a, b) => b.joined.localeCompare(a.joined)).slice(0, 3);
    const list = box.querySelector('ol');
    for (const a of latest) {
      const li = document.createElement('li');
      li.append(link(a));
      const parent = a.parent && byId.get(a.parent);
      if (a.joined_via === 'seed') li.append(' · founding seed');
      else if (parent) li.append(a.joined_via === 'open-call' ? ' · welcomed by ' : ' · referred by ', link(parent));
      const when = document.createElement('span');
      when.className = 'when';
      when.textContent = ` · ${ago(a.joined)}`;
      li.append(when);
      list.append(li);
    }
    box.hidden = false;
  })
  .catch(() => {});
