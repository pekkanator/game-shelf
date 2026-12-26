// The site around the games: the shelf, the lobby, online rooms and turn-taking.
// One browser (the host) holds the room and checks every move. Friends connect straight to it.
const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const store = (box, k, v) => { try { if (v === undefined) return JSON.parse(box().getItem(k)); if (v === null) box().removeItem(k); else box().setItem(k, JSON.stringify(v)); } catch { return null; } };
const local = () => localStorage, tab = () => sessionStorage;
const PEER = window.PEER_OPTIONS || {}, PREFIX = 'game-shelf-v1-', LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', MAX = 8;
const PHRASES = ['Nice one', 'Ouch', 'Hurry up', 'No way', 'Good game'];
const BOTS = ['Pip', 'Domino', 'Rook', 'Tally', 'Meeple', 'Checkers', 'Yahto'];
const random = n => { const b = crypto.getRandomValues(new Uint8Array(n)); return [...b].map(x => LETTERS[x % LETTERS.length]).join(''); };
const clean = (t, or) => String(t ?? '').replace(/\s+/g, ' ').trim().slice(0, 16) || or;
const game = id => GAMES.find(g => g.id === id) || GAMES[0];

let role = null;            // 'host', 'guest' or null on the shelf
let room = null;            // what everyone sees
let me = 0;                 // my place in room.players (-1 while joining)
let peer = null, code = '', timer = 0, view = null, viewKey = '';
let keys = [], conns = [], seen = [], lost = [];   // host only, one per player
let link = null, guest = null, heard = 0, retry = 0, tries = 0;

/* ---------- room, on the host ---------- */
const person = (name, kind) => ({ name, kind, on: true, plays: true, wins: 0 });
function hostRoom(id) {
  room = { phase: 'lobby', game: id, players: [person(store(local, 'gs-name') || 'Player 1', 'local')], who: [], s: null };
  role = 'host'; me = 0; keys = [null]; conns = [null]; seen = [0]; lost = [0]; code = '';
  history.replaceState(null, '', location.pathname + location.search); trim(); changed();
}
function resume() {
  const v = store(local, 'gs-room'); if (!v) return;
  ({ room, keys } = v); role = 'host'; me = 0; code = '';
  conns = keys.map(() => null); seen = keys.map(() => 0); lost = keys.map(() => Date.now());
  room.players.forEach(p => { if (p.kind === 'online') p.on = false; });
  if (v.code) goOnline(v.code); changed();
}
const playing = () => room.players.map((p, i) => i).filter(i => room.players[i].plays);
// Seat as many as the game takes. Everyone else watches.
function trim() { let n = 0; const m = game(room.game).max; room.players.forEach(p => { if (p.plays && ++n > m) p.plays = false; }); }
function fill() { const m = game(room.game).max; room.players.forEach(p => { if (!p.plays && playing().length < m) p.plays = true; }); }
function uniqueName(n, skip = -1) { let out = n, k = 2; while (room.players.some((p, i) => i !== skip && p.name.toLowerCase() === out.toLowerCase())) out = n.slice(0, 13) + ' ' + k++; return out; }
function add(name, kind) {
  if (room.players.length >= MAX) return -1;
  const p = person(uniqueName(name), kind); p.plays = room.phase === 'lobby' && playing().length < game(room.game).max;
  room.players.push(p); keys.push(null); conns.push(null); seen.push(Date.now()); lost.push(0);
  return room.players.length - 1;
}
function remove(i) {
  const c = conns[i]; if (c) { c.send({ t: 'bye' }); setTimeout(() => c.close(), 300); }
  for (const a of [room.players, keys, conns, seen, lost]) a.splice(i, 1);
  fill(); changed();
}
function begin() {
  const who = playing(), g = game(room.game); if (who.length < g.min || who.length > g.max) return;
  room.who = who; room.s = g.create(who.length); room.phase = 'play'; changed();
}
function act(player, a, seq) {
  const s = room?.s; if (room?.phase !== 'play' || s.phase === 'over' || seq !== s.seq || room.who[s.turn] !== player) return;
  if (game(room.game).act(s, a)) changed();
}
function changed() {
  const s = room.s;
  if (s?.phase === 'over' && !s.counted) { s.counted = true; if (!s.draw) room.players[room.who[s.places[0]]].wins++; }
  store(local, 'gs-room', { room, keys, code });
  conns.forEach((c, i) => c?.open && c.send({ t: 'room', room, you: i }));
  drive(); render();
}
// Bots, forced steps, and turns of friends who have dropped out.
function drive() {
  clearTimeout(timer); const s = room.s; if (role !== 'host' || room.phase !== 'play' || s.phase === 'over') return;
  const g = game(room.game), anim = g.animMs(s), step = g.timed(s);
  if (step) { timer = setTimeout(() => { step.run(); changed(); }, anim + step.ms); return; }
  const i = room.who[s.turn], p = room.players[i];
  if (p.kind !== 'bot' && p.on) return;
  const wait = p.kind === 'bot' ? 800 : Math.max(1000, lost[i] + 12000 - Date.now());
  timer = setTimeout(() => { if (g.act(s, g.bot(s))) changed(); }, anim + wait);
}

