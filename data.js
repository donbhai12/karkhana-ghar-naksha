/*
 * NAYA NAKSHA (client's second hand map), 20' × 45', road on the West.
 *   back band   : Kamra 1 + Kamra 2 (equal), 4½" wall between, both doors next to that wall;
 *   middle band : 6'-0" dog-leg seedhi on the North (8" risers, landing +6'-0" at the back),
 *                 latrine under the landing, bore + nal in front of it, beech ka hall,
 *                 bathroom 5'-0" + kitchen 7'-0" × 6'-6" on the South;
 *   front band  : chakki + oil hall (shutter on the road), open gallery on the North with the septic tank.
 * Structure: exactly 14 pillars (grid A–E × 1–5), footings, plinth / roof / secondary beams.
 * Units: FEET.  x = North (0) -> South (20);  y = East / back (0) -> West / road (45).
 */
(function () {
  'use strict';

  const T9 = 0.75;
  const T4 = 0.375;
  const LV = {
    ground: 0, apron: 0.35, open: 0.75, house: 1.5, latrine: 1.0, houseRoof: 11.5, karRoof: 11.5, mumtyRoof: 19.0,
    slab: 0.42, parapet: 3.0, boundary: 7.0,
  };
  // building line at 42': the last 3' (y 42-45) stays open across the full 20' (client: "aage 3 ft chhodo")
  const Y = { houseFront: 24.0, karBack: 24.375, karFront: 41.25, frontWall: 41.625, building: 42.0 };
  const R2 = 10.875; // rooms' front wall (grid 2)
  const R3 = Y.houseFront; // house front / hall back wall (grid 3)
  const SBX = 7.125; // secondary beam on the stair edge, carries the mumty's South wall
  const SHUT = 9.75; // rolling shutter head (under the RB4 beam)

  const sw = (hinge, side) => ({ hinge, side });
  const door = (s, e, floor, swing, tag, note, h) => ({ type: 'door', s, e, sill: floor, head: floor + (h || 7), swing, tag, note });
  const win = (s, e, sill, head, tag, note) => ({ type: 'window', s, e, sill, head, tag, note });
  const vent = (s, e, sill, head, tag, note) => ({ type: 'vent', s, e, sill, head, tag, note });
  const wall = (id, a, b, t, base, top, ops, kind) => ({ id, a, b, t, base, top, ops: ops || [], kind: kind || 'wall' });
  const H = LV.house;
  const RF = LV.houseRoof;
  const MR = LV.mumtyRoof;
  const PAR = RF + LV.parapet;
  const mumty = { x0: 0, x1: 7.5, y0: 10.5, y1: Y.karBack };

  // ---- dog-leg seedhi: flight 1 starts at the entry and climbs to the back landing (+6'-0" = 9 × 8"),
  // flight 2 comes forward to the roof (+10'-0" = 15 × 8").  Lanes 3'-0" each.
  const RISER = 8 / 12;
  const TREAD = 10 / 12;
  const LAND = 3.0;
  const LAND_Y0 = 11.25; // landing starts at the rooms' wall
  const stair = {
    type: 'dogleg', a0: LAND_Y0 + LAND + 8 * TREAD, dir: -1, laneA: [0.75, 3.75], laneB: [3.75, 6.75], cross: [0.75, 6.75],
    riser: RISER, tread: TREAD, plat: 0, n1: 8, n2: 5, land: LAND, floor: H, open: true, overhead: true,
    landDeep: 0.45, flightDeep: 0.9, // landing slab and flight-2 waist under each step (3D + wall tops)
  };
  const underB = (j) => LAND_TOP + (j + 1) * RISER - stair.flightDeep; // soffit of flight 2 above step j
  const LAND_TOP = H + 9 * RISER; // +7'-6" (6'-0" above the house floor)
  const STAIR_TOP_Y = LAND_Y0 + LAND + 5 * TREAD; // flight 2 reaches the roof here

  const walls = [
    // ---- House outer walls
    wall('hE', [0, 0.375], [20, 0.375], T9, 0, RF, [
      win(5.0, 8.0, 4.5, 8.5, 'W1', 'Kamra 1: peeche (East) khidki'),
      win(11.0, 14.0, 4.5, 8.5, 'W2', 'Kamra 2: peeche (East) khidki'),
    ]),
    wall('hN', [0.375, 0], [0.375, Y.karBack], T9, 0, RF, [
      vent(12.25, 13.75, 4.75, 6.25, 'V1', 'Latrine: oonchi jaali (padosi ki deewar ho to exhaust pipe chhat tak)'),
    ]),
    wall('hS', [19.625, 0], [19.625, Y.karBack], T9, 0, RF, [
      vent(12.75, 14.75, 7.5, 9.0, 'V2', 'Bathroom: oonchi jaali + exhaust fan'),
      vent(18.25, 20.25, 7.5, 9.0, 'V3', 'Kitchen: chulhe ke upar exhaust / chimney ka pipe'),
    ]),
    wall('hW', [0, R3], [20, R3], T9, 0, RF, [
      door(2.25, 5.75, H, sw('double', -1), 'D1', 'Main darwaza 2 palle: gallery se andar (steel / sagwan, upar jaali); bahar 1 seedhi 9"'),
      win(7.5, 10.0, 4.5, 8.5, 'W5', 'Beech ka hall → chakki hall: fixed glass (roshni + nazar)'),
      win(14.5, 17.5, 4.5, 8.5, 'W3', 'KITCHEN → CHAKKI HALL: toughened glass, sink ke upar, yahin se machine dikhe'),
    ]),
    // ---- grid 2: rooms' front wall (also the latrine's back wall and the landing's support)
    wall('c2', [0.75, R2], [19.25, R2], T9, 0, RF, [
      door(6.75, 9.75, H, sw('s', -1), 'D2', 'Kamra 1 (beech ke hall se), 3\'-0"'),
      door(10.5, 13.5, H, sw('e', -1), 'D3', 'Kamra 2 (beech ke hall se), 3\'-0"'),
    ]),
    // ---- 4½" partitions
    wall('iC', [10.125, 0.75], [10.125, 10.5], T4, 0, RF),
    wall('iB', [13.875, 11.25], [13.875, 16.25], T4, 0, RF, [door(11.5, 13.75, H, sw('s', 1), 'D5', 'Bathroom (PVC / WPC, neeche 1" gap)')]),
    wall('iK', [12.375, 16.4375], [19.25, 16.4375], T4, 0, RF),
    wall('iD', [12.5625, 16.625], [12.5625, 23.625], T4, 0, RF, [door(17.0, 19.75, H, sw('s', 1), 'D4', 'Kitchen (beech ke hall se)')]),
    // ---- latrine under the landing: side wall carries the landing edge, front wall is just the door frame
    wall('iL', [6.5625, 11.25], [6.5625, LAND_Y0 + LAND], T4, 0, LAND_TOP - stair.landDeep),
    ...[0, 1, 2].map((j) => wall('iL' + (j + 2), [6.5625, LAND_Y0 + LAND + j * TREAD], [6.5625, Math.min(16.625, LAND_Y0 + LAND + (j + 1) * TREAD)], T4, 0, underB(j))),
    wall('iF', [3.75, 16.4375], [6.375, 16.4375], T4, 0, underB(2), [
      door(3.85, 5.85, H, sw('s', -1), 'D6', 'Latrine (PVC): chaukhat 2\'-0" × 6\'-6", seedhi ke neeche; andar farsh 6" neeche', 6.5),
    ]),
    // ---- Mumty over the seedhi (door to the roof on its South wall)
    wall('mE', [0, R2], [7.5, R2], T9, RF, MR, [win(2.5, 5.0, 14.5, 17.5, 'W6', 'Mumty: peeche ki khidki (seedhi pe roshni)')]),
    wall('mN', [0.375, mumty.y0], [0.375, mumty.y1], T9, RF, MR),
    wall('mS', [SBX, mumty.y0], [SBX, mumty.y1], T9, RF, MR, [
      win(12.5, 15.5, 14.5, 17.5, 'W7', 'Mumty: South khidki (landing pe roshni)'),
      { type: 'door', s: 19.5, e: 22.25, sill: RF, head: RF + 6.5, swing: sw('s', 1), tag: 'D8', note: 'Mumty → chhat (6\'-6" ooncha)' },
    ]),
    wall('mW', [0, R3], [7.5, R3], T9, RF, MR, [vent(2.0, 5.0, 15.5, 17.5, 'V5', 'Mumty: road ki taraf jaali')]),
    // ---- Parapets (one roof level for the house and the hall)
    wall('pE', [0, 0.375], [20, 0.375], T9, RF, PAR, [], 'parapet'),
    wall('pN', [0.375, 0], [0.375, mumty.y0], T9, RF, PAR, [], 'parapet'),
    wall('pS', [19.625, 0], [19.625, Y.karBack], T9, RF, PAR, [], 'parapet'),
    wall('qS', [19.625, Y.karBack], [19.625, Y.building], T9, RF, PAR, [], 'parapet'),
    wall('qN', [6.375, Y.karBack], [6.375, Y.building], T9, RF, PAR, [], 'parapet'),
    wall('qW', [6.0, Y.frontWall], [20, Y.frontWall], T9, RF, PAR, [], 'parapet'),
    // ---- Chakki + oil hall
    wall('kN', [6.375, Y.karBack], [6.375, Y.building], T9, 0, RF, [
      { type: 'door', s: 25.0, e: 28.0, sill: LV.open, head: LV.open + 7, swing: sw('s', 1), tag: 'D7', note: 'Gallery → chakki hall (ghar wale yahin se), steel' },
      win(35.5, 39.0, 4.5, 8.5, 'W4', 'Chakki hall: gallery ki taraf khidki (MS jaali + glass)'),
    ]),
    wall('kS', [19.625, Y.karBack], [19.625, Y.building], T9, 0, RF),
    wall('kW', [6.75, Y.frontWall], [19.25, Y.frontWall], T9, 0, RF, [
      { type: 'shutter', s: 8.375, e: 18.375, sill: LV.open, head: SHUT, tag: 'R1', note: 'Rolling shutter 18 gauge, 10\'-0" × 9\'-0" (motor optional)' },
    ]),
    // ---- gallery: open to the sky, boundary wall on the North
    wall('bN', [0.375, Y.karBack], [0.375, Y.building], T9, 0, LV.boundary, [], 'boundary'),
  ];

  function stairParts(s) {
    const t = s.tread;
    const pt = (a, c) => [c, s.a0 + s.dir * a];
    const rect = (a0, a1, c) => {
      const p = pt(a0, c[0]);
      const q = pt(a1, c[1]);
      return { x0: Math.min(p[0], q[0]), x1: Math.max(p[0], q[0]), y0: Math.min(p[1], q[1]), y1: Math.max(p[1], q[1]) };
    };
    const step = s.plat ? 1 : 0;
    const A = s.plat ? [{ ...rect(0, s.plat, s.laneA), top: s.floor + s.riser, plat: true }] : [];
    for (let i = 0; i < s.n1; i++) A.push({ ...rect(s.plat + i * t, s.plat + (i + 1) * t, s.laneA), top: s.floor + (i + 1 + step) * s.riser });
    const a1 = s.plat + s.n1 * t;
    const landTop = s.floor + (s.n1 + 1 + step) * s.riser;
    const landing = { ...rect(a1, a1 + s.land, s.cross), top: landTop };
    const B = [];
    for (let j = 0; j < s.n2; j++) B.push({ ...rect(a1 - (j + 1) * t, a1 - j * t, s.laneB), top: landTop + (j + 1) * s.riser });
    const mA = (s.laneA[0] + s.laneA[1]) / 2;
    const mB = (s.laneB[0] + s.laneB[1]) / 2;
    const turn = a1 + s.land * 0.6;
    const end = a1 - s.n2 * t + 0.3;
    const entry = pt(-0.9, mA);
    return {
      A, B, landing, pt, a1, landTop,
      path: [entry, pt(turn, mA), pt(turn, mB), pt(end, mB)],
      head: [pt(end + 0.55, mB - 0.35), pt(end, mB), pt(end + 0.55, mB + 0.35)],
      upAt: entry,
    };
  }
  const stairHole = [0.75, LAND_Y0, 6.75, STAIR_TOP_Y];
  // handrails 3'-0" above the nosings: one between the two flights, one on the beech-ka-hall side
  const SP = stairParts(stair);
  const lastB = SP.B[SP.B.length - 1];
  const stairRails = [
    { x: stair.laneA[1], pts: [[SP.A[0].y1, SP.A[0].top + 3], [SP.landing.y1, SP.landing.top + 3], [lastB.y1, RF + 3]] },
    { x: stair.laneB[1] - 0.07, pts: [[SP.landing.y0, SP.landing.top + 3], [SP.landing.y1, SP.landing.top + 3], [lastB.y1, RF + 3]] },
  ];
  const sky = [8.0, 12.75, 11.5, 16.25];
  const skylights = [{ r: sky, label: 'Roshandan 3\'-6"\n(jaali+dhakkan)' }];

  const slabs = [
    { id: 'houseRoof', x0: 0, y0: 0, x1: 20, y1: Y.karBack, top: RF, t: LV.slab, holes: [stairHole, sky], kind: 'roof' },
    { id: 'karRoof', x0: 6.0, y0: Y.karBack, x1: 20, y1: Y.building, top: RF, t: LV.slab, holes: [], kind: 'roof' },
    { id: 'mumtyRoof', x0: mumty.x0, y0: mumty.y0, x1: mumty.x1, y1: mumty.y1, top: MR, t: LV.slab, holes: [], kind: 'roof' },
    { id: 'chajja', x0: 0.75, y0: Y.karBack, x1: 6.0, y1: 26.375, top: H + 7.75, t: 0.25, holes: [], kind: 'loft', label: 'chajja (upar)', lx: 4.4, ly: 25.95 },
  ];

  const floors = [
    { id: 'house', x0: 0, y0: 0, x1: 20, y1: 11.25, top: H, kind: 'tile' },
    { id: 'house2', x0: 6.375, y0: 11.25, x1: 20, y1: Y.karBack, top: H, kind: 'tile' },
    { id: 'house3', x0: 0, y0: 14.25, x1: 3.75, y1: Y.karBack, top: H, kind: 'tile' },
    { id: 'house4', x0: 3.75, y0: 16.25, x1: 6.375, y1: Y.karBack, top: H, kind: 'tile' },
    { id: 'lat1', x0: 0, y0: 11.25, x1: 6.375, y1: 14.25, top: LV.latrine, kind: 'wet' },
    { id: 'lat2', x0: 3.75, y0: 14.25, x1: 6.375, y1: 16.25, top: LV.latrine, kind: 'wet' },
    { id: 'bath', x0: 14.0625, y0: 11.25, x1: 19.25, y1: 16.25, top: H + 0.01, kind: 'wet' },
    { id: 'karkhana', x0: 6.375, y0: Y.karBack, x1: 20, y1: Y.building, top: LV.open, kind: 'ips' },
    { id: 'passage', x0: 0, y0: Y.karBack, x1: 6.375, y1: Y.building, top: LV.open, kind: 'paver' },
    { id: 'front', x0: 0, y0: Y.building, x1: 20, y1: 45, top: LV.apron, kind: 'paver' },
  ];

  const rooms = [
    { id: 'k1', name: 'Kamra 1', sub: 'bedroom', x0: 0.75, y0: 0.75, x1: 9.9375, y1: 10.5, fill: 'room', at: [3.35, 8.3],
      note: 'Darwaza D2 3\'-0" (seedhi ki deewar se sata ke); peeche khidki W1; double bed 5\' × 6\'-6" + almirah' },
    { id: 'k2', name: 'Kamra 2', sub: 'bedroom', x0: 10.3125, y0: 0.75, x1: 19.25, y1: 10.5, fill: 'room', at: [16.65, 8.3],
      note: 'Darwaza D3 3\'-0" (beech wale pillar C2 ke bagal); peeche khidki W2; Kamra 1 se sirf 3" chhota' },
    { id: 'hl', name: 'Beech ka hall', x0: 6.75, y0: 11.25, x1: 13.6875, y1: 23.625, cut: [12.375, 16.25, 13.6875, 23.625], fill: 'circ', at: [9.55, 18.6], nosize: true,
      sizeText: '6\'-11½" × 5\'-0" + 5\'-7½" × 7\'-4½"',
      note: 'Dono kamre, bathroom, kitchen ke darwaze isi me; upar roshandan; W5 se chakki hall dikhta hai; fridge kitchen ke bagal' },
    { id: 'st', name: 'Entry', sub: 'seedhi yahan se', x0: 0.75, y0: 16.625, x1: 6.75, y1: 23.625, fill: 'circ', at: [5.05, 20.9], nosize: true, cls: 't-room-s halo',
      sizeText: '6\'-0" × 7\'-0" (seedhi ke saath)',
      note: 'Main darwaza D1 ke andar: baayen flight 1 upar, seedha latrine D6, uske bagal bore + nal, daayen beech ka hall' },
    { id: 'lt', name: 'Latrine', x0: 0.75, y0: 11.25, x1: 6.375, y1: 16.25, cut: [0.75, 14.25, 3.75, 16.25], fill: 'wet', at: [4.85, 12.65], nosize: true, cls: 't-room-s halo',
      sizeText: '5\'-7½" × 3\'-0" + 2\'-7½" × 2\'-0"',
      note: 'Landing (+6\'-0") ke theek neeche: farsh 6" neecha, andar 6\'-1" saaf oonchai; WC peeche; darwaza D6 wahan jahan seedhi 7\' se oonchi' },
    { id: 'bt', name: 'Bathroom', x0: 14.0625, y0: 11.25, x1: 19.25, y1: 16.25, fill: 'wet', at: [16.55, 14.6], sizeText: '5\'-2½" × 5\'-0"',
      note: 'Nahane ka: nal + geyser point; V2 jaali + exhaust; farsh 1" dhalaan naali ki taraf; darwaza D5 beech ke hall se' },
    { id: 'kit', name: 'Kitchen', x0: 12.75, y0: 16.625, x1: 19.25, y1: 23.625, fill: 'wet', at: [14.85, 20.85], sizeText: '6\'-6" × 7\'-0"',
      note: 'Map jaisa 6\'-6" × 7\'-0": L-platform (sink W3 ke neeche, chulha South deewar pe); W3 se poora chakki hall dikhta hai' },
    { id: 'kr', name: 'Chakki + Oil hall', sub: 'solar aata chakki + expeller', x0: 6.75, y0: Y.karBack, x1: 19.25, y1: Y.karFront, fill: 'work', at: [12.7, 34.3],
      note: 'Andar se 12\'-6" × 16\'-10½": machine side deewaron pe, beech me 5\' raasta; aage 10\' shutter (uske bahar 3\' khula), gallery se D7' },
    { id: 'ps', name: 'Gallery', sub: 'ghar ka raasta (khuli)', x0: 0.75, y0: Y.karBack, x1: 6.0, y1: Y.building, fill: 'open', at: [4.3, 30.6], rot: true,
      note: 'Gate se ghar tak khula raasta, 5\'-3" gate; 2 bike; lifetime septic tank zameen ke neeche (gate ke dono taraf, dhakkan wala)' },
    { id: 'fr', name: 'Aage khula', x0: 0, y0: Y.building, x1: 20, y1: 45, fill: 'open', at: [12.6, 43.55], inline: true,
      planSize: '20\'-0" × 3\'-0" · shutter ke bahar',
      note: 'Client ke kehne pe chhoda: poori chaudai me 3\'-0" khula, paver (+0\'-4"); grahak, bori utaarna; septic ka dhakkan yahin se saaf hota hai' },
  ];

  // mk = machine / fixture name for the hall layout table
  const items = [
    // Kamra 1, Kamra 2
    { t: 'bed', x: 0.85, y: 0.85, w: 5.0, d: 6.5, head: 'E' },
    { t: 'wardrobe', x: 8.05, y: 0.9, w: 1.8, d: 3.0, h: 6.5 },
    { t: 'bed', x: 14.15, y: 0.85, w: 5.0, d: 6.5, head: 'E' },
    { t: 'wardrobe', x: 10.4, y: 4.3, w: 1.8, d: 3.0, h: 6.5 },
    // latrine under the landing; bore + nal next to its door (under the high part of flight 2)
    { t: 'wc', x: 0.85, y: 11.6, w: 2.2, d: 1.6, rot: 90 },
    { t: 'platform', x: 5.95, y: 16.7, w: 0.8, d: 1.7 },
    { t: 'bore', x: 6.05, y: 17.25, w: 0.6, d: 0.6 },
    { t: 'tap', x: 5.55, y: 18.45, w: 1.0, d: 1.0, label: 'nal' },
    // beech ka hall
    { t: 'fridge', x: 10.2, y: 21.45, w: 1.95, d: 2.1 },
    // bathroom
    { t: 'tap', x: 18.1, y: 12.0, w: 1.0, d: 1.0 },
    // kitchen: L-platform
    { t: 'counter', x: 12.95, y: 21.6, w: 6.2, d: 2.0 },
    { t: 'counter', x: 17.2, y: 16.75, w: 2.0, d: 4.85 },
    { t: 'sink', x: 15.1, y: 21.85, w: 1.9, d: 1.5 },
    { t: 'stove', x: 17.3, y: 17.9, w: 1.8, d: 2.3 },
    { t: 'hood', x: 17.2, y: 17.7, w: 2.0, d: 2.7 },
    // gallery
    { t: 'steps', x: 2.25, y: Y.karBack, w: 3.5, d: 1.0 },
    { t: 'bike', x: 0.85, y: 25.8, w: 2.2, d: 5.6, dir: 'y' },
    { t: 'bike', x: 0.85, y: 31.6, w: 2.2, d: 5.6, dir: 'y' },
    // covers: [offset along y from the tank centre, drop from the gallery floor]; one in the gallery, one in the 3' strip (tanker side)
    { t: 'septic', x: 1.5, y: 37.25, w: 3.5, d: 6.75, ly: 38.05, covers: [[-2.0, 0], [2.6, LV.apron - LV.open]] },
    { t: 'gate', x: 0.75, y: Y.building - 0.45, w: 5.25, d: 0.45 },
    // chakki + oil hall: machines on the side walls, aisle in the middle
    { t: 'chakki', x: 7.0, y: 29.0, w: 3.6, d: 3.6, mk: 'Solar aata chakki (20" patthar, 7.5–10 HP)', note: 'Alag RCC bed 4\' × 4\' × 1\'-6" + rubber pad; W3 aur W5 dono se dikhe' },
    { t: 'tray', x: 7.6, y: 32.95, w: 2.4, d: 1.2, mk: 'Aata tray / channi', note: 'Chakki ke spout ke saamne' },
    { t: 'bori', x: 7.0, y: 35.6, w: 2.6, d: 4.6, mk: 'Gehun / sarson bori', note: 'Lakdi ke pallet pe, W4 khidki ke neeche' },
    { t: 'fire', x: 7.05, y: 40.55, w: 0.5, d: 0.5, mk: 'Fire extinguisher (ABC 6 kg)' },
    { t: 'drum', x: 15.2, y: 24.6, w: 1.9, d: 1.9, mk: 'Tel drum 1 (200 L)', note: 'W3 ke neeche (khidki ke saamne nazar khuli)' },
    { t: 'drum', x: 17.25, y: 24.6, w: 1.9, d: 1.9, mk: 'Tel drum 2 (200 L)' },
    { t: 'expeller', x: 16.7, y: 28.0, w: 2.4, d: 5.7, rot: 90, mk: 'Oil expeller (5–7.5 HP)', note: 'South deewar ke saath, alag RCC bed 3\' × 6\' × 1\'-6"' },
    { t: 'cake', x: 14.3, y: 29.6, w: 2.0, d: 1.4, mk: 'Khali ki bori', note: 'Expeller ke chute ke saamne' },
    { t: 'filter', x: 16.9, y: 34.2, w: 2.2, d: 2.0, mk: 'Filter press', note: 'Expeller ke tel ke nikas ke paas' },
    { t: 'panel', x: 19.0, y: 36.7, w: 0.25, d: 1.5, mk: 'Bijli panel + solar controller (VFD)', note: 'Farsh se 5\' upar' },
    { t: 'scale', x: 12.0, y: 38.6, w: 2.0, d: 2.0, mk: 'Kaanta (300 kg platform)', note: 'Shutter ke andar, beech me' },
    { t: 'counterK', x: 17.35, y: 38.3, w: 1.8, d: 2.7, mk: 'Counter / galla', note: 'South deewar ke saath, shutter ki taraf munh' },
  ];

  const PANEL = { w: 3.74, l: 7.48, wp: 550 };
  const solar = [
    { id: 'S1', roof: RF, x0: 12.1, y0: 1.9, nY: 10, nX: 1, low: 7.0, tilt: 18, gap: 0.08 },
    { id: 'S2', roof: MR, x0: 0.2, y0: 15.6, nY: 2, nX: 1, low: 1.0, tilt: 18, gap: 0.08 },
  ];
  const panelCount = solar.reduce((n, s) => n + s.nX * s.nY, 0);
  const kwp = (panelCount * PANEL.wp) / 1000;
  const tank = { x: 3.75, y: 12.7, r: 1.8, h: 4.2, base: MR + 0.5, litres: 1000 };

  const tags = [
    { text: 'Chakki + Oil hall', x: 13.0, y: 33.0, h: 13.4 },
    { text: 'Rolling shutter 10 ft', x: 13.4, y: 42.3, h: 5.2 },
    { text: 'Gallery (khuli)', x: 3.4, y: 30.0, h: 7.8 },
    { text: 'Septic tank', x: 2.9, y: 39.6, h: 1.6 },
    { text: 'Aage 3 ft khula', x: 11.0, y: 43.5, h: 1.4 },
    { text: 'Aata chakki', x: 8.8, y: 30.8, h: 6.0, inside: true },
    { text: 'Oil expeller', x: 17.9, y: 30.8, h: 5.6, inside: true },
    { text: 'Kitchen', x: 15.0, y: 19.4, h: 5.6, inside: true },
    { text: 'Bathroom', x: 16.5, y: 13.8, h: 5.6, inside: true },
    { text: 'Kamra 1', x: 5.0, y: 5.0, h: 5.0, inside: true },
    { text: 'Kamra 2', x: 15.0, y: 5.0, h: 5.0, inside: true },
    { text: 'Beech ka hall', x: 9.4, y: 18.4, h: 5.0, inside: true },
    { text: 'Latrine (landing ke neeche)', x: 3.0, y: 12.6, h: 4.6, inside: true },
    { text: 'Bore + nal', x: 6.35, y: 17.6, h: 4.4, inside: true },
    { text: 'Seedhi', x: 2.25, y: 19.5, h: 7.0, inside: true },
    { text: 'Kitchen ki khidki W3', x: 16.0, y: 24.2, h: 7.4, inside: true },
    { text: `Solar ${panelCount} panel`, x: 15.6, y: 22.5, h: 21.2 },
    { text: 'Water tank', x: 3.75, y: 12.7, h: 25.0 },
    { text: 'Mumty', x: 3.75, y: 21.5, h: 20.4 },
  ];

  // ---------- STRUCTURE: exactly 14 pillars, 9" × 12" (12" along y), outer face on the plot line.
  // Grid A–E across (North → South), 1–5 along the plot (back → road).
  // B = hall / gallery wall (rows 3–5), C = wall between the kamre (rows 1–2), D = kitchen corner (row 3 only).
  const GX = { A: 0.375, B: 6.375, C: 10.125, D: 12.5625, E: 19.625 };
  const GY = { 1: 0.375, 2: R2, 3: R3, 4: 34.5, 5: Y.frontWall };
  const CY = { 1: 0.5, 2: R2, 3: R3, 4: 34.5, 5: 41.5 };
  const ftgTypes = {
    F1: { s: 5.0, t: 1.25, steel: '12 mm @ 5" c/c dono taraf' },
    F2: { s: 4.5, t: 1.0, steel: '10 mm @ 5" c/c dono taraf' },
    F3: { s: 4.0, t: 1.0, steel: '10 mm @ 6" c/c dono taraf' },
  };
  const colTypes = {
    P1: { bars: 6, dia: 12, text: '6 nos 12 mm', ties: '8 mm @ 6" c/c (joint ke 2\' tak 4")' },
    P2: { bars: 4, dia: 12, text: '4 nos 12 mm', ties: '8 mm @ 6" c/c (joint ke 2\' tak 4")' },
  };
  // [id, pillar, footing, top level, footing centre x when it has to sit off-centre]
  const COLS = [
    ['A1', 'P2', 'F3', RF], ['C1', 'P2', 'F3', RF], ['E1', 'P2', 'F3', RF],
    ['A2', 'P1', 'F1', MR], ['C2', 'P1', 'F1', RF], ['E2', 'P1', 'F2', RF],
    ['A3', 'P1', 'F3', MR], ['B3', 'P1', 'F1', MR, 6.875], ['D3', 'P1', 'F2', RF], ['E3', 'P1', 'F2', RF],
    ['B4', 'P1', 'F2', RF], ['E4', 'P1', 'F2', RF],
    ['B5', 'P1', 'F3', RF, 7.25], ['E5', 'P1', 'F3', RF],
  ];
  const FTG_BOTTOM = -5.0; // top of the 3" PCC, below natural ground
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const columns = COLS.map(([id, type, ftg, top, fxAt]) => {
    const x = GX[id[0]];
    const y = CY[id[1]];
    const f = ftgTypes[ftg];
    return {
      id, type, ftg, x, y, top, x0: x - 0.375, x1: x + 0.375, y0: y - 0.5, y1: y + 0.5,
      fx: clamp(fxAt || x, f.s / 2, 20 - f.s / 2), fy: clamp(y, f.s / 2, 45 - f.s / 2), fTop: FTG_BOTTOM + f.t,
    };
  });
  const beamTypes = {
    PB: { b: 0.75, d: 1.0, name: 'Plinth beam', bot: '2 nos 12 mm', top: '2 nos 12 mm', st: '8 mm @ 6" c/c' },
    RB1: { b: 0.75, d: 1.25, name: 'Roof beam (span 10\'-6" tak)', bot: '3 nos 12 mm', top: '2 nos 12 mm', st: '8 mm @ 6" c/c, support ke 2\' tak 4"' },
    RB2: { b: 0.75, d: 1.5, name: 'Roof beam: lambi span / mumty ka bojh', bot: '2 nos 16 mm + 1 no 12 mm', top: '2 nos 12 mm', st: '8 mm @ 5" c/c, support ke 2\' tak 4"' },
    RB4: { b: 0.75, d: 1.75, name: 'Shutter ke upar (lintel bhi yahi)', bot: '2 nos 16 mm + 1 no 12 mm', top: '2 nos 12 mm', st: '8 mm @ 5" c/c' },
    SB: { b: 0.75, d: 1.75, name: 'Seedhi ke kinare, mumty ki deewar ke neeche', bot: '2 nos 16 mm + 1 no 12 mm', top: '2 nos 12 mm', st: '8 mm @ 5" c/c' },
    STB: { b: 0.75, d: 1.0, name: 'Seedhi beam: flight 2 ka upari sira', bot: '2 nos 12 mm', top: '2 nos 12 mm', st: '8 mm @ 6" c/c' },
    MB: { b: 0.75, d: 1.0, name: 'Mumty chhat beam', bot: '2 nos 12 mm', top: '2 nos 12 mm', st: '8 mm @ 6" c/c' },
    LB: { b: 0.75, d: 0.5, name: 'Lintel band (darwaze-khidki ke upar)', bot: '2 nos 10 mm', top: '2 nos 10 mm', st: '8 mm @ 6" c/c' },
  };
  const bx = (type, row, x0, x1, top) => ({ type, x0, x1, y0: GY[row], y1: GY[row], top });
  const by = (type, col, y0, y1, top) => ({ type, x0: GX[col], x1: GX[col], y0, y1, top });
  const PBH = 1.25; // plinth beam top in the house (floor +1'-6")
  const PBK = 0.5; // plinth beam top in the hall (floor +0'-9")
  const LBT = H + 7.5; // lintel band top
  const STBY = STAIR_TOP_Y + 0.375;
  const beams = [
    // plinth beams
    bx('PB', 1, 0, 20, PBH), bx('PB', 2, 0, 20, PBH), bx('PB', 3, 0, 20, PBH), bx('PB', 4, 6.0, 20, PBK), bx('PB', 5, 6.0, 20, PBK),
    by('PB', 'A', 0, Y.karBack, PBH), by('PB', 'C', 0, 11.25, PBH), by('PB', 'E', 0, Y.karBack, PBH),
    by('PB', 'B', 23.625, Y.building, PBK), by('PB', 'E', Y.karBack, Y.building, PBK),
    // roof beams, all at +11'-6"
    bx('RB1', 1, 0, 20, RF), bx('RB2', 2, 0, 10.375, RF), bx('RB1', 2, 9.625, 20, RF), bx('RB1', 3, 0, 20, RF),
    bx('RB2', 4, 6.0, 20, RF), bx('RB4', 5, 6.0, 20, RF),
    by('RB1', 'A', 0, 11.25, RF), by('RB2', 'A', 10.5, Y.karBack, RF), by('RB1', 'C', 0, 11.25, RF),
    by('RB1', 'E', 0, Y.building, RF), by('RB1', 'B', 23.625, Y.building, RF),
    // secondary beams in the middle band: stair edge / mumty wall (SB), kitchen line (D), top of flight 2 (STB)
    { type: 'SB', x0: SBX, x1: SBX, y0: R2, y1: R3, top: RF },
    by('RB1', 'D', R2, R3, RF),
    { type: 'STB', x0: 0.375, x1: SBX, y0: STBY, y1: STBY, top: RF },
    // mumty roof (+19'-0")
    { type: 'MB', x0: 0, x1: 7.5, y0: R2, y1: R2, top: MR }, { type: 'MB', x0: 0, x1: 7.5, y0: R3, y1: R3, top: MR },
    { type: 'MB', x0: 0.375, x1: 0.375, y0: mumty.y0, y1: mumty.y1, top: MR }, { type: 'MB', x0: SBX, x1: SBX, y0: mumty.y0, y1: mumty.y1, top: MR },
    // lintel band
    bx('LB', 1, 0, 20, LBT), bx('LB', 2, 0.75, 19.25, LBT), bx('LB', 3, 0, 20, LBT),
    by('LB', 'A', 0, Y.karBack, LBT), by('LB', 'E', 0, Y.karBack, LBT),
    by('LB', 'B', Y.karBack, Y.karFront, LBT), by('LB', 'E', Y.karBack, Y.karFront, LBT),
  ];
  const struct = {
    GX, GY, columns, colTypes, ftgTypes, beams, beamTypes, FTG_BOTTOM, PCC: 0.25, PBH, PBK, SBX,
    machineBeds: [{ x: 6.8, y: 28.8, w: 4.0, d: 4.0, label: 'Chakki bed 4\' × 4\'' }, { x: 16.25, y: 27.85, w: 3.0, d: 6.0, label: 'Expeller bed 3\' × 6\'' }],
  };

  /** 9.0625 -> 9'-1" style label, rounded to the nearest 1/2 inch */
  function fmt(ft) {
    const neg = ft < 0;
    const totalIn = Math.round(Math.abs(ft) * 24) / 2;
    let f = Math.floor(totalIn / 12);
    let i = totalIn - f * 12;
    if (i >= 12) { f += 1; i -= 12; }
    const whole = Math.floor(i);
    const half = i - whole >= 0.5 ? '½' : '';
    return `${neg ? '−' : ''}${f}'-${whole}${half}"`;
  }
  const roomSize = (r) => {
    const w = r.x1 - r.x0;
    const d = r.y1 - r.y0;
    const cut = r.cut ? (r.cut[2] - r.cut[0]) * (r.cut[3] - r.cut[1]) : 0;
    return { w, d, area: w * d - cut };
  };
  const covered = 20 * Y.karBack + 14 * (Y.building - Y.karBack) + (mumty.x1 - mumty.x0) * (mumty.y1 - mumty.y0);

  window.PLAN = Object.freeze({
    option: 'N',
    plot: { w: 20, d: 45 },
    T9, T4, LV, Y, walls, slabs, floors, rooms, items, stair, stairParts, solar, PANEL, panelCount, kwp,
    tank, tags, stairHole, stairRails, skylights, skylight: null, mumty, fmt, roomSize, struct, covered,
    sectionX: 16.0,
    stairX: 4.75,
    karkhana: { x0: 6.75, y0: Y.karBack },
    dimsRight: [[0.75, 10.5, 'kamre 9\'-9"'], [11.25, 23.625, 'beech 12\'-4½"'], [Y.karBack, Y.karFront, 'hall 16\'-10½"'], [Y.building, 45, '3\'-0"']],
    planLines: [[16.0, 24.45, 9.0, 30.4], [16.0, 24.45, 17.6, 29.6], [16.0, 24.45, 13.4, 40.9]],
    planNotes: [
      { x: 3.4, y: 42.85, text: 'Gate 5\'-3"' },
      { x: 4.85, y: 13.4, text: 'landing +6\'-0" upar' },
      { x: 9.75, y: 14.6, text: 'roshandan (upar)' },
      { x: 9.55, y: 19.35, text: 'sab darwaze yahin' },
    ],
    roofOpen: [
      { x0: 0, y0: Y.karBack, x1: 6.0, y1: Y.building, text: 'Gallery: khuli, chhat nahi', tx: 3.2, ty: 33.2, rot: -90 },
      { x0: 0, y0: Y.building, x1: 20, y1: 45, text: 'Aage 3\' khula (zameen pe)', tx: 12.0, ty: 43.75 },
    ],
    roofNotes: [
      { x: 9.8, y: 4.6, text: '+11\'-6" chhat', cls: 't-size halo' },
      { x: 9.8, y: 5.3, text: 'ghar + hall ek level', cls: 't-note halo' },
      { x: 9.6, y: 31.0, text: `Kul ${panelCount} panel`, cls: 't-room halo' },
      { x: 9.6, y: 31.8, text: `${panelCount} × ${PANEL.wp} Wp`, cls: 't-note halo' },
      { x: 9.6, y: 32.45, text: `= ${kwp.toFixed(2)} kWp`, cls: 't-note halo' },
    ],
    rwp: [[19.0, 1.15], [8.1, 1.15], [7.2, 40.9], [19.0, 40.9]],
    footNote: `Clear size = deewar ke andar ka naap. Dono kamre 9'-2½" / 8'-11½" × 9'-9" (20' me 9.5' saaf nahi aata, isliye lagbhag barabar); kitchen 6'-6" × 7'-0" (map jaisa); seedhi 6'-0" chaudi; gallery 5'-3"; chakki hall andar se 12'-6" × 16'-10½", uske aage poori chaudai me 20' × 3' khula. Covered area ≈ ${Math.round(covered / 5) * 5} sq ft (mumty ke saath).`,
    frameTags: [
      { text: 'Neev −5\'-0" + PCC 3"', x: 17.8, y: 39.0, h: -3.4 },
      { text: 'Plinth beam 9" × 12"', x: 3.6, y: 10.9, h: 1.7 },
      { text: 'Lintel band 9" × 6"', x: 4.0, y: 0.4, h: 9.4 },
      { text: 'RB2 9" × 18" (line 2)', x: 4.2, y: 10.9, h: 12.1 },
      { text: 'SB 9" × 21" (mumty deewar ke neeche)', x: 7.125, y: 17.0, h: 12.2 },
      { text: 'RB2 9" × 18" (line 4)', x: 13.0, y: 34.5, h: 12.1 },
      { text: 'Shutter beam RB4 9" × 21"', x: 13.3, y: 41.6, h: 12.1 },
      { text: 'Machine bed', x: 8.8, y: 30.8, h: 1.2 },
    ],
    doorLeaves: [[2.25, 2.4, 21.875, 23.625], [5.6, 5.75, 21.875, 23.625]],
    people: [[12.6, 35.5, '#2f7a4f'], [3.4, 29.5, '#c0612b'], [9.4, 19.6, '#b0306a']],
    sacks: [],
    sign: { x: 13.375, z: Y.building + 0.02, h: 11.6 },
    karView: { pos: [13.0, 30, 58], tgt: [13.0, 0, 32.5], cut: 'roof' },
    kitView: { pos: [16.6, 6.2, 17.6], tgt: [13.6, 3.4, 34.0], cut: 'roof' },
  });
})();
