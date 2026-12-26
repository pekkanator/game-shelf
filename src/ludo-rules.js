// Ludo rules. Pure functions on a plain JSON state, so they can be tested without a browser.
// A token's position: -1 in the yard, 0-50 on the shared track, 51-55 in its home lane, 56 home.
const Ludo = (() => {
  const HOME = 56, SAFE = [0, 8, 13, 21, 26, 34, 39, 47];
  const TRACK = [];
  const run = (r, c, dr, dc, n) => { for (let i = 0; i < n; i++) TRACK.push([r + dr * i, c + dc * i]); };
  run(6, 1, 0, 1, 5); run(5, 6, -1, 0, 6); run(0, 7, 0, 1, 1); run(0, 8, 1, 0, 6);
  run(6, 9, 0, 1, 6); run(7, 14, 0, 1, 1); run(8, 14, 0, -1, 6); run(9, 8, 1, 0, 6);
  run(14, 7, 0, 1, 1); run(14, 6, -1, 0, 6); run(8, 5, 0, -1, 6); run(7, 0, 0, 1, 1); run(6, 0, 0, 1, 1);
  const LANE = [[7, 1, 0, 1], [1, 7, 1, 0], [7, 13, 0, -1], [13, 7, -1, 0]];
  const YARD = [[0, 0], [0, 9], [9, 9], [9, 0]];
  const abs = (seat, p) => (p + seat * 13) % 52;

  // Grid cell [row, col] of a token's top-left corner on the 15 x 15 board.
  function cell(seat, i, p) {
    if (p < 0) { const [r, c] = YARD[seat]; return [r + 1.55 + (i >> 1) * 1.9, c + 1.55 + (i % 2) * 1.9]; }
    if (p <= 50) return TRACK[abs(seat, p)];
    const [r, c, dr, dc] = LANE[seat];
    if (p < HOME) return [r + dr * (p - 51), c + dc * (p - 51)];
    return [7 - dr * .95, 7 - dc * .95];
  }
  const seatsFor = n => n === 2 ? [0, 2] : [0, 1, 2, 3].slice(0, n);
  const create = n => ({
    seats: seatsFor(n), tokens: Array.from({ length: n }, () => [-1, -1, -1, -1]),
    turn: Math.floor(Math.random() * n), phase: 'roll', die: 0, sixes: 0, places: [], last: null, seq: 0
  });
  const canMove = (p, die) => p < 0 ? die === 6 : p + die <= HOME;
  const legal = s => s.phase === 'move' ? [0, 1, 2, 3].filter(i => canMove(s.tokens[s.turn][i], s.die)) : [];
  // Every opposing token that sits on the square this token would land on.
  function hits(s, who, to) {
    if (to < 0 || to > 50) return [];
    const a = abs(s.seats[who], to), out = [];
    if (SAFE.includes(a)) return [];
    s.tokens.forEach((ts, q) => q !== who && ts.forEach((p, i) => {
      if (p >= 0 && p <= 50 && abs(s.seats[q], p) === a) out.push([q, i]);
    }));
    return out;
  }
  function next(s) {
    do s.turn = (s.turn + 1) % s.tokens.length; while (s.places.includes(s.turn));
    s.phase = 'roll'; s.sixes = 0; s.seq++;
  }
  function roll(s, die) {
    if (s.phase !== 'roll') return false;
    s.die = die; s.sixes = die === 6 ? s.sixes + 1 : 0; s.last = null; s.seq++;
    s.phase = 'move';
    if (s.sixes === 3 || !legal(s).length) s.phase = 'pass';
    return true;
  }
  function move(s, i) {
    if (!legal(s).includes(i)) return false;
    const who = s.turn, from = s.tokens[who][i], to = from < 0 ? 0 : from + s.die, hit = hits(s, who, to);
    s.tokens[who][i] = to;
    hit.forEach(([q, k]) => s.tokens[q][k] = -1);
    s.last = { who, i, from, to, hit }; s.seq++;
    if (s.tokens[who].every(p => p === HOME)) {
      s.places.push(who);
      if (s.places.length >= s.tokens.length - 1) {
        s.tokens.forEach((_, q) => s.places.includes(q) || s.places.push(q));
        s.phase = 'over';
      } else next(s);
    } else if (s.die === 6 || hit.length || to === HOME) s.phase = 'roll';
    else next(s);
    return true;
  }
  // How many opposing tokens could reach this square with one roll.
  function threat(s, who, p) {
    if (p < 0 || p > 50 || SAFE.includes(abs(s.seats[who], p))) return 0;
    const a = abs(s.seats[who], p); let n = 0;
    s.tokens.forEach((ts, q) => q !== who && ts.forEach(t => {
      if (t < 0 || t > 50) return;
      const d = (a - abs(s.seats[q], t) + 52) % 52;
      if (d >= 1 && d <= 6 && t + d <= 50) n++;
    }));
    return n;
  }
  function choose(s) {
    const who = s.turn; let best = -1, top = -1e9;
    for (const i of legal(s)) {
      const p = s.tokens[who][i], to = p < 0 ? 0 : p + s.die;
      let v = to / 10 + Math.random();
      for (const [q, k] of hits(s, who, to)) v += 40 + s.tokens[q][k];
      if (to === HOME) v += 35; else if (to > 50 && p <= 50) v += 22;
      if (p < 0) v += 30;
      v += 14 * (threat(s, who, p) - threat(s, who, to));
      if (v > top) { top = v; best = i; }
    }
    return best;
  }
  return { HOME, SAFE, TRACK, LANE, YARD, cell, seatsFor, create, legal, roll, move, next, choose };
})();
if (typeof module !== 'undefined') module.exports = Ludo;
