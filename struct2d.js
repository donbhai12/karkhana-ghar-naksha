/* FINAL structure sheets from window.PLAN.struct:
 * S-01 pillar layout, S-02 neev (footing) plan, S-03 roof beam + slab plan,
 * S-04 details (footing + pillar section, wall section, pillar and beam cross-sections).
 * Plans use feet (x = North → South, y = back → road). Details are drawn K units per foot. */
(function () {
  'use strict';
  const P = window.PLAN;
  const D = window.DRAW2D;
  if (!P || !D || !P.struct) return;
  const { R, L, C, T, PATH, svg, n } = D;
  const S = P.struct;
  const LV = P.LV;
  const fmt = P.fmt;
  const VB = '-4.4 -4.7 29.2 52.6';

  // grid lines pass through the pillar centres
  const GXc = {}; const GYc = {};
  S.columns.forEach((c) => { GXc[c.id[0]] = c.x; GYc[c.id[1]] = c.y; });
  const xs = Object.keys(GXc).sort((a, b) => GXc[a] - GXc[b]).map((k) => [k, GXc[k]]);
  const rowsOf = (k) => S.columns.filter((c) => c.id[0] === k).map((c) => +c.id[1]);
  const TOP = new Set(xs.filter(([k]) => rowsOf(k).some((r) => r <= 2)).map(([k]) => k));
  const LOW = new Set(xs.filter(([k]) => rowsOf(k).some((r) => r >= 3)).map(([k]) => k));
  const ys = Object.keys(GYc).sort().map((k) => [k, GYc[k]]);
  const rect = (x0, y0, x1, y1, cls) => R(x0, y0, x1 - x0, y1 - y0, cls);
  const bubble = (x, y, s) => C(x, y, 0.62, 'd-paper') + C(x, y, 0.62, 'd-line') + T(x, y + 0.25, s, 't-grid');
  const isH = (bm) => bm.y0 === bm.y1;

  function base(walls) {
    let b = R(0, 0, 20, 45, 'd-paper') + R(0, 0, 20, 45, 'd-thin');
    if (walls) P.walls.filter((w) => w.base === 0).forEach((w) => { b += D.drawWall(w, 'd-ghost'); });
    xs.forEach(([k, x]) => {
      const rs = rowsOf(k);
      const hi = Math.max(...rs);
      if (TOP.has(k)) b += L(x, -2.3, x, hi >= 5 ? 46.0 : GYc[String(hi)] + 1.5, 'd-grid') + bubble(x, -3.05, k);
      else b += L(x, GYc[String(Math.min(...rs))] - 1.5, x, 46.3, 'd-grid') + bubble(x, 46.95, k);
    });
    ys.forEach(([k, y]) => { b += L(-2.3, y, 22.0, y, 'd-grid') + bubble(-3.05, y, k); });
    return b;
  }
  const ends = () => T(13.5, 47.6, 'WEST · ROAD', 't-big') + T(10, -4.15, 'EAST · piche', 't-note');
  function gridDims() {
    let b = '';
    const run = (keys, y) => { for (let i = 0; i < keys.length - 1; i++) b += D.dimH(GXc[keys[i]], GXc[keys[i + 1]], y, fmt(GXc[keys[i + 1]] - GXc[keys[i]])); };
    run(xs.map(([k]) => k).filter((k) => TOP.has(k)), -1.3);
    run(xs.map(([k]) => k).filter((k) => LOW.has(k)), 45.8);
    const yy = [0, ...ys.map(([, y]) => y), 45];
    for (let i = 0; i < yy.length - 1; i++) {
      const gap = yy[i + 1] - yy[i];
      b += D.dimV(yy[i], yy[i + 1], 21.3, gap < 1 ? '' : fmt(gap), 0.25);
    }
    return b;
  }
  const colRects = () => S.columns.map((c) => rect(c.x0, c.y0, c.x1, c.y1, 'd-col')).join('');
  function beamRect(bm, cls) {
    const t = S.beamTypes[bm.type];
    return isH(bm) ? rect(bm.x0, bm.y0 - t.b / 2, bm.x1, bm.y0 + t.b / 2, cls) : rect(bm.x0 - t.b / 2, bm.y0, bm.x0 + t.b / 2, bm.y1, cls);
  }
  // span midpoints of a beam between the pillars it rests on
  function spans(bm) {
    const h = isH(bm);
    const lo = h ? bm.x0 : bm.y0; const hi = h ? bm.x1 : bm.y1;
    const at = S.columns.filter((c) => (h ? Math.abs(c.y - bm.y0) < 0.6 : Math.abs(c.x - bm.x0) < 0.1))
      .map((c) => (h ? c.x : c.y)).filter((v) => v >= lo - 0.6 && v <= hi + 0.6).sort((a, b) => a - b);
    const pts = at.length >= 2 ? at : [lo, hi];
    const out = [];
    for (let i = 0; i < pts.length - 1; i++) out.push([(pts[i] + pts[i + 1]) / 2, pts[i + 1] - pts[i]]);
    return out;
  }

  // ---------- S-01 pillar layout
  function colsSVG() {
    let b = base(true);
    P.rooms.filter((r) => r.id !== 'fr').forEach((r) => {
      const x = (r.x0 + r.x1) / 2;
      let y = (r.y0 + r.y1) / 2;
      if (ys.some(([, gy]) => Math.abs(gy - y) < 0.8)) y += 1.6;
      b += T(x, y, r.name, 't-sub halo', r.rot ? { rot: -90 } : undefined);
    });
    b += colRects();
    S.columns.forEach((c) => {
      const right = c.x < 15 && !S.columns.some((o) => o !== c && Math.abs(o.y - c.y) < 0.6 && o.x > c.x && o.x - c.x < 4.5);
      const lx = right ? c.x1 + 0.3 : c.x0 - 0.3;
      const ly = c.y < 2 ? c.y1 + 0.75 : c.y > 40 ? c.y0 - 1.0 : c.y - 0.05;
      const a = right ? 'start' : 'end';
      b += T(lx, ly, c.id, 't-col halo', { anchor: a }) + T(lx, ly + 0.6, `${c.type} · ${c.ftg}`, 't-note halo', { anchor: a });
    });
    b += gridDims() + T(10.0, 43.3, 'Aage 3\'-0" khula · yahan koi pillar nahi', 't-note halo') + T(10.0, 44.1, 'Har pillar 9" × 12" · kinare wale ka bahri face = plot line', 't-note halo');
    return svg(VB, b + ends(), 'S-01 pillar layout with grid lines A to E and 1 to 5');
  }

  // ---------- S-02 neev (footing) plan
  function ftgSVG() {
    let b = base(false);
    b += rect(0, P.Y.karBack, 1.5, P.Y.building, 'd-pcc-line') + T(1.05, 31.5, 'boundary deewar ki neev 1\'-6"', 't-note halo', { rot: -90 });
    P.walls.filter((w) => w.t < 0.5).forEach((w) => {
      b += isH({ y0: w.a[1], y1: w.b[1] }) ? rect(w.a[0], w.a[1] - 0.5, w.b[0], w.a[1] + 0.5, 'd-pcc-line') : rect(w.a[0] - 0.5, w.a[1], w.a[0] + 0.5, w.b[1], 'd-pcc-line');
    });
    const sep = P.items.find((i) => i.t === 'septic');
    b += rect(sep.x, sep.y, sep.x + sep.w, sep.y + sep.d, 'd-dash') + T(sep.x + sep.w / 2, sep.y + sep.d / 2, 'septic', 't-note halo');
    const bore = P.items.find((i) => i.t === 'bore');
    b += C(bore.x + 0.3, bore.y + 0.3, 0.35, 'd-glass') + T(bore.x + 1.0, bore.y + 0.45, 'bore', 't-note', { anchor: 'start' });
    S.columns.forEach((c) => {
      const f = S.ftgTypes[c.ftg];
      const x0 = c.fx - f.s / 2; const y0 = c.fy - f.s / 2;
      b += rect(Math.max(0, x0 - S.PCC), Math.max(0, y0 - S.PCC), Math.min(20, x0 + f.s + S.PCC), Math.min(45, y0 + f.s + S.PCC), 'd-pcc-line');
      b += R(x0, y0, f.s, f.s, 'd-conc') + R(x0, y0, f.s, f.s, 'd-thin');
    });
    S.beams.filter((bm) => bm.type === 'PB').forEach((bm) => { b += beamRect(bm, 'd-pb'); });
    S.machineBeds.forEach((m) => { b += rect(m.x, m.y, m.x + m.w, m.y + m.d, 'd-dash') + T(m.x + m.w / 2, m.y + m.d + 0.65, m.label, 't-note halo'); });
    b += colRects();
    S.columns.forEach((c) => {
      const f = S.ftgTypes[c.ftg];
      const lx = c.x + (c.fx >= c.x ? 1.3 : -1.3);
      const ly = c.y + (c.fy >= c.y ? 1.45 : -1.25);
      b += T(lx, ly, c.ftg, 't-col halo') + T(lx, ly + 0.55, `${fmt(f.s)}`, 't-note halo');
    });
    b += gridDims();
    return svg(VB, b + ends(), 'S-02 neev plan with footings F1 F2 F3 and plinth beams');
  }

  // ---------- S-03 roof beam + slab plan
  // slab panels between beams (numbers = secondary beam lines: SB at x 7.125, seedhi beam STB at y 18.79)
  const STBY = (S.beams.find((bm) => bm.type === 'STB') || {}).y0 || 18.79;
  const PANELS = [
    { name: 'S1', at: [5.3, 4.0], x0: 'A', x1: 'C', y0: '1', y1: '2', way: 'do-taraf' },
    { name: 'S2', at: [14.9, 4.0], x0: 'C', x1: 'E', y0: '1', y1: '2', way: 'do-taraf' },
    { name: 'S3', at: [10.1, 19.2], x0: S.SBX, x1: 'D', y0: '2', y1: '3', way: 'ek-taraf' },
    { name: 'S4', at: [15.9, 16.6], x0: 'D', x1: 'E', y0: '2', y1: '3', way: 'ek-taraf' },
    { name: 'S5', at: [3.75, 20.9], x0: 'A', x1: S.SBX, y0: STBY, y1: '3', way: 'do-taraf' },
    { name: 'S6', at: [12.9, 28.4], x0: 'B', x1: 'E', y0: '3', y1: '4', way: 'do-taraf' },
    { name: 'S7', at: [12.9, 37.4], x0: 'B', x1: 'E', y0: '4', y1: '5', way: 'do-taraf' },
  ];
  const gy = (k) => (typeof k === 'number' ? k : GYc[k]);
  const gx = (k) => (typeof k === 'number' ? k : GXc[k]);
  function beamsSVG() {
    let b = base(false);
    P.slabs.filter((s) => s.kind === 'roof' && s.id !== 'mumtyRoof').forEach((s) => { b += rect(s.x0, s.y0, s.x1, s.y1, 'd-circ'); });
    [P.stairHole, ...P.skylights.map((s) => s.r)].forEach((h) => {
      b += rect(h[0], h[1], h[2], h[3], 'd-paper') + rect(h[0], h[1], h[2], h[3], 'd-thin') + L(h[0], h[1], h[2], h[3], 'd-hair') + L(h[0], h[3], h[2], h[1], 'd-hair');
    });
    const M = P.mumty;
    b += rect(M.x0, M.y0, M.x1, M.y1, 'd-dash');
    const roofBeam = (bm) => bm.type[0] === 'R' || bm.type === 'SB' || bm.type === 'STB';
    S.beams.filter(roofBeam).forEach((bm) => { b += beamRect(bm, 'd-beam'); });
    b += colRects();
    S.beams.filter(roofBeam).forEach((bm) => {
      spans(bm).forEach(([mid]) => {
        b += isH(bm) ? T(mid, bm.y0 - 0.55, bm.type, 't-beam halo')
          : T(bm.x0 + (bm.x0 < 10 ? 0.95 : -0.62), mid, bm.type, 't-beam halo', { rot: -90 });
      });
    });
    PANELS.forEach((p) => {
      const w = gx(p.x1) - gx(p.x0); const d = gy(p.y1) - gy(p.y0);
      b += T(p.at[0], p.at[1], `Slab ${p.name}`, 't-room halo') + T(p.at[0], p.at[1] + 0.7, `${fmt(w)} × ${fmt(d)} c/c`, 't-size halo') +
        T(p.at[0], p.at[1] + 1.3, `5" moti · ${p.way}`, 't-note halo');
    });
    b += T(3.75, 14.5, 'Seedhi ka khula', 't-note halo') + T(3.75, 15.1, '(mumty ke neeche)', 't-note halo') + T(9.75, 14.65, 'roshandan', 't-note halo') +
      T(3.75, 23.4, 'mumty +19\'-0" (MB)', 't-note halo') + T(13.0, 31.4, '+11\'-6" · ghar + hall ek level', 't-size halo');
    b += gridDims();
    return svg(VB, b + ends(), 'S-03 roof beam and slab plan');
  }

  // ---------- S-04 details
  const barsTxt = (txt) => steelOf(txt).map(([k, dia]) => `${k}×${dia}`).join('+');
  const inch = (ft) => `${Math.round(ft * 12)}"`;
  const steelOf = (txt) => [...String(txt).matchAll(/(\d+)\s*nos?\s*(\d+)\s*mm/g)].map((m) => [+m[1], +m[2]]);
  function scaled(K) {
    const X = (v) => v * K; const Z = (h) => -h * K;
    return {
      X, Z,
      bx: (x0, x1, h0, h1, cls) => R(X(x0), Z(h1), (x1 - x0) * K, (h1 - h0) * K, cls),
      ln: (x0, h0, x1, h1, cls) => L(X(x0), Z(h0), X(x1), Z(h1), cls),
      dot: (x, h, r) => C(X(x), Z(h), r, 'd-bar'),
      txt: (x, h, s, cls, a) => T(X(x), Z(h), s, cls || 't-dim halo', { anchor: a || 'start' }),
      lead(x0, h0, x1, h1, s) { return this.ln(x0, h0, x1, h1, 'd-dim') + this.txt(x1 + 0.12, h1 - 0.12, s); },
      leadL(x0, h0, x1, h1, s) { return this.ln(x0, h0, x1, h1, 'd-dim') + this.txt(x1 - 0.12, h1 - 0.12, s, 't-dim halo', 'end'); },
      lv(x, h, s) {
        return PATH(`M${n(X(x))} ${n(Z(h))} l-0.28 -0.34 l0.56 0 Z`, 'd-amber') + L(X(x) - 0.7, Z(h), X(x) + 0.7, Z(h), 'd-dim') +
          T(X(x) - 0.85, Z(h) + 0.2, s, 't-dim', { anchor: 'end' });
      },
    };
  }

  // Footing + pillar (F1 shown; F2 / F3 only change the size)
  function ftgSecSVG() {
    const g = scaled(2);
    const f = S.ftgTypes.F1; const hf = f.s / 2; const fb = S.FTG_BOTTOM; const ft = fb + f.t;
    let b = g.bx(-4.6, 4.6, -5.95, 0, 'd-earth') + g.ln(-4.6, 0, 4.6, 0, 'd-line');
    b += g.bx(-hf - S.PCC, hf + S.PCC, fb - S.PCC, fb, 'd-pcc') + g.bx(-hf - S.PCC, hf + S.PCC, fb - S.PCC, fb, 'd-thin');
    b += g.bx(-hf, hf, fb, ft, 'd-conc') + g.bx(-hf, hf, fb, ft, 'd-thin');
    b += g.bx(-3.3, 3.3, 0.25, 1.25, 'd-conc') + g.bx(-3.3, 3.3, 0.25, 1.25, 'd-thin');
    b += g.bx(-3.3, 3.3, 0, 0.25, 'd-pcc');
    b += g.bx(-0.5, 0.5, ft, 2.4, 'd-colcut') + g.bx(-0.5, 0.5, ft, 2.4, 'd-thin');
    // steel: footing mesh with up-bends, pillar bars with 12" L, rings, plinth beam bars
    const cov = 2 / 12; const hb = fb + cov;
    b += PATH(`M${n(g.X(-hf + 0.25))} ${n(g.Z(hb + 0.5))} L${n(g.X(-hf + 0.25))} ${n(g.Z(hb))} L${n(g.X(hf - 0.25))} ${n(g.Z(hb))} L${n(g.X(hf - 0.25))} ${n(g.Z(hb + 0.5))}`, 'd-steel');
    for (let x = -hf + 0.4; x < hf - 0.3; x += 5 / 12) b += g.dot(x, hb + 0.09, 0.09);
    [-1, 1].forEach((sgn) => {
      const x = sgn * 0.33;
      b += PATH(`M${n(g.X(x + sgn))} ${n(g.Z(hb + 0.18))} L${n(g.X(x))} ${n(g.Z(hb + 0.18))} L${n(g.X(x))} ${n(g.Z(2.4))}`, 'd-steel');
    });
    for (let h = ft + 0.25; h < 2.35; h += (h < ft + 2 || (h > -0.9 && h < 2.4)) ? 1 / 3 : 0.5) b += g.ln(-0.4, h, 0.4, h, 'd-steel-t');
    [0.25 + 0.15, 1.25 - 0.15].forEach((h) => { b += g.ln(-3.3, h, 3.3, h, 'd-steel'); });
    // labels
    b += g.lead(2.4, fb - 0.12, 3.0, fb - 0.55, 'PCC 1:4:8 · 3" moti, 3" bahar');
    b += g.lead(1.6, hb, 3.0, fb + 0.35, 'Jaal 12 mm @ 5" dono taraf, cover 2"');
    b += g.lead(2.2, fb + 0.95, 3.0, fb + 1.05, `F1 ${fmt(f.s)} × ${fmt(f.s)} × ${fmt(f.t)} · M20`);
    b += g.lead(-1.0, hb + 0.18, 3.0, -2.2, 'Sariya ka L-mod 12" (jaal pe)');
    b += g.lead(0.5, -1.4, 3.0, -1.35, 'Pillar P1 9" × 12": 6 nos 12 mm');
    b += g.lead(0.4, -0.6, 3.0, -0.55, 'Ring 8 mm @ 6" (joint pe 4")');
    b += g.lead(2.6, 1.1, 3.0, 1.75, 'Plinth beam 9" × 12"');
    b += g.txt(-0.2, 2.65, 'pillar upar jaata hai', 't-note', 'middle');
    b += g.lv(-5.0, ft, `${fmt(ft)}`) + g.lv(-5.0, fb, `${fmt(fb)} (PCC ${fmt(fb - S.PCC)})`) + g.lv(-5.0, 0, '±0 zameen') + g.lv(-5.0, 1.25, '+1\'-3" PB top') ;
    b += D.dimH(g.X(-hf), g.X(hf), g.Z(fb - 0.75), `${fmt(f.s)} (F1)`);
    b += D.dimV(g.Z(0), g.Z(fb - S.PCC), g.X(-3.9), `khudai ${fmt(-(fb - S.PCC))}`);
    return svg(`${n(g.X(-10.2))} ${n(g.Z(3.2))} ${n(g.X(20.8))} ${n(g.X(9.9))}`, b, 'S-04A footing and pillar section');
  }

  // Typical 9" wall from plinth beam to parapet (Kamra 1 back wall at W1)
  function wallSecSVG() {
    const g = scaled(2);
    const RF = LV.houseRoof; const t = 0.75;
    let b = g.bx(-2.6, 0, -1.0, 0, 'd-earth') + g.bx(t, 6.2, -1.0, 0, 'd-earth') + g.ln(-2.6, 0, 0, 0, 'd-line');
    b += g.bx(t, 6.2, 0, 1.125, 'd-earth') + g.bx(t, 6.2, 1.125, 1.375, 'd-pcc') + g.bx(t, 6.2, 1.375, 1.5, 'd-fx');
    b += g.bx(0, t, 0, 0.25, 'd-pcc') + g.bx(0, t, 0.25, 1.25, 'd-conc') + g.bx(0, t, 0.25, 1.25, 'd-thin') + g.bx(-0.05, t + 0.05, 1.25, 1.375, 'd-amber');
    b += g.bx(0, t, 1.375, 4.5, 'd-room') + g.bx(0, t, 1.375, 4.5, 'd-thin');
    b += g.bx(-0.05, t + 0.12, 4.42, 4.55, 'd-fx') + g.bx(0.3, 0.45, 4.55, 8.5, 'd-glass');
    b += g.bx(0, t, 8.5, 9.0, 'd-conc') + g.bx(0, t, 8.5, 9.0, 'd-thin');
    b += g.bx(0, t, 9.0, RF - 1.25, 'd-room') + g.bx(0, t, 9.0, RF - 1.25, 'd-thin');
    b += g.bx(0, t, RF - 1.25, RF, 'd-conc') + g.bx(0, 6.2, RF - LV.slab, RF, 'd-conc') + g.ln(0, RF - LV.slab, 6.2, RF - LV.slab, 'd-thin') + g.ln(0, RF, 6.2, RF, 'd-thin');
    b += g.ln(t, RF - 1.25, t, RF - LV.slab, 'd-thin') + g.ln(0, RF - 1.25, t, RF - 1.25, 'd-thin');
    b += g.bx(t, 6.2, RF, RF + 0.3, 'd-pcc') + g.bx(0, t, RF, RF + 2.75, 'd-room') + g.bx(0, t, RF, RF + 2.75, 'd-thin');
    b += g.bx(-0.1, t + 0.1, RF + 2.75, RF + 3.0, 'd-conc') + g.bx(-0.1, t + 0.1, RF + 2.75, RF + 3.0, 'd-thin');
    // bars: plinth beam, lintel band, roof beam, slab
    const bars4 = (h0, h1) => [[0.17, h0 + 0.15], [0.58, h0 + 0.15], [0.17, h1 - 0.15], [0.58, h1 - 0.15]].map(([x, h]) => g.dot(x, h, 0.11)).join('') +
      g.bx(0.1, 0.65, h0 + 0.08, h1 - 0.08, 'd-steel-t');
    b += bars4(0.25, 1.25) + bars4(8.5, 9.0) + bars4(RF - 1.25, RF);
    b += g.ln(0.2, RF - LV.slab + 0.1, 6.2, RF - LV.slab + 0.1, 'd-steel') + g.ln(0.2, RF - 0.1, 2.4, RF - 0.1, 'd-steel');
    // labels (right) and levels (left)
    const at = 6.6;
    b += g.lead(0.75, RF + 2.0, at, RF + 2.3, 'Parapet 9" × 3\'-0" + coping');
    b += g.lead(3.0, RF + 0.15, at, RF + 1.0, 'Waterproofing + brick-bat coba (dhalan)');
    b += g.lead(3.6, RF - 0.2, at, RF - 0.3, 'Slab 5" · 10 mm @ 6" + 8 mm @ 7"');
    b += g.lead(0.6, RF - 0.9, at, RF - 1.15, 'Roof beam RB1 9" × 15"');
    b += g.lead(0.6, 9.6, at, 9.4, 'Eent 9" (1:6) + plaster 12 mm');
    b += g.lead(0.7, 8.75, at, 8.5, 'Lintel band 9" × 6" · 4 nos 10 mm');
    b += g.lead(0.45, 6.5, at, 6.6, 'Khidki W1 3\'-0" × 4\'-0"');
    b += g.lead(0.85, 4.5, at, 4.4, 'Sill +4\'-6" (farsh se 3\'-0")');
    b += g.lead(3.0, 1.45, at, 2.4, 'Tile + 1" masala + PCC 3"');
    b += g.lead(4.0, 0.6, at, 0.6, 'Mitti bharai, 6" tah me dabake');
    b += g.leadL(0.2, 1.31, -0.9, 2.5, 'DPC (bitumen 2 coat)') + g.leadL(0.1, 0.7, -0.9, 1.1, 'Plinth beam 9" × 12"');
    b += g.lv(-3.0, RF + 3.0, '+14\'-6"') + g.lv(-3.0, RF, '+11\'-6"') + g.lv(-3.0, 9.0, '+9\'-0"') + g.lv(-3.0, 8.5, '+8\'-6"') +
      g.lv(-3.0, 4.5, '+4\'-6"') + g.lv(-3.0, 1.5, '+1\'-6" farsh') + g.lv(-3.0, 0, '±0');
    return svg(`${n(g.X(-6.2))} ${n(g.Z(15.6))} ${n(g.X(20.4))} ${n(g.X(17.0))}`, b, 'S-04B typical wall section from plinth beam to parapet');
  }

  // Pillar cross-sections P1, P2 (9" × 12")
  function colSecSVG() {
    const K = 4; let b = '';
    [['P1', 1.0], ['P2', 15.0]].forEach(([id, x0]) => {
      const ty = S.colTypes[id];
      const w = 0.75 * K; const d = 1.0 * K; const cv = (1.5 / 12) * K;
      b += R(x0, 0, w, d, 'd-conc') + R(x0, 0, w, d, 'd-line') + R(x0 + cv, cv, w - 2 * cv, d - 2 * cv, 'd-steel-t', ' rx="0.18"');
      const pts = [[x0 + cv + 0.22, cv + 0.22], [x0 + w - cv - 0.22, cv + 0.22], [x0 + cv + 0.22, d - cv - 0.22], [x0 + w - cv - 0.22, d - cv - 0.22]];
      if (ty.bars === 6) { pts.push([x0 + cv + 0.22, d / 2], [x0 + w - cv - 0.22, d / 2]); b += L(x0 + cv + 0.22, d / 2, x0 + w - cv - 0.22, d / 2, 'd-steel-t'); }
      pts.forEach(([x, y]) => { b += C(x, y, 0.2, 'd-bar'); });
      b += D.dimH(x0, x0 + w, -0.5, '9"', 0.2) + D.dimV(0, d, x0 - 0.45, '12"', 0.2);
      b += T(x0 + w + 0.7, 0.7, `${id} · 9" × 12"`, 't-col', { anchor: 'start' }) + T(x0 + w + 0.7, 1.5, ty.text, 't-dim', { anchor: 'start' }) +
        T(x0 + w + 0.7, 2.2, 'ring 8 mm @ 6"', 't-dim', { anchor: 'start' }) +
        T(x0 + w + 0.7, 2.9, ty.bars === 6 ? '+ beech me link 8 mm' : 'cover 1½"', 't-note', { anchor: 'start' }) +
        T(x0 + w + 0.7, 3.55, ty.bars === 6 ? 'cover 1½"' : '', 't-note', { anchor: 'start' });
    });
    return svg('-0.6 -1.4 28.4 6.2', b, 'S-04C pillar cross-sections P1 and P2');
  }

  // Beam cross-sections
  function beamSecSVG() {
    const K = 4; let b = ''; let x0 = 1.0;
    ['PB', 'RB1', 'RB2', 'RB4', 'LB'].forEach((id) => {
      const bt = S.beamTypes[id];
      const w = bt.b * K; const d = bt.d * K; const cv = 0.33;
      b += R(x0, 0, w, d, 'd-conc') + R(x0, 0, w, d, 'd-line') + R(x0 + cv, cv, w - 2 * cv, d - 2 * cv, 'd-steel-t', ' rx="0.15"');
      const row = (list, y) => {
        const nb = list.reduce((s, [k]) => s + k, 0);
        let i = 0;
        list.forEach(([k, dia]) => { for (let j = 0; j < k; j++, i++) b += C(x0 + cv + 0.2 + ((w - 2 * cv - 0.4) * i) / Math.max(1, nb - 1), y, dia >= 16 ? 0.26 : 0.2, 'd-bar'); });
      };
      row(steelOf(bt.bot), d - cv - 0.2);
      row(steelOf(bt.top), cv + 0.2);
      const label = id === 'PB' ? 'PB / MB / STB' : id === 'RB4' ? 'RB4 / SB' : id;
      const y0 = 9.0;
      b += T(x0 + w / 2, -0.45, `${inch(bt.b)} × ${inch(bt.d)}`, 't-dim', {}) + T(x0 + w / 2, y0 + 0.95, label, 't-col', {}) +
        T(x0 + w / 2, y0 + 1.75, `N ${barsTxt(bt.bot)}`, 't-dim', {}) +
        T(x0 + w / 2, y0 + 2.55, `U ${barsTxt(bt.top)}`, 't-dim', {}) + T(x0 + w / 2, y0 + 3.35, `ring ${bt.st.split(',')[0].replace(' c/c', '').replace(' mm @ ', '@')}`, 't-dim', {});
      x0 += w + 4.3;
    });
    return svg('-1.4 -1.5 39.0 15.6', b + T(1.0, 13.6, 'N = neeche ki sariya · U = upar ki sariya · 2×12 = 2 nos 12 mm', 't-note', { anchor: 'start' }), 'S-04D beam cross-sections');
  }

  const mount = (id, html) => { const el = document.getElementById(id); if (el) el.innerHTML = html; };
  mount('svg-cols', colsSVG());
  mount('svg-ftg', ftgSVG());
  mount('svg-beams', beamsSVG());
  mount('svg-ftgsec', ftgSecSVG());
  mount('svg-wallsec', wallSecSVG());
  mount('svg-colsec', colSecSVG());
  mount('svg-beamsec', beamSecSVG());
})();
