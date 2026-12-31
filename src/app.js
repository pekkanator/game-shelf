// The site around the games: create or join a party, the lobby, spectators and who acts next.
// One phone (the host) holds the party and checks every move. Friends connect straight to it.
// Each friend is only ever sent what their own seat may see.
const store = (box, k, v) => { try { if (v === undefined) return JSON.parse(box().getItem(k)); if (v === null) box().removeItem(k); else box().setItem(k, JSON.stringify(v)); } catch { return null; } };
const local = () => localStorage, tab = () => sessionStorage;
// Phones on mobile data often can't reach each other directly, so a relay passes the (encrypted) data between them.
// Open Relay is free and shared. Its published secret makes a short-lived login: metered.ca/tools/openrelay
const ICE = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] };
(async () => {
  const text = t => new TextEncoder().encode(t), username = String(Math.floor(Date.now() / 1000) + 172800), at = 'staticauth.openrelay.metered.ca';
  const key = await crypto.subtle.importKey('raw', text('openrelayprojectsecret'), { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
  const credential = btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign('HMAC', key, text(username)))));
  ICE.iceServers.push({ urls: ['turn:' + at + ':80', 'turn:' + at + ':443?transport=tcp', 'turns:' + at + ':443?transport=tcp'], username, credential });
})().catch(() => { /* direct connections only */ });
const PEER = window.PEER_OPTIONS || { config: ICE }, PREFIX = 'game-shelf-v3-', LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', MAX = 14, AWAY_MS = window.AWAY_MS || 25000, PACE = window.PACE || 1;
const BOTS = ['Neon', 'Glitch', 'Pixel', 'Vector', 'Static', 'Chrome', 'Rogue', 'Cipher', 'Flux', 'Volt'];
const random = n => [...crypto.getRandomValues(new Uint8Array(n))].map(x => LETTERS[x % LETTERS.length]).join('');
const clean = t => String(t ?? '').replace(/\s+/g, ' ').trim().slice(0, 12);
const seats = g => (g.min === g.max ? g.min : g.min + ' to ' + g.max) + ' players';
const game = id => GAMES.find(g => g.id === id) || GAMES[0];

let role = null, pub = null, me = -1, code = '';     // what this screen shows: pub is the party as I may see it
let room = null, keys = [], conns = [], seen = [], lost = [], timer = 0;   // host only
let peer = null, link = null, guest = null, heard = 0, retry = 0, tries = 0, view = null, viewKey = '';

