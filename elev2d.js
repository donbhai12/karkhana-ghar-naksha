/* 2D drawings: front elevation, section B-B (Kamra 2 → bathroom → kitchen + W3 → chakki hall, with footings and beams)
 * and section C-C (seedhi: latrine under the 6' landing, its door, bore + nal). SVG y = -height, so road level sits on y = 0.
 * Horizontal axis of the sections = plan y (East / back on the left, West / road on the right). Units: feet. */
(function () {
  'use strict';
  const P = window.PLAN;
  const D = window.DRAW2D;
  if (!P || !D) return;
  const { R, L, T, PATH, svg, n } = D;
  const LV = P.LV;
  const Y = P.Y;
  const S = P.struct;
  const fmt = P.fmt;
  const SIN = Math.sin((18 * Math.PI) / 180);
  const COS = Math.cos((18 * Math.PI) / 180);
  const H = LV.house;
  const RF = LV.houseRoof;
  const PAR = RF + LV.parapet;
  const M = P.mumty;
  const RS = RF - LV.slab;
  const MS = LV.mumtyRoof - LV.slab;

  const box = (x0, x1, h0, h1, cls) => R(x0, -h1, x1 - x0, h1 - h0, cls);
  const solid = (x0, x1, h0, h1) => box(x0, x1, h0, h1, 'd-fx') + box(x0, x1, h0, h1, 'd-line');
  const conc = (x0, x1, h0, h1) => box(x0, x1, h0, h1, 'd-conc') + box(x0, x1, h0, h1, 'd-thin');
  const hair = (x0, x1, h0, h1) => box(x0, x1, h0, h1, 'd-hair');
  const hline = (x0, x1, h, cls) => L(x0, -h, x1, -h, cls);
  const poly = (pts, cls, open) => PATH(pts.map(([a, h], i) => `${i ? 'L' : 'M'}${n(a)} ${n(-h)}`).join(' ') + (open ? '' : ' Z'), cls);
  const solarOf = (id) => P.solar.find((s) => s.id === id);
  const hHighOf = (s) => s.roof + s.low + P.PANEL.l * SIN * s.nX;
  const wallOf = (id) => P.walls.find((w) => w.id === id);
  const opOf = (wallId, tag) => wallOf(wallId).ops.find((o) => o.tag === tag);
  const itemOf = (t) => P.items.find((it) => it.t === t);
  const note = (y, h, s, anchor) => T(y, -h, s, 't-note halo', { anchor });

  function levelTag(x, h, label, anchor) {
    const a = anchor || 'start';
    return PATH(`M${n(x)} ${n(-h)} l-0.25 -0.3 l0.5 0 Z`, 'd-amber') + hline(x - 0.6, x + 0.6, h, 'd-dim') +
      T(x + (a === 'start' ? 0.75 : -0.75), -h + 0.18, label, 't-dim', { anchor: a });
  }
  function solarProfile(s, legsFrom) {
    const lp = P.PANEL.l * COS * s.nX;
    const hLow = s.roof + s.low;
    const hHigh = hHighOf(s);
    const x0 = s.x0; const x1 = s.x0 + lp;
    let out = PATH(`M${n(x0)} ${n(-hHigh)} L${n(x1)} ${n(-hLow)} L${n(x1)} ${n(-hLow + 0.18)} L${n(x0)} ${n(-hHigh + 0.18)} Z`, 'd-solar');
    [x0 + 0.35, (x0 + x1) / 2, x1 - 0.35].forEach((lx) => {
      out += L(lx, -legsFrom, lx, -(hHigh - ((lx - x0) / lp) * (hHigh - hLow) - 0.18), 'd-line');
    });
    return out;
  }
  function solarCut(s, X, legsFrom) {
    const lp = P.PANEL.l * COS * s.nX;
    if (X < s.x0 || X > s.x0 + lp) return '';
    const h = hHighOf(s) - ((X - s.x0) / lp) * (P.PANEL.l * SIN * s.nX);
    const y1 = s.y0 + s.nY * (P.PANEL.w + s.gap);
    let out = box(s.y0, y1, h - 0.18, h, 'd-solar');
    [s.y0 + 0.1, (s.y0 + y1) / 2, y1 - 0.1].forEach((y) => { out += L(y, -legsFrom, y, -(h - 0.18), 'd-line'); });
    return out;
  }
  function cutWall(y, t, h0, h1, gaps) {
    let cur = h0; let out = '';
    (gaps || []).forEach(([g0, g1]) => { if (g0 > cur) out += box(y - t / 2, y + t / 2, cur, g0, 'd-wall'); cur = g1; });
    if (cur < h1) out += box(y - t / 2, y + t / 2, cur, h1, 'd-wall');
    return out;
  }
  const ground = (y0, y1) => R(y0, 0, y1 - y0, 6.1, 'd-earth') + hline(y0, y1, 0, 'd-line');
  const ends = (y1) => T(0.6, 7.6, 'EAST · piche', 't-note', { anchor: 'start' }) + T(y1, 7.6, 'WEST · road', 't-note', { anchor: 'end' });

  // Footings, column stubs and every beam that an x = X cut passes through (between ymin and ymax)
  function structCut(X, ymin, ymax) {
    let b = '';
    S.columns.forEach((c) => {
      const f = S.ftgTypes[c.ftg];
      if (X < c.fx - f.s / 2 || X > c.fx + f.s / 2 || c.fy < ymin || c.fy > ymax) return;
      const y0 = c.fy - f.s / 2; const y1 = c.fy + f.s / 2;
      const p0 = Math.max(0, y0 - 0.25); const p1 = Math.min(45, y1 + 0.25);
      b += box(p0, p1, S.FTG_BOTTOM - S.PCC, S.FTG_BOTTOM, 'd-pcc') + box(p0, p1, S.FTG_BOTTOM - S.PCC, S.FTG_BOTTOM, 'd-thin');
      b += conc(y0, y1, S.FTG_BOTTOM, c.fTop);
      b += hline(y0 + 0.17, y1 - 0.17, S.FTG_BOTTOM + 0.2, 'd-steel');
      for (let y = y0 + 0.3; y < y1 - 0.2; y += 0.42) b += box(y - 0.04, y + 0.04, S.FTG_BOTTOM + 0.26, S.FTG_BOTTOM + 0.34, 'd-bar');
      b += box(c.y0, c.y1, c.fTop, 0, 'd-colcut');
      b += T((y0 + y1) / 2, -(S.FTG_BOTTOM - S.PCC) + 0.75, `${c.ftg} · ${fmt(f.s)}`, 't-dim halo');
    });
    S.beams.forEach((bm) => {
      if (bm.y0 !== bm.y1 || X < Math.min(bm.x0, bm.x1) || X > Math.max(bm.x0, bm.x1) || bm.y0 < ymin || bm.y0 > ymax) return;
      const t = S.beamTypes[bm.type];
      b += conc(bm.y0 - t.b / 2, bm.y0 + t.b / 2, bm.top - t.d, bm.top);
    });
    return b;
  }

  // ---------- Front elevation (looking East from the road; North on the left)
  function elevationSVG() {
    const GX1 = 6.0; // gallery | hall line
    const sh = opOf('kW', 'R1');
    let b = R(-2.5, 0, 25, 1.4, 'd-circ') + hline(-2.5, 22.5, 0, 'd-line') + T(10, 1.05, 'ROAD', 't-note');
    // far back, 21' inside the gallery: house front wall with D1 and its chajja; mumty + tank + S2 above
    b += box(0, GX1, 0, RF, 'd-circ') + box(0, GX1, 0, RF, 'd-hair');
    const d1 = opOf('hW', 'D1');
    b += box(d1.s, d1.e, d1.sill, d1.head, 'd-fx') + box(d1.s, d1.e, d1.sill, d1.head, 'd-thin') + L((d1.s + d1.e) / 2, -d1.sill, (d1.s + d1.e) / 2, -d1.head, 'd-hair');
    b += box(0.75, GX1, 9.0, 9.25, 'd-wall');
    b += box(M.x0, M.x1, RF, LV.mumtyRoof, 'd-room') + box(M.x0, M.x1, RF, LV.mumtyRoof, 'd-thin');
    const v5 = opOf('mW', 'V5');
    b += box(v5.s, v5.e, v5.sill, v5.head, 'd-glass') + box(v5.s, v5.e, v5.sill, v5.head, 'd-thin');
    b += box(M.x0 - 0.2, M.x1 + 0.2, MS, LV.mumtyRoof, 'd-wall');
    const tk = P.tank;
    b += box(tk.x - 1.4, tk.x + 1.4, LV.mumtyRoof, tk.base, 'd-line') +
      R(tk.x - tk.r, -(tk.base + tk.h), tk.r * 2, tk.h, 'd-wall', ' rx="0.4"') + T(tk.x, -(tk.base + tk.h) - 0.3, `Tanki ${tk.litres} L`, 't-note halo');
    b += solarProfile(solarOf('S2'), LV.mumtyRoof);
    // front plane: boundary wall + gate of the gallery
    b += box(0, 0.75, 0, LV.boundary + 0.4, 'd-room') + box(0, 0.75, 0, LV.boundary + 0.4, 'd-thin');
    const g = itemOf('gate');
    b += box(g.x, g.x + g.w, 0.15, 6.0, 'd-thin');
    for (let x = g.x + 0.3; x < g.x + g.w; x += 0.3) b += L(x, -0.15, x, -6.0, 'd-hair');
    // front plane: chakki hall — plinth, pillars B5 / E5, shutter, beam, parapet, board
    b += box(GX1, 20, 0, PAR, 'd-room') + box(GX1, 20, 0, PAR, 'd-line');
    b += box(GX1 - 0.2, 20.2, RF - LV.slab, RF, 'd-wall') + box(GX1 - 0.1, 20.1, PAR - 0.25, PAR, 'd-wall');
    b += box(GX1, 20, 0, LV.open, 'd-circ');
    [[GX1, GX1 + 0.75], [19.25, 20]].forEach(([a, c]) => { b += box(a, c, LV.open, RF - LV.slab, 'd-hair'); });
    const mid = (sh.s + sh.e) / 2;
    b += box(sh.s, sh.e, LV.open, sh.head, 'd-fx');
    for (let h = LV.open + 0.35; h < sh.head; h += 0.35) b += hline(sh.s, sh.e, h, 'd-hair');
    b += box(mid - 0.6, mid + 0.6, 1.4, 1.65, 'd-wall') + box(sh.s - 0.2, sh.e + 0.2, sh.head, sh.head + 0.6, 'd-wall');
    const sg = P.sign;
    b += box(sg.x - 5, sg.x + 5, sg.h - 0.685, sg.h + 0.685, 'd-sign') + T(sg.x, -(sg.h - 0.3), 'AATA CHAKKI · OIL MILL', 't-sign');
    const s1 = solarOf('S1'); const s1h = hHighOf(s1);
    b += solarProfile(s1, PAR);
    b += box(0, 20, 0, LV.apron, 'd-open') + hline(0, 20, LV.apron, 'd-line'); // 3' open strip in front, +0'-4"
    b += levelTag(-1.0, 0, '±0 road', 'end') + levelTag(21.2, LV.open, '+0\'-9"') + levelTag(21.2, sh.head, `+${fmt(sh.head)}`) +
      levelTag(21.2, RF, '+11\'-6"') + levelTag(21.2, PAR, '+14\'-6"') + levelTag(21.2, s1h, `+${fmt(s1h)}`);
    b += levelTag(-1.0, LV.boundary, `+${fmt(LV.boundary)}`, 'end') + levelTag(-1.0, RF, '+11\'-6"', 'end') + levelTag(-1.0, LV.mumtyRoof, '+19\'-0"', 'end');
    b += T(g.x + g.w / 2, 1.05, `Gate ${fmt(g.w)}`, 't-note') + T(mid, -5.2, `Rolling shutter ${fmt(sh.e - sh.s)} × ${fmt(sh.head - sh.sill)}`, 't-size halo') +
      T(3.4, -10.2, 'Gallery 5\'-3"', 't-note halo') + T((d1.s + d1.e) / 2, -4.6, 'D1 (andar)', 't-tag halo') + T(3.2, -13.4, 'Mumty', 't-note halo') +
      T(s1.x0 + (P.PANEL.l * COS * s1.nX) / 2, -(s1h + 0.6), 'Solar S1 (oonche frame pe)', 't-note halo');
    b += D.dimH(0, 20, 2.5, '20\'-0"');
    return svg('-6 -25.8 32 29', b, 'Front elevation from the road');
  }

  // ---------- Section B-B at x = sectionX (looking South): Kamra 2 → bathroom → kitchen + W3 → chakki hall → shutter
  function sectionSVG() {
    const X = P.sectionX;
    const sh = opOf('kW', 'R1');
    let b = ground(-2, 47) + box(0, Y.karBack, 0, H, 'd-work') + hline(0, Y.karBack, H, 'd-line') +
      box(Y.karBack, Y.building, 0, LV.open, 'd-work') + hline(Y.karBack, Y.building, LV.open, 'd-line') +
      box(Y.building, 45, 0, LV.apron, 'd-work') + hline(Y.building, 45, LV.apron, 'd-line');
    // beyond the cut (looking South): bathroom jaali, kitchen platform + stove + chimney, machines on the South wall
    const v2 = opOf('hS', 'V2'); const v3 = opOf('hS', 'V3');
    b += hair(v2.s, v2.e, v2.sill, v2.head) + note((v2.s + v2.e) / 2, v2.head + 0.3, 'V2 jaali') + hair(12.1, 12.9, H + 3.0, H + 3.3) + note(12.5, H + 3.6, 'nal');
    b += hair(v3.s, v3.e, v3.sill, v3.head) + hair(16.75, 21.6, H, H + 2.67) + hair(17.9, 20.2, H + 2.67, H + 2.85) + hair(17.7, 20.4, H + 4.7, H + 5.4);
    b += note(19.6, H + 3.2, 'platform 2\'-8"') + note(19.05, H + 4.2, 'chimney → V3');
    b += hair(28.0, 33.7, LV.open, LV.open + 4.2) + note(30.85, LV.open + 4.55, 'oil expeller (peeche)');
    b += hair(34.2, 36.2, LV.open, LV.open + 3.5) + note(35.2, LV.open + 3.85, 'filter') + hair(36.7, 38.2, 5.0, 7.0) + note(37.45, 7.35, 'DB');
    b += hair(38.3, 41.0, LV.open, LV.open + 3.0) + note(39.65, LV.open + 3.35, 'counter');
    const s1 = solarOf('S1'); const s1y = s1.y0 + s1.nY * (P.PANEL.w + s1.gap);
    b += solarCut(s1, X, RF);
    // cut: Kamra 2 bed, kitchen front platform with sink, drum, khali bags
    b += solid(0.85, 7.35, H, H + 1.6) + solid(0.85, 1.15, H + 1.6, H + 3.2) + note(4.1, H + 1.95, 'bed');
    b += solid(21.6, 23.6, H, H + 2.67) + note(22.6, H + 3.0, 'sink');
    b += solid(24.6, 26.5, LV.open, LV.open + 2.9) + note(25.55, LV.open + 3.25, 'tel drum');
    b += solid(29.6, 31.0, LV.open, LV.open + 2.0) + note(30.3, LV.open + 2.35, 'khali');
    // sight line from the sink through W3 into the hall
    const eye = [22.6, H + 5.1];
    [[30.5, LV.open + 4.2], [39.6, LV.open + 3.0]].forEach(([y, h]) => { b += L(eye[0], -eye[1], y, -h, 'd-sight'); });
    b += note(26.0, 7.3, 'kitchen se nazar', 'start');
    // cut walls: back wall + parapet, rooms' front wall, bath | kitchen partition, house front wall with W3, hall front with the shutter
    const w3 = opOf('hW', 'W3');
    b += cutWall(0.375, 0.75, 0, PAR) + cutWall(wallOf('c2').a[1], 0.75, 0, RF) + cutWall(wallOf('iK').a[1], 0.375, 0, RF);
    b += cutWall(Y.houseFront, 0.75, 0, RF, [[w3.sill, w3.head]]) + box(Y.houseFront - 0.375, Y.houseFront + 0.375, w3.sill, w3.head, 'd-glass');
    b += cutWall(Y.frontWall, 0.75, 0, PAR, [[sh.sill, sh.head]]) + box(Y.frontWall - 0.075, Y.frontWall + 0.075, sh.sill, sh.head, 'd-fx') + box(Y.karFront - 0.65, Y.karFront, sh.head, sh.head + 0.65, 'd-fx');
    // one roof slab for house + hall, board on the front face
    b += box(0, Y.building, RS, RF, 'd-wall');
    const sg = P.sign;
    b += box(Y.building, Y.building + 0.15, sg.h - 0.685, sg.h + 0.685, 'd-sign');
    b += structCut(X, -1, 46);
    b += note(11.6, -0.6, 'plinth beam 9"×12"', 'start') + note(1.3, 8.0, 'lintel band 9"×6"', 'start') +
      note(1.4, RF + 0.45, 'roof beam', 'start') + note(Y.karFront - 0.3, 10.45, 'RB4', 'end');
    // labels + dims
    b += T(5.6, -9.6, 'Kamra 2', 't-room halo') + T(13.75, -10.1, 'Bathroom', 't-sub halo') + T(20.1, -9.6, 'Kitchen', 't-room halo') +
      T(32.8, -10.0, 'Chakki + Oil hall', 't-room halo') + T(24.6, -9.75, `W3 · sill ${fmt(w3.sill - H)}`, 't-dim halo', { anchor: 'start' });
    b += levelTag(-0.9, H, '+1\'-6"', 'end') + levelTag(-0.9, RF, '+11\'-6"', 'end') + levelTag(-0.9, PAR, '+14\'-6"', 'end') +
      levelTag(-0.9, S.FTG_BOTTOM, '−5\'-0" neev', 'end');
    b += note(43.5, LV.apron + 0.3, '+0\'-4"') + levelTag(46.0, LV.open, '+0\'-9"') + levelTag(46.0, sh.head, `+${fmt(sh.head)}`);
    b += D.dimH(0.75, 10.5, 7.0, 'Kamra 9\'-9"') + D.dimH(11.25, 16.25, 7.0, 'bath 5\'-0"') + D.dimH(16.625, 23.625, 7.0, 'kitchen 7\'-0"') +
      D.dimH(Y.karBack, Y.karFront, 7.0, 'hall 16\'-10½" (andar se)') + D.dimH(Y.building, 45, 7.0, 'khula 3\'-0"');
    if (s1y > 0) b += note((s1.y0 + s1y) / 2, hHighOf(s1) + 0.35, 'solar S1 (oonche frame pe)');
    return svg('-7.5 -25.8 61 35', b + ends(46.5), 'Section B-B: Kamra 2, bathroom, kitchen with W3, chakki hall and shutter, with footings and beams');
  }

  // ---------- Section C-C at x = stairX (looking South) through flight 2: latrine under the landing, its door, bore + nal, mumty
  function stairSVG() {
    const X = P.stairX;
    const s = P.stair;
    const sp = P.stairParts(s);
    const LT = LV.latrine;
    const yEnd = 27.5;
    const land = sp.landing;
    const landBot = land.top - s.landDeep;
    const last = sp.B[sp.B.length - 1];
    const yTop = last.y1;
    const iF = wallOf('iF'); const d6 = opOf('iF', 'D6');
    let b = ground(-1.5, yEnd);
    // floors: house +1'-6", latrine 6" lower, gallery +0'-9"
    b += box(0, land.y0, 0, H, 'd-work') + box(land.y0, 16.25, 0, LT, 'd-work') + box(16.25, Y.karBack, 0, H, 'd-work') + box(Y.karBack, yEnd, 0, LV.open, 'd-work');
    b += hline(0, land.y0, H, 'd-line') + hline(land.y0, 16.25, LT, 'd-line') + hline(16.25, Y.karBack, H, 'd-line') + hline(Y.karBack, yEnd, LV.open, 'd-line');
    // beyond (looking South): latrine side wall under the stair, bore + nal, mumty South wall with W7 and roof door D8, outer railing
    const iLpts = [[land.y0, LT], [land.y0, landBot]];
    P.walls.filter((w) => /^iL/.test(w.id)).forEach((w) => { iLpts.push([w.a[1], w.top], [w.b[1], w.top]); });
    iLpts.push([iF.a[1] + iF.t / 2, LT]);
    b += poly(iLpts, 'd-hair');
    const bore = itemOf('bore'); const by = bore.y + bore.d / 2;
    b += hair(16.7, 18.4, H, H + 0.45) + box(by - 0.2, by + 0.2, H + 0.45, H + 1.5, 'd-glass');
    b += hair(18.45, 19.45, H, H + 1.1) + hair(18.75, 19.15, H + 2.3, H + 2.45);
    const w7 = opOf('mS', 'W7'); const d8 = opOf('mS', 'D8');
    b += hair(w7.s, w7.e, w7.sill, w7.head) + hair(d8.s, d8.e, d8.sill, d8.head) + note((d8.s + d8.e) / 2, RF + 3.4, 'D8');
    const rail = (P.stairRails || []).find((r) => r.x > X);
    if (rail) {
      b += poly(rail.pts, 'd-accent', true);
      rail.pts.forEach(([y, h]) => { b += L(y, -h, y, -(h - 3), 'd-accent'); });
    }
    // cut: landing slab and flight 2 on its waist, latrine door D6 with the wall up to the flight
    b += conc(land.y0, land.y1, landBot, land.top);
    const top = [[land.y1, land.top]];
    sp.B.forEach((r) => { top.push([r.y0, r.top], [r.y1, r.top]); });
    top.push([yTop, RF]);
    const under = [...sp.B].reverse().flatMap((r) => [[r.y1, r.top - s.flightDeep], [r.y0, r.top - s.flightDeep]]);
    b += poly([...top, ...under], 'd-conc') + poly([...top, ...under], 'd-thin');
    b += cutWall(iF.a[1], iF.t, 0, iF.top, [[d6.sill, d6.head]]) + hair(iF.a[1] - 0.05, iF.a[1] + 0.05, d6.sill, d6.head);
    // Kamra 1 bed (cut)
    b += solid(0.85, 7.35, H, H + 1.6) + solid(0.85, 1.15, H + 1.6, H + 3.2);
    // cut walls: back wall + parapet, rooms' wall + mumty back wall (W6), house front wall with D1 + mumty front wall (V5)
    const w6 = opOf('mE', 'W6'); const v5 = opOf('mW', 'V5'); const d1 = opOf('hW', 'D1');
    const yMumty = wallOf('mW').a[1];
    b += cutWall(0.375, 0.75, 0, PAR) + cutWall(wallOf('c2').a[1], 0.75, 0, LV.mumtyRoof, [[w6.sill, w6.head]]) +
      box(wallOf('c2').a[1] - 0.375, wallOf('c2').a[1] + 0.375, w6.sill, w6.head, 'd-glass');
    b += cutWall(Y.houseFront, 0.75, 0, LV.mumtyRoof, [[d1.sill, d1.head], [v5.sill, v5.head]]) + box(yMumty - 0.375, yMumty + 0.375, v5.sill, v5.head, 'd-glass');
    // slabs: house roof (stair hole between), mumty roof, chajja; gallery step
    b += box(0, land.y0, RS, RF, 'd-wall') + box(P.stairHole[3], Y.karBack, RS, RF, 'd-wall') + box(M.y0, M.y1, MS, LV.mumtyRoof, 'd-wall');
    b += box(Y.karBack, 26.375, 9.0, 9.25, 'd-wall') + solid(Y.karBack, Y.karBack + 1.0, LV.open, LV.open + 0.375);
    const tk = P.tank;
    b += box(tk.y - 1.4, tk.y + 1.4, LV.mumtyRoof, tk.base, 'd-line') + solid(tk.y - tk.r, tk.y + tk.r, tk.base, tk.base + tk.h) +
      note(tk.y, tk.base + tk.h + 0.3, `tanki ${tk.litres} L`);
    b += solarCut(solarOf('S2'), X, LV.mumtyRoof);
    b += structCut(X, -1, yEnd);
    // dims: 6'-0" to the landing, 4'-0" more to the roof, clear height in the latrine and above the door, runs
    b += D.dimV(-land.top, -H, -0.55, `6'-0" = 9 × 8"`) + D.dimV(-RF, -land.top, -0.55, `4'-0" = 6 × 8"`);
    b += D.dimV(-landBot, -LT, 12.0, `${fmt(landBot - LT)} saaf`);
    b += D.dimV(-MS, -RF, 23.1, fmt(MS - RF));
    b += D.dimH(land.y0, land.y1, 1.5, '3\'-0"') + D.dimH(land.y1, yTop, 1.5, `${s.n2} × 10"`);
    // labels
    b += T(5.6, -6.2, 'Kamra 1', 't-room halo') + T(14.2, -4.4, 'Latrine', 't-sub halo') + note(14.0, 0.3, 'farsh 6" neeche') +
      T(12.75, -8.75, 'LANDING', 't-col halo') + note(12.75, 8.1, '(chaukhat)') + T(17.6, -12.1, 'Flight 2 (kati)', 't-note halo') +
      note(16.9, 7.25, 'D6 latrine darwaza', 'start') + note(16.9, 6.65, `${fmt(d6.e - d6.s)} × ${fmt(d6.head - d6.sill)}`, 'start') +
      note(19.0, 3.35, 'bore + nal', 'start') + note(11.5, 10.85, 'SS railing 3\'-0"', 'start') +
      T(21.2, -16.2, 'Mumty', 't-room halo') + note(24.9, 5.0, 'D1', 'start') + note(25.4, 9.6, 'chajja', 'start');
    b += levelTag(-1.9, H, '+1\'-6"', 'end') + levelTag(-1.9, land.top, `+${fmt(land.top)}`, 'end') +
      levelTag(-1.9, RF, '+11\'-6"', 'end') + levelTag(-1.9, LV.mumtyRoof, '+19\'-0"', 'end') + levelTag(-1.9, S.FTG_BOTTOM, '−5\'-0"', 'end');
    return svg('-6.6 -25.8 35 35', b + T(0.6, 7.6, 'EAST · piche', 't-note', { anchor: 'start' }) + T(yEnd, 7.6, 'gallery →', 't-note', { anchor: 'end' }),
      'Section C-C through the stair: latrine under the 6 foot landing, its door, bore and tap, mumty');
  }

  const mount = (id, html) => { const el = document.getElementById(id); if (el) el.innerHTML = html; };
  mount('svg-elev', elevationSVG());
  mount('svg-sect', sectionSVG());
  mount('svg-stair', stairSVG());
})();
