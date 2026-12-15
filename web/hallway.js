// netart.land: a white hallway of doors. Every visit builds a new one:
// a different size, a different number of doors in different places,
// and behind each door a different artist, picked at random.

import * as THREE from 'three';

const rand = (a, b) => a + Math.random() * (b - a);
const randInt = (a, b) => Math.floor(rand(a, b + 1));
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const shuffle = (list) => {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
};

const canvas = document.getElementById('hallway');
const label = document.getElementById('label');
const hint = document.getElementById('hint');
const fade = document.getElementById('fade');
const info = document.getElementById('info');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const touch = matchMedia('(pointer: coarse)').matches;
const canHover = matchMedia('(hover: hover)').matches;

// ---------- the info popup ----------

document.getElementById('info-button').addEventListener('click', () => info.showModal());
info.querySelector('.close').addEventListener('click', () => info.close());
info.addEventListener('click', (e) => { if (e.target === info) info.close(); });

// ---------- installing netart.land as an app ----------

// Chrome, Edge and Android offer an install prompt; show a button for it in the popup.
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
document.querySelector(`.install-steps [data-device="${device}"]`)?.classList.add('yours');

// ---------- where each door leads ----------

function destination(artist) {
  const alive = artist.works.filter((w) => !w.dead);
  const work = pick(alive.length ? alive : artist.works);
  const url = work.dead && work.archive ? work.archive : work.url;
  return new URL(url, location.href).href;
}

// ---------- recently joined ----------

function ago(date) {
  const days = Math.floor((Date.now() - Date.parse(`${date}T12:00:00`)) / 86400000);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 14) return `${days} days ago`;
  if (days < 60) return `${Math.round(days / 7)} weeks ago`;
  if (days < 730) return `${Math.round(days / 30)} months ago`;
  return `${Math.round(days / 365)} years ago`;
}

function showRecent(all) {
  const box = document.getElementById('recent');
  if (!all.length) return;
  const byId = new Map(all.map((a) => [a.id, a]));
  const link = (a) => {
    const el = document.createElement('a');
    el.href = `artist.html#${a.id}`;
    el.textContent = a.name;
    return el;
  };
  box.querySelector('.count').textContent = `${all.length} ${all.length === 1 ? 'artist' : 'artists'} in netart.land`;
  const latest = all.filter((a) => a.joined).sort((a, b) => b.joined.localeCompare(a.joined)).slice(0, 3);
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
}

// ---------- planning a hallway ----------

function planHallway(artists) {
  const width = rand(2.4, 4.4);
  const height = rand(2.9, 4.8);
  const count = randInt(Math.min(artists.length, 3), Math.min(artists.length, 12));
  const chosen = shuffle([...artists]).slice(0, count);
  const doorSize = () => ({ w: rand(0.85, 1.15), h: rand(2.05, Math.min(2.55, height - 0.35)), style: randInt(0, 3) });

  // Sometimes a door waits at the far end.
  const endArtist = chosen.length && Math.random() < 0.4 ? chosen.pop() : null;

  const doors = [];
  let z = -rand(2.2, 5);
  for (const artist of chosen) {
    doors.push({ artist, side: Math.random() < 0.5 ? -1 : 1, z, ...doorSize() });
    z -= rand(1.5, 5.5);
  }
  const length = -z + rand(1.5, 5);
  if (endArtist) {
    const size = doorSize();
    const room = Math.max(0, width / 2 - size.w / 2 - 0.25);
    doors.push({ artist: endArtist, side: 0, z: -length, x: rand(-room, room) * (Math.random() < 0.5 ? 0 : 1), ...size });
  }
  return { width, height, length, doors };
}

// ---------- building it ----------