/* ---------- the party, on the host ---------- */
const person = (name, kind, plays) => ({ name, kind, on: true, plays, wins: 0 });
const playing = () => room.players.map((_, i) => i).filter(i => room.players[i].plays);
function freeName(n, skip = -1) {
  const taken = x => room.players.some((p, i) => i !== skip && p.name.toLowerCase() === x.toLowerCase());
  if (!n) { let k = 1; while (taken('Player ' + k)) k++; return 'Player ' + k; }
  let out = n, k = 2; while (taken(out)) out = n.slice(0, 10) + ' ' + k++; return out;
}
function createParty(id) {
  room = { id: random(8), phase: 'lobby', game: game(id).id, opts: {}, memo: {}, no: 0, players: [], who: [], s: null };
  role = 'host'; me = 0; keys = []; conns = []; seen = []; lost = []; code = '';
  add(clean($('name').value), 'host'); goOnline(); awake(); changed();
}
function resume() {
  const v = store(local, 'gs-party'); if (!v) return;
  ({ room, keys } = v); room.opts ||= {}; room.memo ||= {}; if (room.game === 'impostor' && room.s && !room.s.langs) { room.phase = 'lobby'; room.s = null; room.who = []; } role = 'host'; me = 0; code = ''; conns = keys.map(() => null); seen = keys.map(() => 0); lost = keys.map(() => Date.now());
  room.players.forEach(p => { if (p.kind === 'online') p.on = false; });
  if (room.s?.ends && game(room.game).more) room.s.ends = Math.max(room.s.ends, Date.now() + 30000);
  goOnline(v.code); awake(); changed();
}
function add(name, kind, watch) {
  if (room.players.length >= MAX) return -1;
  room.players.push(person(freeName(name), kind, !watch && room.phase === 'lobby' && playing().length < game(room.game).max));
  room.players.at(-1).bumped = !watch && !room.players.at(-1).plays; keys.push(null); conns.push(null); seen.push(Date.now()); lost.push(0); return room.players.length - 1;
}
function remove(i) {
  const c = conns[i]; if (c) { c.send({ t: 'bye' }); setTimeout(() => c.close(), 300); }
  for (const a of [room.players, keys, conns, seen, lost]) a.splice(i, 1); changed();
}
function sit(i, plays) { if (room.phase !== 'lobby' || plays && playing().length >= game(room.game).max) return; room.players[i].plays = !!plays; room.players[i].bumped = false; changed(); }
// Games for a fixed number fill up at once. Others take one bot at a time, up to the most they allow.
function fillBots(level) {
  const g = game(room.game), upTo = g.min === g.max ? g.max : Math.min(g.max, playing().length + 1);
  while (playing().length < upTo) { const i = add(BOTS.find(b => !room.players.some(p => p.name === b)) || 'Bot', 'bot'); if (i < 0) break; room.players[i].level = level; }
  changed();
}
// A smaller game seats the first to arrive. Spare bots go, and everyone else watches until there's room again.
function choose(id) {
  if (room.phase !== 'lobby') return; const g = game(id), last = f => { const l = playing().filter(f); return l.length ? l.at(-1) : -1; }; room.game = g.id;
  for (let i; playing().length > g.max && (i = last(x => room.players[x].kind === 'bot')) > 0 || g.noBots && (i = room.players.findIndex(p => p.kind === 'bot')) > 0;) { for (const a of [room.players, keys, conns, seen, lost]) a.splice(i, 1); }
  while (playing().length > g.max) { const p = room.players[last(() => true)]; p.plays = false; p.bumped = true; }
  reseat(); changed();
}
// Seat people who wanted to play but had to watch, as soon as there's room.
function reseat() { for (const p of room.players) if (p.bumped && playing().length < game(room.game).max) { p.plays = true; p.bumped = false; } }
// The options for a game, with the host's changes on top of the usual ones.
const valuesOf = (g, r, o, now = optsOf(g, r)) => typeof o.values === 'function' ? o.values(Math.max(g.min, r.players.filter(p => p.plays).length), now) : o.values;
// An option may depend on the ones listed before it.
const optsOf = (g, r) => (g.options || []).reduce((now, o) => {
  const l = valuesOf(g, r, o, now), v = r.opts?.[g.id]?.[o.id]; now[o.id] = l.includes(v) ? v : typeof v === 'number' ? Math.max(...l) : l[0]; return now;
}, {});
function begin() {
  const who = playing(), g = game(room.game); if (who.length < g.min || who.length > g.max) return;
  for (let i = who.length - 1; i > 0; i--) { const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1); [who[i], who[j]] = [who[j], who[i]]; }
  room.who = who; room.s = g.create(who.length, who.map(i => ({ name: room.players[i].name, bot: room.players[i].kind === 'bot' })), optsOf(g, room), room.memo[g.id] ||= {}); room.phase = 'play'; room.no++; changed();
}
function lobby() { room.phase = 'lobby'; room.s = null; room.who = []; reseat(); changed(); }
function act(player, a, seq) {
  if (room?.phase !== 'play') return; const s = room.s, g = game(room.game), seat = room.who.indexOf(player);
  // A move made on an old screen must not count as the next one.
  if (seat < 0 || s.turn >= 0 && seq !== s.seq) return;
  if (g.act(s, seat, a)) changed();
}
const seenBy = i => {
  const { id: party, phase, game: id, opts, no, players, who, s } = room;
  return { id: party, phase, game: id, opts, no, players, who, s: s && game(id).view(s, who.indexOf(i)) };
};
function changed() {
  const s = room.s, g = game(room.game);
  if (s && g.over(s) && !s.counted) { s.counted = true; g.winners(s).forEach(w => room.players[room.who[w]].wins++); }
  store(local, 'gs-party', { room, keys, code });
  conns.forEach((c, i) => c?.open && c.send({ t: 'room', room: seenBy(i), you: i }));
  pub = seenBy(0); drive(); render();
}
// Bots, time limits, and turns of friends who have dropped out.
function drive() {
  clearTimeout(timer); if (role !== 'host' || room.phase !== 'play') return;
  const s = room.s, g = game(room.game), now = Date.now(), t = g.timer(s); let best = t && { at: t.at, run: t.run };
  for (const seat of g.waiting(s)) {
    const i = room.who[seat], p = room.players[i]; if (p.kind !== 'bot' && p.on) continue;
    if (p.kind !== 'bot' && g.hold?.(s, x => room.players[room.who[x]].on)) continue;
    const at = p.kind === 'bot' ? now + g.botMs(s) * PACE : Math.max(now + g.botMs(s) * PACE, lost[i] + AWAY_MS);
    if (!best || at < best.at) best = { at, run: () => g.act(s, seat, g.bot(s, seat, p.kind !== 'bot', p.level)) };
  }
  if (best) timer = setTimeout(() => { best.run(); changed(); }, Math.max(0, best.at - now));
}

