// Word Impostor: word lists, rules, voting, and what each seat may see.
const I = require('./src/impostor-rules.js'), W = require('./src/words.js'), A = require('assert');
A.equal(new Set(W.map(w => w.id)).size, W.length); for (const t of I.THEMES) A(W.filter(w => w.theme === t).length >= 60, t);
A(W.length >= 300); for (const w of W) for (const k of ['en', 'zh', 'ja']) A(w.word[k] && w.hint[k] && w.word[k] !== w.hint[k], w.id + k);

const start = (n, o) => { const s = I.create(n, [], o); for (let i = 0; i < n; i++) A(I.act(s, i, { t: 'ready' })); return s; };
const speak = s => { while (s.phase === 'talk') A(I.act(s, s.turn, { t: 'said' })); };
const vote = (s, to) => { const o = [...s.out]; o.forEach((x, i) => { if (!x) A(I.act(s, i, { t: 'vote', v: to(i) })); }); };
const find = (s, r) => s.role.indexOf(r), cast = (s, r) => { s.role = r; };

// One impostor, at most one jester, and only the right people see the word
for (let k = 0; k < 400; k++) {
  const n = 3 + k % 12, jester = k % 2 > 0, hint = ['off', 'theme', 'word'][k % 3], lang = ['en', 'zh', 'ja'][k % 3], s = I.create(n, [], { jester, hint, lang, theme: k % 5 ? 'all' : 'job', votes: 99 });
  A.equal(s.role.filter(r => r === 'impostor').length, 1); A.equal(s.role.filter(r => r === 'jester').length, +jester); A.equal(s.rounds, n - 2);
  for (let i = -1; i < n; i++) {
    const v = I.view(s, i), t = JSON.stringify(v); A.equal(v.word, null); A.deepEqual(v.roles, Array(n).fill(null));
    if (i < 0) { A.equal(v.card, null); A(!t.includes(JSON.stringify(s.word[0]))); continue; }
    A.equal(v.card.role, s.role[i]); const bad = s.role[i] === 'impostor'; A.equal(v.card.word, bad ? null : s.word); A.equal(!!v.card.theme, bad && hint === 'theme'); A.equal(!!v.card.hint, bad && hint === 'word');
    if (bad) A(!t.includes(JSON.stringify(s.word[0])));
  }
}
// Words don't repeat in a party until the theme runs out
const memo = {}, jobs = W.filter(w => w.theme === 'job').length, seen = new Set(); for (let i = 0; i < jobs; i++) seen.add(I.create(4, [], { theme: 'job' }, memo).word[0]); A.equal(seen.size, jobs); I.create(4, [], { theme: 'job' }, memo); A.equal(memo.used.length, 1);