/* ---------- online, host side ---------- */
function goOnline(want) {
  if (peer) return;
  const id = want || random(5); let failed = 0; netNote('Opening the room…');
  const open = () => {
    const p = peer = new Peer(PREFIX + id, PEER);
    p.on('open', () => { failed = 0; code = id; netNote(''); changed(); });
    p.on('disconnected', () => setTimeout(() => { if (peer === p && !p.destroyed) p.reconnect(); }, 2000));
    p.on('error', e => {
      if (peer !== p || e.type === 'peer-unavailable') return;
      if (code && e.type === 'network') return;
      p.destroy(); peer = null;
      // After a refresh the old room name can stay taken for a minute.
      if (e.type === 'unavailable-id' && want && ++failed < 20) { netNote('Reopening your room…'); setTimeout(() => role === 'host' && !peer && open(), 4000); return; }
      netNote(navigator.onLine === false ? 'You’re offline. Connect and try again.' : 'Couldn’t open an online room from here. You can still play on this device.');
      render();
    });
    p.on('connection', c => {
      c.on('data', d => hear(c, d));
      c.on('close', () => { const i = conns.indexOf(c); if (i > 0) drop(i); });
    });
  };
  open();
}
function drop(i) { conns[i] = null; room.players[i].on = false; lost[i] = Date.now(); changed(); }
function hear(c, d) {
  if (!d || typeof d !== 'object') return;
  let i = conns.indexOf(c);
  if (d.t === 'hello' && i < 0) {
    const name = clean(d.name, 'Friend'), key = String(d.key).slice(0, 40);
    i = keys.indexOf(key);
    if (i < 0) i = room.players.findIndex(p => p.kind === 'online' && !p.on && p.name.toLowerCase() === name.toLowerCase());
    if (i < 0) i = add(name, 'online');
    if (i < 0) { c.send({ t: 'full' }); return; }
    const before = conns[i]; keys[i] = key; conns[i] = c; if (before) before.close();
    room.players[i].on = true; seen[i] = Date.now(); changed(); return;
  }
  if (i < 1) return;
  seen[i] = Date.now();
  if (d.t === 'ping') c.send({ t: 'pong' });
  else if (d.t === 'act' && d.a && typeof d.a === 'object') act(i, d.a, d.seq);
  else if (d.t === 'say') say(i, d.n);
  else if (d.t === 'leave') { conns[i] = null; if (room.phase === 'lobby') remove(i); else { room.players[i].on = false; lost[i] = 0; changed(); } }
}
function say(i, n) {
  if (!PHRASES[n]) return;
  if (role === 'host') { conns.forEach(c => c?.open && c.send({ t: 'say', i, n })); bubble(i, n); }
  else link?.open && link.send({ t: 'say', n });
}

