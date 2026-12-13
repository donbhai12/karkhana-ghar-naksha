/* 3D props: karkhana machines, furniture, fixtures, bikes, solar tables, tank.
 * Local axes: X = plan x (N->S), Y = height, Z = plan y (E->W). Units: feet. */
(function () {
  'use strict';
  if (!window.THREE || !window.PLAN) return;
  const THREE = window.THREE;
  const P = window.PLAN;

  // ---------- materials (cached)
  const cache = new Map();
  function M(color, opt) {
    const o = opt || {};
    const key = `${color}|${o.metal || 0}|${o.rough == null ? 0.8 : o.rough}|${o.opacity || 1}|${o.emissive || ''}`;
    if (cache.has(key)) return cache.get(key);
    const m = new THREE.MeshStandardMaterial({
      color, metalness: o.metal || 0, roughness: o.rough == null ? 0.8 : o.rough,
      transparent: (o.opacity || 1) < 1, opacity: o.opacity || 1, side: THREE.DoubleSide,
      emissive: o.emissive || '#000000',
    });
    cache.set(key, m);
    return m;
  }
  const COL = {
    steel: '#a9b0b6', dark: '#3a4550', black: '#1d1f22', green: '#2f6b52', blue: '#2e5e8c', yellow: '#e0b12a',
    wood: '#8a5a33', jute: '#c9a86a', white: '#f2f2ef', concrete: '#a7a39b', red: '#b3202a', oil: '#d99a1a',
  };

  function mesh(geo, mat, x, y, z) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x || 0, y || 0, z || 0);
    m.castShadow = true; m.receiveShadow = true;
    return m;
  }
  const box = (w, h, d, mat, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y + h / 2, z);
  const cyl = (rt, rb, h, mat, x, y, z, seg) => mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 24), mat, x, y + h / 2, z);
  // Lay a cylinder along x or z; optional (x, y, z) places its centre.
  function along(m, axis, x, y, z) {
    if (axis === 'x') m.rotation.z = Math.PI / 2;
    if (axis === 'z') m.rotation.x = Math.PI / 2;
    if (x !== undefined) m.position.set(x, y, z);
    return m;
  }

  // ---------- karkhana machines
  function chakki() {
    const g = new THREE.Group();
    g.add(box(3.6, 0.35, 3.6, M(COL.concrete), 0, 0, 0));
    g.add(box(1.7, 1.4, 1.7, M(COL.dark), -0.4, 0.35, -0.2));
    g.add(cyl(1.05, 1.05, 1.5, M(COL.blue, { metal: 0.2, rough: 0.5 }), -0.4, 1.75, -0.2, 32));
    g.add(cyl(1.08, 1.08, 0.12, M(COL.steel, { metal: 0.7, rough: 0.35 }), -0.4, 3.2, -0.2, 32));
    g.add(cyl(0.95, 0.25, 1.3, M(COL.steel, { metal: 0.6, rough: 0.4 }), -0.4, 3.32, -0.2, 28));
    g.add(cyl(0.88, 0.88, 0.05, M('#d7b56d'), -0.4, 4.52, -0.2, 28));
    const spout = box(0.35, 0.3, 1.0, M(COL.steel, { metal: 0.6 }), -0.4, 1.0, 0.95);
    spout.rotation.x = -0.35; g.add(spout);
    g.add(cyl(0.3, 0.3, 0.9, M(COL.white), -0.4, 0.35, 1.5, 16));
    g.add(along(cyl(0.5, 0.5, 1.6, M(COL.dark, { metal: 0.3 })), 'z', 1.2, 0.9, 0.2));
    g.add(box(0.7, 0.55, 1.2, M(COL.dark), 1.2, 0.35, 0.2));
    g.add(box(1.8, 1.25, 0.28, M(COL.yellow, { rough: 0.5 }), 0.4, 0.8, -1.45));
    return g;
  }
  function expeller() {
    const g = new THREE.Group();
    g.add(box(5.9, 0.3, 2.4, M(COL.concrete), 0, 0, 0));
    g.add(box(5.5, 0.55, 1.5, M(COL.green, { rough: 0.55 }), 0, 0.3, 0));
    const barrel = along(cyl(0.42, 0.42, 3.2, M(COL.steel, { metal: 0.7, rough: 0.35 }), 0, 0, 0, 24), 'x');
    barrel.position.set(-0.55, 1.75, 0); g.add(barrel);
    for (let i = 0; i < 7; i++) {
      const ring = mesh(new THREE.TorusGeometry(0.47, 0.05, 8, 24), M(COL.green), -2.0 + i * 0.48, 1.75, 0);
      ring.rotation.y = Math.PI / 2; g.add(ring);
    }
    g.add(box(1.0, 0.9, 0.9, M(COL.green), -0.55, 0.85, 0));
    const hop = cyl(0.8, 0.25, 0.95, M(COL.green, { rough: 0.5 }), -1.6, 2.15, 0, 4);
    hop.rotation.y = Math.PI / 4; g.add(hop);
    const seeds = box(0.95, 0.04, 0.95, M('#b98a2e'), -1.6, 3.05, 0);
    seeds.rotation.y = Math.PI / 4; g.add(seeds);
    g.add(box(1.25, 1.35, 1.5, M(COL.green, { rough: 0.5 }), 2.05, 0.85, 0));
    g.add(along(cyl(0.45, 0.45, 1.3, M(COL.dark, { metal: 0.3 })), 'z', 2.05, 2.65, 0));
    g.add(box(0.3, 1.1, 1.3, M(COL.yellow), 2.8, 0.9, 0));
    g.add(box(3.0, 0.22, 0.75, M(COL.steel, { metal: 0.6 }), -0.55, 0.85, 0.55));
    g.add(box(2.8, 0.02, 0.6, M(COL.oil, { rough: 0.2, metal: 0.1 }), -0.55, 1.07, 0.55));
    const chute = box(0.5, 0.15, 1.1, M(COL.steel, { metal: 0.6 }), 1.15, 1.2, 0.85);
    chute.rotation.x = 0.5; g.add(chute);
    return g;
  }
  function filterPress() {
    const g = new THREE.Group();
    [-0.9, 0.9].forEach((x) => g.add(box(0.12, 1.6, 1.4, M(COL.green), x, 0.6, 0)));
    g.add(box(2.0, 0.12, 0.12, M(COL.steel, { metal: 0.6 }), 0, 1.9, -0.55));
    g.add(box(2.0, 0.12, 0.12, M(COL.steel, { metal: 0.6 }), 0, 1.9, 0.55));
    for (let i = 0; i < 9; i++) g.add(box(0.1, 1.15, 1.15, M(COL.white, { rough: 0.6 }), -0.72 + i * 0.18, 0.75, 0));
    [-0.9, 0.9].forEach((x) => [-0.55, 0.55].forEach((z) => g.add(box(0.12, 0.6, 0.12, M(COL.dark), x, 0, z))));
    g.add(box(0.6, 0.5, 0.5, M(COL.blue), 0.6, 0, 0.75));
    return g;
  }
  function drum() {
    const g = new THREE.Group();
    g.add(cyl(0.92, 0.92, 2.9, M('#1f5fa8', { rough: 0.45 }), 0, 0, 0, 28));
    [0.9, 1.95].forEach((h) => g.add(cyl(0.95, 0.95, 0.08, M('#174c87'), 0, h, 0, 28)));
    g.add(cyl(0.18, 0.18, 0.08, M(COL.steel), 0.4, 2.9, 0.2));
    return g;
  }
  function sack(mat, x, y, z, rot) {
    const s = box(1.0, 0.75, 1.05, mat, x, y, z);
    s.rotation.y = rot || 0;
    return s;
  }
  function bori(w, d) {
    const g = new THREE.Group();
    g.add(box(w, 0.25, d, M(COL.wood), 0, 0, 0));
    const mat = M(COL.jute, { rough: 1 });
    let k = 0;
    for (let layer = 0; layer < 3; layer++) {
      for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
        if (layer === 2 && (i + j) % 2) continue;
        k += 1;
        g.add(sack(mat, -w / 2 + 0.6 + i * 1.08, 0.25 + layer * 0.75, -d / 2 + 0.7 + j * 1.2, (k % 3 - 1) * 0.08));
      }
    }
    return g;
  }
  function scale() {
    const g = new THREE.Group();
    g.add(box(2.0, 0.22, 2.0, M(COL.steel, { metal: 0.6, rough: 0.4 }), 0, 0, 0));
    g.add(box(0.12, 2.6, 0.12, M(COL.dark), -0.85, 0.2, -0.85));
    const disp = box(0.8, 0.45, 0.2, M(COL.dark), -0.85, 2.8, -0.85);
    disp.add(mesh(new THREE.PlaneGeometry(0.6, 0.22), M('#e04040', { emissive: '#7a0d0d' }), 0, 0, 0.11));
    g.add(disp);
    g.add(sack(M(COL.jute, { rough: 1 }), 0, 0.22, 0, 0.2));
    return g;
  }
  function counterK(w, d) {
    const g = new THREE.Group();
    g.add(box(w, 3.0, d, M(COL.wood, { rough: 0.6 }), 0, 0, 0));
    g.add(box(w + 0.1, 0.1, d + 0.1, M('#2b2b2b', { rough: 0.3 }), 0, 3.0, 0));
    g.add(box(0.9, 0.4, 0.6, M(COL.steel, { metal: 0.6 }), 0.9, 3.1, 0));
    return g;
  }

  // ---------- house furniture & fixtures
  function bed(it) {
    const g = new THREE.Group();
    g.add(box(it.w, 1.2, it.d, M(COL.wood, { rough: 0.6 }), 0, 0, 0));
    g.add(box(it.w - 0.2, 0.5, it.d - 0.2, M(COL.white), 0, 1.2, 0));
    if (it.head === 'E') {
      g.add(box(it.w, 3.0, 0.2, M(COL.wood, { rough: 0.6 }), 0, 0, -it.d / 2 + 0.1));
      [-1.2, 1.2].forEach((x) => g.add(box(1.8, 0.3, 1.1, M('#e8e1d2'), x, 1.7, -it.d / 2 + 0.85)));
      g.add(box(it.w - 0.1, 0.08, it.d - 2.6, M('#7a3b56'), 0, 1.7, 1.1));
      return g;
    }
    const hx = it.head === 'N' ? -it.w / 2 + 0.1 : it.w / 2 - 0.1;
    g.add(box(0.2, 3.0, it.d, M(COL.wood, { rough: 0.6 }), hx, 0, 0));
    const px = it.head === 'N' ? -it.w / 2 + 0.85 : it.w / 2 - 0.85;
    [-1.2, 1.2].forEach((z) => g.add(box(1.1, 0.3, 1.8, M('#e8e1d2'), px, 1.7, z)));
    const sx = it.head === 'N' ? 1.1 : -1.1;
    g.add(box(it.w - 2.6, 0.08, it.d - 0.1, M('#7a3b56'), sx, 1.7, 0));
    return g;
  }
  function wardrobe(it) {
    const g = new THREE.Group();
    const h = it.h || 6.5;
    g.add(box(it.w, h, it.d, M('#6f8293', { metal: 0.3, rough: 0.5 }), 0, 0, 0));
    g.add(box(it.w + 0.02, h - 0.2, 0.03, M('#5b6b79'), 0, 0.1, 0));
    return g;
  }
  function counter(it) {
    const g = new THREE.Group();
    g.add(box(it.w, 2.6, it.d, M('#e9e4da'), 0, 0, 0));
    g.add(box(it.w, 0.12, it.d, M('#1f2326', { rough: 0.25 }), 0, 2.6, 0));
    return g;
  }
  function bike(it, color) {
    const g = new THREE.Group();
    const len = it.dir === 'x' ? it.w : it.d;
    const tyre = M(COL.black, { rough: 0.9 });
    [-len / 2 + 0.9, len / 2 - 0.9].forEach((x) => {
      const t = mesh(new THREE.TorusGeometry(0.62, 0.16, 10, 24), tyre, x, 0.78, 0);
      g.add(t);
      g.add(along(cyl(0.3, 0.3, 0.2, M(COL.steel, { metal: 0.8 })), 'z', x, 0.78, 0));
    });
    g.add(box(len - 2.4, 0.5, 0.45, M(COL.dark), 0, 1.0, 0));
    g.add(box(1.2, 0.6, 0.75, M(color, { metal: 0.3, rough: 0.35 }), len / 2 - 2.1, 1.55, 0));
    g.add(box(1.6, 0.22, 0.7, M(COL.black), -0.1, 1.85, 0));
    g.add(box(0.8, 0.5, 0.6, M(color, { metal: 0.3, rough: 0.35 }), -len / 2 + 1.2, 1.45, 0));
    const fork = box(0.12, 1.6, 0.12, M(COL.steel, { metal: 0.8 }), len / 2 - 1.0, 0.8, 0);
    fork.rotation.z = 0.35; g.add(fork);
    g.add(along(cyl(0.05, 0.05, 2.1, M(COL.black)), 'z', len / 2 - 1.35, 2.75, 0));
    g.add(mesh(new THREE.SphereGeometry(0.22, 16, 12), M('#f5f2d0', { emissive: '#4a4630' }), len / 2 - 1.05, 2.4, 0));
    g.add(along(cyl(0.12, 0.12, 2.2, M(COL.steel, { metal: 0.9, rough: 0.25 })), 'x', -0.6, 0.9, 0.42));
    if (it.dir === 'y') g.rotation.y = Math.PI / 2;
    return g;
  }
  function handpump() {
    const g = new THREE.Group();
    g.add(cyl(0.5, 0.6, 0.5, M(COL.concrete), 0, 0, 0));
    g.add(cyl(0.16, 0.2, 2.3, M('#2a3b4d', { metal: 0.4 }), 0, 0.5, 0));
    g.add(box(0.55, 0.9, 0.55, M('#2a3b4d', { metal: 0.4 }), 0, 2.8, 0));
    const handle = box(3.2, 0.14, 0.14, M('#2a3b4d', { metal: 0.4 }), 1.3, 3.4, 0);
    handle.rotation.z = 0.32; g.add(handle);
    g.add(along(cyl(0.09, 0.09, 0.8, M('#2a3b4d', { metal: 0.4 })), 'z', 0, 2.35, 0.45));
    return g;
  }
  function bore() {
    const g = new THREE.Group();
    g.add(cyl(0.3, 0.3, 1.1, M('#e8e8e4', { rough: 0.5 }), 0, 0, 0));
    g.add(cyl(0.34, 0.34, 0.15, M(COL.blue), 0, 1.1, 0));
    g.add(box(0.06, 1.2, 0.06, M(COL.black), 0.3, 0.0, 0.2));
    return g;
  }
  function wc() {
    const g = new THREE.Group();
    g.add(box(1.2, 1.3, 1.8, M(COL.white, { rough: 0.2 }), 0, 0, 0.1));
    g.add(box(1.4, 1.2, 0.5, M(COL.white, { rough: 0.2 }), 0, 1.3, 1.0));
    return g;
  }
  function tapBucket() {
    const g = new THREE.Group();
    g.add(cyl(0.55, 0.45, 1.1, M('#2f74c0', { rough: 0.4 }), 0, 0, 0));
    g.add(box(0.12, 0.12, 0.5, M(COL.steel, { metal: 0.8 }), 0, 2.4, -0.55));
    return g;
  }
  function gate(it) {
    const g = new THREE.Group();
    const mat = M('#24332b', { metal: 0.5, rough: 0.5 });
    const h = 5.6;
    g.add(box(it.w, 0.15, 0.12, mat, 0, 0.25, 0));
    g.add(box(it.w, 0.15, 0.12, mat, 0, h, 0));
    for (let x = -it.w / 2 + 0.15; x <= it.w / 2 - 0.1; x += 0.32) g.add(box(0.06, h - 0.25, 0.06, mat, x, 0.3, 0));
    return g;
  }
  function person(shirt) {
    const g = new THREE.Group();
    g.add(cyl(0.32, 0.28, 2.8, M('#3b3f52'), 0, 0, 0, 12));
    g.add(cyl(0.42, 0.36, 2.0, M(shirt), 0, 2.8, 0, 12));
    g.add(mesh(new THREE.SphereGeometry(0.38, 16, 12), M('#9b6b4a'), 0, 5.3, 0));
    return g;
  }

  // ---------- solar, tank, signage, context
  let panelTex = null;
  function panelMaterial() {
    if (!panelTex) {
      const c = document.createElement('canvas'); c.width = 128; c.height = 256;
      const x = c.getContext('2d');
      x.fillStyle = '#16284a'; x.fillRect(0, 0, 128, 256);
      x.strokeStyle = '#6f86ad'; x.lineWidth = 2;
      for (let i = 1; i < 6; i++) { x.beginPath(); x.moveTo((128 * i) / 6, 0); x.lineTo((128 * i) / 6, 256); x.stroke(); }
      for (let j = 1; j < 12; j++) { x.beginPath(); x.moveTo(0, (256 * j) / 12); x.lineTo(128, (256 * j) / 12); x.stroke(); }
      x.strokeStyle = '#c9ced4'; x.lineWidth = 6; x.strokeRect(0, 0, 128, 256);
      panelTex = new THREE.CanvasTexture(c);
    }
    return new THREE.MeshStandardMaterial({ map: panelTex, metalness: 0.4, roughness: 0.25 });
  }
  function solarTable(s) {
    const g = new THREE.Group();
    const t = (s.tilt * Math.PI) / 180;
    const L = P.PANEL.l; const W = P.PANEL.w;
    const hLow = s.roof + s.low;
    const hHigh = hLow + L * Math.sin(t) * s.nX;
    const lp = L * Math.cos(t);
    const pm = panelMaterial();
    const steel = M('#9aa0a6', { metal: 0.6, rough: 0.4 });
    for (let i = 0; i < s.nX; i++) {
      for (let j = 0; j < s.nY; j++) {
        const cx = s.x0 + (i + 0.5) * lp;
        const ch = hHigh - (i + 0.5) * L * Math.sin(t);
        const cz = s.y0 + j * (W + s.gap) + W / 2;
        const p = new THREE.Mesh(new THREE.BoxGeometry(L, 0.12, W), [steel, steel, pm, steel, steel, steel]);
        p.position.set(cx, ch, cz); p.rotation.z = -t; p.castShadow = true; p.receiveShadow = true;
        g.add(p);
      }
    }
    const x1 = s.x0 + s.nX * lp;
    const zEnd = s.y0 + s.nY * (W + s.gap);
    for (let j = 0; j <= s.nY; j++) {
      const z = Math.min(s.y0 + j * (W + s.gap), zEnd - 0.1) + (j === 0 ? 0.1 : 0);
      [[s.x0 + 0.3, hHigh - 0.3 * Math.tan(t) - 0.15], [x1 - 0.3, hLow + 0.3 * Math.tan(t) - 0.15]].forEach(([x, top]) => {
        g.add(box(0.15, top - s.roof, 0.15, steel, x, s.roof, z));
      });
      const raft = new THREE.Mesh(new THREE.BoxGeometry(s.nX * L, 0.15, 0.12), steel);
      raft.position.set((s.x0 + x1) / 2, (hHigh + hLow) / 2 - 0.15, z); raft.rotation.z = -t; g.add(raft);
    }
    return g;
  }
  function tank(tk) {
    const g = new THREE.Group();
    g.add(box(tk.r * 2 + 0.6, tk.base - P.LV.mumtyRoof, tk.r * 2 + 0.6, M(COL.concrete), tk.x, P.LV.mumtyRoof, tk.y));
    g.add(cyl(tk.r, tk.r, tk.h, M('#1c1c1c', { rough: 0.6 }), tk.x, tk.base, tk.y, 36));
    for (let i = 1; i < 4; i++) g.add(cyl(tk.r + 0.04, tk.r + 0.04, 0.12, M('#2b2b2b'), tk.x, tk.base + (i * tk.h) / 4, tk.y, 36));
    g.add(cyl(0.6, 0.6, 0.25, M('#2b2b2b'), tk.x, tk.base + tk.h, tk.y, 24));
    return g;
  }
  function signboard(sign) {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 140;
    const x = c.getContext('2d');
    x.fillStyle = '#8c2b1e'; x.fillRect(0, 0, 1024, 140);
    x.strokeStyle = '#f2c14e'; x.lineWidth = 8; x.strokeRect(8, 8, 1008, 124);
    x.fillStyle = '#fff6e0'; x.font = 'bold 72px "Barlow Condensed", Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('AATA CHAKKI  ·  OIL MILL', 512, 74);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(10, 1.37), new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(c), roughness: 0.6 }));
    m.position.set((sign && sign.x) || 12, (sign && sign.h) || 11.27, (sign && sign.z) || 45.02);
    return m;
  }
  function tree(x, z) {
    const g = new THREE.Group();
    g.add(cyl(0.35, 0.5, 7, M('#6b4a2e'), x, 0, z, 10));
    g.add(mesh(new THREE.SphereGeometry(4.2, 18, 14), M('#4f7a3a', { rough: 1 }), x, 10, z));
    g.add(mesh(new THREE.SphereGeometry(3.0, 16, 12), M('#5d8a44', { rough: 1 }), x + 1.8, 12, z - 1));
    return g;
  }

  // ---------- dispatch by item type
  function build(it) {
    switch (it.t) {
      case 'chakki': return chakki();
      case 'expeller': return expeller();
      case 'filter': return filterPress();
      case 'drum': return drum();
      case 'bori': return bori(it.w, it.d);
      case 'cake': { const g = new THREE.Group(); g.add(sack(M('#7a5a36', { rough: 1 }), -0.5, 0, 0, 0.1)); g.add(sack(M('#7a5a36', { rough: 1 }), 0.6, 0, 0, -0.1)); return g; }
      case 'tray': { const g = new THREE.Group(); g.add(box(it.w, 0.6, it.d, M(COL.steel, { metal: 0.6 }), 0, 0, 0)); g.add(box(it.w - 0.2, 0.05, it.d - 0.2, M('#f3efe4'), 0, 0.58, 0)); return g; }
      case 'scale': return scale();
      case 'counterK': return counterK(it.w, it.d);
      case 'panel': { const g = new THREE.Group(); g.add(box(0.3, 2.2, it.d, M('#8c949b', { metal: 0.4 }), 0, 4.4, 0)); return g; }
      case 'fire': { const g = new THREE.Group(); g.add(cyl(0.25, 0.25, 1.4, M('#c8251d', { rough: 0.4 }), 0, 2.0, 0)); return g; }
      case 'bed': return bed(it);
      case 'wardrobe': return wardrobe(it);
      case 'pooja': { const g = new THREE.Group(); g.add(box(it.w, 0.15, it.d, M(COL.wood), 0, 3.6, 0)); g.add(box(0.5, 0.6, 0.4, M('#e07b1a', { emissive: '#4a2205' }), 0, 3.75, 0)); return g; }
      case 'counter': return counter(it);
      case 'stove': { const g = new THREE.Group(); g.add(box(it.w - 0.3, 0.25, it.d - 0.3, M(COL.black, { metal: 0.4 }), 0, 2.72, 0)); return g; }
      case 'sink': { const g = new THREE.Group(); g.add(box(it.w, 0.06, it.d, M(COL.steel, { metal: 0.85, rough: 0.2 }), 0, 2.73, 0)); g.add(cyl(0.05, 0.05, 1.0, M(COL.steel, { metal: 0.9 }), 0, 2.72, -0.6)); return g; }
      case 'fridge': return (() => { const g = new THREE.Group(); g.add(box(it.w, 5.2, it.d, M('#8c1c2b', { metal: 0.3, rough: 0.35 }), 0, 0, 0)); return g; })();
      case 'bike': return bike(it, it.dir === 'x' ? '#1f4f9a' : COL.red);
      case 'platform': { const g = new THREE.Group(); g.add(box(it.w, 0.45, it.d, M('#8f8a80'), 0, 0, 0)); g.add(box(it.w - 0.4, 0.05, 0.25, M('#4a4741'), 0, 0.42, it.d / 2 - 0.3)); return g; }
      case 'bore': return bore();
      case 'handpump': { const g = handpump(); g.position.y = 0.45; return g; }
      case 'rwh': { const g = new THREE.Group(); g.add(box(it.w, 0.08, it.d, M('#3f4448', { metal: 0.5 }), 0, 0, 0)); return g; }
      case 'steps': {
        const g = new THREE.Group();
        g.add(box(it.w, 0.375, it.d, M('#9a958c'), 0, 0, 0));
        if (it.dir === 'x') g.add(box(it.w / 2, 0.375, it.d, M('#9a958c'), it.w / 4, 0.375, 0));
        else g.add(box(it.w, 0.375, it.d / 2, M('#9a958c'), 0, 0.375, -it.d / 4));
        return g;
      }
      case 'ramp': {
        const g = new THREE.Group();
        const len = Math.hypot(it.d, 0.75);
        const r = box(it.w, 0.2, len, M('#8f8a80'), 0, 0.28, 0); r.rotation.x = Math.atan2(0.75, it.d); g.add(r); return g;
      }
      case 'wc': return wc();
      case 'tap': return tapBucket();
      case 'gate': return gate(it);
      case 'septic': { const g = new THREE.Group(); (it.covers || [[-1.2, 0], [1.2, 0]]).forEach(([z, y]) => g.add(box(1.6, 0.06, 1.6, M('#5d6065', { metal: 0.4 }), 0, y, z))); return g; }
      case 'hood': { const g = new THREE.Group(); g.add(box(it.w, 0.7, it.d, M('#2b2f33', { metal: 0.5, rough: 0.4 }), 0, 4.7, 0)); return g; }
      case 'sofa': {
        const g = new THREE.Group();
        const c = M('#5e6f8c', { rough: 0.9 });
        g.add(box(it.w, 1.4, it.d, c, 0, 0, 0));
        g.add(box(0.6, 2.7, it.d, c, -it.w / 2 + 0.3, 0, 0));
        [-1, 1].forEach((s) => g.add(box(it.w, 2.0, 0.5, c, 0, 0, s * (it.d / 2 - 0.25))));
        return g;
      }
      case 'table': {
        const g = new THREE.Group();
        const wd = M(COL.wood, { rough: 0.6 });
        g.add(box(it.w, 0.12, it.d, wd, 0, 2.5, 0));
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => g.add(box(0.15, 2.5, 0.15, wd, a * (it.w / 2 - 0.2), 0, b * (it.d / 2 - 0.2))));
        [-1, 1].forEach((a) => [-0.75, 0.75].forEach((z) => g.add(box(1.3, 1.5, 1.3, M('#a0703f'), a * (it.w / 2 + 0.7), 0, z))));
        return g;
      }
      default: return null;
    }
  }

  // list: [x, z] sack spots on a loft at 9'-0"; the default is Option A's loft
  function loftSacks(list) {
    const g = new THREE.Group();
    const mat = M(COL.jute, { rough: 1 });
    const spots = list || [6.6, 7.7, 8.8, 10.0, 15.0, 16.1, 17.2, 18.3].map((x) => [x, 33.6]);
    spots.forEach(([x, z], i) => {
      g.add(sack(mat, x, 9.0, z, (i % 3 - 1) * 0.1));
      if (i % 2 === 0) g.add(sack(mat, x + 0.4, 9.75, z + 0.1, 0.15));
    });
    return g;
  }

  window.PROPS = { M, box, cyl, mesh, build, solarTable, tank, signboard, tree, person, loftSacks, COL };
})();
