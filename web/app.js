// netart.land: draws the map of artists and shows each artist's works.
// No libraries: a small layout and plain SVG.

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

// ---------- layout ----------
// Each artist is a plot of land next to whoever brought them in. A seed and
// everyone who came through them form one island. Open-call seeds start their
// own island, joined to whoever welcomed them by a ferry route.

let rand = Math.random;
function seeded(str) {
  let h = 2166136261;
  for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
}
const islandOf = (n) => { let p = n; let i = 0; while (!isSeed(p) && byId.has(p.parent) && i++ < 99) p = byId.get(p.parent); return p.id; };

function layout() {
  // The same artists always give the same map.
  rand = seeded(nodes.map((n) => n.id).sort().join(','));
  nodes.forEach((n) => { n.island = islandOf(n); });
  const seeds = nodes.filter((n) => isSeed(n));
  const place = (n) => {
    for (const c of n.children.map((id) => byId.get(id))) {
      const far = isSeed(c) ? 260 : 60;
      const a = rand() * Math.PI * 2;
      c.x = n.x + Math.cos(a) * far; c.y = n.y + Math.sin(a) * far;
      place(c);
    }
  };
  seeds.filter((n) => !n.parent || !byId.has(n.parent)).forEach((n, i, all) => {
    const a = (i / all.length) * Math.PI * 2;
    const r = all.length > 1 ? 200 + all.length * 40 : 0;
    n.x = Math.cos(a) * r; n.y = Math.sin(a) * r;
    place(n);
  });
  nodes.forEach((n) => { if (n.x === undefined) { n.x = (rand() - 0.5) * 400; n.y = (rand() - 0.5) * 400; } n.vx = n.vy = 0; });

  // Settle the map before drawing it: land doesn't move once it's drawn.
  for (let t = 0, alpha = 1; t < 400; t++, alpha *= 0.99) {
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        let dx = b.x - a.x, dy = b.y - a.y;
        const d2 = dx * dx + dy * dy || 0.01;
        const apart = a.island !== b.island;
        if (d2 > (apart ? 360000 : 90000)) continue;
        // Different islands push each other further, so there's sea between them.
        const f = ((apart ? 12000 : 2600) / d2) * alpha;
        const d = Math.sqrt(d2);
        dx /= d; dy /= d;
        a.vx -= dx * f; a.vy -= dy * f;
        b.vx += dx * f; b.vy += dy * f;
      }
    }
    for (const e of edges) {
      const dx = e.b.x - e.a.x, dy = e.b.y - e.a.y;
      const d = Math.sqrt(dx * dx + dy * dy) || 0.01;
      const f = ((d - (e.ferry ? 300 : 90)) / d) * 0.05 * alpha;
      e.a.vx += dx * f; e.a.vy += dy * f;
      e.b.vx -= dx * f; e.b.vy -= dy * f;
    }
    for (const n of nodes) {
      n.vx -= n.x * 0.002 * alpha; n.vy -= n.y * 0.002 * alpha;
      n.x += n.vx; n.y += n.vy;
      n.vx *= 0.6; n.vy *= 0.6;
    }
  }
}

// ---------- the land ----------

const R = 76; // how far each plot reaches from its artist

// A plot: a wobbly blob around the artist, cut where it meets a neighbour's plot.
function plot(n) {
  const r = seeded(n.id);
  const ph = [r() * 6.3, r() * 6.3, r() * 6.3];
  let poly = [];
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const k = 0.86 + 0.09 * Math.sin(a * 2 + ph[0]) + 0.06 * Math.sin(a * 3 + ph[1]) + 0.04 * Math.sin(a * 5 + ph[2]);
    const rad = (isSeed(n) ? R * 1.15 : R) * k;
    poly.push([n.x + Math.cos(a) * rad, n.y + Math.sin(a) * rad]);
  }
  for (const m of nodes) {
    if (m === n) continue;
    const dx = m.x - n.x, dy = m.y - n.y;
    if (dx * dx + dy * dy > (R * 2.6) ** 2) continue;
    // Keep the side nearer n, of the line halfway between n and m.
    const mx = (n.x + m.x) / 2, my = (n.y + m.y) / 2;
    const side = (p) => (p[0] - mx) * dx + (p[1] - my) * dy;
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i], q = poly[(i + 1) % poly.length];
      const sp = side(p), sq = side(q);
      if (sp <= 0) out.push(p);
      if ((sp <= 0) !== (sq <= 0)) { const t = sp / (sp - sq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
    }
    poly = out;
    if (poly.length < 3) break;
  }
  return poly.length < 3 ? '' : `M${poly.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('L')}Z`;
}

