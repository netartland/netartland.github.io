// netart.land: draws the map of artists and shows each artist's works.
// No libraries: a small force layout in plain SVG.

const SVG = 'http://www.w3.org/2000/svg';
const svg = document.getElementById('map');
const panel = document.getElementById('panel');
const artistBox = document.getElementById('artist');
let byId = new Map();
let nodes = [];
let edges = [];

const el = (tag, attrs = {}, text) => {
  const n = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (text) n.textContent = text;
  return n;
};
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const pick = (list) => list[Math.floor(Math.random() * list.length)];
// Where an artist's name or picture leads: straight to their art, the first work that's still online.
const artOf = (a) => {
  const w = a.works.find((x) => !x.dead) || a.works.find((x) => x.archive) || a.works[0];
  if (!w) return `#${a.id}`;
  return w.dead && w.archive ? w.archive : w.url;
};
const goTo = (a) => { location.href = artOf(a); };

// ---------- layout ----------

function layout() {
  const w = svg.clientWidth || 800;
  const h = svg.clientHeight || 600;
  svg.setAttribute('viewBox', `${-w / 2} ${-h / 2} ${w} ${h}`);

  // Seeds start spread on a circle, everyone else near whoever brought them in.
  const seeds = nodes.filter((n) => !n.parent);  // open-call seeds start near whoever welcomed them
  seeds.forEach((n, i) => {
    const a = (i / seeds.length) * Math.PI * 2;
    const r = seeds.length > 1 ? Math.min(w, h) / 4 : 0;
    n.x = Math.cos(a) * r;
    n.y = Math.sin(a) * r;
  });
  const place = (n) => {
    for (const c of n.children.map((id) => byId.get(id))) {
      c.x = n.x + (Math.random() - 0.5) * 60;
      c.y = n.y + (Math.random() - 0.5) * 60;
      place(c);
    }
  };
  seeds.forEach(place);
  nodes.forEach((n) => { n.vx = 0; n.vy = 0; });

  let alpha = 1;
  const tick = () => {
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        let dx = b.x - a.x, dy = b.y - a.y;
        let d2 = dx * dx + dy * dy || 0.01;
        if (d2 > 90000) continue;
        const f = (2600 / d2) * alpha;
        const d = Math.sqrt(d2);
        dx /= d; dy /= d;
        a.vx -= dx * f; a.vy -= dy * f;
        b.vx += dx * f; b.vy += dy * f;
      }
    }
    for (const e of edges) {
      const dx = e.b.x - e.a.x, dy = e.b.y - e.a.y;
      const d = Math.sqrt(dx * dx + dy * dy) || 0.01;
      const f = ((d - 95) / d) * 0.05 * alpha;
      e.a.vx += dx * f; e.a.vy += dy * f;
      e.b.vx -= dx * f; e.b.vy -= dy * f;
    }
    for (const n of nodes) {
      if (n.fixed) { n.vx = n.vy = 0; continue; }
      n.vx -= n.x * 0.002 * alpha;
      n.vy -= n.y * 0.002 * alpha;
      n.x += n.vx; n.y += n.vy;
      n.vx *= 0.6; n.vy *= 0.6;
    }
    draw();
    alpha *= 0.985;
    if (alpha > 0.02) requestAnimationFrame(tick);
  };
  wake = () => { if (alpha <= 0.02) { alpha = 0.3; requestAnimationFrame(tick); } else alpha = Math.max(alpha, 0.3); };
  tick();
}
let wake = () => {};

// ---------- drawing ----------

const edgeLayer = el('g');
const nodeLayer = el('g');
svg.append(edgeLayer, nodeLayer);

const defs = el('defs');
svg.prepend(defs);
const initial = (a) => (a.name || a.github || '?').trim().charAt(0).toUpperCase();

