// netart.land badge: hold it for a moment, then drag it anywhere on the screen.
// The spot is remembered, so it stays out of the way on the next page too.
// Tapping the info icon opens a small frosted pop-up with the artist's works (the one you're on in plain text);
// their name in it opens their whole profile, with the map.
// Artists add this with <script src="https://netart.land/badge.js" defer></script>
// next to the badge. Without it, the badge still works; it just stays in its corner.
(() => {
  const nav = document.querySelector('nav[aria-label="netart.land"]');
  if (!nav) return;
  const BASE = (() => { try { return new URL('.', document.currentScript.src).href; } catch { return 'https://netart.land/'; } })();
  const KEY = 'netartland-badge-spot';
  const HOLD_MS = 350;

  // Keep a long press from opening the phone's link menu or selecting text.
  Object.assign(nav.style, { touchAction: 'none', userSelect: 'none', webkitUserSelect: 'none', webkitTouchCallout: 'none' });

  // Stay visible on any artwork: a small frosted pill behind black icons.
  Object.assign(nav.style, {
    color: '#111', opacity: '.85', padding: '1px 3px', borderRadius: '999px',
    background: 'rgb(255 255 255 / .55)', backdropFilter: 'blur(8px)', webkitBackdropFilter: 'blur(8px)',
    boxShadow: '0 1px 6px rgb(0 0 0 / .15)',
  });
  // Pages made without a phone layout are shown zoomed out on phones, which shrinks the badge to a speck.
  // Zoom the badge back up by the same amount, so it's always the same size on screen.
  let k = 1;
  const fit = () => {
    const vv = window.visualViewport;
    k = vv && vv.scale < 0.9 ? 1 / vv.scale : 1;
    nav.style.zoom = k === 1 ? '' : String(k);
  };
  fit();
  if (window.visualViewport) visualViewport.addEventListener('resize', fit);
  nav.addEventListener('contextmenu', (e) => e.preventDefault());

  // Put the badge where it was left, as a share of the screen so it works on any size.
  const place = (fx, fy) => {
    const r = nav.getBoundingClientRect();
    const x = Math.min(Math.max(fx * innerWidth, 0), innerWidth - r.width);
    const y = Math.min(Math.max(fy * innerHeight, 0), innerHeight - r.height);
    // (A zoomed badge's own position is zoomed too, so give it in unzoomed pixels.)
    Object.assign(nav.style, { left: `${x / k}px`, top: `${y / k}px`, right: 'auto', bottom: 'auto' });
  };
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved) place(saved.x, saved.y);
  } catch { /* nothing saved, or storage blocked: leave it in its corner */ }

  let timer = null;
  let drag = null;
  let moved = false;
  const restOpacity = nav.style.opacity || '.5';

  nav.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    const start = { x: e.clientX, y: e.clientY };
    const r = nav.getBoundingClientRect();
    moved = false;
    clearTimeout(timer);
    timer = setTimeout(() => {
      // Held long enough: pick it up.
      drag = { id: e.pointerId, dx: start.x - r.left, dy: start.y - r.top };
      try { nav.setPointerCapture(e.pointerId); } catch { /* fine without */ }
      nav.style.opacity = '1';
      nav.style.outline = '1px dashed currentColor';
      nav.style.cursor = 'grabbing';
      if (navigator.vibrate) navigator.vibrate(10);
    }, HOLD_MS);
    const cancelIfMoved = (m) => {
      if (!drag && Math.hypot(m.clientX - start.x, m.clientY - start.y) > 8) clearTimeout(timer);
    };
    nav.addEventListener('pointermove', cancelIfMoved, { once: false });
    const end = () => { clearTimeout(timer); nav.removeEventListener('pointermove', cancelIfMoved); };
    nav.addEventListener('pointerup', end, { once: true });
    nav.addEventListener('pointercancel', end, { once: true });
  });

  nav.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    e.preventDefault();
    moved = true;
    const x = e.clientX - drag.dx;
    const y = e.clientY - drag.dy;
    place(x / innerWidth, y / innerHeight);
  });

  const drop = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    drag = null;
    nav.style.opacity = restOpacity;
    nav.style.outline = '';
    nav.style.cursor = '';
    const r = nav.getBoundingClientRect();
    try { localStorage.setItem(KEY, JSON.stringify({ x: r.left / innerWidth, y: r.top / innerHeight })); } catch { /* not saved */ }
  };
  nav.addEventListener('pointerup', drop);
  nav.addEventListener('pointercancel', drop);

  // A drag isn't a tap: don't follow the link it started on.
  nav.addEventListener('click', (e) => {
    if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; }
  }, true);

  // Keep it on screen when the window changes size or the phone turns.
  addEventListener('resize', () => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (saved) place(saved.x, saved.y);
    } catch { /* leave it */ }
  });

  // ---------- the pop-up: this artist's other works ----------

  const info = nav.querySelector('a[href*="artist.html#"]');
  let data = null;
  const load = () => (data ||= fetch(new URL('data.json', BASE)).then((r) => r.json()));
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  // The same page, whatever the ending: ignore #…, ?…, index.html and a closing slash.
  // Works hosted on netart.land are listed by a short address, so read addresses from netart.land.
  const same = (a, b) => {
    const n = (u) => { const x = new URL(u, BASE); return `${x.host}${x.pathname.replace(/index\.html?$/, '').replace(/\/$/, '')}`; };
    try { return n(a) === n(b); } catch { return false; }
  };

  let host = null;
  const close = () => {
    if (!host) return;
    host.remove(); host = null;
    removeEventListener('pointerdown', outside, true);
    removeEventListener('keydown', onKey);
  };
  const outside = (e) => { if (host && !e.composedPath().includes(host) && !e.composedPath().includes(info)) close(); };
  const onKey = (e) => { if (e.key === 'Escape') close(); };

  const open = async () => {
    const id = decodeURIComponent(info.hash.slice(1)).toLowerCase();
    host = document.createElement('div');
    host.style.cssText = 'position:fixed;z-index:2147483647;inset:auto;margin:0;padding:0;border:0';
    const root = host.attachShadow({ mode: 'open' });
    root.innerHTML = `<style>
      :host { all: initial; }
      .pop { position: fixed; width: 20rem; max-width: calc(100vw - 1.2rem); max-height: 26rem; overflow: auto; overscroll-behavior: contain;
        box-sizing: border-box; padding: .9rem 1rem .8rem; color: #1a1a1a; text-align: left;
        font: 14px/1.5 ui-monospace, "SF Mono", Menlo, Consolas, monospace;
        background: rgb(255 255 255 / .55); -webkit-backdrop-filter: blur(18px) saturate(1.5); backdrop-filter: blur(18px) saturate(1.5);
        border: 1px solid rgb(255 255 255 / .7); outline: 1px solid rgb(0 0 0 / .08); box-shadow: 0 20px 60px rgb(0 0 0 / .15); }
      @supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) { .pop { background: rgb(255 255 255 / .94); } }
      .who { display: flex; align-items: center; gap: .6rem; margin: 0 1.8rem .6rem 0; font-weight: 600; width: fit-content; }
      .who img, .who span.i { width: 28px; height: 28px; border-radius: 50%; border: 1px solid #ddd; object-fit: cover; background: #f3f3f3; display: inline-grid; place-items: center; font-size: 12px; flex: none; }
      .x { position: absolute; top: .45rem; right: .45rem; width: 2rem; height: 2rem; border: 0; background: none; color: #111; font: inherit; font-size: 20px; line-height: 1; cursor: pointer; }
      ul { list-style: none; margin: 0; padding: 0; }
      li { margin: 0 0 .25rem; }
      a { color: #0000ee; text-decoration: underline; }
      .year, .none { color: #777; }
    </style><div class="pop" role="dialog" aria-label="works"><button class="x" aria-label="close">×</button><p class="none">…</p></div>`;
    document.body.append(host);
    const pop = root.querySelector('.pop');
    root.querySelector('.x').addEventListener('click', close);
    addEventListener('pointerdown', outside, true);
    addEventListener('keydown', onKey);

    // Next to the badge: above it when it's in the bottom half of the screen, below it otherwise.
    const spot = () => {
      host.style.zoom = k === 1 ? '' : String(k);
      pop.style.maxWidth = `${(innerWidth - 12) / k}px`;
      const r = nav.getBoundingClientRect();
      const w = pop.getBoundingClientRect().width;
      // Positions inside a zoomed pop-up are zoomed too, so give them in unzoomed pixels.
      pop.style.left = `${Math.min(Math.max(r.right - w, 6), innerWidth - w - 6) / k}px`;
      if (r.top > innerHeight / 2) { pop.style.bottom = `${(innerHeight - r.top + 8) / k}px`; pop.style.top = 'auto'; }
      else { pop.style.top = `${(r.bottom + 8) / k}px`; pop.style.bottom = 'auto'; }
    };
    spot();

    const profile = new URL(`artist.html#${encodeURIComponent(id)}`, BASE).href;
    try {
      const { artists } = await load();
      const a = artists.find((x) => x.id === id);
      if (!host || !pop.isConnected) return;
      if (!a) { location.href = profile; return; }
      // The piece you're on shows as plain text; the others are links to go to next.
      const here = (w) => same(w.url, location.href) || (w.archive && same(w.archive, location.href));
      const pic = a.avatar ? `<img src="${esc(new URL(a.avatar, BASE).href)}" alt="">` : `<span class="i">${esc((a.name || '?').charAt(0).toUpperCase())}</span>`;
      pop.innerHTML = `<button class="x" aria-label="close">×</button>
        <a class="who" href="${esc(profile)}" title="${esc(a.name)}'s profile and the map">${pic}<span>${esc(a.name)}</span></a>
        <ul>${a.works.map((w) => `<li>${here(w)
          ? `<span class="here">${esc(w.title)}</span>`
          : `<a href="${esc(new URL(w.dead && w.archive ? w.archive : w.url, BASE).href)}">${esc(w.title)}</a>`}${w.year ? ` <span class="year">${w.year}</span>` : ''}</li>`).join('')}</ul>`;
      pop.querySelector('.x').addEventListener('click', close);
      spot();
    } catch {
      location.href = profile; // couldn't load the list: go to the profile instead
    }
  };

  if (info) {
    info.addEventListener('click', (e) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return; // a drag, or opening in a new tab
      e.preventDefault();
      if (host) close(); else open();
    });
    addEventListener('resize', close);
  }
})();