// A road from one artist to another, with a gentle bend.
function road(e) {
  const dx = e.b.x - e.a.x, dy = e.b.y - e.a.y;
  const bend = (seeded(e.a.id + e.b.id)() - 0.5) * 0.5;
  const cx = (e.a.x + e.b.x) / 2 - dy * bend, cy = (e.a.y + e.b.y) / 2 + dx * bend;
  return `M${e.a.x.toFixed(1)},${e.a.y.toFixed(1)}Q${cx.toFixed(1)},${cy.toFixed(1)} ${e.b.x.toFixed(1)},${e.b.y.toFixed(1)}`;
}

// ---------- drawing ----------

const defs = el('defs');
const world = el('g');
svg.append(defs, world);
const initial = (a) => (a.name || a.github || '?').trim().charAt(0).toUpperCase();

function build() {
  const paths = nodes.map((n) => [n, plot(n)]).filter(([, d]) => d);
  // Ripples in the sea, then the coastline: each layer is every plot drawn with
  // a wide stroke, and the white land on top hides the strokes between plots.
  const layer = (cls) => { const g = el('g', { class: cls }); for (const [, d] of paths) g.append(el('path', { d })); world.append(g); return g; };
  layer('sea s1'); layer('sea s2'); layer('sea s3'); layer('sea s4');
  layer('coast');
  const land = layer('land');
  [...land.children].forEach((p, i) => {
    const n = paths[i][0];
    n.plotEl = p;
    p.addEventListener('click', () => { if (!panned) open(n.id); });
  });
  layer('borders');

  const roads = el('g', { class: 'roads' });
  for (const e of edges) roads.append(el('path', { class: e.ferry ? 'ferry' : 'road', d: road(e) }));
  world.append(roads);

  const places = el('g');
  for (const n of nodes) {
    const r = isSeed(n) ? 16 : 12;
    n.g = el('g', { class: `place ${isSeed(n) ? 'seed' : ''}`, transform: `translate(${n.x.toFixed(1)},${n.y.toFixed(1)})`, tabindex: 0, role: 'button', 'aria-label': n.name });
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
    n.g.addEventListener('click', (ev) => { if (!panned) open(n.id); ev.stopPropagation(); });
    n.g.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') open(n.id); });
    places.append(n.g);
  }
  world.append(places);
  fit();
}

// Show the whole map, never zoomed in past life size.
function fit() {
  const w = svg.clientWidth || 600, h = svg.clientHeight || 500;
  if (!nodes.length) { svg.setAttribute('viewBox', `${-w / 2} ${-h / 2} ${w} ${h}`); return; }
  const xs = nodes.map((n) => n.x), ys = nodes.map((n) => n.y);
  const pad = R + 40;
  const x0 = Math.min(...xs) - pad, x1 = Math.max(...xs) + pad, y0 = Math.min(...ys) - pad, y1 = Math.max(...ys) + pad;
  const k = Math.max((x1 - x0) / w, (y1 - y0) / h, 1);
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  svg.setAttribute('viewBox', `${cx - (w * k) / 2} ${cy - (h * k) / 2} ${w * k} ${h * k}`);
}

// ---------- moving around: drag to pan, wheel or pinch to zoom ----------

let panned = false;
const pointers = new Map();
let gesture = null;
function toMap(x, y) {
  const pt = svg.createSVGPoint();
  pt.x = x; pt.y = y;
  return pt.matrixTransform(svg.getScreenCTM().inverse());
}
function zoomAt(x, y, k) {
  const vb = svg.viewBox.baseVal;
  const p = toMap(x, y);
  const w = Math.min(Math.max(vb.width * k, 150), 20000);
  k = w / vb.width;
  vb.x = p.x - (p.x - vb.x) * k; vb.y = p.y - (p.y - vb.y) * k;
  vb.width *= k; vb.height *= k;
}
function startGesture() {
  const ps = [...pointers.values()];
  if (ps.length === 1) gesture = { x: ps[0].x, y: ps[0].y };
  else if (ps.length === 2) gesture = { d: Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y) };
}
svg.addEventListener('pointerdown', (ev) => {
  pointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
  if (pointers.size === 1) panned = false;
  startGesture();
});
window.addEventListener('pointermove', (ev) => {
  if (!pointers.has(ev.pointerId)) return;
  pointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
  const ps = [...pointers.values()];
  const vb = svg.viewBox.baseVal;
  if (ps.length === 1 && gesture && gesture.x !== undefined) {
    const k = vb.width / svg.clientWidth;
    const dx = ps[0].x - gesture.x, dy = ps[0].y - gesture.y;
    if (Math.abs(dx) + Math.abs(dy) > 4) panned = true;
    if (panned) { vb.x -= dx * k; vb.y -= dy * k; gesture = { x: ps[0].x, y: ps[0].y }; }
  } else if (ps.length === 2 && gesture && gesture.d) {
    const d = Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y);
    zoomAt((ps[0].x + ps[1].x) / 2, (ps[0].y + ps[1].y) / 2, gesture.d / d);
    gesture.d = d; panned = true;
  }
});
const lift = (ev) => { pointers.delete(ev.pointerId); startGesture(); };
window.addEventListener('pointerup', lift);
window.addEventListener('pointercancel', lift);
svg.addEventListener('wheel', (ev) => { ev.preventDefault(); zoomAt(ev.clientX, ev.clientY, ev.deltaY > 0 ? 1.1 : 1 / 1.1); }, { passive: false });
document.getElementById('zoom-in').onclick = () => { const b = svg.getBoundingClientRect(); zoomAt(b.left + b.width / 2, b.top + b.height / 2, 1 / 1.4); };
document.getElementById('zoom-out').onclick = () => { const b = svg.getBoundingClientRect(); zoomAt(b.left + b.width / 2, b.top + b.height / 2, 1.4); };
document.getElementById('zoom-fit').onclick = fit;