/* ---------- online, host side ---------- */
function goOnline(want) {
  if (peer) return;
  const id = want || random(5); let failed = 0; say('Opening the party…');
  const open = () => {
    const p = peer = new Peer(PREFIX + id, PEER);
    p.on('open', () => { failed = 0; code = id; say(''); changed(); });
    p.on('disconnected', () => setTimeout(() => { if (peer === p && !p.destroyed && p.disconnected) p.reconnect(); }, 1500));
    p.on('error', e => {
      // One friend's failed connection must not close the party for everyone else.
      if (peer !== p || e.type === 'peer-unavailable' || e.type === 'webrtc' || code && !p.destroyed && e.type === 'network') return;
      p.destroy(); peer = null; const again = code || want;
      // After a refresh the old code can stay taken for a minute.
      if (again && ++failed < 40) { say('Reopening your party…'); setTimeout(() => role === 'host' && !peer && open(), 4000); return; }
      say(navigator.onLine === false ? game(room.game).noBots ? 'You’re offline. ' + game(room.game).name + ' needs friends, so it needs a connection.' : 'You’re offline, so friends can’t join. You can still play with bots.' : 'Friends can’t join from here because the online connection is blocked. You can still play with bots.'); render();
    });
    p.on('connection', c => { c.on('data', d => hear(c, d)); c.on('close', () => { const i = conns.indexOf(c); if (i > 0) drop(i); }); });
  };
  open();
}
function drop(i) { if (!room) return; conns[i] = null; room.players[i].on = false; lost[i] = Date.now(); changed(); }
function hear(c, d) {
  if (!room || !d || typeof d !== 'object') return;
  let i = conns.indexOf(c);
  if (d.t === 'hello' && i < 0) {
    const name = clean(d.name), key = String(d.key).slice(0, 40);
    i = keys.indexOf(key);
    if (i < 0 && name) i = room.players.findIndex(p => p.kind === 'online' && !p.on && p.name.toLowerCase() === name.toLowerCase());
    if (i < 0) i = add(name, 'online', d.watch);
    if (i < 0) { c.send({ t: 'full' }); return; }
    const before = conns[i]; keys[i] = key; conns[i] = c; if (before) before.close();
    room.players[i].on = true; seen[i] = Date.now(); changed(); return;
  }
  if (i < 1) return;
  seen[i] = Date.now();
  if (d.t === 'ping') c.send({ t: 'pong' });
  else if (d.t === 'act') act(i, d.a, d.seq);
  else if (d.t === 'sit') sit(i, d.plays);
  else if (d.t === 'name' && clean(d.name)) { room.players[i].name = freeName(clean(d.name), i); changed(); }
  else if (d.t === 'leave') { conns[i] = null; if (!room.who.includes(i) && room.phase === 'lobby') remove(i); else { room.players[i].on = false; lost[i] = 0; changed(); } }
}

