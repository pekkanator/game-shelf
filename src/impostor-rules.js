// Word Impostor rules, for 3 or more players. Pure functions on a plain JSON state, like chain-rules.js.
// Players talk out loud. The game deals the cards, keeps the speaking order, and counts the votes if there's voting in the app.
const Impostor = (() => {
  const MIN = 3, MAX = 14, WAIT_MS = 45000, pace = () => globalThis.PACE || 1, isInt = Number.isInteger;
  const LIST = typeof WORDS === 'undefined' ? require('./words.js') : WORDS, THEMES = ['food', 'object', 'place', 'hobby', 'job'];
  const rnd = n => crypto.getRandomValues(new Uint32Array(1))[0] % n;
  const alive = s => s.out.flatMap((o, i) => o ? [] : [i]);

  // memo lasts as long as the party, so words don't come back until the theme runs out.
  function create(n, who = [], { lang = 'en', lang2 = 'none', theme = 'all', hint = 'theme', jester = false, voting = true, votes = 1 } = {}, memo = {}) {
    const pool = LIST.filter(w => theme === 'all' || w.theme === theme); let fresh = pool.filter(w => !memo.used?.includes(w.id));
    if (!fresh.length) { const ids = pool.map(w => w.id); memo.used = memo.used.filter(id => !ids.includes(id)); fresh = pool; }
    const w = fresh[rnd(fresh.length)]; memo.used = [...(memo.used || []), w.id];
    const langs = lang2 === 'none' || lang2 === lang ? [lang] : [lang, lang2], both = w => [...new Set(langs.map(l => w[l]))], role = Array(n).fill('villager'), impostor = rnd(n); role[impostor] = 'impostor';
    if (jester) role[(impostor + 1 + rnd(n - 1)) % n] = 'jester';
    return {
      n, phase: 'cards', seq: 0, lang, langs, theme: w.theme, word: both(w.word), hint: hint === 'word' ? both(w.hint) : null, hinted: hint, role, voting,
      rounds: voting ? Math.max(1, Math.min(votes, n - 2)) : 0, round: 1, ready: Array(n).fill(false), out: Array(n).fill(false), first: rnd(n), turn: -1, said: Array(n).fill(false),
      vote: Array(n).fill(null), tied: null, last: null, ends: 0, won: null
    };
  }
  function talk(s) { s.phase = 'talk'; s.said = [...s.out]; s.ends = 0; while (s.out[s.first]) s.first = (s.first + 1) % s.n; s.turn = s.first; }
  function spoke(s) {
    s.said[s.turn] = true; s.turn = s.said.every(Boolean) ? -1 : (s.turn + 1) % s.n; while (s.turn >= 0 && s.out[s.turn]) s.turn = (s.turn + 1) % s.n;
    if (s.turn < 0) { s.phase = s.voting ? 'vote' : 'chat'; s.vote = Array(s.n).fill(null); s.tied = s.last = null; }
  }
  const again = s => { s.round++; s.first = (s.first + 1) % s.n; talk(s); };
  const end = (s, won) => { s.phase = 'over'; s.turn = -1; s.ends = 0; s.won = won; };
  // The most votes goes out. A tie means one more vote between the tied players. If that ties too, nobody goes, but the vote is used up.
  function count(s) {
    const got = Array(s.n).fill(0); s.vote.forEach(v => { if (v >= 0 && v !== null) got[v]++; });
    const top = Math.max(...got), most = got.flatMap((g, i) => g === top && top ? [i] : []), gone = most.length === 1 ? most[0] : -1;
    if (most.length > 1 && !s.tied) { s.last = { vote: s.vote, gone }; s.tied = most; s.vote = Array(s.n).fill(null); return; }
    s.last = { vote: s.vote, gone }; s.tied = null; if (gone >= 0) s.out[gone] = true;
    if (gone >= 0 && s.role[gone] !== 'villager') return end(s, s.role[gone] === 'jester' ? 'jester' : 'villager');
    if (s.round >= s.rounds) return end(s, 'impostor');
    s.phase = 'result'; s.ready = [...s.out]; s.ends = Date.now() + WAIT_MS * pace();
  }

  const DO = {
    ready(s, seat) {
      if (s.phase !== 'cards' && s.phase !== 'result' || s.ready[seat]) return false;
      s.ready[seat] = true; if (s.ready.every(Boolean)) s.phase === 'cards' ? talk(s) : again(s); return true;
    },
    said(s, seat) { if (s.phase !== 'talk' || s.turn !== seat) return false; spoke(s); return true; },
    // Voting for -1 means no vote, for someone who has dropped out.
    vote(s, seat, a) {
      if (s.phase !== 'vote' || s.out[seat] || s.vote[seat] !== null || !isInt(a.v) || a.v < -1 || a.v >= s.n || a.v === seat || s.out[a.v] || a.v >= 0 && s.tied && !s.tied.includes(a.v)) return false;
      s.vote[seat] = a.v; if (s.vote.every((v, i) => s.out[i] || v !== null)) count(s); return true;
    }
  };
  function act(s, seat, a) {
    if (!isInt(seat) || seat < 0 || seat >= s.n || !a || !Object.hasOwn(DO, a.t) || !DO[a.t](s, seat, a)) return false;
    s.seq++; return true;
  }
  // Things only the host can do, even while watching.
  function run(s, a) {
    if (a.seq !== s.seq) return false;
    if (a.t === 'next' && s.phase === 'talk') spoke(s);
    else if (a.t === 'again' && s.phase === 'chat') again(s);
    else if (a.t === 'reveal' && s.phase === 'chat') end(s, null);
    else return false;
    s.seq++; return true;
  }
  const timer = s => s.phase === 'result' ? { at: s.ends, run: () => { again(s); s.seq++; } } : null;
  const waiting = s => s.phase === 'talk' ? [s.turn] : s.phase === 'cards' || s.phase === 'result' ? s.ready.flatMap((r, i) => r ? [] : [i]) : s.phase === 'vote' ? alive(s).filter(i => s.vote[i] === null) : [];
  // There are no bot players, as everyone talks out loud. This only keeps the game going when someone has dropped out.
  const bot = s => ({ cards: { t: 'ready' }, result: { t: 'ready' }, talk: { t: 'said' }, vote: { t: 'vote', v: -1 } })[s.phase];

  /* ---------- what one seat may see (seat -1 is a spectator) ---------- */
  function view(s, seat) {
    const { n, phase, seq, lang, langs, tied, voting, rounds, round, ready, out, turn, said, last, won } = s, over = phase === 'over', role = seat < 0 ? null : s.role[seat], bad = role === 'impostor';
    return {
      n, phase, seq, lang, langs, tied, voting, rounds, round, ready, out, turn, said, last, won, jesters: s.role.includes('jester'), voted: s.vote.map(v => v !== null), mine: seat < 0 ? null : s.vote[seat],
      card: role && { role, word: bad ? null : s.word, theme: bad && s.hinted === 'theme' ? s.theme : null, hint: bad ? s.hint : null },
      roles: s.role.map((r, i) => over || s.out[i] ? r : null), word: over ? s.word : null
    };
  }
  const winners = s => s.won ? s.role.flatMap((r, i) => r === s.won ? [i] : []) : [];
  return { MIN, MAX, THEMES, create, act, run, view, waiting, timer, winners, bot, botMs: () => 300 };
})();
if (typeof module !== 'undefined') module.exports = Impostor;
