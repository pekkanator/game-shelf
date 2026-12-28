const C = require('./src/chain-rules.js'), A = require('assert');
const seq = f => [0, 1, 2, 3, 4, 5].map(f);
// The doc's example, order of operations, exact fractions and truncation
A.deepEqual(C.value([8, 11, 4], ['+', '÷']), [43, 4]); A.equal(C.whole([43, 4]), 10); A.equal(C.points([43, 4]), 20);
A.equal(C.whole(C.value([5, 3, 6], ['÷', '×'])), 10); A.equal(C.whole(C.value([12, 2, 3], ['−', '×'])), 6); A.equal(C.whole(C.value([9, 4, 5], ['−', '+'])), 10);
A.equal(C.whole(C.value([1, 12, 2], ['÷', '−'])), -1);
// The doc's scoring table
const table = { 10: 20, 9: 15, 11: 15, 8: 11, 12: 11, 7: 8, 13: 8, 6: 6, 14: 6, 5: 5, 15: 5, 4: 0, 16: 0, 0: 0, '-3': 0, 40: 0 };
for (const [v, p] of Object.entries(table)) A.equal(C.points([+v, 1]), p, v);
// The doc's tie rules: 10 beats 9, 9 beats 11, 8 beats 12, 10.5 beats 10.75, identical values tie
const first = (a, b) => C.rank([{ seat: 0, total: 30, v: a }, { seat: 1, total: 30, v: b }]).map(r => [r.seat, r.place]);
A.deepEqual(first([9, 1], [10, 1]), [[1, 1], [0, 2]]); A.deepEqual(first([11, 1], [9, 1]), [[1, 1], [0, 2]]); A.deepEqual(first([12, 1], [8, 1]), [[1, 1], [0, 2]]);
A.deepEqual(first([43, 4], [21, 2]), [[1, 1], [0, 2]]); A.deepEqual(first([21, 2], [42, 4]), [[0, 1], [1, 1]]); A.deepEqual(first([19, 2], [39, 4]), [[1, 1], [0, 2]]);
A.deepEqual(C.rank([{ seat: 0, total: 9, v: [10, 1] }, { seat: 1, total: 12, v: [2, 1] }]).map(r => r.seat), [1, 0]);

// Bidding goes up in player number, the winner pays and picks first, then player numbers go down
let s = C.create(); A.equal(new Set(s.secret).size, 6); A.deepEqual(s.coins, seq(() => 20)); A.deepEqual(s.tiles.map(t => t.v), ['+', '+', '−', '−', '×', '÷']);
A(!C.act(s, 1, { t: 'bid', n: 1 })); A(!C.act(s, 0, { t: 'bid', n: 0 })); A(!C.act(s, 0, { t: 'bid', n: 21 })); A(!C.act(s, 0, { t: 'bid', n: 1.5 })); A(!C.act(s, 0, { t: 'constructor' }));
A(C.act(s, 0, { t: 'bid', n: 1 })); A(!C.act(s, 1, { t: 'bid', n: 1 })); A(C.act(s, 1, { t: 'bid', n: 3 }));
for (const p of [2, 3, 4, 5]) A(C.act(s, p, { t: 'pass' })); A.equal(s.turn, 0); A(C.act(s, 0, { t: 'pass' }));
A.equal(s.phase, 'pick'); A.equal(s.coins[1], 17); A.equal(s.coins[0], 20); A.deepEqual(s.order.map(x => x + 1), [2, 1, 6, 5, 4, 3]);
const take = v => A(C.act(s, s.turn, { t: 'pick', id: C.pool(s).find(t => t.v === v).id }), v);
A(!C.act(s, 0, { t: 'pick', id: '10' })); ['×', '+', '−', '÷', '+'].forEach(take);
A.equal(s.phase, 'trade'); A.equal(C.hand(s, 2)[0].v, '−');

// Passing is final, even if someone bids afterwards
{ const q = C.create(), go = (p, a) => A(C.act(q, p, a)); go(0, { t: 'pass' }); go(1, { t: 'pass' }); go(2, { t: 'bid', n: 2 }); go(3, { t: 'bid', n: 3 }); go(4, { t: 'pass' }); go(5, { t: 'pass' });
  A.equal(q.turn, 2); go(2, { t: 'pass' }); A.equal(q.phase, 'pick'); A.equal(q.turn, 3); A.equal(q.coins[3], 17); }