// A phone that slept may have lost its line to the matchmaking server without noticing, so nobody new can join.
// Opening a fresh line keeps the code and everyone already connected.
function refreshLine() { if (role === 'host' && peer?.open) peer.disconnect(); }

/* ---------- online, friend side ---------- */
const NOLINE = 'This phone can’t reach the service that finds parties. Still trying… Turn off any VPN, ad blocker or iCloud Private Relay, or switch between Wi-Fi and mobile data.';
const BLOCKED = 'Found the party, but your phone can’t reach the host’s phone. Still trying… If this keeps happening, use the same Wi-Fi as the host.';
function join(c, name, watch) {
  const old = store(tab, 'gs-guest');
  guest = { code: c, name, watch, key: old?.code === c ? old.key : random(20) }; store(tab, 'gs-guest', guest);
  role = 'guest'; me = -1; pub = null; tries = 0; history.replaceState(null, '', '#' + c); $('joinnote').textContent = 'Connecting…'; dial(); if (!role) return; awake(); render();
}
function dial() {
  clearTimeout(retry); if (role !== 'guest') return;
  if (!window.RTCPeerConnection) { leave(); note('This phone or browser blocks the connection the game needs. Open the link in Safari or Chrome. On an iPhone in Lockdown Mode, turn that off for this site.'); return; }
  peer?.destroy(); link = null; heard = Date.now(); tries++;
  // Bringing our own id skips a web request that can make the connection fail in Safari 26 (WebKit bug 302823).
  const p = peer = new Peer(PREFIX + 'guest-' + random(16), PEER);
  const again = why => {
    if (peer !== p || role !== 'guest') return;
    clearTimeout(retry); $('joinnote').textContent = why; if (pub) say('Connection lost. Getting you back in…');
    retry = setTimeout(dial, Math.min(8000, 1500 * tries));
  };
  p.on('open', () => {
    store(tab, 'gs-fresh', null); if (tries === 1) $('joinnote').textContent = 'Online. Now reaching the host’s phone…';
    const c = link = p.connect(PREFIX + guest.code, { reliable: true });
    c.on('open', () => c.send({ t: 'hello', ...guest }));
    c.on('data', d => {
      heard = Date.now();
      if (d.t === 'room') { pub = d.room; me = d.you; tries = 0; code = guest.code; say(''); render(); }
      else if (d.t === 'full') { leave(); note('That party is full.'); }
      else if (d.t === 'bye') { leave(); note('The party has ended, or the host removed you.'); }
    });
    c.on('error', () => { if (!c.open) again(BLOCKED); });
    c.on('close', () => again('Lost the connection. Trying again…'));
  });
  p.on('error', e => again(e.type === 'peer-unavailable' ? 'There’s no open party with the code ' + guest.code + ' yet. Check the code, and that the host still has the page open. Still trying…' : 'Can’t connect yet. Still trying…'));
}
let beat = Date.now();
setInterval(() => {
  const now = Date.now(), slept = now - beat > 15000; beat = now; if (slept) refreshLine();
  if (role === 'guest') { if (link?.open) link.send({ t: 'ping' }); if (now - heard > (link?.open ? 14000 : link ? 20000 : 10000)) {
    // Safari 26 can get stuck here until the page is reloaded (WebKit bug 308073). Reload once, and join again by itself.
    if (!link && tries > 1 && !store(tab, 'gs-fresh')) { store(tab, 'gs-fresh', 1); if (store(tab, 'gs-fresh') && store(tab, 'gs-guest')) { location.reload(); return; } }
    if (!pub) $('joinnote').textContent = link ? BLOCKED : NOLINE; dial(); } }
  if (role === 'host') conns.forEach((c, i) => { if (c && now - seen[i] > 20000) { c.close(); if (conns[i] === c) drop(i); } });
}, 4000);
// Keep the screen on during a party, and reconnect quickly after switching apps.
async function awake() { try { if (role && !document.hidden) await navigator.wakeLock?.request('screen'); } catch { /* not allowed here */ } }
let hid = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { hid = Date.now(); return; } awake();
  if (role === 'guest' && Date.now() - heard > 9000) dial();
  if (role === 'host') { seen = seen.map(() => Date.now()); if (peer?.disconnected && !peer.destroyed) peer.reconnect(); else if (Date.now() - hid > 5000) refreshLine(); }
});
function leave() {
  clearTimeout(timer); clearTimeout(retry);
  if (role === 'host') { conns.forEach(c => c?.open && c.send({ t: 'bye' })); store(local, 'gs-party', null); }
  else if (link?.open) link.send({ t: 'leave' });
  const p = peer; peer = null; setTimeout(() => p?.destroy(), 400);
  role = room = pub = link = guest = null; me = -1; code = ''; store(tab, 'gs-guest', null); say(''); note('');
  history.replaceState(null, '', location.pathname + location.search); render();
}

