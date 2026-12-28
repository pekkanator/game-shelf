// Chain Auction rules. Pure functions on a plain JSON state, so they can be tested without a browser.
// Seat 0 is player 1, seat 5 is player 6. The host keeps the full state; view() is what one seat may see.
const Chain = (() => {
  const N = 6, COINS = 20, TRADE_MS = 20 * 60000, OPS = ['+', '+', '−', '−', '×', '÷'], POINTS = [20, 15, 11, 8, 6, 5];
  const rand = n => { const b = new Uint32Array(1), top = 4294967296 - 4294967296 % n; do crypto.getRandomValues(b); while (b[0] >= top); return b[0] % n; };
  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const deck = () => shuffle(Array.from({ length: 12 }, (_, i) => i + 1));
  const fill = v => Array(N).fill(v);
  const isInt = Number.isInteger;

  /* ---------- sums, kept as exact fractions [top, bottom] ---------- */
  const calc = {
    '+': ([a, b], [c, d]) => [a * d + c * b, b * d], '−': ([a, b], [c, d]) => [a * d - c * b, b * d],
    '×': ([a, b], [c, d]) => [a * c, b * d], '÷': ([a, b], [c, d]) => [a * d, b * c]
  };
  // Usual order of operations: × and ÷ first, then left to right.
  function value([a, b, c], [p, q]) {
    a = [a, 1]; b = [b, 1]; c = [c, 1];
    let [n, d] = '×÷'.includes(q) && '+−'.includes(p) ? calc[p](a, calc[q](b, c)) : calc[q](calc[p](a, b), c);
    return d < 0 ? [-n, -d] : [n, d];
  }
  const whole = ([n, d]) => Math.trunc(n / d) || 0;
  const points = v => POINTS[Math.abs(whole(v) - 10)] || 0;
  // Which value ranks higher on a tie: below zero means a does.
  function closer(a, b) {
    const x = whole(a), y = whole(b);
    return Math.abs(x - 10) - Math.abs(y - 10) || x - y
      || Math.abs(a[0] - 10 * a[1]) * b[1] - Math.abs(b[0] - 10 * b[1]) * a[1];
  }

  /* ---------- the game ---------- */
  function create() {
    const s = {
      n: N, phase: 'bid', round: 0, turn: 0, start: 0, seq: 0, coins: fill(COINS), secret: deck().slice(0, N), numbers: deck(),
      tiles: [], high: null, bids: fill(null), passed: fill(false), order: [], offers: [], made: 0, ready: fill(false), ends: 0,
      guess: fill(null), eq: fill(null), log: [], results: null, mind: null
    };
    startRound(s); return s;
  }
  const hand = (s, seat, k) => s.tiles.filter(t => t.by === seat && (!k || t.k === k));
  const pool = s => s.tiles.filter(t => t.r === s.round && t.by === null);
  const note = (s, e) => { s.log.push({ r: s.round, ...e }); };

  function startRound(s) {
    s.round++; s.phase = 'bid'; s.high = null; s.bids = fill(null); s.passed = fill(false); s.order = []; s.mind = null;
    const ops = s.round % 2, vals = ops ? OPS : s.numbers.splice(0, N).sort((a, b) => a - b);
    vals.forEach((v, i) => s.tiles.push({ id: `${s.round}${i}`, k: ops ? 'op' : 'num', v, r: s.round, by: null }));
    s.turn = s.start; settle(s, s.start);
  }
  // Move to the next bidder from seat `at`, passing anyone who can't afford to go higher.
  function settle(s, at) {
    const need = (s.high?.amount || 0) + 1;
    for (let k = 0; k < N; k++) {
      const seat = (at + k) % N; if (s.passed[seat] || s.high?.seat === seat) continue;
      if (s.coins[seat] >= need) { s.turn = seat; return; }
      s.passed[seat] = true;
    }
    // Nobody is left to raise. With no bids at all, whoever opened the bidding picks first for free.
    const win = s.high ? s.high.seat : s.start, paid = s.high ? s.high.amount : 0;
    s.coins[win] -= paid; s.start = win; note(s, { t: 'won', a: win, n: paid });
    s.phase = 'pick'; s.order = Array.from({ length: N }, (_, i) => (win - i + N) % N); s.turn = win;
  }
  function take(s, seat, tile) {
    tile.by = seat; note(s, { t: 'took', a: seat, v: tile.v });
    const left = pool(s), next = s.order[N - left.length];
    if (left.length === 1) { left[0].by = next; note(s, { t: 'took', a: next, v: left[0].v }); startTrade(s); }
    else s.turn = next;
  }
  function startTrade(s) { s.phase = 'trade'; s.turn = -1; s.offers = []; s.ready = fill(false); s.asked = fill(false); s.ends = Date.now() + TRADE_MS; }
  function endTrade(s) {
    s.offers = []; s.ends = 0;
    if (s.round < 4) startRound(s); else s.phase = 'guess';
  }
  // A trade must leave everyone with the same number of operation tiles and number tiles.
  function fair(s, o) {
    const mine = o.give.map(id => s.tiles.find(t => t.id === id)), theirs = o.get.map(id => s.tiles.find(t => t.id === id));
    const ops = l => l.filter(t => t.k === 'op').length;
    return mine.length > 0 && mine.length === theirs.length && new Set([...o.give, ...o.get]).size === mine.length * 2
      && mine.every(t => t?.by === o.from) && theirs.every(t => t?.by === o.to) && ops(mine) === ops(theirs)
      && (o.pay >= 0 ? s.coins[o.from] >= o.pay : s.coins[o.to] >= -o.pay);
  }
  const ids = a => Array.isArray(a) && a.length <= 4 && a.every(x => typeof x === 'string');
  const same = (a, b) => a.length === b.length && [...a].sort().join() === [...b].sort().join();

  const DO = {
    bid(s, seat, a) {
      if (s.phase !== 'bid' || s.turn !== seat || !isInt(a.n) || a.n <= (s.high?.amount || 0) || a.n > s.coins[seat]) return false;
      s.high = { seat, amount: a.n }; s.bids[seat] = a.n; settle(s, seat + 1); return true;
    },
    pass(s, seat) { if (s.phase !== 'bid' || s.turn !== seat) return false; s.passed[seat] = true; settle(s, seat + 1); return true; },
    pick(s, seat, a) {
      const t = s.phase === 'pick' && s.turn === seat && pool(s).find(t => t.id === a.id);
      if (!t) return false; take(s, seat, t); return true;
    },
    offer(s, seat, a) {
      if (s.phase !== 'trade' || !isInt(a.to) || a.to < 0 || a.to >= N || a.to === seat || !ids(a.give) || !ids(a.get) || !isInt(a.pay)) return false;
      const o = { id: ++s.made, from: seat, to: a.to, give: a.give, get: a.get, pay: a.pay };
      if (!fair(s, o) || s.offers.filter(x => x.from === seat).length >= 5) return false;
      s.offers = s.offers.filter(x => !(x.from === seat && x.to === a.to)); s.offers.push(o); s.ready[a.to] = false; return true;
    },
    answer(s, seat, a) {
      const o = s.phase === 'trade' && s.offers.find(o => o.id === a.id); if (!o) return false;
      if (o.from === seat ? a.yes : o.to !== seat) return false;
      s.offers = s.offers.filter(x => x !== o); if (!a.yes) return true;
      if (!fair(s, o)) return false;
      const val = l => l.map(id => s.tiles.find(t => t.id === id).v);
      note(s, { t: 'trade', a: o.from, b: o.to, give: val(o.give), get: val(o.get), pay: o.pay });
      o.give.forEach(id => s.tiles.find(t => t.id === id).by = o.to); o.get.forEach(id => s.tiles.find(t => t.id === id).by = o.from);
      s.coins[o.from] -= o.pay; s.coins[o.to] += o.pay; s.offers = s.offers.filter(x => fair(s, x)); return true;
    },
    ready(s, seat, a) { if (s.phase !== 'trade') return false; s.ready[seat] = !!a.on; if (s.ready.every(Boolean)) endTrade(s); return true; },
    guess(s, seat, a) {
      if (s.phase !== 'guess' || s.guess[seat] || !Array.isArray(a.g) || a.g.length !== N) return false;
      if (!a.g.every((g, i) => i === seat || isInt(g) && g >= 1 && g <= 12)) return false;
      s.guess[seat] = a.g.map((g, i) => i === seat ? null : g);
      if (s.guess.every(Boolean)) { s.phase = 'build'; s.turn = N - 1; } return true;
    },
    build(s, seat, a) {
      if (s.phase !== 'build' || s.turn !== seat || !ids(a.n) || !ids(a.o)) return false;
      if (!same(a.n, ['S', ...hand(s, seat, 'num').map(t => t.id)]) || !same(a.o, hand(s, seat, 'op').map(t => t.id))) return false;
      s.eq[seat] = { n: a.n, o: a.o }; if (seat) s.turn--; else finish(s); return true;
    }
  };
  function act(s, seat, a) {
    if (!isInt(seat) || seat < 0 || seat >= N || !a || !Object.hasOwn(DO, a.t) || !DO[a.t](s, seat, a)) return false;
    s.seq++; return true;
  }
  const more = s => { if (s.phase !== 'trade') return false; s.ends = Math.max(s.ends, Date.now()) + 5 * 60000; return true; };

  const nums = (s, seat, e = s.eq[seat]) => e.n.map(id => id === 'S' ? s.secret[seat] : s.tiles.find(t => t.id === id).v);
  const ops = (s, seat, e = s.eq[seat]) => e.o.map(id => s.tiles.find(t => t.id === id).v);
  function finish(s) {
    s.phase = 'over'; s.turn = -1;
    const rows = s.eq.map((_, seat) => {
      const v = value(nums(s, seat), ops(s, seat)), eq = points(v);
      const right = s.guess[seat].filter((g, i) => i !== seat && g === s.secret[i]).length;
      const caught = s.guess.filter((g, i) => i !== seat && g[seat] === s.secret[seat]).length;
      return { seat, v, whole: whole(v), eq, right, caught, coins: s.coins[seat], total: eq + 3 * right - 3 * caught + s.coins[seat] };
    });
    s.results = rank(rows);
  }
  function rank(rows) {
    const cmp = (a, b) => b.total - a.total || closer(a.v, b.v); rows = [...rows].sort(cmp);
    rows.forEach((r, i) => r.place = i && !cmp(rows[i - 1], r) ? rows[i - 1].place : i + 1); return rows;
  }

  /* ---------- what one seat may see (seat -1 is a spectator) ---------- */
  function view(s, seat) {
    const over = s.phase === 'over';
    return structuredClone({
      n: N, phase: s.phase, round: s.round, turn: s.turn, start: s.start, seq: s.seq, coins: s.coins, tiles: s.tiles, high: s.high, bids: s.bids, passed: s.passed,
      order: s.order, offers: s.offers, ready: s.ready, left: s.phase === 'trade' ? s.ends - Date.now() : 0, log: s.log, eq: s.eq, results: s.results,
      secret: s.secret.map((v, i) => over || i === seat ? v : null), guessed: s.guess.map(Boolean),
      guess: s.guess.map((g, i) => g && g.map((v, j) => over || i === seat || s.phase === 'build' && j >= s.turn ? v : null))
    });
  }
  // Seats the game is waiting for.
  const waiting = s => s.phase === 'over' ? [] : s.phase === 'trade' ? [...Array(N).keys()].filter(i => !s.ready[i])
    : s.phase === 'guess' ? [...Array(N).keys()].filter(i => !s.guess[i]) : [s.turn];
  const timer = s => s.phase === 'trade' ? { at: s.ends, run: () => { endTrade(s); s.seq++; } } : null;

  /* ---------- bots ---------- */
  const PERM = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
  const WAYS = PERM.flatMap(p => [[p, [0, 1]], [p, [1, 0]]]);
  function best(n, o, tries = 12) {
    let top = null;
    for (const [p, q] of tries < 12 ? shuffle(WAYS).slice(0, tries) : WAYS) {
      const v = value(p.map(i => n[i]), q.map(i => o[i])); if (!top || points(v) > points(top.v) || points(v) === points(top.v) && closer(v, top.v) < 0) top = { v, p, q };
    }
    return top;
  }
  // Average score these tiles lead to, over everything that could still be added to them.
  let memo = new Map();
  function worth(n, o) {
    n = [...n].sort((a, b) => a - b); o = [...o].sort(); const key = n + '|' + o; if (memo.has(key)) return memo.get(key);
    let r;
    if (o.length < 2) r = [['+', 2], ['−', 2], ['×', 1], ['÷', 1]].reduce((t, [x, w]) => t + w * worth(n, [...o, x]), 0) / 6;
    else if (n.length < 3) { r = 0; for (let x = 1; x <= 12; x++) r += worth([...n, x], o) / 12; }
    else r = points(best(n, o).v);
    memo.set(key, r); return r;
  }
  const holds = (s, seat) => [[s.secret[seat], ...hand(s, seat, 'num').map(t => t.v)], hand(s, seat, 'op').map(t => t.v)];
  const plus = ([n, o], t) => t.k === 'num' ? worth([...n, t.v], o) : worth(n, [...o, t.v]);
  function after(s, seat, out, inn) {
    const l = [...hand(s, seat).filter(t => !out.includes(t.id)), ...inn.map(id => s.tiles.find(t => t.id === id))];
    return worth([s.secret[seat], ...l.filter(t => t.k === 'num').map(t => t.v)], l.filter(t => t.k === 'op').map(t => t.v));
  }
  // `away` is a person who has dropped out: play safely and never spend their coins.
  // Levels: 0 beginner, 1 intermediate, 2 hard. Only hard bots work out what every tile is really worth.
  const EASY = { '+': 3, '−': 2, '×': 1, '÷': 0 };
  function bot(s, seat, away, level = 2) {
    if (away) level = 2;
    const r = () => rand(1000) / 1000, h = holds(s, seat);
    // What a tile seems worth. Intermediate bots misjudge it, and don't trust dividing.
    const like = t => level === 2 ? plus(h, t) + r() / 10 : level === 1 ? plus(h, t) + r() * 7 - (t.v === '÷' ? 4 : 0) : (EASY[t.v] ?? 1.5) + r() * 3;
    if (s.phase === 'bid') {
      if (away) return { t: 'pass' };
      s.mind ||= fill(null);
      if (s.mind[seat] === null) {
        const u = pool(s).map(like).sort((a, b) => b - a), mean = u.reduce((a, b) => a + b) / u.length, edge = u[0] - (u[1] + mean) / 2;
        s.mind[seat] = level === 0 ? (rand(5) ? rand(4) : 4 + rand(4)) : Math.min(Math.round(edge * (.8 + r() * .6) * (level === 1 ? .7 : 1) + r() * 2), Math.ceil(s.coins[seat] * .6));
      }
      const n = (s.high?.amount || 0) + 1; return n <= s.mind[seat] && n <= s.coins[seat] ? { t: 'bid', n } : { t: 'pass' };
    }
    if (s.phase === 'pick') { let top; for (const t of pool(s)) { const u = like(t); if (!top || u > top.u) top = { u, t }; } return { t: 'pick', id: top.t.id }; }
    if (s.phase === 'trade') {
      const now = worth(...h), o = s.offers.find(o => o.to === seat);
      if (o) {
        const gain = after(s, seat, o.get, o.give) - now + o.pay;
        return { t: 'answer', id: o.id, yes: !away && (level === 2 ? gain >= 1 : level === 1 ? gain + (r() - .5) * 10 >= 1 : o.pay >= 0 && r() < (o.pay > 0 ? .75 : .4)) };
      }
      if (!away && !s.asked[seat]) {
        s.asked[seat] = true; let top = null;
        if (level === 2 || level === 1 && rand(2)) for (let to = 0; to < N; to++) if (to !== seat) for (const a of hand(s, seat)) for (const b of hand(s, to)) if (a.k === b.k && a.v !== b.v) {
          const gain = after(s, seat, [a.id], [b.id]) - now + r() * (level === 1 ? 5 : .1); if (!top || gain > top.gain) top = { gain, a, b, to };
        }
        if (top?.gain >= 3) return { t: 'offer', to: top.to, give: [top.a.id], get: [top.b.id], pay: Math.min(s.coins[seat], 1 + Math.floor(top.gain / 3)) };
      }
      return { t: 'ready', on: true };
    }
    if (s.phase === 'guess') return {
      t: 'guess', g: s.secret.map((_, i) => {
        if (i === seat) return null; let top = null;
        for (let n = 1; n <= 12; n++) if (n !== s.secret[seat]) {
          const sums = points(best([n, ...hand(s, i, 'num').map(t => t.v)], hand(s, i, 'op').map(t => t.v)).v), u = level ? sums + r() * (level === 2 ? 9 : 40) : r(); if (!top || u > top.u) top = { u, n };
        } return top.n;
      })
    };
    // Hard bots try every arrangement, the others only a few.
    const n = ['S', ...hand(s, seat, 'num').map(t => t.id)], o = hand(s, seat, 'op').map(t => t.id), b = best(h[0], h[1], [2, 3, 12][level]);
    return { t: 'build', n: b.p.map(i => n[i]), o: b.q.map(i => o[i]) };
  }
  // During trading, someone who has dropped out only counts as done once everyone still here is done.
  const hold = (s, here) => s.phase === 'trade' && s.ready.some((r, i) => !r && here(i));
  const botMs = s => ({ bid: 1100, pick: 1200, trade: 1500, guess: 700, build: 2600 })[s.phase];
  return { N, COINS, POINTS, value, whole, points, closer, rank, create, act, more, view, waiting, timer, bot, botMs, hold, hand, pool, fair, shuffle, best };
})();
if (typeof module !== 'undefined') module.exports = Chain;
