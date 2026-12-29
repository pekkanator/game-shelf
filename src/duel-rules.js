// Black or White rules. Pure functions on a plain JSON state, like chain-rules.js.
// Tiles 0 to 8: even is black, odd is white. A tile someone may not read is sent to them as just 'b' or 'w'.
const Duel = (() => {
  const TILES = [0, 1, 2, 3, 4, 5, 6, 7, 8], SHOW_MS = 3500;
  const pace = () => globalThis.PACE || 1, colour = t => t % 2;   // 0 black, 1 white
  const mask = t => t === null ? null : colour(t) ? 'w' : 'b';

  function create() {
    const lead = crypto.getRandomValues(new Uint8Array(1))[0] % 2;
    return { n: 2, phase: 'play', seq: 0, hands: [[...TILES], [...TILES]], score: [0, 0], lead, turn: lead, plays: [null, null], rounds: [], ends: 0 };
  }
  function act(s, seat, a) {
    if (s.phase !== 'play' || seat !== s.turn || a?.t !== 'play' || !s.hands[seat].includes(a.v)) return false;
    s.hands[seat] = s.hands[seat].filter(t => t !== a.v); s.plays[seat] = a.v; s.seq++;
    if (s.plays[1 - seat] === null) { s.turn = 1 - seat; return true; }
    const [x, y] = s.plays, w = x > y ? 0 : y > x ? 1 : -1, left = s.hands[0].length;
    if (w >= 0) s.score[w]++;
    s.rounds.push({ t: [x, y], w, lead: s.lead }); s.turn = -1;
    // Stop early once the player behind can't catch up.
    if (!left || Math.abs(s.score[0] - s.score[1]) > left) s.phase = 'over';
    else { s.phase = 'result'; s.ends = Date.now() + SHOW_MS * pace(); }
    return true;
  }
  function next(s) {
    const w = s.rounds.at(-1).w; if (w >= 0) s.lead = w;
    s.plays = [null, null]; s.phase = 'play'; s.turn = s.lead; s.ends = 0; s.seq++;
  }
  const timer = s => s.phase === 'result' ? { at: s.ends, run: () => next(s) } : null;
  const waiting = s => s.phase === 'play' ? [s.turn] : [];

  /* ---------- what one seat may see (seat -1 is a spectator) ---------- */
  function view(s, seat) {
    const open = s.phase === 'over', see = (t, i) => open || i === seat ? t : mask(t);
    return {
      n: 2, phase: s.phase, seq: s.seq, turn: s.turn, lead: s.lead, score: s.score, plays: s.plays.map(see),
      left: s.hands.map(h => [0, 1].map(c => h.filter(t => colour(t) === c).length)),
      hands: s.hands.map((h, i) => open || i === seat ? h : null), rounds: s.rounds.map(r => ({ ...r, t: r.t.map(see) }))
    };
  }
  const winners = s => s.score[0] === s.score[1] ? [] : [s.score[0] > s.score[1] ? 0 : 1];

  /* ---------- bots, which only use what their seat may see ---------- */
  // Every set of tiles the opponent could still hold, given the colours and results so far.
  function beliefs(rounds, led) {
    const m = new Map(), R = rounds.length;
    const go = (i, used, cur) => {
      if (i < R) { const r = rounds[i]; for (let t = 0; t < 9; t++) if (!(used >> t & 1) && colour(t) === r.c && Math.sign(t - r.mine) === r.o) go(i + 1, used | 1 << t, -1); return; }
      if (led !== null && cur < 0) { for (let t = 0; t < 9; t++) if (!(used >> t & 1) && colour(t) === led) go(i, used | 1 << t, t); return; }
      const k = used * 10 + cur + 1; m.set(k, (m.get(k) || 0) + 1);
    };
    go(0, 0, -1); return [...m].map(([k, n]) => ({ used: Math.floor(k / 10), cur: k % 10 - 1, n }));
  }
  // v: { hand, led: colour or null, rounds: [{ mine, c, o }], me, opp }. o is 1 when the opponent's tile was higher.
  function pick(v, level, sims = 500) {
    const any = a => a[Math.random() * a.length | 0];
    if (level === 0 && Math.random() < .55) return any(v.hand);
    const B = beliefs(v.rounds, v.led), all = B.reduce((n, b) => n + b.n, 0), val = v.hand.map(() => 0);
    const draw = () => { let x = Math.random() * all; for (const b of B) if ((x -= b.n) < 0) return b; return B[0]; };
    for (let k = 0; k < sims; k++) {
      const b = draw(), opp = TILES.filter(t => !(b.used >> t & 1));
      v.hand.forEach((t, i) => {
        const o = [...opp], h = v.hand.filter(x => x !== t); let c = b.cur; if (c < 0) c = o.splice(Math.random() * o.length | 0, 1)[0];
        let d = v.me - v.opp + Math.sign(t - c);
        for (let j = h.length - 1; j > 0; j--) { const q = Math.random() * (j + 1) | 0; [h[j], h[q]] = [h[q], h[j]]; }
        h.forEach((x, j) => d += Math.sign(x - o[j])); val[i] += d > 0 ? 1 : d === 0 ? .5 : 0;
      });
    }
    const heat = [.12, .05, .02][level], best = Math.max(...val), w = val.map(x => Math.exp((x - best) / sims / heat));
    let x = Math.random() * w.reduce((a, b) => a + b); for (let i = 0; i < w.length; i++) if ((x -= w[i]) < 0) return v.hand[i];
    return v.hand[0];
  }
  function bot(s, seat, standIn, level = 1) {
    const o = view(s, seat), them = 1 - seat, c = t => t === 'w' ? 1 : 0;
    const rounds = o.rounds.map(r => ({ mine: r.t[seat], c: c(r.t[them]), o: r.w < 0 ? 0 : r.w === them ? 1 : -1 }));
    return { t: 'play', v: pick({ hand: o.hands[seat], led: o.plays[them] === null ? null : c(o.plays[them]), rounds, me: s.score[seat], opp: s.score[them] }, standIn ? 1 : Math.min(2, level)) };
  }
  const botMs = () => 1300;
  return { TILES, colour, create, act, view, waiting, timer, winners, bot, botMs, pick };
})();
if (typeof module !== 'undefined') module.exports = Duel;