/* ---------- screens ---------- */
const say = t => { $('net').textContent = t; $('net').hidden = !t; };
const note = t => { $('homenote').textContent = t; };
const api = {
  send(a) { const seq = pub.s.seq; if (role === 'host') act(me, a, seq); else if (link?.open) link.send({ t: 'act', a, seq }); },
  // Something only the host may do.
  run(a) { if (role === 'host' && game(room.game).run?.(room.s, { ...a, seq: room.s.seq })) changed(); },
  more() { if (role === 'host' && game(room.game).more?.(room.s)) changed(); }
};
function render() {
  const screen = !role ? 'home' : !pub ? 'joining' : pub.phase === 'lobby' ? 'lobby' : 'play';
  for (const s of ['home', 'joining', 'lobby', 'play']) $(s).hidden = s !== screen;
  document.body.dataset.screen = screen; $('leave').hidden = !role; if (!role) $('leave').dataset.sure = ''; if (!$('leave').dataset.sure) $('leave').textContent = role === 'host' ? 'End party' : 'Leave';
  $('codebox').hidden = !code; $('code').textContent = code;
  if (screen !== 'play' && view) { view.close(); view = null; viewKey = ''; }
  if (screen !== 'play' && $('intro').open) $('intro').close(); if (screen !== 'home' && $('about').open) $('about').close();
  if (screen === 'home') $('resume').hidden = !store(local, 'gs-party');
  document.title = 'Game Shelf';
  if (screen === 'lobby') drawLobby(); if (screen === 'play') drawPlay();
}
// On and off is a button. Anything with more choices is a list, with numbers in order.
const pickable = o => typeof o.values === 'function' || o.values.length > 2, sorted = l => typeof l[0] === 'number' ? [...l].sort((a, b) => a - b) : l;
function setOpt(id, v) { const g = game(room.game); (room.opts[g.id] ||= {})[id] = v; changed(); }
function drawLobby() {
  const host = role === 'host', g = game(pub.game), all = pub.players.map((p, i) => ({ ...p, i })), on = all.filter(p => p.plays), off = all.filter(p => !p.plays), spare = g.max - on.length;
  $('bigcode').textContent = code || '·····'; $('share').disabled = !code;
  put($('games'), html`${GAMES.map(x => html`<button id="game-${x.id}" class="gamebox" data-a="game" data-v="${x.id}" aria-pressed="${x === g}" ${host ? '' : 'disabled'} style="--t:${x.tint}">${x.art}<span><strong>${x.name}</strong><small>${seats(x)}, ${x.time}</small></span></button>`)}`);
  $('blurb').textContent = g.blurb; put($('rules'), html`${g.rules.map(r => html`<li>${r}</li>`)}`);
  const now = optsOf(g, pub), opts = (g.options || []).filter(o => !o.when || o.when(now)); $('opts').hidden = !opts.length;
  put($('opts'), html`${opts.map(o => html`<li><span>${o.label}</span>${!host ? html`<b>${o.show(now[o.id])}</b>` : pickable(o) ? html`<select id="opt-${o.id}" data-v="${o.id}" aria-label="${o.label}">${sorted(valuesOf(g, pub, o)).map(v => html`<option value="${v}" ${v === now[o.id] ? 'selected' : ''}>${o.show(v)}</option>`)}</select>`
    : html`<button id="opt-${o.id}" data-a="opt" data-v="${o.id}" aria-label="${o.label}: ${o.show(now[o.id])}. Change">${o.show(now[o.id])}</button>`}</li>`)}`);
  const row = p => html`<li class="${p.i === me ? 'me' : ''}">${p.i === me ? html`<input id="myname" value="${p.name}" maxlength="12" autocomplete="off" aria-label="Your name" enterkeyhint="done">` : html`<b>${p.name}</b>`}<small>${[p.i === 0 && 'host', p.kind === 'bot' && (host || !g.levels ? 'bot' : g.levels[p.level].toLowerCase() + ' bot'), !p.on && 'away', p.wins && p.wins + (p.wins > 1 ? ' wins' : ' win')].filter(Boolean).join(', ')}</small>
    ${p.kind === 'bot' && host && g.levels ? html`<button id="lv${p.i}" data-a="level" data-v="${p.i}" aria-label="${p.name} is ${g.levels[p.level]}. Change level">${g.levels[p.level]}</button>` : ''}${p.kind !== 'bot' && (host || p.i === me) ? html`<button id="sit${p.i}" data-a="sit" data-v="${p.i}" ${!p.plays && spare < 1 ? 'disabled' : ''}>${p.plays ? 'Watch' : 'Play'}</button>` : ''}${host && p.i ? html`<button id="out${p.i}" data-a="out" data-v="${p.i}" aria-label="Remove ${p.name}">✕</button>` : ''}</li>`;
  if (document.activeElement?.id !== 'myname') {
    put($('people'), html`${on.map(row)}${on.length < g.min ? html`<li class="empty">${g.min - on.length} empty ${g.min - on.length > 1 ? 'seats' : 'seat'}</li>` : ''}`);
    $('watchbox').hidden = !off.length; put($('watchers'), html`${off.map(row)}`);
  }
  $('count').textContent = on.length + ' of ' + g.max; $('hosttools').hidden = !host; const fixed = g.min === g.max; $('fill').hidden = g.noBots || on.length >= g.max; $('fillnote').textContent = fixed ? (g.min - on.length > 1 ? 'Fill empty seats with bots' : 'Fill the empty seat with a bot') : 'Add bots, one at a time';
  put($('levels'), html`${(g.levels || ['Add a bot']).map((l, k) => html`<button id="fill${k}" data-a="fill" data-v="${k}">${l}</button>`)}`);
  $('start').disabled = on.length < g.min; $('need').textContent = host ? (on.length < g.min ? g.name + ' needs ' + (fixed ? '' : 'at least ') + g.min + ' players. ' + (g.noBots ? 'Wait for friends to join.' : 'Wait for friends, or add bots.') : '') : 'Waiting for ' + pub.players[0].name + ' to start the game.';
}
function drawPlay() {
  const g = game(pub.game), s = pub.s, seat = pub.who.indexOf(me), key = g.id + pub.no + '.' + seat;
  if (viewKey !== key) {
    view?.close(); view = g.mount($('table'), api); viewKey = key; view.render(s, seat, pub.who.map(i => pub.players[i]), { host: role === 'host' }); scrollTo(0, 0);
    const hello = view.intro?.(), was = store(tab, 'gs-intro');
    if (hello && was !== pub.id + key) { put($('introtext'), hello); if (!$('intro').open) $('intro').showModal(); store(tab, 'gs-intro', pub.id + key); }
  } else view.render(s, seat, pub.who.map(i => pub.players[i]), { host: role === 'host' });
  const over = g.over(s); $('after').hidden = !over; $('again').hidden = $('back').hidden = role !== 'host';
  $('wait').textContent = role === 'host' ? '' : 'Waiting for ' + pub.players[0].name + ' to pick what’s next.';
  const eyes = pub.players.filter((p, i) => p.on && !pub.who.includes(i)).length; $('eyes').textContent = eyes ? eyes + ' watching' : '';
  if (view.yourTurn()) document.title = 'Your turn! Game Shelf';
}