// ---------- the artist panel ----------

const isSeed = (n) => !n.parent || n.joined_via === 'open-call';

function lineage(a) {
  const chain = [];
  let p = a;
  while (!isSeed(p) && byId.has(p.parent) && chain.length < 50) {
    const parent = byId.get(p.parent);
    chain.push(`referred by <a href="#${parent.id}">${esc(parent.name)}</a>`);
    p = parent;
  }
  let root = 'a founding seed';
  if (p.joined_via === 'open-call') {
    const w = byId.get(p.parent);
    root = `a seed welcomed from the open call${w ? ` by <a href="#${w.id}">${esc(w.name)}</a>` : ''}`;
  }
  if (!chain.length) return `${root[0].toUpperCase()}${root.slice(1)} of netart.land`;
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
  nodes.forEach((n) => { n.g.classList.toggle('active', n.id === id); if (n.plotEl) n.plotEl.classList.toggle('active', n.id === id); });

  const parent = a.parent && byId.get(a.parent);
  const works = a.works.map((w) => `
    <li>
      <a href="${esc(w.dead && w.archive ? w.archive : w.url)}" target="_blank" rel="noopener">${esc(w.title)}</a>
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
      <a href="#${parent ? parent.id : ''}" aria-disabled="${!parent}">← ${parent ? esc(parent.name) : 'seed'}</a>
      <a href="#" data-random>random</a>
      <a href="#" data-next aria-disabled="${!a.children.length}">next →</a>
    </div>
    <p class="lineage"><a href="update.html">Is this you? Add work or update your entry</a></p>
    ${a.children.length ? `<h3>brought in</h3><div class="kids">${a.children.map((c) => `<a href="#${c}" title="${esc(byId.get(c).name)}">${avatarHtml(byId.get(c))}</a>`).join('')}</div>` : ''}`;

  artistBox.querySelector('[data-random]').onclick = (e) => { e.preventDefault(); open(pick(nodes).id); };
  artistBox.querySelector('[data-next]').onclick = (e) => { e.preventDefault(); if (a.children.length) open(pick(a.children)); };
  panel.hidden = false;
}

document.getElementById('close').onclick = () => {
  panel.hidden = true;
  nodes.forEach((n) => { n.g.classList.remove('active'); if (n.plotEl) n.plotEl.classList.remove('active'); });
  history.replaceState(null, '', location.pathname);
};
document.getElementById('random-link').onclick = (e) => { e.preventDefault(); if (nodes.length) open(pick(nodes).id); };
window.addEventListener('hashchange', () => open(location.hash.slice(1)));

// ---------- start ----------

fetch('data.json')
  .then((r) => r.json())
  .then((data) => {
    nodes = data.artists;
    byId = new Map(nodes.map((n) => [n.id, n]));
    edges = nodes.filter((n) => n.parent && byId.has(n.parent)).map((n) => ({ a: byId.get(n.parent), b: n, ferry: n.joined_via === 'open-call' }));
    layout();
    build();
    document.getElementById('everyone').innerHTML = nodes
      .map((n) => `<li><a href="#${n.id}">${avatarHtml(n)}<span>${esc(n.name)}</span></a></li>`)
      .join('');
    if (location.hash.length > 1) open(location.hash.slice(1));
  });
