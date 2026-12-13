/* 2D drawings: ground floor plan, roof plan, room schedule.
 * Drawn in FEET as SVG user units, entirely from window.PLAN (labels, notes and door swings included). */
(function () {
  'use strict';
  const P = window.PLAN;
  if (!P) return;
  const fmt = P.fmt;

  // ---------- tiny SVG string builder
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const n = (v) => +v.toFixed(3);
  const R = (x, y, w, h, cls, extra) => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" class="${cls}"${extra || ''}/>`;
  const L = (x1, y1, x2, y2, cls) => `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" class="${cls}"/>`;
  const C = (x, y, r, cls) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" class="${cls}"/>`;
  const T = (x, y, s, cls, opt) => {
    const o = opt || {};
    const rot = o.rot ? ` transform="rotate(${o.rot} ${n(x)} ${n(y)})"` : '';
    return `<text x="${n(x)}" y="${n(y)}" class="${cls}" text-anchor="${o.anchor || 'middle'}"${rot}>${esc(s)}</text>`;
  };
  const PATH = (d, cls) => `<path d="${d}" class="${cls}"/>`;
  const svg = (vb, body, label) =>
    `<svg viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(label)}">${body}</svg>`;

  // ---------- walls with openings
  const isH = (w) => w.a[1] === w.b[1];
  function wallPieces(w) {
    const h = isH(w);
    const lo = h ? Math.min(w.a[0], w.b[0]) : Math.min(w.a[1], w.b[1]);
    const hi = h ? Math.max(w.a[0], w.b[0]) : Math.max(w.a[1], w.b[1]);
    const cuts = w.ops.filter((o) => o.type !== 'vent').sort((a, b) => a.s - b.s);
    const spans = [];
    let cur = lo;
    cuts.forEach((o) => { if (o.s > cur) spans.push([cur, o.s]); cur = Math.max(cur, o.e); });
    if (cur < hi) spans.push([cur, hi]);
    return spans.map(([s, e]) => (h
      ? { x: s, y: w.a[1] - w.t / 2, w: e - s, h: w.t }
      : { x: w.a[0] - w.t / 2, y: s, w: w.t, h: e - s }));
  }
  const drawWall = (w, cls) => wallPieces(w).map((p) => R(p.x, p.y, p.w, p.h, cls)).join('');

  // One door leaf drawn open (90°) with its swing arc. side = +1/-1 along the wall normal.
  function leaf(w, hingeAt, dir, width, side) {
    const h = isH(w);
    const u = h ? [1, 0] : [0, 1];
    const nrm = h ? [0, side] : [side, 0];
    const face = h ? [0, w.a[1] + side * w.t / 2] : [w.a[0] + side * w.t / 2, 0];
    const H = h ? [hingeAt, face[1]] : [face[0], hingeAt];
    const closed = [H[0] + dir * width * u[0], H[1] + dir * width * u[1]];
    const open = [H[0] + width * nrm[0], H[1] + width * nrm[1]];
    const cross = dir * (u[0] * nrm[1] - u[1] * nrm[0]);
    return L(H[0], H[1], open[0], open[1], 'd-line') +
      PATH(`M${n(closed[0])} ${n(closed[1])} A${n(width)} ${n(width)} 0 0 ${cross > 0 ? 1 : 0} ${n(open[0])} ${n(open[1])}`, 'd-swing');
  }
  function drawOpenings(w) {
    const h = isH(w);
    let out = '';
    w.ops.forEach((o) => {
      const len = o.e - o.s;
      const box = h ? [o.s, w.a[1] - w.t / 2, len, w.t] : [w.a[0] - w.t / 2, o.s, w.t, len];
      if (o.type === 'window' || o.type === 'vent') {
        out += R(box[0], box[1], box[2], box[3], o.type === 'vent' ? 'd-glass' : 'd-paper') + R(box[0], box[1], box[2], box[3], 'd-thin');
        out += h ? L(o.s, w.a[1], o.e, w.a[1], 'd-thin') : L(w.a[0], o.s, w.a[0], o.e, 'd-thin');
      } else if (o.type === 'door') {
        const sw = o.swing || { hinge: 's', side: 1 };
        if (sw.hinge === 'double') out += leaf(w, o.s, 1, len / 2, sw.side) + leaf(w, o.e, -1, len / 2, sw.side);
        else if (sw.hinge === 's') out += leaf(w, o.s, 1, len, sw.side);
        else out += leaf(w, o.e, -1, len, sw.side);
      } else if (o.type === 'shutter' || o.type === 'bay') {
        out += h ? L(o.s, w.a[1], o.e, w.a[1], 'd-dash') : L(w.a[0], o.s, w.a[0], o.e, 'd-dash');
      }
      // schedule tag (D1, W3 …) so the plan matches the door/window table
      if (o.tag) out += h ? T((o.s + o.e) / 2, w.a[1] + 0.2, o.tag, 't-tag halo') : T(w.a[0], (o.s + o.e) / 2 + 0.2, o.tag, 't-tag halo');
    });
    return out;
  }

  // ---------- dimension lines
  // lx moves the label off-centre (e.g. away from the section marker)
  function dimH(x1, x2, y, label, tick, lx) {
    const t = tick || 0.35;
    return L(x1, y, x2, y, 'd-dim') + L(x1, y - t, x1, y + t, 'd-dim') + L(x2, y - t, x2, y + t, 'd-dim') +
      T(lx == null ? (x1 + x2) / 2 : lx, y - 0.22, label, 't-dim');
  }
  function dimV(y1, y2, x, label, tick) {
    const t = tick || 0.35;
    return L(x, y1, x, y2, 'd-dim') + L(x - t, y1, x + t, y1, 'd-dim') + L(x - t, y2, x + t, y2, 'd-dim') +
      T(x - 0.22, (y1 + y2) / 2, label, 't-dim', { rot: -90 });
  }

  // ---------- furniture & machine symbols
  function bike(it, cls) {
    const along = it.dir === 'x';
    const len = along ? it.w : it.d;
    const cx = it.x + it.w / 2;
    const cy = it.y + it.d / 2;
    const p = (a, b) => (along ? [it.x + a, cy + b] : [cx + b, it.y + a]);
    const w1 = p(0.9, 0); const w2 = p(len - 0.9, 0);
    const hb1 = p(len - 1.6, -0.95); const hb2 = p(len - 1.6, 0.95);
    const s1 = p(1.4, 0); const s2 = p(len - 1.4, 0);
    return C(w1[0], w1[1], 0.75, cls) + C(w2[0], w2[1], 0.75, cls) + L(s1[0], s1[1], s2[0], s2[1], cls) +
      L(hb1[0], hb1[1], hb2[0], hb2[1], cls);
  }
  function item(it) {
    // things under the stair are drawn dashed; rotated items are drawn upright then turned
    if (it.under) return R(it.x, it.y, it.w, it.d, 'd-dash') + T(it.x + it.w / 2, it.y + it.d / 2 + 0.2, it.label || '', 't-note halo');
    if (it.rot && it.rot % 360 !== 180) {
      const cx0 = it.x + it.w / 2; const cy0 = it.y + it.d / 2;
      const turn = it.rot % 180 !== 0;
      const w0 = turn ? it.d : it.w; const d0 = turn ? it.w : it.d;
      return `<g transform="rotate(${it.rot} ${n(cx0)} ${n(cy0)})">${item({ ...it, rot: 0, w: w0, d: d0, x: cx0 - w0 / 2, y: cy0 - d0 / 2 })}</g>`;
    }
    const { x, y, w, d } = it;
    const cx = x + w / 2; const cy = y + d / 2;
    switch (it.t) {
      case 'bed': {
        if (it.head === 'E') {
          return R(x, y, w, d, 'd-fx') + R(x + 0.35, y + 0.25, 1.9, 1.1, 'd-fx') + R(x + w - 2.25, y + 0.25, 1.9, 1.1, 'd-fx') + L(x, y + 2.3, x + w, y + 2.3, 'd-hair');
        }
        const px = it.head === 'N' ? x + 0.25 : x + w - 1.35;
        const lx = it.head === 'N' ? x + 2.3 : x + w - 2.3;
        return R(x, y, w, d, 'd-fx') + R(px, y + 0.35, 1.1, 1.9, 'd-fx') + R(px, y + d - 2.25, 1.1, 1.9, 'd-fx') + L(lx, y, lx, y + d, 'd-hair');
      }
      case 'wardrobe': return R(x, y, w, d, 'd-fx') + L(x, y, x + w, y + d, 'd-hair') + L(x + w, y, x, y + d, 'd-hair');
      case 'pooja': return R(x, y, w, d, 'd-amber', ' opacity="0.35"') + T(cx, cy + 0.18, 'pooja', 't-note');
      case 'counter': return R(x, y, w, d, 'd-fx');
      case 'counterK': return R(x, y, w, d, 'd-fx') + T(cx, cy + 0.18, 'counter', 't-note');
      case 'cake': return R(x, y, w, d, 'd-fx') + T(cx, cy + 0.18, 'khali', 't-note');
      case 'tray': return R(x, y, w, d, 'd-fx') + T(cx, cy + 0.18, 'aata', 't-note');
      case 'stove': return R(x, y, w, d, 'd-fx') + C(cx, y + 0.6, 0.38, 'd-thin') + C(cx, y + d - 0.6, 0.38, 'd-thin');
      case 'sink': return R(x, y, w, d, 'd-fx') + R(x + 0.2, y + 0.2, w - 0.4, d - 0.4, 'd-thin', ' rx="0.25"') + C(cx, cy, 0.1, 'd-thin');
      case 'fridge': return R(x, y, w, d, 'd-fx') + T(cx, cy + 0.2, 'fridge', 't-note');
      case 'bike': return bike(it, 'd-line');
      case 'platform': return R(x, y, w, d, 'd-fx') + L(x + 0.2, y + d - 0.25, x + w - 0.2, y + d - 0.25, 'd-dash');
      case 'bore': return C(cx, cy, 0.42, 'd-glass') + L(cx - 0.42, cy, cx + 0.42, cy, 'd-thin') + L(cx, cy - 0.42, cx, cy + 0.42, 'd-thin');
      case 'handpump': return C(cx, cy, 0.4, 'd-mach') + L(cx, cy, cx + 1.3, cy - 0.9, 'd-line') + T(cx + 0.3, cy + 1.25, 'Handpump', 't-note halo');
      case 'rwh': return R(x, y, w, d, 'd-dash') + T(cx, cy - 0.05, 'RWH', 't-note') + T(cx, cy + 0.5, 'pit', 't-note');
      case 'steps': return R(x, y, w, d, 'd-fx') + (it.dir === 'x' ? L(x + 0.75, y, x + 0.75, y + d, 'd-thin') : L(x, y + 0.75, x + w, y + 0.75, 'd-thin'));
      case 'wc': return R(x, y, w, d, 'd-fx', ' rx="0.3"') + `<ellipse cx="${n(cx)}" cy="${n(cy + 0.2)}" rx="${n(w / 2 - 0.3)}" ry="${n(d / 2 - 0.5)}" class="d-thin"/>` + T(cx, cy + 0.38, 'WC', 't-note');
      case 'tap': return C(cx, cy, 0.18, 'd-thin') + T(cx, cy - 0.5, it.label || 'nahana', 't-note halo');
      case 'gate': return L(x, y + d / 2, x + w / 2, y + d / 2 - 1.6, 'd-line') + L(x + w, y + d / 2, x + w / 2, y + d / 2 - 1.6, 'd-line');
      case 'septic': { const ly = it.ly == null ? cy : it.ly; return R(x, y, w, d, 'd-dash') + T(cx, ly - 0.2, 'Septic tank', 't-note halo') + T(cx, ly + 0.45, '(neeche)', 't-note halo'); }
      case 'chakki': return R(x, y, w, d, 'd-mach') + C(x + 1.4, y + 1.5, 1.05, 'd-fx') + C(x + 1.4, y + 1.5, 0.35, 'd-mach') +
        R(x + 2.6, y + 0.3, 0.8, 2.6, 'd-fx') + T(cx, y + d - 0.22, 'Aata chakki', 't-mach');
      case 'expeller': return R(x, y, w, d, 'd-mach') + R(x + 0.5, y + 0.55, 3.6, 0.8, 'd-fx') + R(x + 0.7, y + 0.25, 1.1, 1.4, 'd-thin') +
        R(x + 4.3, y + 0.25, 1.2, 1.5, 'd-fx') + T(x + 2.3, y + d - 0.22, 'Oil expeller', 't-mach');
      case 'filter': return R(x, y, w, d, 'd-mach') + [0.4, 0.8, 1.2, 1.6].map((o) => L(x + o, y + 0.15, x + o, y + d - 0.15, 'd-hair')).join('') + T(cx, y + d + 0.55, 'filter', 't-note');
      case 'drum': return C(cx, cy, w / 2, 'd-glass') + C(cx, cy, w / 2 - 0.25, 'd-hair') + T(cx, cy + 0.18, 'tel', 't-note');
      case 'bori': {
        let s = R(x, y, w, d, 'd-dash');
        for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) s += R(x + 0.12 + i * 1.08, y + 0.15 + j * 1.2, 1.0, 1.05, 'd-fx', ' rx="0.25"');
        return s + T(cx, cy + 0.18, 'bori', 't-note halo');
      }
      case 'scale': return R(x, y, w, d, 'd-fx') + C(cx, cy, 0.4, 'd-thin') + T(cx, y + d - 0.2, 'kaanta', 't-note');
      case 'panel': return R(x - 0.05, y, 0.3, d, 'd-mach') + T(x - 0.3, cy + 0.15, 'DB', 't-note', { anchor: 'end' });
      case 'fire': return C(cx, cy, 0.25, 'd-amber');
      case 'future': return R(x, y, w, d, 'd-dash') + T(cx, cy - 0.1, 'nayi machine', 't-note') + T(cx, cy + 0.55, 'ki jagah', 't-note');
      case 'ramp': return R(x, y, w, d, 'd-fx') + L(cx, y + d - 0.4, cx, y + 0.5, 'd-line') +
        PATH(`M${n(cx - 0.3)} ${n(y + 0.9)} L${n(cx)} ${n(y + 0.45)} L${n(cx + 0.3)} ${n(y + 0.9)}`, 'd-line') + T(cx + 0.05, y + d - 0.6, 'ramp', 't-note', { rot: -90 });
      case 'hood': return R(x, y, w, d, 'd-dash') + T(x - 0.15, y + d - 0.2, 'chimney', 't-note halo', { anchor: 'end' });
      case 'sofa': return R(x, y, w, d, 'd-fx') + R(x, y, 0.6, d, 'd-fx') + R(x, y, w, 0.5, 'd-fx') + R(x, y + d - 0.5, w, 0.5, 'd-fx') + T(cx + 0.3, cy + 0.2, 'sofa', 't-note');
      case 'table': return R(x, y, w, d, 'd-fx') +
        [[x - 1.35, y + 0.1], [x - 1.35, y + d - 1.4], [x + w + 0.05, y + 0.1], [x + w + 0.05, y + d - 1.4]].map(([a, c]) => R(a, c, 1.3, 1.3, 'd-thin', ' rx="0.2"')).join('') +
        T(cx, cy + 0.2, 'dining', 't-note');
      default: return '';
    }
  }

  // Stair treads, landing and walking line, from the generic stair parts in data.js
  // overhead stair: steps above the 4' plan cut, the landing and flight 2 are dashed so the room under them shows
  function stairPlan() {
    const s = P.stair;
    const sp = P.stairParts(s);
    const box = (r, cls) => R(r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0, cls);
    const poly = (pts) => pts.map((p, i) => `${i ? 'L' : 'M'}${n(p[0])} ${n(p[1])}`).join(' ');
    if (s.overhead) {
      const cutH = s.floor + 4.0;
      const low = sp.A.filter((r) => r.top <= cutH);
      let out = box(sp.landing, 'd-dash');
      sp.B.forEach((r) => { out += box(r, 'd-dash'); });
      sp.A.forEach((r) => { out += r.top <= cutH ? box(r, 'd-circ') + box(r, 'd-thin') : box(r, 'd-dash'); });
      const last = low[low.length - 1];
      const yc = s.dir < 0 ? last.y0 : last.y1;
      const [x0, x1] = s.laneA;
      out += PATH(`M${n(x0)} ${n(yc + 0.35)} L${n(x0 + 1.2)} ${n(yc + 0.35)} L${n(x0 + 1.45)} ${n(yc - 0.15)} L${n(x0 + 1.7)} ${n(yc + 0.6)} L${n(x0 + 1.95)} ${n(yc + 0.1)} L${n(x1)} ${n(yc + 0.1)}`, 'd-line');
      const mA = (x0 + x1) / 2;
      const tip = [mA, yc + 0.6 * -s.dir];
      out += PATH(poly([sp.upAt, tip]), 'd-accent') + PATH(poly([[tip[0] - 0.35, tip[1] - 0.55 * s.dir], tip, [tip[0] + 0.35, tip[1] - 0.55 * s.dir]]), 'd-accent');
      return out + C(sp.upAt[0], sp.upAt[1], 0.12, 'd-amber') + T(sp.upAt[0] + 0.3, sp.upAt[1] + 1.2, 'UP', 't-dim', { anchor: 'start' });
    }
    let out = box(sp.landing, 'd-circ') + box(sp.landing, 'd-thin');
    [...sp.A, ...sp.B].forEach((r) => { out += box(r, 'd-circ') + box(r, 'd-thin'); });
    out += PATH(poly(sp.path), 'd-accent') + PATH(poly(sp.head), 'd-accent');
    return out + C(sp.upAt[0], sp.upAt[1], 0.12, 'd-amber') + T(sp.upAt[0] + 0.3, sp.upAt[1] + 1.2, 'UP', 't-dim', { anchor: 'start' });
  }

  // ---------- room labels (position + style come from data)
  function roomLabel(r) {
    const [x, y] = r.at || [(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2];
    if (r.nolabel) return '';
    const sz = P.roomSize(r);
    const size = r.planSize || r.sizeText || `${fmt(sz.w)} × ${fmt(sz.d)}`;
    if (r.rot) return T(x, y, `${r.name} · ${fmt(sz.w)}`, 't-room halo', { rot: -90 }) + T(x + 0.85, y, r.sub, 't-sub halo', { rot: -90 });
    if (r.inline) return T(x, y, r.name, 't-room halo') + T(x, y + 0.7, size, 't-size halo');
    const head = T(x, y, r.name, r.cls || 't-room halo') + (r.sub ? T(x, y + 0.7, r.sub, 't-sub halo') : '');
    if (r.nosize) return head;
    const sy = y + (r.sub ? 1.4 : 0.75);
    return head + (!r.sizeText && !r.planSize && (sz.w < 7 || r.split)
      ? T(x, sy, fmt(sz.w), 't-size halo') + T(x, sy + 0.65, `× ${fmt(sz.d)}`, 't-size halo')
      : T(x, sy, size, 't-size halo'));
  }
  const roomCls = { room: 'd-room', wet: 'd-wet', circ: 'd-circ', open: 'd-open', work: 'd-work' };

  function compass(x, y) {
    return C(x, y, 1.0, 'd-thin') + PATH(`M${n(x - 0.95)} ${n(y)} L${n(x + 0.45)} ${n(y - 0.4)} L${n(x + 0.2)} ${n(y)} L${n(x + 0.45)} ${n(y + 0.4)} Z`, 'd-amber') +
      T(x - 1.5, y + 0.22, 'N', 't-room');
  }
  const sides = () => T(10.5, -2.6, 'EAST · piche', 't-note') + T(10.5, 47.9, 'WEST · ROAD', 't-big') +
    T(-2.9, 22.5, 'NORTH', 't-note', { rot: -90 }) + T(22.9, 22.5, 'SOUTH', 't-note', { rot: 90 });
  const notes = (list) => (list || []).map((t) => T(t.x, t.y, t.text, t.cls || 't-note halo', { rot: t.rot, anchor: t.anchor })).join('');

  // ---------- ground floor plan
  function planSVG() {
    let b = R(0, 45, 20, 1.6, 'd-circ') + L(-1, 45, 21, 45, 'd-hair') + R(0, 0, 20, 45, 'd-paper');
    P.rooms.forEach((r) => { b += R(r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0, roomCls[r.fill]); });
    b += stairPlan();
    P.items.forEach((it) => { b += item(it); });
    P.slabs.filter((s) => s.kind === 'loft' || s.kind === 'shed').forEach((s) => {
      b += R(s.x0, s.y0, s.x1 - s.x0, s.y1 - s.y0, 'd-dash') + (s.label ? T(s.lx, s.ly, s.label, 't-note halo') : '');
    });
    P.skylights.forEach(({ r: sk }) => { b += R(sk[0], sk[1], sk[2] - sk[0], sk[3] - sk[1], 'd-dash'); });
    const ground = P.walls.filter((w) => w.base === 0);
    ground.forEach((w) => { b += drawWall(w, 'd-wall'); });
    ground.forEach((w) => { b += drawOpenings(w); });
    P.rooms.forEach((r) => { b += roomLabel(r); });
    (P.planLines || []).forEach(([x1, y1, x2, y2]) => { b += L(x1, y1, x2, y2, 'd-sight'); });
    b += notes(P.planNotes);
    // section markers: B-B and the stair section C-C (both looking South)
    [[P.sectionX, 'B'], [P.stairX, 'C']].forEach(([sx, k]) => {
      if (sx == null) return;
      b += L(sx, -2.8, sx, 0.2, 'd-accent') + L(sx, 44.9, sx, 46.5, 'd-accent') +
        C(sx, -3.3, 0.5, 'd-paper') + C(sx, -3.3, 0.5, 'd-accent') + T(sx, -3.08, k, 't-dim') +
        C(sx, 47.0, 0.5, 'd-paper') + C(sx, 47.0, 0.5, 'd-accent') + T(sx, 47.22, k, 't-dim');
    });
    b += dimH(0, 20, -1.2, '20\'-0"', 0.35, 12.6) + dimV(0, 45, -1.3, '45\'-0"');
    P.dimsRight.forEach(([y0, y1, label]) => { b += dimV(y0, y1, 21.2, label); });
    return svg('-4.2 -4.4 28.4 53.4', b + sides() + compass(22.3, -2.4), 'Ground floor plan, 20 by 45 feet');
  }

  // ---------- roof plan
  function solarTable(s) {
    const lp = P.PANEL.l * Math.cos((s.tilt * Math.PI) / 180);
    let out = '';
    for (let i = 0; i < s.nX; i++) {
      for (let j = 0; j < s.nY; j++) {
        const x = s.x0 + i * lp;
        const y = s.y0 + j * (P.PANEL.w + s.gap);
        out += R(x, y, lp, P.PANEL.w, 'd-solar');
        for (let k = 1; k < 6; k++) out += L(x + (lp * k) / 6, y, x + (lp * k) / 6, y + P.PANEL.w, 'd-hair');
      }
    }
    const x1 = s.x0 + s.nX * lp; const yMid = s.y0 + (s.nY * (P.PANEL.w + s.gap)) / 2;
    out += PATH(`M${n(x1 + 0.2)} ${n(yMid)} l0.7 0 m-0.3 -0.3 l0.3 0.3 l-0.3 0.3`, 'd-accent');
    return out + T(s.x0 + (s.nX * lp) / 2, yMid + 0.2, `${s.id} · ${s.nX * s.nY} panel`, 't-sign');
  }
  function roofSVG() {
    let b = R(0, 45, 20, 1.6, 'd-circ') + R(0, 0, 20, 45, 'd-paper');
    (P.roofOpen || []).forEach((o) => {
      b += R(o.x0, o.y0, o.x1 - o.x0, o.y1 - o.y0, 'd-open') + T(o.tx, o.ty, o.text, 't-sub', { rot: o.rot });
    });
    P.slabs.filter((s) => s.kind === 'shed').forEach((s) => {
      b += R(s.x0, s.y0, s.x1 - s.x0, s.y1 - s.y0, 'd-glass') + T((s.x0 + s.x1) / 2, (s.y0 + s.y1) / 2, 'shed', 't-note', { rot: -90 });
    });
    P.slabs.filter((s) => s.kind === 'roof').forEach((s) => { b += R(s.x0, s.y0, s.x1 - s.x0, s.y1 - s.y0, s.id === 'mumtyRoof' ? 'd-room' : 'd-circ'); });
    P.skylights.forEach(({ r: sk, label }) => {
      b += R(sk[0], sk[1], sk[2] - sk[0], sk[3] - sk[1], 'd-glass') +
        label.split('\n').map((ln, i) => T((sk[0] + sk[2]) / 2, sk[3] + 0.7 + i * 0.6, ln, 't-note halo')).join('');
    });
    P.walls.filter((w) => w.kind === 'boundary').forEach((w) => { b += drawWall(w, 'd-wall-low'); });
    P.walls.filter((w) => w.kind === 'parapet' || w.base === P.LV.houseRoof).forEach((w) => { b += drawWall(w, 'd-wall'); });
    P.walls.filter((w) => w.base === P.LV.houseRoof && w.kind === 'wall' && w.ops.length).forEach((w) => { b += drawOpenings(w); });
    const tk = P.tank;
    b += C(tk.x, tk.y, tk.r, 'd-fx') + C(tk.x, tk.y, 0.35, 'd-thin') + T(tk.x, tk.y + 0.2, `${tk.litres} L`, 't-size');
    const mc = (P.mumty.x0 + P.mumty.x1) / 2;
    b += T(mc, P.mumty.y0 + 1.0, 'Mumty', 't-room halo') + T(mc, P.mumty.y1 - 1.4, 'roof +19\'-0"', 't-size halo');
    P.solar.forEach((s) => { b += solarTable(s); });
    (P.rwp || []).forEach(([x, y]) => { b += C(x, y, 0.22, 'd-accent'); });
    if (P.rwp && P.rwp[1]) b += T(P.rwp[1][0] + 0.45, P.rwp[1][1] + 0.15, 'RWP', 't-note', { anchor: 'start' });
    b += notes(P.roofNotes);
    b += dimH(0, 20, -1.2, '20\'-0"') + dimV(0, 45, -1.3, '45\'-0"');
    return svg('-4.2 -4.4 28.4 53.4', b + sides() + compass(22.3, -2.4), 'Roof plan with solar panels');
  }

  // ---------- room schedule table
  function roomTable() {
    const tb = document.querySelector('#room-table tbody');
    const foot = document.getElementById('room-foot');
    if (!tb) return;
    tb.innerHTML = P.rooms.map((r) => {
      const s = P.roomSize(r);
      const name = r.sub ? `${esc(r.name)} <span class="muted">(${esc(r.sub)})</span>` : esc(r.name);
      return `<tr><td><b>${name}</b></td><td class="num">${esc(r.sizeText || `${fmt(s.w)} × ${fmt(s.d)}`)}</td><td class="num">${Math.round(s.area)} sq ft</td><td>${esc(r.note || '')}</td></tr>`;
    }).join('');
    if (foot) foot.textContent = P.footNote || '';
  }

  const mount = (id, html) => { const el = document.getElementById(id); if (el) el.innerHTML = html; };
  mount('svg-plan', planSVG());
  mount('svg-roof', roofSVG());
  roomTable();

  window.DRAW2D = { R, L, C, T, PATH, svg, n, esc, dimH, dimV, drawWall, wallPieces };
})();
