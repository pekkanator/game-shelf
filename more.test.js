// Black or White and Liar's Dice: rules, what each seat may see, and whole bot games.
const D = require('./src/duel-rules.js'), L = require('./src/liar-rules.js'), A = require('assert');

/* ---------- Black or White ---------- */
let s = D.create(); s.lead = s.turn = 0;
A(!D.act(s, 1, { t: 'play', v: 3 })); A(!D.act(s, 0, { t: 'play', v: 9 })); A(!D.act(s, 0, { t: 'x', v: 3 })); A(!D.act(s, 0, null));
A(D.act(s, 0, { t: 'play', v: 7 })); A.equal(D.view(s, 1).plays[0], 'w'); A.equal(D.view(s, -1).plays[0], 'w'); A.equal(D.view(s, 0).plays[0], 7); A.equal(D.view(s, 1).hands[0], null);
A(D.act(s, 1, { t: 'play', v: 8 })); A.deepEqual(s.score, [0, 1]); A.equal(s.phase, 'result'); A.deepEqual(D.waiting(s), []);
A.deepEqual(D.view(s, 0).rounds, [{ t: [7, 'b'], w: 1, lead: 0 }]); A.deepEqual(D.view(s, -1).rounds[0].t, ['w', 'b']);
D.timer(s).run(); A.equal(s.turn, 1); A(!D.act(s, 1, { t: 'play', v: 8 }));
D.act(s, 1, { t: 'play', v: 0 }); D.act(s, 0, { t: 'play', v: 0 }); A.equal(s.rounds[1].w, -1); D.timer(s).run(); A.equal(s.turn, 1, 'same leader after a tie');
// 5 points with 4 rounds left can't be caught
s = D.create(); s.lead = s.turn = 0; for (const [a, b] of [[8, 7], [6, 5], [4, 3], [2, 1]]) { D.act(s, s.turn, { t: 'play', v: s.turn ? b : a }); D.act(s, s.turn, { t: 'play', v: s.turn ? b : a }); D.timer(s)?.run(); }
A.equal(s.phase, 'play'); D.act(s, 0, { t: 'play', v: 7 }); D.act(s, 1, { t: 'play', v: 0 }); A.equal(s.phase, 'over'); A.deepEqual(D.winners(s), [0]); A(D.view(s, -1).hands[1].includes(8));
const duel = (a, b) => { const s = D.create(); while (s.phase !== 'over') { if (s.phase === 'result') D.timer(s).run(); else A(D.act(s, s.turn, D.bot(s, s.turn, false, [a, b][s.turn]))); } A.equal(s.score[0] + s.score[1] + s.rounds.filter(r => r.w < 0).length, s.rounds.length); return Math.sign(s.score[0] - s.score[1]); };
let edge = 0; for (let i = 0; i < 1200; i++) edge += duel(2, 0); A(edge > 60, 'hard beats beginner'); console.log('Black or White: hard beats beginner by', edge, 'games in 1200');   // usually about 200

/* ---------- Liar's Dice ---------- */
const names = Object.keys(L.BOTS), who = (n, humans = 0) => Array.from({ length: n }, (_, i) => i < humans ? { name: 'H' + i, bot: false } : { name: names[i], bot: true });
A.equal(names.length, 10); A(Math.abs(L.tail(2, 5, 1 / 6) - .1962) < .0001);
s = L.create(3, who(3, 3)); s.turn = 0; s.dice = [[1, 2, 2, 3, 4], [2, 5, 5, 6, 6], [1, 1, 3, 4, 6]];
A(!L.act(s, 0, { t: 'call' })); A(!L.act(s, 1, { t: 'bid', q: 1, f: 2 })); for (const b of [[0, 2], [1, 1], [16, 2], [1, 7], [1.5, 3], ['2', 3]]) A(!L.act(s, 0, { t: 'bid', q: b[0], f: b[1] }));
A(L.act(s, 0, { t: 'bid', q: 3, f: 4, say: '<b>' })); A.equal(s.bid.say, ''); A(!L.act(s, 1, { t: 'bid', q: 3, f: 4 })); A(!L.act(s, 1, { t: 'bid', q: 2, f: 6 })); A(L.act(s, 1, { t: 'bid', q: 3, f: 5 }));
A(L.act(s, 2, { t: 'bid', q: 6, f: 2 })); A.deepEqual(L.view(s, 1).dice, [null, s.dice[1], null]); A.deepEqual(L.view(s, -1).dice, [null, null, null]); A(!('bot' in L.view(s, 1)));
// Three 2s and three wild 1s: the bid of six holds, so the caller loses a die and opens
A(L.act(s, 0, { t: 'call' })); A.deepEqual(s.res, { caller: 0, by: 2, q: 6, f: 2, count: 6, ok: true, loser: 0 }); A.deepEqual(L.view(s, -1).dice, s.dice);
A(L.act(s, 1, { t: 'ready' })); A(!L.act(s, 1, { t: 'ready' })); A(!L.act(s, 1, { t: 'skip' })); L.act(s, 0, { t: 'ready' }); A.equal(s.phase, 'reveal'); L.act(s, 2, { t: 'ready' }); A.deepEqual(s.left, [4, 5, 5]); A.equal(s.turn, 0); A.equal(s.dice[0].length, 4);
// Without wild 1s the same dice only show three 2s, and 1s can be bid
s = L.create(2, who(2, 2), { dice: 1, wild: false }); s.turn = 0; s.dice = [[1], [3]]; A(L.act(s, 0, { t: 'bid', q: 1, f: 1 })); A(L.act(s, 1, { t: 'bid', q: 2, f: 3 })); A(L.act(s, 0, { t: 'call' })); A.equal(s.res.loser, 1); L.timer(s).run(); A.equal(s.phase, 'over'); A.equal(s.win, 0);
// Whole games at every table size, dice count and rule
for (let g = 0; g < 1800; g++) {
  const n = 2 + g % 9, s = L.create(n, who(n), { dice: 1 + g % 6, wild: g % 3 > 0 }); let k = 0;
  while (s.phase !== 'over') { A(++k < 3000); if (s.phase === 'reveal') L.timer(s).run(); else { const a = L.bot(s, s.turn); A(L.act(s, s.turn, a), JSON.stringify([a, s.bid])); } }
  A.equal(s.left.filter(Boolean).length, 1); A(L.view(s, 0).secrets.every(x => x.tell));
}
s = L.create(5, who(5, 1)); A(!L.act(s, 0, { t: 'skip' })); s.left[0] = 0; s.dice[0] = []; if (!s.turn) s.turn = 1; A(L.act(s, 0, { t: 'skip' })); A.equal(s.phase, 'over');
console.log('All good');
