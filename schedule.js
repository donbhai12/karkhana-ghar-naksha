/* Measurement tables built from window.PLAN: door/window schedule and karkhana machine layout. */
(function () {
  'use strict';
  const P = window.PLAN;
  if (!P) return;
  const fmt = P.fmt;
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  // Doors, windows, ventilators, almirah/store openings, shutter — every tagged opening in the walls
  const dw = document.querySelector('#dw-table tbody');
  if (dw) {
    const rows = [];
    P.walls.forEach((w) => w.ops.forEach((o) => {
      if (!o.tag) return;
      let floor = P.LV.house;
      if (w.base >= P.LV.houseRoof) floor = P.LV.houseRoof;
      else if (/^[kq]/.test(w.id)) floor = P.LV.open;
      const sill = o.sill - floor;
      rows.push({ tag: o.tag, note: o.note || '', w: fmt(o.e - o.s), h: fmt(o.head - o.sill), sill: sill < 0.05 ? 'floor se' : fmt(sill) });
    }));
    const order = { D: 1, R: 2, W: 3, V: 4, A: 5, S: 6, O: 7 };
    rows.sort((a, b) => (order[a.tag[0]] - order[b.tag[0]]) || a.tag.localeCompare(b.tag, 'en', { numeric: true }));
    dw.innerHTML = rows.map((r) => `<tr><td class="num"><b>${esc(r.tag)}</b></td><td>${esc(r.note)}</td><td class="num">${r.w}</td><td class="num">${r.h}</td><td class="num">${r.sill}</td></tr>`).join('');
  }

  // Karkhana machines: size and distance from the back wall (kitchen side) and the North wall (passage side)
  const mk = document.querySelector('#mk-table tbody');
  if (mk && P.karkhana) {
    const k = P.karkhana;
    mk.innerHTML = P.items.filter((it) => it.mk).map((it) => `<tr><td><b>${esc(it.mk)}</b></td>` +
      `<td class="num">${fmt(it.w)} × ${fmt(it.d)}</td><td class="num">${fmt(it.y - k.y0)}</td><td class="num">${fmt(it.x - k.x0)}</td>` +
      `<td>${esc(it.note || '')}</td></tr>`).join('');
  }
})();