/* ---------- online, friend side ---------- */
function join(c, name) {
  c = c.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const old = store(tab, 'gs-guest');
  guest = { code: c, name, key: old?.code === c ? old.key : random(20) };
  store(tab, 'gs-guest', guest); role = 'guest'; me = -1; room = null; tries = 0;
  history.replaceState(null, '', '#' + c); dial(); render();
}
function dial() {
  clearTimeout(retry); if (role !== 'guest') return;
  peer?.destroy(); link = null; heard = Date.now(); tries++;
  const p = peer = new Peer(PEER);
  const again = why => {
    if (peer !== p || role !== 'guest') return;
    clearTimeout(retry); joinNote(why, tries > 3 && !room);
    if (room) netNote('Connection lost. Trying to get back in…');
    if (tries < 40) retry = setTimeout(dial, Math.min(8000, 1500 * tries)); else netNote('Couldn’t get back in. Ask the host if the room is still open, then refresh.');
  };
  p.on('open', () => {
    const c = link = p.connect(PREFIX + guest.code, { reliable: true });
    c.on('open', () => c.send({ t: 'hello', key: guest.key, name: guest.name }));
    c.on('data', d => {
      heard = Date.now();
      if (d.t === 'room') { room = d.room; me = d.you; tries = 0; code = guest.code; netNote(''); render(); }
      else if (d.t === 'say') bubble(d.i, d.n);
      else if (d.t === 'full') { leave(); homeNote('That room is full.'); }
      else if (d.t === 'bye') { leave(); homeNote('The host closed the room or removed you.'); }
    });
    c.on('close', () => again('Lost the connection. Trying again…'));
  });
  p.on('error', e => again(e.type === 'peer-unavailable' ? 'No open room with the code ' + guest.code + ' yet. Check the code, and that the host still has the page open.' : 'Can’t connect yet. Trying again…'));
}
setInterval(() => {
  const now = Date.now();
  if (role === 'guest' && link?.open) { link.send({ t: 'ping' }); if (now - heard > 14000) dial(); }
  else if (role === 'guest' && now - heard > 20000 && tries < 40) dial();
  if (role === 'host') conns.forEach((c, i) => { if (c && now - seen[i] > 20000) { c.close(); if (conns[i] === c) drop(i); } });
}, 4000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && role === 'guest' && Date.now() - heard > 9000) dial(); });

function leave() {
  clearTimeout(timer); clearTimeout(retry);
  if (role === 'host') { conns.forEach(c => c?.open && c.send({ t: 'bye' })); store(local, 'gs-room', null); }
  else if (link?.open) link.send({ t: 'leave' });
  const p = peer; peer = null; setTimeout(() => p?.destroy(), 400);
  role = room = link = guest = null; code = ''; store(tab, 'gs-guest', null); netNote(''); homeNote('');
  history.replaceState(null, '', location.pathname + location.search); render();
}