function build() {
  for (const e of edges) {
    e.line = el('line', { class: `edge ${e.b.joined_via === 'open-call' ? 'welcomed' : ''}` });
    edgeLayer.append(e.line);
  }
  for (const n of nodes) {
    const r = isSeed(n) ? 17 : 13;
    n.g = el('g', { class: `node ${isSeed(n) ? 'seed' : ''}`, tabindex: 0, role: 'button', 'aria-label': n.name });
    n.g.append(el('circle', { class: 'halo', r: r + 1.5 }));
    if (n.avatar) {
      const clip = el('clipPath', { id: `clip-${n.id}` });
      clip.append(el('circle', { r }));
      defs.append(clip);
      n.g.append(el('image', { href: n.avatar, x: -r, y: -r, width: r * 2, height: r * 2, 'clip-path': `url(#clip-${n.id})`, preserveAspectRatio: 'xMidYMid slice' }));
    } else {
      n.g.append(el('circle', { class: 'initial', r }), el('text', { class: 'letter' }, initial(n)));
    }
    n.g.append(el('text', { class: 'name', y: r + 14 }, n.name));
    n.g.addEventListener('click', (ev) => { if (!dragged) goTo(n); ev.stopPropagation(); });
    n.g.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') goTo(n); });
    n.g.addEventListener('pointerdown', (ev) => startDrag(ev, n));
    nodeLayer.append(n.g);
  }
}

function draw() {
  for (const e of edges) {
    e.line.setAttribute('x1', e.a.x); e.line.setAttribute('y1', e.a.y);
    e.line.setAttribute('x2', e.b.x); e.line.setAttribute('y2', e.b.y);
  }
  for (const n of nodes) n.g.setAttribute('transform', `translate(${n.x},${n.y})`);
}

// ---------- moving around: drag to pan, pinch or scroll to zoom, drag a picture to move it ----------

let dragged = false;
function toGraph(ev) {
  const pt = svg.createSVGPoint();
  pt.x = ev.clientX; pt.y = ev.clientY;
  return pt.matrixTransform(svg.getScreenCTM().inverse());
}
// Zoom by k around a point on the screen, keeping that point still.
function zoomAt(clientX, clientY, k) {
  const vb = svg.viewBox.baseVal;
  const p = toGraph({ clientX, clientY });
  const w = Math.min(Math.max(vb.width * k, 60), 30000);
  k = w / vb.width;
  vb.x = p.x - (p.x - vb.x) * k; vb.y = p.y - (p.y - vb.y) * k;
  vb.width *= k; vb.height *= k;
}