// Trades: player 1 gives + and 4 coins for player 6's −
const id = p => C.hand(s, p)[0].id;
A(!C.act(s, 0, { t: 'offer', to: 5, give: [id(0)], get: [], pay: 0 })); A(!C.act(s, 0, { t: 'offer', to: 5, give: [id(0)], get: [id(5)], pay: 21 })); A(!C.act(s, 0, { t: 'offer', to: 0, give: [id(0)], get: [id(0)], pay: 0 }));
A(!C.act(s, 0, { t: 'offer', to: 5, give: [], get: [], pay: 3 }));
A(C.act(s, 0, { t: 'offer', to: 5, give: [id(0)], get: [id(5)], pay: 4 })); const o = s.offers[0].id;
A(!C.act(s, 0, { t: 'answer', id: o, yes: true })); A(!C.act(s, 3, { t: 'answer', id: o, yes: true })); A(C.act(s, 5, { t: 'answer', id: o, yes: true }));
A.equal(C.hand(s, 0)[0].v, '−'); A.equal(C.hand(s, 5)[0].v, '+'); A.deepEqual([s.coins[0], s.coins[5]], [16, 24]);
seq(i => A(C.act(s, i, { t: 'ready', on: true })));
// Round 2: six different numbers, and the last winner opens
A.equal(s.round, 2); A.equal(s.phase, 'bid'); A.equal(s.turn, 1); A.equal(new Set(C.pool(s).map(t => t.v)).size, 6);
A(!C.fair(s, { from: 0, to: 1, give: [id(0)], get: [C.pool(s)[0].id], pay: 0 }));
// Nobody bids: the opener picks first for free
for (let k = 0; k < 6; k++) A(C.act(s, s.turn, { t: 'pass' })); A.equal(s.phase, 'pick'); A.equal(s.turn, 1); A.equal(s.coins[1], 17);
// Too poor to raise means passing automatically
s = C.create(); s.coins = [20, 3, 3, 3, 3, 20]; C.act(s, 0, { t: 'bid', n: 5 }); A.equal(s.turn, 5); A.deepEqual(s.passed, [false, true, true, true, true, false]);

A.equal(Math.round((() => { const q = C.create(); while (q.phase !== 'trade') C.act(q, q.turn, C.bot(q, q.turn)); return C.view(q, -1).left; })() / 60000), 20);

// Whole games by bots: secrets never leak, everything adds up
let sums = {}, hits = 0, trades = 0, spent = 0, steps = 0; const G = 300, byLevel = [0, 0, 0];
for (let g = 0; g < G; g++) {
  s = C.create(); let k = 0; const level = C.shuffle([0, 0, 1, 1, 2, 2]);
  while (s.phase !== 'over') {
    A(++k < 2000); const w = C.waiting(s), p = w[Math.floor(Math.random() * w.length)];
    for (const seat of [-1, 0, 3]) {
      const v = C.view(s, seat); v.secret.forEach((x, i) => A.equal(x, i === seat ? s.secret[i] : null)); A(!('mind' in v) && !('numbers' in v));
      v.guess.forEach((q, i) => q?.forEach((x, j) => { if (x !== null) A(i === seat || s.phase === 'build' && j >= s.turn); }));
    }
    const was = s.phase; A(C.act(s, p, C.bot(s, p, g % 5 === 0 && p === 2, level[p])), was);
    if (was === 'trade' && s.phase !== 'trade') seq(i => { A.equal(C.hand(s, i, 'op').length, Math.ceil((s.phase === 'guess' ? 4 : s.round - 1) / 2)); });
  }
  steps += k; A.deepEqual(s.tiles.filter(t => t.k === 'num').map(t => t.v).sort((a, b) => a - b), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  A.equal(s.coins.reduce((a, b) => a + b) + s.log.filter(e => e.t === 'won').reduce((a, e) => a + e.n, 0), 120);
  A.equal(s.log.filter(e => e.t === 'won').length, 4); trades += s.log.filter(e => e.t === 'trade').length; spent += 120 - s.coins.reduce((a, b) => a + b);
  A.equal(s.results.reduce((a, r) => a + r.right - r.caught, 0), 0); s.results.forEach(r => { sums[r.eq] = (sums[r.eq] || 0) + 1; hits += r.right; byLevel[level[r.seat]] += r.total / G / 2; });
}
console.log('ok', G, 'bot games; steps', steps / G | 0, 'trades/game', trades / G, 'coins spent/game', spent / G, 'right guesses/game', hits / G, 'equation points', sums);
console.log('average score by level', byLevel.map(x => x.toFixed(1))); A(byLevel[0] + 2 < byLevel[1] && byLevel[1] + 2 < byLevel[2]);