/* ---------- wiring ---------- */
// Phones on iOS 15.3 or older have no built-in pop-ups.
if (!window.HTMLDialogElement?.prototype.showModal) {
  document.head.append(Object.assign(document.createElement('style'), { textContent: 'dialog:not([open]){display:none}dialog{position:fixed;inset:8vh 0 auto;margin:auto;z-index:99}' }));
  document.querySelectorAll('dialog').forEach(d => {
    if (!('open' in d)) Object.defineProperty(d, 'open', { get: () => d.hasAttribute('open') });
    d.showModal = () => d.setAttribute('open', ''); d.close = () => d.removeAttribute('open');
  });
}
$('scene').innerHTML = scene();
// A game's own Home Screen icon opens ?game=its-id: the front page with just that game.
const only = GAMES.find(g => g.id === new URLSearchParams(location.search).get('game'));
const installed = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
if (only) {
  document.body.classList.add('solo'); put(document.querySelector('.hero h1'), html`${only.name}`); $('tagline').textContent = only.blurb;
  document.querySelector('.hero h1').style.setProperty('--cy', only.tint); $('allgames').hidden = false;
  // Adding this page to the Home Screen gives the game's own icon, not the shelf's.
  document.querySelector('link[rel=manifest]').href = 'app/' + only.id + '.webmanifest'; document.querySelector('link[rel=apple-touch-icon]').href = 'icons/' + only.id + '-180.png';
  document.querySelector('meta[name=apple-mobile-web-app-title]').content = only.name;
}
$('getapp').hidden = !!installed || !/^https?:$/.test(location.protocol); if (only) $('getapp').href = 'app/' + only.id + '/';
// Every game hangs on the front page. Tap one to read about it and start a party with it.
put($('shelf'), html`${(only ? [only] : GAMES).map(g => html`<button type="button" class="sign" data-v="${g.id}" style="--t:${g.tint}">${g.art}<strong>${g.name}</strong><small>${seats(g)}</small></button>`)}`);
$('shelf').onclick = e => {
  const b = e.target.closest('.sign'); if (!b) return; const g = game(b.dataset.v);
  put($('abouttext'), html`${g.art}<h2>${g.name}</h2><p class="dim">${seats(g)}, ${g.time}</p><p>${g.blurb}</p><ol>${g.rules.map(r => html`<li>${r}</li>`)}</ol>`);
  $('about').style.setProperty('--b', g.tint); $('playthis').onclick = () => createParty(g.id); $('about').showModal(); $('abouttext').scrollTop = 0;
};
$('closeabout').onclick = () => $('about').close();
$('name').value = clean(store(local, 'gs-name')); $('name').onchange = () => store(local, 'gs-name', clean($('name').value));
$('create').onclick = () => createParty(only?.id); $('resume').onclick = resume; $('start').onclick = $('again').onclick = begin; $('back').onclick = lobby;
$('closeintro').onclick = () => $('intro').close();
$('leave').onclick = () => { const b = $('leave'); if (b.dataset.sure) return leave(); b.dataset.sure = '1'; b.textContent = 'Sure?'; setTimeout(() => { if (b.dataset.sure) { b.dataset.sure = ''; b.textContent = role === 'host' ? 'End party' : 'Leave'; } }, 3000); };
$('joinform').onsubmit = e => {
  e.preventDefault(); const c = $('joincode').value.split('#').pop().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (c.length !== 5) { note('Party codes have five letters or numbers.'); $('joincode').focus(); return; }
  note(''); join(c, clean($('name').value), e.submitter?.id === 'watch');
};
$('share').onclick = async () => {
  const url = location.href.split(/[?#]/)[0] + '#' + code, b = $('share'), done = t => { b.textContent = t; setTimeout(() => b.textContent = 'Share invite link', 1800); };
  try { if (navigator.share && matchMedia('(pointer: coarse)').matches) return await navigator.share({ title: 'Game Shelf', text: 'Join my party on Game Shelf. The code is ' + code + '.', url }); } catch (e) { if (e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(url); done('Link copied'); } catch { done('Share the code above'); }
};
$('lobby').addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; const i = +b.dataset.v;
  if (b.dataset.a === 'game' && role === 'host') choose(b.dataset.v);
  if (b.dataset.a === 'opt' && role === 'host') { const g = game(room.game), o = g.options.find(o => o.id === b.dataset.v), l = o.values; setOpt(o.id, l[(l.indexOf(optsOf(g, room)[o.id]) + 1) % l.length]); }
  if (b.dataset.a === 'fill') fillBots(i);
  if (b.dataset.a === 'level') { const p = room.players[i]; p.level = (p.level + 1) % game(room.game).levels.length; changed(); }
  if (b.dataset.a === 'out') remove(i);
  if (b.dataset.a === 'sit') { const plays = !pub.players[i].plays; if (role === 'host') sit(i, plays); else link?.open && link.send({ t: 'sit', plays }); }
});
$('lobby').addEventListener('change', e => {
  if (e.target.tagName === 'SELECT' && role === 'host') { const g = game(room.game), o = g.options.find(o => o.id === e.target.dataset.v), v = valuesOf(g, room, o).find(v => String(v) === e.target.value); if (v !== undefined) setOpt(o.id, v); return; }
  if (e.target.id !== 'myname') return; const n = clean(e.target.value); e.target.blur(); $('people').drawn = $('watchers').drawn = '';
  if (n) { store(local, 'gs-name', n); $('name').value = n; if (role === 'host') { room.players[me].name = freeName(n, me); } else if (link?.open) { guest.name = n; store(tab, 'gs-guest', guest); link.send({ t: 'name', name: n }); } }
  if (role === 'host') changed(); else render();
});
$('lobby').addEventListener('keydown', e => { if (e.target.id === 'myname' && e.key === 'Enter') e.target.blur(); });
$('lobby').addEventListener('focusout', e => { if (e.target.id === 'myname') setTimeout(() => pub?.phase === 'lobby' && drawLobby()); });
function fromLink() {
  const c = location.hash.slice(1).toUpperCase(); if (!/^[A-Z0-9]{5}$/.test(c) || role) return;
  const old = store(tab, 'gs-guest'); $('joincode').value = c;
  if (old?.code === c) join(c, old.name, old.watch); else { document.body.classList.add('invited'); note('You’re invited. Add your name, then join.'); }
}
addEventListener('hashchange', fromLink); render(); fromLink();
// Keeps a copy of the site on the phone, so it opens without signal.
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => { /* not allowed here */ });
