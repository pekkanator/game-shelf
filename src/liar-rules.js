// Liar's Dice rules, for 2 to 10 players. Pure functions on a plain JSON state, like chain-rules.js.
const Liar = (() => {
  const MAX = 10, WAIT_MS = 25000, WATCH_MS = 3500, isInt = Number.isInteger, pace = () => globalThis.PACE || 1;
  const rnd = n => crypto.getRandomValues(new Uint32Array(1))[0] % n;
  // Each bot always plays the same way. The tell shows up mostly when it is bluffing.
  const BOTS = {
    Neon: { bluff: .15, trust: .04, push: .05, style: 'is nearly always honest', tell: 'hums a little tune', calm: ['dims its lights', 'waits politely'] },
    Glitch: { bluff: .6, trust: -.04, push: .12, style: 'bluffs often and calls often', tell: 'flickers for a second', calm: ['shrugs', 'buffers'] },
    Pixel: { bluff: .45, trust: 0, push: .06, style: 'is balanced and hard to read', tell: 'blinks twice', calm: ['stares straight ahead', 'says nothing'] },
    Vector: { bluff: .8, trust: .02, push: .22, style: 'is reckless and loves a big raise', tell: 'grins too widely', calm: ['drums on the table', 'points at the cups'] },
    Static: { bluff: .35, trust: -.1, push: .05, style: 'is suspicious, so it calls early', tell: 'crackles quietly', calm: ['narrows its eyes', 'counts under its breath'] },
    Chrome: { bluff: .5, trust: .1, push: .14, style: 'is trusting, so it rarely calls', tell: 'answers too fast', calm: ['nods along', 'polishes its cup'] },
    Rogue: { bluff: .65, trust: .05, push: .17, style: 'bluffs with total confidence', tell: 'tips its hood', calm: ['leans back', 'cracks its knuckles'] },
    Cipher: { bluff: .4, trust: -.05, push: .08, style: 'is sharp and picks its moments', tell: 'taps its visor', calm: ['checks its dice again', 'taps the table once'] },
    Flux: { bluff: .25, trust: 0, push: .03, style: 'is cautious, with small raises', tell: 'speaks a bit louder', calm: ['whispers it', 'tilts its head'] },
    Volt: { bluff: .55, trust: .08, push: .1, style: 'is jumpy and bluffs in bursts', tell: 'throws off a spark', calm: ['fidgets', 'hums at 50 hertz'] }
  };
  const PLAIN = { bluff: .4, trust: 0, push: .08 };

  const total = s => s.left.reduce((a, b) => a + b, 0), low = s => s.wild ? 2 : 1;
  const hits = (dice, f, wild) => dice.filter(d => d === f || wild && d === 1).length;
  const higher = (b, c) => !c || b.q > c.q || b.q === c.q && b.f > c.f;
  const legal = (s, b) => isInt(b.q) && isInt(b.f) && b.q >= 1 && b.q <= total(s) && b.f >= low(s) && b.f <= 6 && higher(b, s.bid);
  const next = (s, i) => { do i = (i + 1) % s.n; while (!s.left[i]); return i; };
  const people = s => s.left.some((d, i) => d && !s.bot[i]);

  function create(n, who = [], { dice = 5, wild = true, odds = false } = {}) {
    const free = Object.keys(BOTS).filter(k => !who.some(p => p.bot && p.name === k));
    const s = {
      n, phase: 'bid', seq: 0, round: 0, turn: rnd(n), each: dice, wild, odds, left: Array(n).fill(dice), dice: [], bid: null, log: [], res: null,
      bot: Array.from({ length: n }, (_, i) => who[i]?.bot ? BOTS[who[i].name] ? who[i].name : free.pop() || 'Pixel' : null), ready: [], ends: 0, win: -1
    };
    roll(s); return s;
  }
  function roll(s) { s.round++; s.phase = 'bid'; s.bid = s.res = null; s.log = []; s.ends = 0; s.dice = s.left.map(k => Array.from({ length: k }, () => 1 + rnd(6)).sort()); }
  function settle(s) {
    const l = s.res.loser; s.left[l]--;
    if (s.left.filter(Boolean).length === 1) { s.phase = 'over'; s.turn = -1; s.win = s.left.findIndex(Boolean); s.bid = null; s.log = []; s.dice = s.left.map(() => []); return; }
    s.turn = s.left[l] ? l : next(s, l); roll(s);
  }

  const DO = {
    bid(s, seat, a) {
      if (s.phase !== 'bid' || s.turn !== seat || !legal(s, a)) return false;
      s.bid = { q: a.q, f: a.f, by: seat, say: s.bot[seat] && typeof a.say === 'string' ? a.say : '' }; s.log.push(s.bid); s.turn = next(s, seat); return true;
    },
    call(s, seat) {
      if (s.phase !== 'bid' || s.turn !== seat || !s.bid) return false;
      const { q, f, by } = s.bid, count = s.dice.reduce((n, d) => n + hits(d, f, s.wild), 0), ok = count >= q;
      s.res = { caller: seat, by, q, f, count, ok, loser: ok ? seat : by }; s.phase = 'reveal'; s.turn = -1;
      s.ready = s.left.map((d, i) => !d || !!s.bot[i]); s.ends = Date.now() + (people(s) ? WAIT_MS : WATCH_MS) * pace(); return true;
    },
    // The cups stay up until everyone still in has looked.
    ready(s, seat) { if (s.phase !== 'reveal' || s.ready[seat]) return false; s.ready[seat] = true; if (s.ready.every(Boolean)) settle(s); return true; },
    // Once only bots are left, anyone who was playing can jump to the result.
    skip(s) {
      if (s.phase === 'over' || people(s)) return false;
      while (s.phase !== 'over') if (s.phase === 'reveal') settle(s); else { const a = bot(s, s.turn); DO[a.t](s, s.turn, a); }
      return true;
    }
  };
  function act(s, seat, a) {
    if (!isInt(seat) || seat < 0 || seat >= s.n || !a || !Object.hasOwn(DO, a.t) || !DO[a.t](s, seat, a)) return false;
    s.seq++; return true;
  }
  const timer = s => s.phase === 'reveal' ? { at: s.ends, run: () => { settle(s); s.seq++; } } : null;
  const waiting = s => s.phase === 'bid' ? [s.turn] : s.phase === 'reveal' ? s.ready.flatMap((r, i) => r ? [] : [i]) : [];

  /* ---------- what one seat may see (seat -1 is a spectator) ---------- */
  function view(s, seat) {
    const { n, phase, seq, round, turn, each, wild, odds, left, bid, log, res, ready, win } = s, over = phase === 'over';
    return {
      n, phase, seq, round, turn, each, wild, odds, left, bid, log, res, ready, win, dice: s.dice.map((d, i) => phase === 'reveal' || i === seat ? d : null),
      bots: !people(s), secrets: over ? s.bot.map(b => b && { style: BOTS[b].style, tell: BOTS[b].tell }) : null
    };
  }

  /* ---------- chances and bots ---------- */
  // Chance of at least k hits from n dice that each hit with chance p.
  function tail(k, n, p) {
    if (k <= 0) return 1; if (k > n) return 0;
    let t = (1 - p) ** n, sum = 0; for (let i = 0; i <= n; i++) { if (i >= k) sum += t; t *= (n - i) / (i + 1) * p / (1 - p); } return Math.min(1, sum);
  }
  // Chance that a bid is true, from one player's own dice and, if given, what the others have bid.
  function chance(s, b, seat, log = []) {
    const base = s.wild ? 1 / 3 : 1 / 6, own = hits(s.dice[seat], b.f, s.wild); let n = 0, m = 0;
    s.left.forEach((d, j) => { if (j === seat || !d) return; n += d; m += d * base * (log.some(l => l.by === j && l.f === b.f) ? 1.4 : 1); });
    return n ? tail(b.q - own, n, Math.min(.8, m / n)) : +(own >= b.q);
  }
  function bot(s, seat) {
    if (s.phase === 'reveal') return { t: 'ready' };
    const p = BOTS[s.bot[seat]] || PLAIN, base = s.wild ? 1 / 3 : 1 / 6, all = total(s), exp = all * base, cur = s.bid;
    const from = cur ? cur.q : Math.max(1, Math.floor(exp * .6)), to = Math.min(all, cur ? cur.q + 2 : Math.ceil(exp) + 1); let best = null;
    for (let q = from; q <= to; q++) for (let f = low(s); f <= 6; f++) {
      if (!higher({ q, f }, cur)) continue;
      const P = chance(s, { q, f }, seat, s.log), caught = Math.min(.97, Math.max(.05, 1.05 - tail(q, all, base) * 1.3));
      const v = P + (1 - P) * (1 - caught) * (.4 + p.bluff) + p.push * Math.min(1, q / (exp + 1)) + (Math.random() - .5) * .1;
      if (!best || v > best.v) best = { q, f, v, P };
    }
    if (cur && (!best || 1 - chance(s, cur, seat, s.log) > best.v + p.trust)) return { t: 'call' };
    const lie = best.P < .5 || !hits(s.dice[seat], best.f, s.wild);
    return { t: 'bid', q: best.q, f: best.f, say: !p.tell ? '' : Math.random() < (lie ? .75 : .1) ? p.tell : p.calm[rnd(p.calm.length)] };
  }
  const botMs = s => s.phase === 'reveal' ? 400 : people(s) ? 1700 : 900;
  return { MAX, BOTS, create, act, view, waiting, timer, bot, botMs, chance, tail, hits, higher, legal, total, low };
})();
if (typeof module !== 'undefined') module.exports = Liar;