function nameTexture(text) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#fcfcfc';
  g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = '#cfcfcf';
  g.lineWidth = 4;
  g.strokeRect(2, 2, c.width - 4, c.height - 4);
  let size = 54;
  do {
    g.font = `${size}px ui-monospace, Menlo, Consolas, monospace`;
    size -= 2;
  } while (g.measureText(text).width > c.width - 60 && size > 18);
  g.fillStyle = '#4a4a4a';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, c.width / 2, c.height / 2 + 2);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function buildScene(plan) {
  const { width: W, height: H, length: L } = plan;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xffffff);
  scene.fog = new THREE.Fog(0xffffff, 5, Math.max(22, L * 0.9 + 6));

  const mat = {
    wall: new THREE.MeshLambertMaterial({ color: 0xf5f5f5 }),
    floor: new THREE.MeshLambertMaterial({ color: 0xe8e8e8 }),
    ceiling: new THREE.MeshLambertMaterial({ color: 0xf2f2f2 }),
    frame: new THREE.MeshLambertMaterial({ color: 0xffffff }),
    door: new THREE.MeshLambertMaterial({ color: 0xfafafa }),
    handle: new THREE.MeshStandardMaterial({ color: 0xc4c4c4, metalness: 0.7, roughness: 0.3 }),
    light: new THREE.MeshBasicMaterial({ color: 0xffffff }),
    glow: new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }),
    line: new THREE.LineBasicMaterial({ color: 0xd4d4d4 }),
  };

  const add = (geo, material, x, y, z, ry = 0, rx = 0) => {
    const m = new THREE.Mesh(geo, material);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, 0);
    scene.add(m);
    return m;
  };
  const lines = (points, parent = scene) => {
    const geo = new THREE.BufferGeometry().setFromPoints(points.map((p) => new THREE.Vector3(...p)));
    const l = new THREE.LineSegments(geo, mat.line);
    parent.add(l);
    return l;
  };

  // The room: floor, ceiling, two long walls, the far wall and the wall behind you.
  add(new THREE.PlaneGeometry(W, L), mat.floor, 0, 0, -L / 2, 0, -Math.PI / 2);
  add(new THREE.PlaneGeometry(W, L), mat.ceiling, 0, H, -L / 2, 0, Math.PI / 2);
  add(new THREE.PlaneGeometry(L, H), mat.wall, -W / 2, H / 2, -L / 2, Math.PI / 2);
  add(new THREE.PlaneGeometry(L, H), mat.wall, W / 2, H / 2, -L / 2, -Math.PI / 2);
  add(new THREE.PlaneGeometry(W, H), mat.wall, 0, H / 2, -L);
  add(new THREE.PlaneGeometry(W, H), mat.wall, 0, H / 2, 0, Math.PI);

  // Fine grey lines along the corners and skirting, like an architect's drawing.
  const x = W / 2;
  const skirt = 0.09;
  lines([
    [-x, 0, 0], [-x, 0, -L], [x, 0, 0], [x, 0, -L],
    [-x, H, 0], [-x, H, -L], [x, H, 0], [x, H, -L],
    [-x, skirt, 0], [-x, skirt, -L], [x, skirt, 0], [x, skirt, -L],
    [-x, 0, -L], [-x, H, -L], [x, 0, -L], [x, H, -L],
    [-x, skirt, -L], [x, skirt, -L],
    [-x, 0, 0], [-x, H, 0], [x, 0, 0], [x, H, 0],
  ]);

  // Ceiling lights: bright panels with soft light under them.
  scene.add(new THREE.HemisphereLight(0xffffff, 0xe6e6e6, 2.3));
  scene.add(new THREE.AmbientLight(0xffffff, 0.7));
  const spacing = rand(3, 5.5);
  let lightsAdded = 0;
  for (let z = -spacing / 2; z > -L; z -= spacing) {
    add(new THREE.PlaneGeometry(rand(0.4, 0.7), rand(0.9, 1.6)), mat.light, 0, H - 0.004, z, 0, Math.PI / 2);
    if (lightsAdded++ < 8) {
      const p = new THREE.PointLight(0xffffff, 3.2, 9, 1.2);
      p.position.set(0, H - 0.35, z);
      scene.add(p);
    }
  }

  // The doors.
  const doors = plan.doors.map((d) => {
    const group = new THREE.Group();
    if (d.side === -1) { group.position.set(-x, 0, d.z); group.rotation.y = Math.PI / 2; }
    if (d.side === 1) { group.position.set(x, 0, d.z); group.rotation.y = -Math.PI / 2; }
    if (d.side === 0) { group.position.set(d.x || 0, 0, -L); }
    scene.add(group);

    // What you see when the door opens: pure white light.
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(d.w, d.h), mat.glow);
    glow.position.set(0, d.h / 2, 0.004);
    group.add(glow);

    // The frame.
    const t = 0.07;
    const jamb = new THREE.BoxGeometry(t, d.h + t, 0.03);
    for (const sx of [-1, 1]) {
      const j = new THREE.Mesh(jamb, mat.frame);
      j.position.set(sx * (d.w / 2 + t / 2), (d.h + t) / 2, 0.015);
      group.add(j);
      const e = new THREE.LineSegments(new THREE.EdgesGeometry(jamb), mat.line);
      e.position.copy(j.position);
      group.add(e);
    }
    const headGeo = new THREE.BoxGeometry(d.w + t * 2, t, 0.03);
    const head = new THREE.Mesh(headGeo, mat.frame);
    head.position.set(0, d.h + t / 2, 0.015);
    group.add(head);
    const headEdge = new THREE.LineSegments(new THREE.EdgesGeometry(headGeo), mat.line);
    headEdge.position.copy(head.position);
    group.add(headEdge);

    // The door itself hangs from a hinge on its left edge.
    const hinge = new THREE.Group();
    hinge.position.set(-d.w / 2, 0, 0.012);
    group.add(hinge);
    const slabGeo = new THREE.BoxGeometry(d.w - 0.01, d.h - 0.01, 0.045);
    const slab = new THREE.Mesh(slabGeo, mat.door.clone());
    slab.position.set(d.w / 2, d.h / 2, 0.0225);
    hinge.add(slab);
    const slabEdge = new THREE.LineSegments(new THREE.EdgesGeometry(slabGeo), mat.line);
    slabEdge.position.copy(slab.position);
    hinge.add(slabEdge);

    // Each door gets its own face: flat, or with two, three or four panels.
    const face = 0.046;
    const inset = 0.11;
    const rect = (x0, y0, x1, y1) => [
      [x0, y0, face], [x1, y0, face], [x1, y0, face], [x1, y1, face],
      [x1, y1, face], [x0, y1, face], [x0, y1, face], [x0, y0, face],
    ];
    if (d.style === 1) {
      const pts = [...rect(inset, inset, d.w - inset, d.h * 0.48), ...rect(inset, d.h * 0.52, d.w - inset, d.h - inset)];
      lines(pts, hinge);
    } else if (d.style === 2) {
      const a = d.h * 0.33, b = d.h * 0.66;
      lines([...rect(inset, inset, d.w - inset, a - 0.03), ...rect(inset, a + 0.03, d.w - inset, b - 0.03), ...rect(inset, b + 0.03, d.w - inset, d.h - inset)], hinge);
    } else if (d.style === 3) {
      const mx = d.w / 2, my = d.h * 0.45;
      lines([
        ...rect(inset, inset, mx - 0.03, my - 0.03), ...rect(mx + 0.03, inset, d.w - inset, my - 0.03),
        ...rect(inset, my + 0.03, mx - 0.03, d.h - inset), ...rect(mx + 0.03, my + 0.03, d.w - inset, d.h - inset),
      ], hinge);
    }

    // A handle: a round knob or a lever.
    if (Math.random() < 0.5) {
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.035, 16, 12), mat.handle);
      knob.position.set(d.w - 0.09, 1.0, 0.085);
      hinge.add(knob);
    } else {
      const lever = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.022, 0.022), mat.handle);
      lever.position.set(d.w - 0.13, 1.0, 0.085);
      hinge.add(lever);
    }
    const rose = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.04, 16), mat.handle);
    rose.rotation.x = Math.PI / 2;
    rose.position.set(d.w - 0.09, 1.0, 0.06);
    hinge.add(rose);

    // A small name plate at eye level.
    const tex = nameTexture(d.artist.name);
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.09), new THREE.MeshLambertMaterial({ map: tex }));
    plate.position.set(d.w / 2, Math.min(1.58, d.h - 0.3), face + 0.002);
    hinge.add(plate);

    const door = { ...d, group, hinge, slab, url: destination(d.artist) };
    slab.userData.door = door;
    plate.userData.door = door;
    return door;
  });

  return { scene, doors };
}

