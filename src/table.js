// Pieces shared by the round-table games: seat colours, badges and where everyone sits.
const NEON = ['#00e5ff', '#ff4fd8', '#fcee0a', '#39ff88', '#ff8a2b', '#b59bff', '#ff5d5d', '#6f9bff', '#c6f24e', '#ffc2e6', '#00c9a7', '#d98bff', '#e6b98a', '#a9bcd0'];
const badge = i => html`<b class="no" style="--p:${NEON[i]}">${i + 1}</b>`;
// Seats run clockwise from the bottom, where you sit: up the left side, along the top, down the right.
function around(n, me) {
  const o = Array.from({ length: n - 1 }, (_, k) => (Math.max(me, 0) + 1 + k) % n), side = [0, 0, 0, 0, 1, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5][n];
  return { left: o.slice(0, side).reverse(), top: o.slice(side, o.length - side), right: o.slice(o.length - side), own: Math.max(me, 0) };
}
const ring = (n, me, seat) => { const a = around(n, me); return html`<div class="r-top">${a.top.map(seat)}</div><div class="r-left">${a.left.map(seat)}</div><div class="r-right">${a.right.map(seat)}</div><div class="r-own">${seat(a.own)}</div>`; };
