/* FINAL tables from window.PLAN.struct: pillar setting-out, footing and beam schedules,
 * concrete / steel quantities and a material + cost estimate (BOQ). Units: feet, cft, kg. */
(function () {
  'use strict';
  const P = window.PLAN;
  if (!P || !P.struct) return;
  const S = P.struct;
  const LV = P.LV;
  const fmt = P.fmt;
  const FT_M = 0.3048;
  const BAG_CFT = 1.226; // one 50 kg cement bag
  const DRY = 1.54; // wet → dry volume for concrete
  const kgm = (d) => (d * d) / 162; // kg per metre of a bar
  const steelOf = (txt) => [...String(txt).matchAll(/(\d+)\s*nos?\s*(\d+)\s*mm/g)].map((m) => [+m[1], +m[2]]);
  const spacingOf = (txt) => { const m = /(\d+)\s*mm\s*@\s*(\d+)/.exec(txt); return m ? [+m[1], +m[2]] : [8, 6]; };
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const r0 = (v) => Math.round(v).toLocaleString('en-IN');
  const isH = (b) => b.y0 === b.y1;
  const kg = { 8: 0, 10: 0, 12: 0, 16: 0 };
  const addSteel = (dia, lenFt, count) => { kg[dia] = (kg[dia] || 0) + lenFt * FT_M * kgm(dia) * (count || 1); };
  const level = (h) => (h === LV.houseRoof ? 'chhat +11\'-6" (ghar + hall)' : 'mumty chhat +19\'-0"');

  // ---------- pillars sitting on a beam line (for clear lengths)
  const colsOn = (bm) => S.columns.filter((c) => (isH(bm)
    ? Math.abs(c.y - bm.y0) < 0.6 && c.x >= Math.min(bm.x0, bm.x1) - 0.4 && c.x <= Math.max(bm.x0, bm.x1) + 0.4
    : Math.abs(c.x - bm.x0) < 0.1 && c.y >= bm.y0 - 0.6 && c.y <= bm.y1 + 0.6) && c.top >= bm.top - 0.01 && c.fTop <= bm.top);
  const clearLen = (bm) => Math.abs(isH(bm) ? bm.x1 - bm.x0 : bm.y1 - bm.y0) - colsOn(bm).length * (isH(bm) ? 0.75 : 1.0);

  // ---------- concrete (cft) and steel (kg)
  const vol = { ftg: 0, pcc: 0, col: 0, pb: 0, rb: 0, lb: 0, slab: 0, stair: 0, bed: 0 };
  Object.entries(S.ftgTypes).forEach(([id, f]) => {
    const nos = S.columns.filter((c) => c.ftg === id).length;
    vol.ftg += f.s * f.s * f.t * nos;
    vol.pcc += (f.s + 2 * S.PCC) ** 2 * S.PCC * nos;
    const [dia, sp] = spacingOf(f.steel);
    const bars = Math.floor((f.s * 12) / sp) + 1;
    addSteel(dia, f.s - 0.5 + 1.5, bars * 2 * nos);
  });
  S.columns.forEach((c) => {
    const h = c.top - c.fTop;
    const ty = S.colTypes[c.type];
    vol.col += 0.75 * 1.0 * h;
    addSteel(ty.dia, h + 1.0 + 2.0, ty.bars);
    const ties = Math.ceil((h / 0.5) * 1.3);
    addSteel(8, 3.0 + (ty.bars === 6 ? 0.9 : 0), ties);
  });
  S.beams.forEach((bm) => {
    const t = S.beamTypes[bm.type];
    const Lc = Math.max(0, clearLen(bm));
    const below = bm.type === 'PB' || bm.type === 'LB' ? t.d : t.d - LV.slab;
    const key = bm.type === 'PB' ? 'pb' : bm.type === 'LB' ? 'lb' : 'rb';
    vol[key] += t.b * below * Lc;
    [...steelOf(t.bot), ...steelOf(t.top)].forEach(([k, dia]) => addSteel(dia, Lc + 3.0, k * 1.08));
    const [sd, ss] = spacingOf(t.st);
    addSteel(sd, 2 * (t.b + t.d) - 0.67 + 0.5, Math.ceil(Lc / (ss / 12)) * 1.15);
  });
  const area = (s) => (s.x1 - s.x0) * (s.y1 - s.y0) - s.holes.reduce((a, h) => a + (h[2] - h[0]) * (h[3] - h[1]), 0);
  const slabArea = P.slabs.filter((s) => s.kind === 'roof').reduce((a, s) => a + area(s), 0);
  const lofts = P.slabs.filter((s) => s.kind === 'loft');
  const loftArea = lofts.reduce((a, s) => a + area(s), 0);
  vol.slab = slabArea * LV.slab + lofts.reduce((a, s) => a + area(s) * s.t, 0);
  const slabKgSqft = ((12 / 6) * FT_M * kgm(10) + (12 / 7) * FT_M * kgm(8) * 2) * 1.08;
  kg[10] += slabArea * ((12 / 6) * FT_M * kgm(10)) * 1.08 + loftArea * 0.45;
  kg[8] += slabArea * ((12 / 7) * FT_M * kgm(8) * 2) * 1.08;
  const st = P.stair;
  const LANE = st.laneA[1] - st.laneA[0];
  const waist = Math.hypot(st.n2 * st.tread, (st.n2 + 1) * st.riser);
  const landing = (st.cross[1] - st.cross[0]) * st.land;
  vol.stair = LANE * waist * 0.5 + (st.n2 + 1) * 0.5 * st.tread * st.riser * LANE + landing * 0.5;
  addSteel(10, waist + st.land + 2.0, 8); addSteel(8, 2.7, 20); addSteel(10, 6.5, 14);
  vol.bed = S.machineBeds.reduce((a, m) => a + m.w * m.d * 1.5, 0);
  addSteel(10, 4.5, 40); addSteel(10, 5.0, 36);
  const rcc = vol.ftg + vol.col + vol.pb + vol.rb + vol.lb + vol.slab + vol.stair + vol.bed;
  const steelKg = Object.values(kg).reduce((a, v) => a + v, 0);

  // ---------- brickwork (cft): masonry band between plinth beam / slab and the beam above, minus openings and pillars
  function band(w) {
    if (w.kind === 'parapet') return [w.base, w.top - 0.25];
    if (w.kind === 'boundary') return [-1.5, w.top];
    if (w.id === 'kW') return [S.PBK, LV.karRoof - S.beamTypes.RB4.d];
    if (w.id[0] === 'k') return [S.PBK, LV.karRoof - 1.25 - 0.5];
    if (w.id[0] === 'm') return [w.base, LV.mumtyRoof - 1.0];
    if (w.t < 0.5) return [S.PBH, Math.min(w.top, LV.houseRoof - LV.slab)];
    return [S.PBH + 0.125, LV.houseRoof - 1.25 - 0.5];
  }
  let brick9 = 0; let brick4 = 0; let face = 0;
  P.walls.forEach((w) => {
    const [h0, h1] = band(w);
    const len = Math.abs(w.a[0] - w.b[0]) + Math.abs(w.a[1] - w.b[1]);
    let a = len * (h1 - h0);
    w.ops.forEach((o) => { a -= (o.e - o.s) * Math.max(0, Math.min(o.head, h1) - Math.max(o.sill, h0)); });
    if (w.kind === 'wall') {
      const hw = { y0: w.a[1], y1: w.b[1], x0: w.a[0], x1: w.b[0], top: h1 };
      S.columns.filter((c) => (isH(hw) ? Math.abs(c.y - hw.y0) < 0.6 && c.x >= Math.min(hw.x0, hw.x1) - 0.4 && c.x <= Math.max(hw.x0, hw.x1) + 0.4
        : Math.abs(c.x - hw.x0) < 0.1 && c.y >= Math.min(hw.y0, hw.y1) - 0.6 && c.y <= Math.max(hw.y0, hw.y1) + 0.6) && c.top >= h1)
        .forEach(() => { a -= (isH(hw) ? 0.75 : 1.0) * (h1 - h0); });
    }
    a = Math.max(0, a);
    face += a * (w.kind === 'boundary' ? 1 : 2);
    if (w.t < 0.5) brick4 += a * w.t; else brick9 += a * w.t;
  });
  const flight1 = Array.from({ length: st.n1 }, (_, i) => (i + 1) * st.riser).reduce((a, h) => a + h * st.tread * LANE, 0);
  brick9 += flight1;
  const bricks = (brick9 + brick4) * 13;

  // ---------- floors and finishes
  const houseFloor = ['k1', 'k2', 'hl', 'st', 'lt', 'bt', 'kit'].reduce((a, id) => a + P.roomSize(P.rooms.find((r) => r.id === id)).area, 0);
  const karFloor = P.roomSize(P.rooms.find((r) => r.id === 'kr')).area;
  const paver = ['ps', 'fr'].reduce((a, id) => a + P.roomSize(P.rooms.find((r) => r.id === id)).area, 0);
  const SKIRTING = 45; const DADO_KITCHEN = 25; const DADO_WASH = 240; // sq ft: 4" skirting, 2' dado over the platform, 6-7' dado in latrine + bathroom
  const tiles = (houseFloor + SKIRTING + DADO_KITCHEN + DADO_WASH) * 1.08;
  const kota = 85;
  const plaster = face * 1.1;
  const ceiling = slabArea;
  const covered = P.covered;

  // ---------- materials
  const pccFloor = (houseFloor + karFloor) * 0.25;
  const ips = karFloor * (2 / 12);
  const mix = (cft, c, sd, ag) => ({ cem: (cft * DRY * c) / BAG_CFT, sand: cft * DRY * sd, agg: cft * DRY * ag });
  const parts = [
    mix(rcc, 1 / 5.5, 1.5 / 5.5, 3 / 5.5),
    mix(vol.pcc + pccFloor, 1 / 13, 4 / 13, 8 / 13),
    mix(ips, 1 / 7, 2 / 7, 4 / 7),
    { cem: brick9 * 0.035 + brick4 * 0.041, sand: brick9 * 0.257 + brick4 * 0.2, agg: 0 },
    { cem: plaster * 0.007 + ceiling * 0.0051, sand: plaster * 0.048 + ceiling * 0.019, agg: 0 },
    { cem: (tiles + kota) * 0.0173, sand: (tiles + kota) * 0.085 + paver * 0.167, agg: 0 },
  ];
  const sum = (k) => parts.reduce((a, p) => a + p[k], 0);
  const cement = sum('cem') * 1.03;
  const sand = sum('sand') * 1.05;
  const agg = sum('agg') * 1.05;

  const RATE = { cement: 380, steel: 66, wire: 90, sand: 55, agg: 60, brick: 7.5, tile: 55, kota: 50, paver: 42 };
  const rows = [
    ['Cement (50 kg bori, OPC 43 / PPC)', 'RCC, PCC, chinai, plaster, farsh', `${r0(cement)} bori`, `₹${RATE.cement}/bori`, cement * RATE.cement],
    ['Sariya TMT Fe500 (8, 10, 12, 16 mm)', 'neev, pillar, beam, slab, seedhi', `${r0(steelKg)} kg (≈ ${(steelKg / 100).toFixed(1)} quintal)`, `₹${RATE.steel}/kg`, steelKg * RATE.steel],
    ['Binding wire', 'sariya baandhne ke liye', `${r0(steelKg * 0.01)} kg`, `₹${RATE.wire}/kg`, steelKg * 0.01 * RATE.wire],
    ['Ret (moti + plaster wali)', 'concrete, chinai, plaster, farsh', `${r0(sand)} cft (≈ ${(sand / 100).toFixed(1)} brass)`, `₹${RATE.sand}/cft`, sand * RATE.sand],
    ['Gitti 20 mm + 10 mm', 'RCC, PCC, hall ka IPS farsh', `${r0(agg)} cft (≈ ${(agg / 100).toFixed(1)} brass)`, `₹${RATE.agg}/cft`, agg * RATE.agg],
    ['Eent (lal, pakki)', '9" + 4½" deewar, parapet, boundary, seedhi', `${r0(bricks)} (≈ ${(bricks / 1000).toFixed(1)} hazaar)`, `₹${RATE.brick}/eent`, bricks * RATE.brick],
    ['Tiles (vitrified / anti-skid)', 'farsh, skirting, latrine + bathroom + kitchen dado', `${r0(tiles)} sq ft`, `₹${RATE.tile}/sq ft`, tiles * RATE.tile],
    ['Kota stone', 'seedhi ke step + landing', `${kota} sq ft`, `₹${RATE.kota}/sq ft`, kota * RATE.kota],
    ['Paver block 60 mm', 'gallery + aage 3\' khula', `${r0(paver)} sq ft`, `₹${RATE.paver}/sq ft`, paver * RATE.paver],
  ];
  const material = rows.reduce((a, r) => a + r[4], 0);
  const lakh = (v) => (v / 100000).toFixed(1);
  const LUMPS = [
    ['Mistri + labour theka (dhancha se finishing tak)', `${r0(covered)} sq ft × ₹260–330`, covered * 260, covered * 330],
    ['Darwaze D1–D8, khidki, MS jaali, glass W3 + W5', 'sagwan / steel / PVC', 100000, 140000],
    ['Rolling shutter 10\' × 9\' + steel darwaza D7', '18 gauge, motor alag', 45000, 65000],
    ['Bijli: 3-phase connection + wiring + DB', 'hall + ghar', 90000, 130000],
    [`Plumbing + sanitary + tanki ${P.tank.litres} L`, 'latrine, bathroom, kitchen, chhat', 70000, 100000],
    ['Lifetime septic tank (3 khaane) + naali tak pipe', 'gallery + gate ke neeche', 45000, 70000],
    ['Kitchen platform granite + sink', 'L-platform', 30000, 45000],
    ['Paint + putty (andar + bahar)', '', 60000, 85000],
    ['Seedhi railing SS + chhat waterproofing', '', 35000, 50000],
    [`Solar ${P.kwp.toFixed(2)} kWp + VFD / inverter`, `${P.panelCount} panel`, 310000, 390000],
    ['Submersible bore (150–200 ft) + pump + nal', 'latrine ke bagal', 60000, 95000],
    ['Gate + gallery paver + chajja', '', 35000, 55000],
  ];
  const lo = material * 0.92 + LUMPS.reduce((a, l) => a + l[2], 0);
  const hi = material * 1.08 + LUMPS.reduce((a, l) => a + l[3], 0);

  // ---------- render
  const fill = (id, html) => { const el = document.querySelector(`#${id} tbody`); if (el) el.innerHTML = html; };
  const setText = (id, s) => { const el = document.getElementById(id); if (el) el.textContent = s; };

  fill('col-table', S.columns.map((c) => `<tr><td class="num"><b>${c.id}</b></td><td class="num">${c.type}</td><td class="num">9" × 12"</td>` +
    `<td class="num">${fmt(c.x)}</td><td class="num">${fmt(c.y)}</td><td class="num">${c.ftg} · ${fmt(c.fx)}, ${fmt(c.fy)}</td><td>${esc(level(c.top))}</td></tr>`).join(''));

  fill('ftg-table', Object.entries(S.ftgTypes).map(([id, f]) => {
    const list = S.columns.filter((c) => c.ftg === id).map((c) => c.id);
    return `<tr><td class="num"><b>${id}</b></td><td class="num">${fmt(f.s)} × ${fmt(f.s)} × ${fmt(f.t)}</td><td>${esc(f.steel)}</td>` +
      `<td class="num">${list.length}</td><td>${list.join(', ')}</td><td class="num">${fmt(f.s + 2 * S.PCC)} × ${fmt(f.s + 2 * S.PCC)} × 3"</td></tr>`;
  }).join(''));

  const WHERE = {
    PB: 'Har pillar line pe, farsh ke neeche: ghar (line 1, 2, 3, A, C, E) aur hall (line 4, 5, B, E)',
    RB1: 'Line 1, line 2 (C–E), line 3, line A + C (1–2), line D (2–3, kitchen deewar), line B + E',
    RB2: 'Line 2 (A–C, SB ka bojh), line A (2–3, mumty deewar), line 4 (hall ke beech)',
    RB4: 'Line 5 (B–E): rolling shutter ke theek upar',
    SB: 'x = 7\'-1½" pe, line 2 se line 3: seedhi ka kinara + mumty ki South deewar',
    STB: 'Seedhi ke upar (flight 2 khatam): line A se SB tak',
    MB: 'Mumty ki chhat, chaaron taraf',
    LB: 'Saari 9" deewaron pe, +8\'-6" se +9\'-0" (darwaze-khidki ke upar)',
  };
  const inch = (ft) => `${Math.round(ft * 12)}"`;
  fill('beam-table', Object.entries(S.beamTypes).map(([id, t]) => `<tr><td class="num"><b>${id}</b></td><td class="num">${inch(t.b)} × ${inch(t.d)}</td>` +
    `<td>${esc(t.bot)}</td><td>${esc(t.top)}</td><td>${esc(t.st)}</td><td>${esc(WHERE[id] || t.name)}</td></tr>`).join(''));

  const CONC = [
    ['Footing (neev) M20', vol.ftg], ['PCC 1:4:8 (footing ke neeche)', vol.pcc], ['Pillar M20', vol.col], ['Plinth beam M20', vol.pb],
    ['Roof beam (slab ke neeche ka hissa)', vol.rb], ['Lintel band', vol.lb], ['Slab: chhat + mumty + loft', vol.slab], ['Seedhi + machine bed', vol.stair + vol.bed],
  ];
  fill('conc-table', CONC.map(([k, v]) => `<tr><td>${esc(k)}</td><td class="num">${r0(v)} cft</td><td class="num">${(v * 0.0283168).toFixed(1)} m³</td></tr>`).join('') +
    `<tr class="boq-total"><td>Kul RCC (PCC alag)</td><td class="num">${r0(rcc)} cft</td><td class="num">${(rcc * 0.0283168).toFixed(1)} m³</td></tr>`);

  fill('steel-table', [8, 10, 12, 16].map((d) => {
    const perBar = 12 * kgm(d);
    return `<tr><td class="num"><b>${d} mm</b></td><td class="num">${r0(kg[d])} kg</td><td class="num">≈ ${Math.ceil(kg[d] / perBar)} chhad</td>` +
      `<td>${d === 8 ? 'ring / stirrup, slab ki doosri layer' : d === 10 ? 'slab, F2 / F3 jaal, lintel band, seedhi' : d === 12 ? 'pillar, beam, F1 jaal' : 'RB2, RB4, SB (lambi span)'}</td></tr>`;
  }).join('') + `<tr class="boq-total"><td>Kul</td><td class="num">${r0(steelKg)} kg</td><td colspan="2">12 m (≈ 40 ft) ki chhad · 5% katai alag se</td></tr>`);

  fill('boq-table', rows.map((r) => `<tr><td><b>${esc(r[0])}</b></td><td>${esc(r[1])}</td><td class="num">${esc(r[2])}</td><td class="num">${esc(r[3])}</td><td class="num">₹${r0(r[4])}</td></tr>`).join('') +
    `<tr class="boq-total"><td colspan="4">Material ka jod</td><td class="num">≈ ₹${lakh(material)} lakh</td></tr>`);

  fill('cost-table', `<tr><td>Upar wala material (± 8%)</td><td></td><td class="num">${lakh(material * 0.92)} – ${lakh(material * 1.08)} lakh</td></tr>` +
    LUMPS.map((l) => `<tr><td>${esc(l[0])}</td><td class="muted">${esc(l[1])}</td><td class="num">${lakh(l[2])} – ${lakh(l[3])} lakh</td></tr>`).join('') +
    `<tr class="boq-total"><td colspan="2">Kul andaza (machine ke bina)</td><td class="num">≈ ₹${lakh(lo)} – ${lakh(hi)} lakh</td></tr>`);

  setText('qty-note', `Khudai ≈ ${r0(S.columns.reduce((a, c) => a + (S.ftgTypes[c.ftg].s + 2) ** 2 * (S.PCC - S.FTG_BOTTOM), 0))} cft · ` +
    `chinai 9" ≈ ${r0(brick9)} cft, 4½" ≈ ${r0(brick4)} cft · plaster ≈ ${r0(plaster + ceiling)} sq ft · covered area ≈ ${r0(covered)} sq ft · slab steel ≈ ${slabKgSqft.toFixed(2)} kg/sq ft`);
  setText('cost-sum', `≈ ₹${lakh(lo)} – ${lakh(hi)} lakh`);
  window.BOQ = { vol, kg, steelKg, cement, sand, agg, bricks, material, lo, hi, covered };
})();