/* ---------- screens ---------- */
const netNote = t => { $('net').textContent = t; $('net').hidden = !t; $('invite').disabled = !!peer && !code; };
const homeNote = t => { $('homenote').textContent = t; };
const joinNote = t => { $('joinnote').textContent = t; };
const myTurn = () => { const s = room.s, i = room.who[s.turn]; return s.phase !== 'over' && (i === me || role === 'host' && room.players[i].kind === 'local'); };
function send(a) {
  const s = room.s;
  if (role === 'host') act(room.who[s.turn], a, s.seq); else if (link?.open) link.send({ t: 'act', a, seq: s.seq });
}
function render() {
  const screen = !role ? 'home' : !room ? 'joining' : room.phase === 'lobby' ? 'lobby' : 'play';
  for (const s of ['home', 'joining', 'lobby', 'play']) $(s).hidden = s !== screen;
  const g = room && game(room.game);
  document.body.style.setProperty('--ground', g ? g.ground : '#ffc93c'); document.body.classList.toggle('in', !!g);
  $('leave').hidden = !role; $('leave').textContent = role === 'host' ? 'Close game' : 'Leave';
  $('codebox').hidden = !code; $('code').textContent = code;
  if (screen !== 'play') { view = null; viewKey = ''; }
  if (screen === 'home') $('resume').hidden = !store(local, 'gs-room');
  if (screen === 'lobby') lobby(g);
  if (screen === 'play') play(g);
}
const dot = c => { const e = el('i', { className: 'dot' }); e.style.background = c; return e; };
function lobby(g) {
  const host = role === 'host', who = playing(), preview = g.create(Math.max(g.min, Math.min(g.max, who.length)));
  $('lobbytitle').textContent = g.name; $('blurb').textContent = g.blurb;
  if ($('lobbycover').dataset.g !== g.id) { $('lobbycover').dataset.g = g.id; $('lobbycover').innerHTML = g.cover(); $('rules').replaceChildren(...g.rules.map(r => el('li', { textContent: r }))); }
  $('pick').hidden = !host;
  $('pick').replaceChildren(...GAMES.map(x => { const b = el('button', { textContent: x.name, onclick: () => { room.game = x.id; room.players.forEach(p => p.plays = true); trim(); changed(); } }); b.setAttribute('aria-pressed', x === g); return b; }));
  if (!$('people').contains(document.activeElement) || document.activeElement.tagName !== 'INPUT')
    $('people').replaceChildren(...room.players.map((p, i) => {
      const row = el('li'), seat = who.indexOf(i);
      row.append(dot(seat < 0 ? 'transparent' : g.color(preview, seat)));
      if (host && p.kind === 'local') {
        const inp = el('input', { id: 'name' + i, value: p.name, maxLength: 16, autocomplete: 'off' }); inp.setAttribute('aria-label', 'Player name');
        inp.onchange = () => { p.name = uniqueName(clean(inp.value, 'Player'), i); if (!i) store(local, 'gs-name', p.name); inp.blur(); changed(); };
        inp.onkeydown = e => { if (e.key === 'Enter') inp.blur(); };
        row.append(inp);
      } else row.append(el('b', { textContent: p.name }));
      row.append(el('span', { textContent: [i === me && 'you', p.kind === 'bot' && 'bot', !p.on && 'away', !p.plays && 'watching'].filter(Boolean).join(', ') }));
      if (host && room.players.length > g.max) row.append(el('button', { textContent: p.plays ? 'Watch' : 'Play', disabled: !p.plays && who.length >= g.max, onclick: () => { p.plays = !p.plays; changed(); } }));
      if (host && i) { const b = el('button', { textContent: 'Remove', onclick: () => remove(i) }); b.setAttribute('aria-label', 'Remove ' + p.name); row.append(b); }
      return row;
    }));
  $('hosttools').hidden = $('start').hidden = !host;
  $('addbot').disabled = $('addlocal').disabled = room.players.length >= MAX;
  $('invite').hidden = !!code; $('linkrow').hidden = !code;
  $('link').value = location.href.split('#')[0] + '#' + code;
  $('start').disabled = who.length < g.min || who.length > g.max;
  $('need').textContent = !host ? 'Waiting for ' + room.players[0].name + ' to start.' : who.length < g.min ? 'You need at least ' + g.min + ' players. Invite a friend or add a bot.' : g.min === g.max ? '' : g.name + ' takes ' + g.min + ' to ' + g.max + ' players.';
}
function play(g) {
  const s = room.s, over = s.phase === 'over', key = g.id + room.who.join();
  if (!view || viewKey !== key) { $('dock').replaceChildren(); $('board').className = 'board ' + g.id; view = g.mount($('board'), $('dock'), send); viewKey = key; }
  const mine = myTurn(), name = i => room.players[room.who[i]].name, shared = role === 'host' && room.who.filter(i => room.players[i].kind === 'local').length > 1;
  view.render(s, mine);
  const winner = over && !s.draw && s.places[0];
  $('status').textContent = over ? (s.draw ? 'It’s a draw' : room.who[winner] === me && !shared ? 'You win!' : name(winner) + ' wins!')
    : (mine && shared ? name(s.turn) + ': ' : '') + g.status(s, name(s.turn), mine);
  $('dock').hidden = over || !$('dock').children.length;
  $('after').hidden = !over; $('again').hidden = $('other').hidden = role !== 'host';
  $('wait').hidden = role === 'host'; $('wait').textContent = 'Waiting for ' + room.players[0].name + ' to pick what’s next.';
  $('seats').replaceChildren(...room.players.map((p, i) => {
    const seat = room.who.indexOf(i), row = el('li', { id: 'seat' + i });
    row.append(dot(seat < 0 ? 'transparent' : g.color(s, seat)), el('b', { textContent: p.name }),
      el('span', { textContent: [i === me && role === 'guest' && 'you', seat < 0 && 'watching', seat >= 0 && g.note(s, seat), !p.on && (seat >= 0 ? 'away, bot is playing' : 'away'), p.wins && p.wins + (p.wins > 1 ? ' wins' : ' win')].filter(Boolean).join(', ') }));
    if (!over && seat === s.turn) row.setAttribute('aria-current', 'true');
    return row;
  }));
}
function bubble(i, n) {
  const row = $('seat' + i); if (!row || !PHRASES[n]) return;
  row.querySelector('em')?.remove(); const b = el('em', { textContent: PHRASES[n] }); row.append(b); setTimeout(() => b.remove(), 3000);
}

