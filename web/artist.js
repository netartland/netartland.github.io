// netart.land: an artist's profile page, artist.html#username.
// Wrapped so its names don't clash with app.js, which draws the map below the profile.
(() => {

const box = document.getElementById('profile');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const isSeed = (a) => !a.parent || a.joined_via === 'open-call';
const initial = (a) => (a.name || a.github || '?').trim().charAt(0).toUpperCase();
const profile = (a) => `artist.html#${encodeURIComponent(a.id)}`;
const workHref = (w) => (w.dead && w.archive ? w.archive : w.url);
const avatar = (a, big) => {
  const cls = `avatar${big ? ' big' : ''}${isSeed(a) ? ' seed' : ''}`;
  return a.avatar ? `<img class="${cls}" src="${esc(a.avatar)}" alt="" loading="lazy">` : `<span class="${cls}" aria-hidden="true">${esc(initial(a))}</span>`;
};

function lineage(a, byId) {
  const chain = [];
  let p = a;
  while (!isSeed(p) && byId.has(p.parent) && chain.length < 50) {
    const parent = byId.get(p.parent);
    chain.push(`referred by <a href="${profile(parent)}">${esc(parent.name)}</a>`);
    p = parent;
  }
  let root = 'a founding seed';
  if (p.joined_via === 'open-call') {
    const w = byId.get(p.parent);
    root = `a seed welcomed from the open call${w ? ` by <a href="${profile(w)}">${esc(w.name)}</a>` : ''}`;
  }
  if (!chain.length) return `${root[0].toUpperCase()}${root.slice(1)}${p.joined_via === 'open-call' ? '' : ' of netart.land'}`;
  return `${chain.join(', ')}, ${root}`;
}

let artists = [];
function show() {
  const byId = new Map(artists.map((a) => [a.id, a]));
  const a = byId.get(decodeURIComponent(location.hash.slice(1)).toLowerCase());
  if (!a) {
    document.title = 'artist · netart.land';
    box.innerHTML = '<p>No artist by that name. Find someone under <a href="map.html#everyone">everyone</a>.</p>';
    return;
  }
  document.title = `${a.name} · netart.land`;
  const works = a.works.map((w) => `
    <li>
      <a href="${esc(workHref(w))}">${esc(w.title)}</a>
      ${w.year ? `<span class="year">${w.year}</span>` : ''}
      ${w.dead ? '<span class="dead">offline · archived copy</span>' : ''}
    </li>`).join('');
  const kids = a.children.map((c) => byId.get(c)).filter(Boolean);
  box.innerHTML = `
    <div class="who">
      ${avatar(a, true)}
      <div>
        <h2>${esc(a.name)}</h2>
        <a class="handle" href="https://github.com/${esc(a.github)}" target="_blank" rel="noopener">@${esc(a.github)}</a>
      </div>
    </div>
    ${a.thumbnail ? `<img class="thumb" src="${esc(a.thumbnail)}" alt="">` : ''}
    ${a.bio ? `<p class="bio">${esc(a.bio)}</p>` : ''}
    <p class="lineage">${lineage(a, byId)}</p>
    <h2>Works</h2>
    <ul class="works">${works}</ul>
    ${a.support ? `<p><a href="${esc(a.support)}" target="_blank" rel="noopener">support ${esc(a.name)} ♥</a></p>` : ''}
    ${kids.length ? `<h2>Brought in</h2><ul class="people">${kids.map((k) => `<li><a href="${profile(k)}">${avatar(k)}<span>${esc(k.name)}</span></a></li>`).join('')}</ul>` : ''}
    <p class="small"><a href="map.html#${esc(a.id)}">${esc(a.name)} on the map</a> · <a href="update.html">Is this you? Add work or update your entry</a></p>`;
  scrollTo(0, 0);
}

fetch('data.json')
  .then((r) => r.json())
  .then((data) => { artists = data.artists; show(); })
  .catch(() => { box.innerHTML = '<p>Couldn\'t load this artist. Try again in a moment.</p>'; });
addEventListener('hashchange', show);
})();