// Every finger or mouse button on the map, by pointer id.
const pointers = new Map();
let dragging = null; // the artist being dragged, if any
let pinch = null;    // { d, x, y } while two fingers are down
const mid = () => { const [a, b] = [...pointers.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };

function startDrag(ev, n) {
  if (pointers.size > 1) return;
  dragged = false;
  dragging = n;
  n.fixed = true;
}
svg.addEventListener('pointerdown', (ev) => {
  pointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
  if (pointers.size === 2) {
    // A second finger: stop dragging and start pinching.
    if (dragging) { dragging.fixed = false; dragging = null; dragged = true; }
    pinch = mid();
  }
}, true);
window.addEventListener('pointermove', (ev) => {
  const last = pointers.get(ev.pointerId);
  if (!last) return;
  const now = { x: ev.clientX, y: ev.clientY };
  pointers.set(ev.pointerId, now);
  const vb = svg.viewBox.baseVal;
  if (pinch && pointers.size >= 2) {
    const m = mid();
    const k = vb.width / svg.clientWidth;
    vb.x -= (m.x - pinch.x) * k; vb.y -= (m.y - pinch.y) * k;
    if (m.d > 0 && pinch.d > 0) zoomAt(m.x, m.y, pinch.d / m.d);
    pinch = m;
  } else if (dragging) {
    const p = toGraph(ev);
    dragging.x = p.x; dragging.y = p.y; dragged = true; draw(); wake();
  } else if (pointers.size === 1) {
    const k = vb.width / svg.clientWidth;
    vb.x -= (now.x - last.x) * k; vb.y -= (now.y - last.y) * k;
  }
});
const lift = (ev) => {
  if (!pointers.delete(ev.pointerId)) return;
  if (pointers.size < 2) pinch = null;
  if (!pointers.size && dragging) { dragging.fixed = false; dragging = null; }
};
window.addEventListener('pointerup', lift);
window.addEventListener('pointercancel', lift);
// Safari on iPhone: keep the pinch on the map instead of zooming the whole page.
svg.addEventListener('gesturestart', (ev) => ev.preventDefault());
svg.addEventListener('wheel', (ev) => {
  ev.preventDefault();
  // Trackpad pinches arrive as wheel events with ctrlKey and small steps.
  const k = ev.ctrlKey ? Math.exp(ev.deltaY * 0.01) : (ev.deltaY > 0 ? 1.1 : 1 / 1.1);
  zoomAt(ev.clientX, ev.clientY, k);
}, { passive: false });

// ---------- the artist panel ----------

const isSeed = (n) => !n.parent || n.joined_via === 'open-call';

function lineage(a) {
  const chain = [];
  let p = a;
  while (!isSeed(p) && byId.has(p.parent) && chain.length < 50) {
    const parent = byId.get(p.parent);
    chain.push(`referred by <a href="${esc(artOf(parent))}">${esc(parent.name)}</a>`);
    p = parent;
  }
  let root = 'a founding seed';
  if (p.joined_via === 'open-call') {
    const w = byId.get(p.parent);
    root = `a seed welcomed from the open call${w ? ` by <a href="${esc(artOf(w))}">${esc(w.name)}</a>` : ''}`;
  }
  if (!chain.length) return `${root[0].toUpperCase()}${root.slice(1)}${p.joined_via === 'open-call' ? '' : ' of netart.land'}`;
  return `${chain.join(', ')}, ${root}`;
}

function avatarHtml(a, big = false) {
  const cls = `avatar${big ? ' big' : ''}${isSeed(a) ? ' seed' : ''}`;
  return a.avatar
    ? `<img class="${cls}" src="${esc(a.avatar)}" alt="" loading="lazy">`
    : `<span class="${cls}" aria-hidden="true">${esc(initial(a))}</span>`;
}

function open(id) {
  const a = byId.get(id);
  if (!a) return;
  if (location.hash !== `#${id}`) history.replaceState(null, '', `#${id}`);
  nodes.forEach((n) => n.g.classList.toggle('active', n.id === id));

  const parent = a.parent && byId.get(a.parent);
  const works = a.works.map((w) => `
    <li>
      <a href="${esc(w.dead && w.archive ? w.archive : w.url)}">${esc(w.title)}</a>
      ${w.year ? `<span class="year">${w.year}</span>` : ''}
      ${w.dead ? '<span class="dead">offline · archived copy</span>' : ''}
    </li>`).join('');

  artistBox.innerHTML = `
    <div class="who">
      ${avatarHtml(a, true)}
      <div>
        <h2>${esc(a.name)}</h2>
        <a class="handle" href="https://github.com/${esc(a.github)}" target="_blank" rel="noopener">@${esc(a.github)}</a>
      </div>
    </div>
    ${a.thumbnail ? `<img class="thumb" src="${esc(a.thumbnail)}" alt="">` : ''}
    ${a.bio ? `<p class="bio">${esc(a.bio)}</p>` : ''}
    <p class="lineage">${lineage(a)}</p>
    <h3>works</h3>
    <ul class="works">${works}</ul>
    ${a.support ? `<p><a href="${esc(a.support)}" target="_blank" rel="noopener">support ${esc(a.name)} ♥</a></p>` : ''}
    <div class="ring">
      <a href="${parent ? esc(artOf(parent)) : '#'}" aria-disabled="${!parent}">← ${parent ? esc(parent.name) : 'seed'}</a>
      <a href="#" data-random>random</a>
      <a href="#" data-next aria-disabled="${!a.children.length}">next →</a>
    </div>
    <p class="lineage"><a href="update.html">Is this you? Add work or update your entry</a></p>
    ${a.children.length ? `<h3>brought in</h3><div class="kids">${a.children.map((c) => `<a href="${esc(artOf(byId.get(c)))}" title="${esc(byId.get(c).name)}">${avatarHtml(byId.get(c))}</a>`).join('')}</div>` : ''}`;

  artistBox.querySelector('[data-random]').href = 'random/';
  artistBox.querySelector('[data-next]').onclick = (e) => { e.preventDefault(); if (a.children.length) goTo(byId.get(pick(a.children))); };
  panel.hidden = false;
}

document.getElementById('close').onclick = () => {
  panel.hidden = true;
  nodes.forEach((n) => n.g.classList.remove('active'));
  history.replaceState(null, '', location.pathname);
};
window.addEventListener('hashchange', () => open(location.hash.slice(1)));

// ---------- start ----------

fetch('data.json')
  .then((r) => r.json())
  .then((data) => {
    nodes = data.artists;
    byId = new Map(nodes.map((n) => [n.id, n]));
    edges = nodes.filter((n) => n.parent && byId.has(n.parent)).map((n) => ({ a: byId.get(n.parent), b: n }));
    build();
    layout();
    document.getElementById('everyone').innerHTML = nodes
      .map((n) => `<li><a href="${esc(artOf(n))}">${avatarHtml(n)}<span>${esc(n.name)}</span></a></li>`)
      .join('');
    if (location.hash.length > 1) open(location.hash.slice(1));
  });