/* ---------- wiring ---------- */
$('shelf').replaceChildren(...GAMES.map(g => {
  const b = el('button', { className: 'box', onclick: () => hostRoom(g.id) }); b.style.background = g.ground;
  b.innerHTML = `<span class="art">${g.cover()}</span>`;
  b.append(el('strong', { textContent: g.name }), el('span', { textContent: (g.min === g.max ? g.min : g.min + ' to ' + g.max) + ' players, ' + g.time })); return b;
}));
$('says').replaceChildren(...PHRASES.map((t, n) => el('button', { textContent: t, onclick: () => say(me, n) })));
$('resume').onclick = resume; $('leave').onclick = leave; $('start').onclick = begin; $('again').onclick = begin;
$('other').onclick = () => { room.phase = 'lobby'; room.s = null; fill(); changed(); };
$('addbot').onclick = () => { add(BOTS.find(b => !room.players.some(p => p.name === b)) || 'Bot', 'bot'); changed(); };
$('addlocal').onclick = () => { add('Player ' + (room.players.length + 1), 'local'); changed(); };
$('invite').onclick = () => goOnline();
$('copy').onclick = async () => { try { await navigator.clipboard.writeText($('link').value); $('copy').textContent = 'Copied'; } catch { $('link').select(); $('copy').textContent = 'Press copy'; } setTimeout(() => $('copy').textContent = 'Copy link', 1800); };
$('joinform').onsubmit = e => {
  e.preventDefault(); const c = $('joincode').value.trim().split('#').pop(), n = clean($('joinname').value, '');
  if (c.length !== 5) return homeNote('Room codes have five letters or numbers.');
  if (!n) { $('joinname').focus(); return homeNote('Add your name so your friends know who joined.'); }
  store(local, 'gs-name', n); homeNote(''); join(c, n);
};
$('joinname').value = clean(store(local, 'gs-name'), ''); if ($('joinname').value === 'Player 1') $('joinname').value = '';
function fromLink() {
  const c = location.hash.slice(1).toUpperCase(); if (!/^[A-Z0-9]{5}$/.test(c) || role) return;
  const old = store(tab, 'gs-guest'); $('joincode').value = c;
  if (old?.code === c) join(c, old.name); else { homeNote('You’re invited. Add your name and join.'); $('joinname').focus(); }
}
addEventListener('hashchange', fromLink); render(); fromLink();
