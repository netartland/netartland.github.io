// netart.land badge: hold it for a moment, then drag it anywhere on the screen.
// The spot is remembered, so it stays out of the way on the next page too.
// Artists add this with <script src="https://netart.land/badge.js" defer></script>
// next to the badge. Without it, the badge still works; it just stays in its corner.
(() => {
  const nav = document.querySelector('nav[aria-label="netart.land"]');
  if (!nav) return;
  const KEY = 'netartland-badge-spot';
  const HOLD_MS = 350;

  // Keep a long press from opening the phone's link menu or selecting text.
  Object.assign(nav.style, { touchAction: 'none', userSelect: 'none', webkitUserSelect: 'none', webkitTouchCallout: 'none' });
  nav.addEventListener('contextmenu', (e) => e.preventDefault());

  // Put the badge where it was left, as a share of the screen so it works on any size.
  const place = (fx, fy) => {
    const r = nav.getBoundingClientRect();
    const x = Math.min(Math.max(fx * innerWidth, 0), innerWidth - r.width);
    const y = Math.min(Math.max(fy * innerHeight, 0), innerHeight - r.height);
    Object.assign(nav.style, { left: `${x}px`, top: `${y}px`, right: 'auto', bottom: 'auto' });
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
})();
