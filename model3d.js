/* A-02 3D model: walls, slabs, floors and stairs extruded from window.PLAN,
 * props from window.PROPS, plus camera views, section cuts and floating labels. */
(function () {
  'use strict';
  const P = window.PLAN;
  const PR = window.PROPS;
  const THREE = window.THREE;
  const viewer = document.getElementById('viewer');
  const fallback = document.getElementById('fallback3d');
  const tagsEl = document.getElementById('tags3d');
  if (!viewer || !P) return;
  if (!THREE || !PR || !THREE.OrbitControls) {
    if (fallback) fallback.textContent = '3D library load nahi ho payi. Internet check karke page reload karein.';
    return;
  }
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true });
  } catch (err) {
    if (fallback) fallback.textContent = '3D dekhne ke liye browser me WebGL on hona chahiye. 2D drawings neeche hain.';
    return;
  }
  if (fallback) fallback.hidden = true;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  viewer.insertBefore(renderer.domElement, tagsEl);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.5, 700);
  const controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.maxPolarAngle = Math.PI * 0.495;
  controls.minDistance = 6;
  controls.maxDistance = 240;

  // ---------- sky follows the page theme
  function applySky() {
    const c = getComputedStyle(document.documentElement).getPropertyValue('--sky').trim() || '#dfe8ee';
    scene.background = new THREE.Color(c);
    scene.fog = new THREE.Fog(c, 170, 460);
  }
  applySky();
  try { window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applySky); } catch (e) { /* older browsers */ }
  new MutationObserver(applySky).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  // ---------- lights
  scene.add(new THREE.HemisphereLight('#e6eef5', '#8a7f6a', 0.82));
  scene.add(new THREE.AmbientLight('#ffffff', 0.12));
  const sun = new THREE.DirectionalLight('#fff1dc', 0.8);
  sun.position.set(52, 75, 78);
  sun.target.position.set(10, 0, 22.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 10, far: 220 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);

  const M = PR.M;
  // arch = the building, frame = pillars / footings / beams ("Dhancha"), shared = stair + road (both modes)
  const arch = new THREE.Group();
  const frameG = new THREE.Group();
  const shared = new THREE.Group();
  frameG.visible = false;
  scene.add(arch, frameG, shared);
  let into = arch;
  const add = (m) => { m.castShadow = true; m.receiveShadow = true; into.add(m); return m; };
  const boxAt = (x0, x1, h0, h1, z0, z1, mat) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, h1 - h0, z1 - z0), mat);
    m.position.set((x0 + x1) / 2, (h0 + h1) / 2, (z0 + z1) / 2);
    return add(m);
  };

  // ---------- textures for floors (grid pattern gives scale)
  function gridTex(base, line, cells) {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d');
    x.fillStyle = base; x.fillRect(0, 0, 128, 128);
    x.strokeStyle = line; x.lineWidth = 2;
    for (let i = 0; i <= cells; i++) {
      const p = (128 * i) / cells;
      x.beginPath(); x.moveTo(p, 0); x.lineTo(p, 128); x.stroke();
      x.beginPath(); x.moveTo(0, p); x.lineTo(128, p); x.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  }
  const FLOOR = {
    tile: { base: '#ddd6c9', line: '#c2b9a8', cell: 2 },
    paver: { base: '#b9b1a3', line: '#9b9283', cell: 1 },
    ips: { base: '#a6a29a', line: '#97938b', cell: 4 },
    wet: { base: '#d3dde1', line: '#b5c3c9', cell: 1 },
  };
  P.floors.forEach((f) => {
    const spec = FLOOR[f.kind];
    const tex = gridTex(spec.base, spec.line, 1);
    tex.repeat.set((f.x1 - f.x0) / spec.cell, (f.y1 - f.y0) / spec.cell);
    const top = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 });
    const side = M('#9d978c');
    const m = new THREE.Mesh(new THREE.BoxGeometry(f.x1 - f.x0, f.top, f.y1 - f.y0), [side, side, top, side, side, side]);
    m.position.set((f.x0 + f.x1) / 2, f.top / 2, (f.y0 + f.y1) / 2);
    add(m);
  });

  // ---------- walls with openings
  function wallMat(w) {
    const c = w.id[0];
    if (c === 'k' || c === 'q') return M('#e3c98e');
    if (c === 'b') return M('#cfc6b6');
    if (c === 'i') return M('#f3f0ea');
    if (c === 't') return M('#e7e2d6');
    return M('#ece6da');
  }
  const glass = M('#8fbcd4', { opacity: 0.42, rough: 0.1, metal: 0.2 });
  const frame = M('#6e4a2c', { rough: 0.6 });
  function addWall(w) {
    const mat = wallMat(w);
    const horiz = w.a[1] === w.b[1];
    const c = horiz ? w.a[1] : w.a[0];
    const lo = horiz ? Math.min(w.a[0], w.b[0]) : Math.min(w.a[1], w.b[1]);
    const hi = horiz ? Math.max(w.a[0], w.b[0]) : Math.max(w.a[1], w.b[1]);
    const piece = (s, e, h0, h1, m, thick) => {
      if (e - s < 0.01 || h1 - h0 < 0.01) return;
      const t = thick || w.t;
      if (horiz) boxAt(s, e, h0, h1, c - t / 2, c + t / 2, m || mat);
      else boxAt(c - t / 2, c + t / 2, h0, h1, s, e, m || mat);
    };
    let cur = lo;
    [...w.ops].sort((a, b) => a.s - b.s).forEach((o) => {
      piece(cur, o.s, w.base, w.top);
      piece(o.s, o.e, w.base, Math.max(w.base, o.sill));
      piece(o.s, o.e, Math.min(w.top, o.head), w.top);
      if (o.type === 'window' || o.type === 'vent') {
        piece(o.s, o.e, o.sill, o.head, glass, 0.06);
        piece(o.s - 0.1, o.e + 0.1, o.sill - 0.12, o.sill, M('#b9b2a4'), w.t + 0.25);
      } else if (o.type === 'door') {
        piece(o.s, o.s + 0.22, o.sill, o.head, frame, w.t + 0.04);
        piece(o.e - 0.22, o.e, o.sill, o.head, frame, w.t + 0.04);
      } else if (o.type === 'shutter') {
        piece(o.s, o.e, 8.4, o.head, M('#8e959b', { metal: 0.6, rough: 0.45 }), 0.08);
        piece(o.s - 0.2, o.e + 0.2, o.head, o.head + 0.75, M('#6f767c', { metal: 0.5 }), w.t + 0.5);
      }
      cur = o.e;
    });
    piece(cur, hi, w.base, w.top);
  }
  P.walls.forEach(addWall);

  // main door: two leaves opened inward
  (P.doorLeaves || [[8.27, 8.42, 22.62, 24.62], [12.08, 12.23, 22.62, 24.62]])
    .forEach(([x0, x1, z0, z1]) => boxAt(x0, x1, P.LV.house, P.LV.house + 7, z0, z1, M('#7a4a26', { rough: 0.5 })));

  // ---------- slabs (rectangles minus holes)
  function rectMinus(s) {
    const xs = [s.x0, s.x1]; const ys = [s.y0, s.y1];
    s.holes.forEach((h) => { xs.push(h[0], h[2]); ys.push(h[1], h[3]); });
    const ux = [...new Set(xs)].sort((a, b) => a - b);
    const uy = [...new Set(ys)].sort((a, b) => a - b);
    const out = [];
    for (let j = 0; j < uy.length - 1; j++) {
      let run = null;
      for (let i = 0; i < ux.length - 1; i++) {
        const cx = (ux[i] + ux[i + 1]) / 2; const cy = (uy[j] + uy[j + 1]) / 2;
        const inHole = s.holes.some((h) => cx > h[0] && cx < h[2] && cy > h[1] && cy < h[3]);
        if (!inHole && run) run[1] = ux[i + 1];
        else if (!inHole) run = [ux[i], ux[i + 1]];
        else if (run) { out.push([run[0], uy[j], run[1], uy[j + 1]]); run = null; }
      }
      if (run) out.push([run[0], uy[j], run[1], uy[j + 1]]);
    }
    return out;
  }
  P.slabs.forEach((s) => {
    const mat = s.kind === 'shed' ? M('#cfe3ea', { opacity: 0.45, rough: 0.2 }) : s.kind === 'loft' ? M('#b8b2a6') : M('#cbc5ba');
    rectMinus(s).forEach(([x0, y0, x1, y1]) => boxAt(x0, x1, s.top - s.t, s.top, y0, y1, mat));
  });
  (P.skylights ? P.skylights.map((s) => s.r) : [P.skylight]).forEach((sk) => {
    boxAt(sk[0], sk[2], P.LV.houseRoof, P.LV.houseRoof + 0.9, sk[1], sk[3], glass);
    boxAt(sk[0] - 0.15, sk[2] + 0.15, P.LV.houseRoof, P.LV.houseRoof + 0.25, sk[1] - 0.15, sk[1], M('#9aa0a6', { metal: 0.5 }));
  });

  // ---------- staircase (Kota stone)
  into = shared;
  (function stairs() {
    const s = P.stair;
    const stone = M('#b9b0a0', { rough: 0.7 });
    if (P.stairParts) {
      // Generic stair (any direction): solid flights with a store under the upper flight
      const sp = P.stairParts(s);
      // s.open: landing + upper flight on a waist slab, so the space underneath stays usable
      const base = (top, deep) => (s.open ? Math.max(s.floor, top - deep) : s.floor);
      sp.A.forEach((r) => boxAt(r.x0, r.x1, s.floor, r.top, r.y0, r.y1, stone));
      boxAt(sp.landing.x0, sp.landing.x1, base(sp.landing.top, s.landDeep || 0.45), sp.landing.top, sp.landing.y0, sp.landing.y1, stone);
      sp.B.forEach((r) => boxAt(r.x0, r.x1, base(r.top, s.flightDeep || 0.9), r.top, r.y0, r.y1, stone));
      // handrails: sloped bar along each segment + posts about every 3'
      const railMat = M('#3b3f44', { metal: 0.6, rough: 0.4 });
      (P.stairRails || []).forEach(({ x, pts }) => {
        for (let i = 0; i < pts.length - 1; i++) {
          const [y0, h0] = pts[i]; const [y1, h1] = pts[i + 1];
          const len = Math.hypot(y1 - y0, h1 - h0);
          const bar = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, len), railMat);
          bar.position.set(x, (h0 + h1) / 2, (y0 + y1) / 2);
          bar.rotation.x = -Math.atan2(h1 - h0, y1 - y0);
          add(bar);
          const nPost = Math.max(1, Math.round(len / 3));
          for (let k = i ? 1 : 0; k <= nPost; k++) {
            const y = y0 + ((y1 - y0) * k) / nPost; const h = h0 + ((h1 - h0) * k) / nPost;
            boxAt(x - 0.04, x + 0.04, h - 3, h, y - 0.04, y + 0.04, railMat);
          }
        }
      });
      into = arch;
      return;
    }
    for (let i = 0; i < s.treads; i++) {
      const top = s.floor + (i + 1) * s.riser;
      boxAt(s.laneA[0], s.laneA[1], s.floor, top, s.y0 + i * s.tread, s.y0 + (i + 1) * s.tread, stone);
    }
    const hLand = s.floor + (s.treads + 1) * s.riser;
    boxAt(s.x0, s.x1, hLand - 0.42, hLand, s.landingY, s.y1, stone);
    for (let j = 0; j < s.treads; j++) {
      const top = hLand + (j + 1) * s.riser;
      boxAt(s.laneB[0], s.laneB[1], top - 0.5, top, s.landingY - (j + 1) * s.tread, s.landingY - j * s.tread, stone);
    }
    const run = s.landingY - s.y0;
    const rise = P.LV.houseRoof - hLand;
    const waist = new THREE.Mesh(new THREE.BoxGeometry(s.laneB[1] - s.laneB[0], 0.4, Math.hypot(run, rise)), stone);
    waist.position.set((s.laneB[0] + s.laneB[1]) / 2, (hLand + P.LV.houseRoof) / 2 - 0.75, (s.y0 + s.landingY) / 2);
    waist.rotation.x = Math.atan2(rise, run);
    add(waist);
    const rail = M('#3b3f44', { metal: 0.6, rough: 0.4 });
    [[16.2, s.floor, hLand], [16.05, P.LV.houseRoof, hLand]].forEach(([x, hA, hB]) => {
      const r = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, Math.hypot(run, hB - hA)), rail);
      r.position.set(x, (hA + hB) / 2 + 3, (s.y0 + s.landingY) / 2);
      r.rotation.x = Math.atan2(hA - hB, run);
      add(r);
      for (let k = 0; k <= 4; k++) {
        const z = s.y0 + (run * k) / 4;
        const h = hA + ((hB - hA) * k) / 4;
        boxAt(x - 0.04, x + 0.04, h, h + 3, z - 0.04, z + 0.04, rail);
      }
    });
  })();

  // ---------- items, solar, tank, context
  // An item stands on the highest floor under its centre (bore sits on the platform).
  function levelAt(it) {
    const cx = it.x + it.w / 2;
    const cy = it.y + it.d / 2;
    const tops = P.floors.filter((f) => cx >= f.x0 && cx <= f.x1 && cy >= f.y0 && cy <= f.y1).map((f) => f.top);
    return (tops.length ? Math.max(...tops) : P.LV.open) + (it.t === 'bore' ? 0.45 : 0);
  }
  P.items.forEach((it) => {
    // rotated items are built upright (w/d swapped for 90°) and turned about the vertical axis
    const turn = it.rot && it.rot % 180 !== 0;
    const g = PR.build(turn ? { ...it, w: it.d, d: it.w } : it);
    if (g && it.rot) g.rotation.y = -(it.rot * Math.PI) / 180;
    if (!g) return;
    g.position.x += it.x + it.w / 2;
    g.position.z += it.y + it.d / 2;
    g.position.y += levelAt(it);
    g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    arch.add(g);
  });
  arch.add(PR.loftSacks(P.sacks));
  P.solar.forEach((s) => arch.add(PR.solarTable(s)));
  arch.add(PR.tank(P.tank));
  const board = PR.signboard(P.sign);
  if (P.sign && P.sign.z) board.position.z = P.sign.z;
  arch.add(board);
  (P.people || [[9.3, 37.4, '#2f7a4f'], [13.6, 43.2, '#c0612b'], [4.6, 29.9, '#b0306a']]).forEach(([x, z, c]) => {
    const p = PR.person(c); p.position.set(x, levelAt({ x, y: z, w: 0, d: 0 }), z); arch.add(p);
  });
  const treeObj = PR.tree(-14, 46.5);
  scene.add(treeObj);

  const groundMat = new THREE.MeshStandardMaterial({ color: '#a9ae8f', roughness: 1 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), groundMat);
  ground.rotation.x = -Math.PI / 2; ground.position.set(10, -0.02, 22.5); ground.receiveShadow = true; scene.add(ground);
  into = shared;
  boxAt(-80, 100, -0.02, 0.25, 45, 48, M('#aaa59b'));
  boxAt(-80, 100, -0.02, 0.04, 48, 68, M('#46494e', { rough: 0.95 }));
  for (let x = -76; x < 100; x += 8) boxAt(x, x + 4, 0.04, 0.06, 57.8, 58.2, M('#e8e4d8'));
  boxAt(-0.08, 20.08, 0, 0.06, -0.08, 0, M('#7d7768'));
  into = arch;

  // ---------- "Dhancha" mode: PCC, footings, pillars, plinth / lintel / roof beams, ghost slabs, machine beds
  const frameTags = [];
  (function frame() {
    const S = P.struct;
    if (!S) return;
    into = frameG;
    const FM = {
      pcc: M('#d3ccbb'), ftg: M('#8e959b'), col: M('#c8623e', { rough: 0.6 }), pb: M('#4f78a3'), rb: M('#2f5f93'), lb: M('#86a7c6'), bed: M('#7d8a6a'),
      slab: new THREE.MeshStandardMaterial({ color: '#c9d3dc', transparent: true, opacity: 0.24, depthWrite: false }),
    };
    S.columns.forEach((c) => {
      const f = S.ftgTypes[c.ftg];
      const x0 = c.fx - f.s / 2; const z0 = c.fy - f.s / 2;
      boxAt(Math.max(0, x0 - S.PCC), Math.min(20, x0 + f.s + S.PCC), S.FTG_BOTTOM - S.PCC, S.FTG_BOTTOM, Math.max(0, z0 - S.PCC), Math.min(45, z0 + f.s + S.PCC), FM.pcc);
      boxAt(x0, x0 + f.s, S.FTG_BOTTOM, c.fTop, z0, z0 + f.s, FM.ftg);
      boxAt(c.x0, c.x1, c.fTop, c.top, c.y0, c.y1, FM.col);
      frameTags.push({ text: c.id, x: c.x, y: c.y, h: c.top + 0.7 });
    });
    S.beams.forEach((bm) => {
      const t = S.beamTypes[bm.type];
      const mat = bm.type === 'PB' ? FM.pb : bm.type === 'LB' ? FM.lb : FM.rb;
      if (bm.y0 === bm.y1) boxAt(bm.x0, bm.x1, bm.top - t.d, bm.top, bm.y0 - t.b / 2, bm.y0 + t.b / 2, mat);
      else boxAt(bm.x0 - t.b / 2, bm.x0 + t.b / 2, bm.top - t.d, bm.top, bm.y0, bm.y1, mat);
    });
    P.slabs.filter((s) => s.kind === 'roof' || s.kind === 'loft').forEach((s) => rectMinus(s).forEach(([x0, y0, x1, y1]) => {
      boxAt(x0, x1, s.top - s.t, s.top, y0, y1, FM.slab).castShadow = false;
    }));
    S.machineBeds.forEach((m) => boxAt(m.x, m.x + m.w, P.LV.open - 1.5, P.LV.open, m.y, m.y + m.d, FM.bed));
    const c2 = S.columns.find((c) => c.id === 'C2'); const f2 = S.ftgTypes[c2.ftg];
    frameTags.push({ text: `Footing ${c2.ftg} ${P.fmt(f2.s)} × ${P.fmt(f2.s)} (C2)`, x: c2.fx, y: c2.fy, h: -3.4 }, ...(P.frameTags || []));
    into = arch;
  })();

  // ---------- floating labels
  const tagNodes = [...P.tags.map((t) => ({ ...t, mode: 'arch' })), ...frameTags.map((t) => ({ ...t, mode: 'frame' }))].map((t) => {
    const el = document.createElement('div');
    el.className = 'tag3d'; el.textContent = t.text;
    tagsEl.appendChild(el);
    return { t, el, v: new THREE.Vector3(t.x, t.h, t.y) };
  });
  let mode = 'arch';
  let showTags = true;
  let clipH = Infinity;
  // Labels for things under a roof only show once the roof is cut away
  const INSIDE = new Set(['Kamra 1', 'Kamra 2', 'Kitchen', 'Seedhi', 'Bathroom', 'Latrine', 'Aata chakki', 'Oil expeller']);
  const tmp = new THREE.Vector3();
  const TAG_STEM = 8; // px, the little line under each label
  const TAG_PAD = 3;
  const overlaps = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
  // eye-level views from inside a room: hide labels of things behind a wall (glass does not hide)
  const ray = new THREE.Raycaster();
  const toTag = new THREE.Vector3();
  let occlude = false;
  let occTick = 0;
  function behindWall(v) {
    toTag.copy(v).sub(camera.position);
    const dist = toTag.length();
    ray.set(camera.position, toTag.normalize());
    ray.far = Math.max(0, dist - 1.2);
    return ray.intersectObject(arch, true).some((hit) => hit.point.y <= clipH && !(hit.object.material && hit.object.material.transparent));
  }
  function updateTags(w, h) {
    const shown = [];
    const recheck = occlude && mode === 'arch' && occTick++ % 6 === 0;
    tagNodes.forEach((node) => {
      const { t, el, v } = node;
      if (!occlude) node.occ = false;
      else if (recheck) node.occ = behindWall(v);
      tmp.copy(v).project(camera);
      const covered = !Number.isFinite(clipH) && (t.inside || INSIDE.has(t.text));
      let hidden = !showTags || node.occ || t.mode !== mode || (mode === 'arch' && covered) || tmp.z > 1 || t.h > clipH + 0.4 || Math.abs(tmp.x) > 1.05 || Math.abs(tmp.y) > 1.05;
      if (!hidden) {
        if (!el.hidden && el.offsetWidth) node.size = [el.offsetWidth, el.offsetHeight];
        const [bw, bh] = node.size || [t.text.length * 8 + 14, 22];
        const x = Math.min(w - bw / 2 - 4, Math.max(bw / 2 + 4, ((tmp.x + 1) / 2) * w)); // keep the label inside the viewer
        const y = ((1 - tmp.y) / 2) * h;
        const box = [x - bw / 2 - TAG_PAD, y - bh - TAG_STEM - TAG_PAD, x + bw / 2 + TAG_PAD, y + TAG_PAD];
        if (shown.some((b) => overlaps(b, box))) hidden = true;
        else { shown.push(box); el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`; }
      }
      el.hidden = hidden;
    });
  }
  tagsEl.querySelectorAll('.tag3d').forEach((el) => { el.style.left = '0'; el.style.top = '0'; });

  // ---------- views, cuts, toggles
  const VIEWS = {
    iso: { pos: [-30, 42, 76], tgt: [10, 5, 24] },
    front: { pos: [10, 11, 90], tgt: [10, 9, 30] },
    kar: P.karView || { pos: [11.5, 31, 57], tgt: [12, 0, 36], cut: 'roof' },
    kit: P.kitView || { pos: [12, 9.2, 16], tgt: [12, 2.5, 32], cut: 'roof' },
    stair: P.stairView || { pos: [14, 17, 27], tgt: [3.6, 5.5, 16.8], cut: 'roof' },
    top: { pos: [10, 108, 22.6], tgt: [10, 0, 22.5] },
    frame: { pos: [-30, 21, 72], tgt: [10, 3, 21] },
  };
  const CUTS = { none: Infinity, roof: 9.4, plan: 5.2 };
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let tween = null;
  function setPressed(ids, on) { ids.forEach((id) => { const b = document.getElementById(id); if (b) b.setAttribute('aria-pressed', String(id === on)); }); }
  function setCut(name) {
    clipH = CUTS[name];
    renderer.clippingPlanes = Number.isFinite(clipH) ? [new THREE.Plane(new THREE.Vector3(0, -1, 0), clipH)] : [];
    treeObj.visible = !Number.isFinite(clipH) && mode === 'arch';
    setPressed(['c-none', 'c-roof', 'c-plan'], `c-${name}`);
  }
  function goView(name, instant) {
    const v = VIEWS[name];
    setPressed(['v-iso', 'v-front', 'v-kar', 'v-top', 'v-kit', 'v-stair', 'v-frame'], `v-${name}`);
    if (v.cut) setCut(v.cut);
    occlude = name === 'kit';
    const aspect = viewer.clientWidth / Math.max(1, viewer.clientHeight);
    const k = ['iso', 'front', 'frame', 'stair'].includes(name) ? Math.min(1.8, Math.max(1, 1.25 / aspect)) : 1;
    const tgt = new THREE.Vector3(...v.tgt);
    const to = { pos: new THREE.Vector3(...v.pos).sub(tgt).multiplyScalar(k).add(tgt), tgt };
    if (instant || reduce) { camera.position.copy(to.pos); controls.target.copy(to.tgt); controls.update(); return; }
    tween = { t0: performance.now(), from: { pos: camera.position.clone(), tgt: controls.target.clone() }, to };
  }
  const on = (id, fn) => { const b = document.getElementById(id); if (b) b.addEventListener('click', fn); };
  on('v-iso', () => goView('iso')); on('v-front', () => goView('front'));
  on('v-kar', () => goView('kar')); on('v-top', () => goView('top')); on('v-kit', () => goView('kit'));
  on('v-stair', () => goView('stair'));
  // Dhancha mode: hide the building, see-through ground so the footings below it show
  function setMode(m) {
    mode = m;
    const fr = m === 'frame';
    arch.visible = !fr; frameG.visible = fr;
    groundMat.transparent = fr; groundMat.opacity = fr ? 0.3 : 1; groundMat.depthWrite = !fr; groundMat.needsUpdate = true;
    treeObj.visible = !fr && !Number.isFinite(clipH);
    setPressed(['m-arch', 'm-frame'], `m-${m}`);
  }
  on('m-arch', () => { setMode('arch'); goView('iso'); });
  on('m-frame', () => { setMode('frame'); setCut('none'); goView('frame'); });
  on('v-frame', () => { setMode('frame'); setCut('none'); goView('frame'); });
  on('c-none', () => setCut('none')); on('c-roof', () => setCut('roof')); on('c-plan', () => setCut('plan'));
  on('t-tags', (e) => { showTags = !showTags; e.currentTarget.setAttribute('aria-pressed', String(showTags)); });
  on('t-spin', (e) => { controls.autoRotate = !controls.autoRotate; controls.autoRotateSpeed = 0.8; e.currentTarget.setAttribute('aria-pressed', String(controls.autoRotate)); });
  controls.addEventListener('start', () => { tween = null; });

  // ---------- size + loop (only while on screen)
  let W = 1; let H = 1;
  function resize() {
    W = Math.max(1, viewer.clientWidth); H = Math.max(1, viewer.clientHeight);
    renderer.setSize(W, H, false);
    camera.aspect = W / H; camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(viewer);
  resize();
  let visible = true;
  if ('IntersectionObserver' in window) new IntersectionObserver((es) => { visible = es[0].isIntersecting; }).observe(viewer);

  goView('iso', true);
  function tick(now) {
    requestAnimationFrame(tick);
    if (!visible) return;
    if (tween) {
      const k = Math.min(1, (now - tween.t0) / 700);
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      camera.position.lerpVectors(tween.from.pos, tween.to.pos, e);
      controls.target.lerpVectors(tween.from.tgt, tween.to.tgt, e);
      if (k >= 1) tween = null;
    }
    controls.update();
    renderer.render(scene, camera);
    updateTags(W, H);
  }
  requestAnimationFrame(tick);
})();