// ---------- start ----------

const data = await fetch('data.json').then((r) => r.json()).catch(() => ({ artists: [] }));
const artists = data.artists.filter((a) => a.works && a.works.length);
const plan = planHallway(artists);
showRecent(data.artists);

// A plain list of this hallway's doors, for keyboards, screen readers and browsers without WebGL.
const list = document.querySelector('#doors-list ul');
list.innerHTML = '';
const { scene, doors } = (() => {
  try {
    return buildScene(plan);
  } catch {
    return { scene: null, doors: [] };
  }
})();
for (const d of plan.doors) {
  const li = document.createElement('li');
  const a = document.createElement('a');
  const door = doors.find((x) => x.artist === d.artist);
  a.href = door ? door.url : destination(d.artist);
  a.textContent = d.artist.name;
  li.append(a);
  list.append(li);
}

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
} catch {
  document.body.classList.add('no-webgl');
}

if (renderer && scene) {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const camera = new THREE.PerspectiveCamera(68, 1, 0.05, 200);
  camera.rotation.order = 'YXZ';
  const pos = new THREE.Vector3(0, 1.6, -0.6);
  let yaw = 0;
  let pitch = 0;
  let speed = 0;
  let turning = 0;
  const keys = new Set();

  const resize = () => {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w < h ? 82 : 68;
    camera.updateProjectionMatrix();
  };
  addEventListener('resize', resize);
  resize();

  hint.textContent = touch ? 'drag up to walk · drag sideways to look · tap a door' : 'scroll or ↑ ↓ to walk · drag to look · click a door';
  let moved = false;
  const noteMoved = () => { if (!moved) { moved = true; hint.classList.add('gone'); } };
  setTimeout(() => hint.classList.add('gone'), 9000);

  // Walking.
  addEventListener('keydown', (e) => {
    if (info.open || (e.target.closest && e.target.closest('a, button, dialog'))) return;
    keys.add(e.key.toLowerCase());
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(e.key.toLowerCase())) e.preventDefault();
  });
  addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  addEventListener('blur', () => keys.clear());
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    speed += Math.sign(e.deltaY) * Math.min(Math.abs(e.deltaY), 120) * 0.0009;
    noteMoved();
  }, { passive: false });

  // Looking, dragging and clicking.
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const pickables = doors.flatMap((d) => d.hinge.children.filter((c) => c.userData.door));
  let hovered = null;
  let drag = null;

  const doorAt = (clientX, clientY) => {
    pointer.set((clientX / innerWidth) * 2 - 1, -(clientY / innerHeight) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(pickables, false)[0];
    return hit && hit.distance < 14 ? hit.object.userData.door : null;
  };
  const hover = (door) => {
    if (door === hovered) return;
    if (hovered) hovered.slab.material.emissive.setHex(0x000000);
    hovered = door;
    if (door) door.slab.material.emissive.setHex(0x0b0b0b);
    canvas.style.cursor = door ? 'pointer' : drag ? 'grabbing' : 'grab';
    label.textContent = door ? `${door.artist.name} →` : '';
    label.classList.toggle('show', !!door);
  };

  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, type: e.pointerType };
  });
  canvas.addEventListener('pointermove', (e) => {
    if (drag && !entering) {
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      drag.x = e.clientX; drag.y = e.clientY;
      yaw += dx * (drag.type === 'touch' ? 0.005 : 0.004);
      if (drag.type === 'touch') {
        speed -= dy * 0.0016;
      } else {
        pitch = THREE.MathUtils.clamp(pitch + dy * 0.003, -0.6, 0.6);
      }
      if (Math.abs(e.clientX - drag.sx) + Math.abs(e.clientY - drag.sy) > 6) noteMoved();
      if (drag.type === 'touch') return;
    }
    if (!entering && e.pointerType === 'mouse' && canHover) hover(doorAt(e.clientX, e.clientY));
  });
  canvas.addEventListener('pointerup', (e) => {
    const still = drag && Math.abs(e.clientX - drag.sx) + Math.abs(e.clientY - drag.sy) < 8;
    drag = null;
    if (still && !entering) {
      const door = doorAt(e.clientX, e.clientY);
      if (door) enter(door);
    }
  });
  canvas.addEventListener('pointerleave', () => hover(null));

  // Opening a door: it swings toward you, white light pours out, and you step through.
  let entering = null;
  function enter(door) {
    entering = { door, t: 0 };
    label.textContent = door.artist.name;
    label.classList.add('show');
    canvas.style.cursor = 'default';
    const wp = new THREE.Vector3(0, door.h * 0.55, 0.9);
    door.group.localToWorld(wp);
    entering.from = pos.clone();
    entering.to = wp;
    entering.fromYaw = yaw;
    entering.fromPitch = pitch;
    const look = new THREE.Vector3(0, door.h * 0.55, 0);
    door.group.localToWorld(look);
    const dir = look.clone().sub(wp);
    entering.toYaw = Math.atan2(-dir.x, -dir.z);
    // Turn the shortest way round.
    while (entering.toYaw - yaw > Math.PI) entering.toYaw -= Math.PI * 2;
    while (entering.toYaw - yaw < -Math.PI) entering.toYaw += Math.PI * 2;
    if (reducedMotion) { location.href = door.url; return; }
    setTimeout(() => fade.classList.add('on'), 900);
    setTimeout(() => { location.href = door.url; }, 1500);
  }

  // Coming back with the back button gives you a new hallway.
  addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });

  const clock = new THREE.Timer();
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  const margin = 0.35;

  renderer.setAnimationLoop(() => {
    clock.update();
    const dt = Math.min(clock.getDelta(), 0.05);

    if (entering) {
      entering.t = Math.min(1, entering.t + dt / 1.4);
      const k = ease(entering.t);
      entering.door.hinge.rotation.y = -1.9 * ease(Math.min(1, entering.t * 1.6));
      pos.lerpVectors(entering.from, entering.to, k);
      yaw = entering.fromYaw + (entering.toYaw - entering.fromYaw) * Math.min(1, k * 1.5);
      pitch = entering.fromPitch * (1 - k);
    } else {
      const forwardKey = keys.has('arrowup') || keys.has('w');
      const backKey = keys.has('arrowdown') || keys.has('s');
      if (forwardKey) speed = Math.min(speed + dt * 0.25, 0.09);
      if (backKey) speed = Math.max(speed - dt * 0.25, -0.09);
      turning = (keys.has('arrowleft') || keys.has('a') ? 1 : 0) - (keys.has('arrowright') || keys.has('d') ? 1 : 0);
      if (turning) yaw += turning * dt * 1.6;
      if (forwardKey || backKey || turning) noteMoved();

      pos.x += -Math.sin(yaw) * speed;
      pos.z += -Math.cos(yaw) * speed;
      speed *= forwardKey || backKey ? 0.95 : 0.88;
      if (Math.abs(speed) < 0.0005) speed = 0;
      pos.x = THREE.MathUtils.clamp(pos.x, -plan.width / 2 + margin, plan.width / 2 - margin);
      pos.z = THREE.MathUtils.clamp(pos.z, -plan.length + margin + 0.2, -margin);
    }

    camera.position.copy(pos);
    // A gentle sway while walking.
    camera.position.y = 1.6 + Math.sin(pos.z * 2.2) * Math.min(Math.abs(speed) * 0.6, 0.012);
    camera.rotation.set(pitch, yaw, 0);
    renderer.render(scene, camera);
  });
}