// Speaking goes round once, one at a time, then the vote opens
let s = start(5, { votes: 3 }); A.equal(s.phase, 'talk'); const f = s.turn; A(!I.act(s, (f + 1) % 5, { t: 'said' })); A(!I.act(s, 0, { t: 'vote', v: 1 })); A(!I.run(s, { t: 'next', seq: s.seq - 1 })); A(I.run(s, { t: 'next', seq: s.seq })); A.equal(s.turn, (f + 1) % 5); speak(s); A.equal(s.phase, 'vote');
cast(s, ['impostor', 'villager', 'villager', 'villager', 'villager']);
A(!I.act(s, 1, { t: 'vote', v: 1 })); A(!I.act(s, 1, { t: 'vote', v: 5 })); A(!I.act(s, 1, { t: 'vote', v: null })); A(I.act(s, 1, { t: 'vote', v: 2 })); A(!I.act(s, 1, { t: 'vote', v: 3 }));
A.deepEqual(I.view(s, 2).voted, [false, true, false, false, false]); A.equal(I.view(s, 2).mine, null); A.equal(I.view(s, 1).mine, 2); A.equal(I.view(s, 2).last, null);
I.act(s, 0, { t: 'vote', v: 2 }); I.act(s, 2, { t: 'vote', v: 0 }); I.act(s, 3, { t: 'vote', v: 2 }); I.act(s, 4, { t: 'vote', v: 0 });
A.equal(s.phase, 'result'); A.equal(s.last.gone, 2); A.deepEqual(I.view(s, -1).roles, [null, null, 'villager', null, null]);
// The person voted out no longer speaks, votes or can be voted for
A(!I.act(s, 2, { t: 'ready' })); for (const i of [0, 1, 3, 4]) I.act(s, i, { t: 'ready' }); A.equal(s.round, 2); A(s.said[2]); speak(s); A(!I.act(s, 2, { t: 'vote', v: 0 })); A(!I.act(s, 1, { t: 'vote', v: 2 }));
// A tie means one more vote, between the tied players only
vote(s, i => ({ 0: 1, 1: 0, 3: 0, 4: 1 })[i]); A.equal(s.phase, 'vote'); A.deepEqual(s.tied, [0, 1]); A.equal(s.round, 2); A.deepEqual(I.view(s, 3).last.vote, [1, 0, null, 0, 1]); A(!I.act(s, 3, { t: 'vote', v: 4 })); A(!I.act(s, 0, { t: 'vote', v: 0 }));
// Still tied: nobody goes, the vote is used up, and the impostor outlasts the last one
vote(s, i => ({ 0: 1, 1: 0, 3: 0, 4: 1 })[i]); A.equal(s.tied, null); A.equal(s.last.gone, -1); A.equal(s.phase, 'result'); I.timer(s).run(); speak(s); vote(s, i => i === 1 ? 3 : 1); A.equal(s.phase, 'over'); A.equal(s.won, 'impostor'); A.deepEqual(I.winners(s), [0]); A.equal(I.view(s, -1).word, s.word);
// Villagers and the jester win at once
s = start(4, { votes: 2 }); speak(s); let x = find(s, 'impostor'); vote(s, i => i === x ? (x + 1) % 4 : x); A.equal(s.won, 'villager'); A.equal(I.winners(s).length, 3); A(!I.winners(s).includes(x));
s = start(4, { votes: 2, jester: true }); speak(s); x = find(s, 'jester'); vote(s, i => i === x ? (x + 1) % 4 : x); A.equal(s.won, 'jester'); A.deepEqual(I.winners(s), [x]);
// A second vote can settle it
s = start(5, { votes: 1 }); speak(s); cast(s, ['impostor', 'villager', 'villager', 'villager', 'villager']); vote(s, i => [1, 0, 0, 1, 2][i]); A.deepEqual(s.tied, [0, 1]); vote(s, i => i ? 0 : 1); A.equal(s.won, 'villager');
// Two languages show together, and the same word or language only once
s = I.create(4, [], { lang: 'en', lang2: 'zh', hint: 'word' }); A.equal(s.word.length, 2); A(W.some(w => w.word.en === s.word[0] && w.word.zh === s.word[1] && w.hint.en === s.hint[0] && w.hint.zh === s.hint[1])); A.deepEqual(I.create(4, [], { lang: 'ja', lang2: 'ja' }).langs, ['ja']);
// Someone who dropped out doesn't vote; if nobody votes, nobody goes
s = start(3, {}); speak(s); vote(s, () => -1); A.equal(s.won, 'impostor');
// Voting out loud: the host reveals, or runs another round of words
s = start(6, { voting: false }); speak(s); A.equal(s.phase, 'chat'); A(!I.act(s, 0, { t: 'reveal' })); A(I.run(s, { t: 'again', seq: s.seq })); speak(s); A(I.run(s, { t: 'reveal', seq: s.seq })); A.equal(s.phase, 'over'); A.deepEqual(I.winners(s), []); A(I.view(s, 0).roles.includes('impostor'));
console.log('All good,', W.length, 'words');
