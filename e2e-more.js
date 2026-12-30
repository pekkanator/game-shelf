// Plays Black or White, then Liar's Dice, between several browsers: npm i peer playwright, then node e2e-more.js
const { chromium } = require('playwright'), { PeerServer } = require('peer'), http = require('http'), fs = require('fs'), A = require('assert');
(async () => {
  PeerServer({ port: 9001, host: '127.0.0.1', path: '/' });
  http.createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end(fs.readFileSync(__dirname + '/docs/index.html')); }).listen(8081, '127.0.0.1');
  const b = await chromium.launch({ executablePath: process.env.CHROME }), errs = [], url = 'http://localhost:8081/', log = t => console.log(Math.round(performance.now() / 1000) + 's', t);
  const mk = async (width = 390, height = 664) => {
    const c = await b.newContext({ viewport: { width, height } });
    await c.addInitScript(() => { window.PACE = .02; window.AWAY_MS = 1200; window.PEER_OPTIONS = { host: 'localhost', port: 9001, path: '/', config: { iceServers: [] } }; });
    const p = await c.newPage(); p.on('pageerror', e => errs.push(e.stack)); return p;
  };
  // The front page shows every game, and starts a party with the one you tap
  const H = await mk(); await H.goto(url); A.deepEqual(await H.$$eval('.sign strong', l => l.map(x => x.textContent)), ['Chain Auction', 'Liar’s Dice', 'Black or White', 'Word Impostor']);
  await H.fill('#name', 'Kev'); await H.click('.sign[data-v=duel]'); A((await H.textContent('#abouttext')).includes('nine tiles')); await H.click('#playthis'); await H.waitForFunction(() => code);
  const c0 = await H.evaluate(() => code), F = [];
  for (const [name, how, w, h] of [['Ana', 'join'], ['Ben', 'join'], ['Cy', 'join', 320, 568], ['Sam', 'watch', 1180, 745]]) {
    const p = await mk(w, h); await p.goto(url); await p.fill('#name', name); await p.fill('#joincode', c0); await p.click('#' + how); await p.waitForSelector('#lobby:not([hidden])', { timeout: 15000 }); F.push(p);
  }
  const seats = () => H.evaluate(() => room.players.map(p => p.name + (p.plays ? '' : '*')));
  A.deepEqual(await seats(), ['Kev', 'Ana', 'Ben*', 'Cy*', 'Sam*']); const all = [H, ...F];

  let leaks = 0, checks = 0;
  const step = p => p.evaluate(() => {
    if (!pub?.s) return 0; const s = pub.s, seat = pub.who.indexOf(me), hot = q => { const l = [...document.querySelectorAll(q)].filter(x => !x.disabled && x.offsetParent); return l[Math.random() * l.length | 0]; };
    let leak = 0;
    if (pub.game === 'duel' && s.phase !== 'over') leak = s.hands.some((h, i) => h && i !== seat) || [s.plays, ...s.rounds.map(r => r.t)].some(t => typeof t[1 - seat] === 'number' || seat < 0 && t.some(v => typeof v === 'number'));
    if (pub.game === 'liar') leak = s.phase === 'bid' && s.dice.some((d, i) => d && i !== seat) || 'bot' in s || s.phase !== 'over' && !!s.secrets;
    if (document.documentElement.scrollWidth > innerWidth) leak = 'too wide';
    if (seat >= 0) (pub.game === 'duel' ? (Math.random() < .6 && hot('#d-go') || hot('.hand9 button')) : s.turn === seat || s.phase === 'reveal' ? (hot('#l-next') || (Math.random() < .35 && hot('#l-call')) || (Math.random() < .5 && hot('.step button, .faces button')) || hot('#l-bid')) : null)?.click();
    return leak;
  });
  const until = async (f, ms, list = all) => { const t = Date.now(); while (!await H.evaluate(f)) { if (Date.now() - t > ms) throw Error('timeout ' + f + await H.evaluate(() => JSON.stringify(pub.s))); for (const l of await Promise.all(list.map(step))) { checks++; if (l) { leaks++; console.log('leak', l); } } } };

  await H.click('#start'); for (const p of all) await p.waitForSelector('#play:not([hidden])'); A(!await H.isVisible('#intro'));
  A.equal(await F[3].isVisible('#d-dock'), false); await until(() => room.s.rounds.length > 1, 20000);
  await F[0].reload(); await F[0].waitForSelector('#play:not([hidden])', { timeout: 15000 }); await until(() => room.s.phase === 'over', 30000); log('Black or White done: ' + await F[3].textContent('.won-line'));
  A(await F[3].evaluate(() => pub.s.rounds.every(r => r.t.every(v => typeof v === 'number'))));

  // Switching to a bigger game seats the friends who had to watch, but not someone who chose to
  await H.click('#back'); await H.click('#game-liar'); A.deepEqual(await seats(), ['Kev', 'Ana', 'Ben', 'Cy', 'Sam*']);
  for (let i = 0; i < 6; i++) await H.click('#fill0'); A.equal(await H.evaluate(() => playing().length), 10); A(!await H.isVisible('#fill')); A.equal(await H.evaluate(() => new Set(room.players.map(p => p.name)).size), 11);
  await H.selectOption('#opt-dice', '2'); await H.click('#opt-odds'); await F[0].waitForFunction(() => document.querySelector('#opts').textContent.includes('Dice each2')); A.equal(await F[0].$('#opts button'), null);
  await H.click('#start'); await F[3].waitForSelector('.ring.n10.watch'); A.equal(await H.evaluate(() => room.s.left.join()), Array(10).fill(2).join());
  await until(() => room.s.round > 2, 60000); await F[1].reload(); await F[1].waitForSelector('#play:not([hidden])', { timeout: 15000 });
  await H.reload(); await H.click('#resume'); await H.waitForFunction(c => code === c, c0, { timeout: 60000 }); await H.waitForFunction(() => room.players.every(p => p.on), null, { timeout: 40000 }); log('host refresh ok');
  await F[0].click('#leave'); await F[0].click('#leave'); const rest = all.filter(p => p !== F[0]);
  await until(() => room.s.phase === 'over', 90000, rest); log('Liar’s Dice done: ' + await F[3].textContent('.won')); A((await F[3].textContent('#l-below')).includes('When it bluffs'));

  // Going to a six-player game drops spare bots first
  await H.click('#back'); await H.click('#game-chain'); A.equal(await H.evaluate(() => playing().length), 6); await H.click('#game-duel'); A.equal(await H.evaluate(() => playing().length), 2); A.equal(await H.evaluate(() => room.players[0].plays), true);
  await H.click('#game-chain'); await H.click('#fill1'); await H.click('#start'); await H.waitForSelector('#intro[open]'); log('Chain Auction still starts');
  log(`views checked ${checks}, leaks ${leaks}, errors ${errs}`); A.equal(leaks, 0); A.equal(errs.length, 0); process.exit();
})().catch(e => { console.error(e); process.exit(1); });
