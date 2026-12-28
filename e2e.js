// Plays whole games between several browsers: npm i peer playwright, then node e2e.js
const { chromium } = require('playwright'), { PeerServer } = require('peer'), http = require('http'), fs = require('fs'), A = require('assert');
(async () => {
  PeerServer({ port: 9000, host: '127.0.0.1', path: '/' });
  http.createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end(fs.readFileSync(__dirname + '/docs/index.html')); }).listen(8080, '127.0.0.1');
  const b = await chromium.launch({ executablePath: process.env.CHROME }), errs = [], url = 'http://localhost:8080/';
  const mk = async () => {
    const c = await b.newContext({ viewport: { width: 390, height: 664 } });
    await c.addInitScript(() => { window.PACE = .03; window.AWAY_MS = 1500; window.PEER_OPTIONS = { host: 'localhost', port: 9000, path: '/', config: { iceServers: [] } }; });
    const p = await c.newPage(); p.on('pageerror', e => errs.push(e.stack)); return p;
  };
  const H = await mk(); await H.goto(url); await H.fill('#name', 'Kev'); await H.click('#create'); await H.waitForFunction(() => code);
  const c0 = await H.evaluate(() => code), friends = [];
  // Two friends type the code, one opens the invite link, one watches
  for (const [name, how] of [['Ana', 'code'], ['Ben', 'code'], ['', 'link'], ['Sam', 'watch']]) {
    const p = await mk(); await p.goto(how === 'link' ? url + '#' + c0 : url); await p.fill('#name', name); if (how !== 'link') await p.fill('#joincode', c0.toLowerCase());
    await p.click(how === 'watch' ? '#watch' : '#join'); await p.waitForSelector('#lobby:not([hidden])', { timeout: 15000 }); friends.push(p);
  }
  A.deepEqual(await H.evaluate(() => room.players.map(p => p.name + (p.plays ? '' : '*'))), ['Kev', 'Ana', 'Ben', 'Player 1', 'Sam*']);
  await friends[2].fill('#myname', 'Cy'); await friends[2].press('#myname', 'Enter'); await H.waitForFunction(() => room.players[3].name === 'Cy');
  A(await H.isDisabled('#start')); await H.click('#fill0'); await H.click('#start');
  const all = [H, ...friends]; for (const p of all) { await p.waitForSelector('#play:not([hidden])'); if (p !== friends[3]) await p.click('#closeintro'); }
  A(!await friends[3].isVisible('#intro'));

  let leaks = 0, checks = 0;
  const step = p => p.evaluate(() => {
    if (!pub?.s) return null; const s = pub.s, seat = pub.who.indexOf(me), hot = q => { const l = [...document.querySelectorAll(q)].filter(x => !x.disabled); return l[Math.random() * l.length | 0]; };
    const leak = s.phase !== 'over' && s.secret.some((v, i) => v !== null && i !== seat) || 'mind' in s || JSON.stringify(pub).includes('key');
    const b = s.phase === 'bid' ? (Math.random() < .5 && hot('#bid') || hot('#pass')) : s.phase === 'pick' ? hot('.tile.can') : s.phase === 'trade' ? (hot('#c-dock [data-a=yes]') || (Math.random() < .15 && hot('#trade')) || hot('#undraft') || hot('#ready.go'))
      : s.phase === 'guess' ? (hot('#lock') || hot('.keys button')) : s.phase === 'build' ? (Math.random() < .5 && hot('.maker button') || hot('#lock')) : null;
    b?.click(); return leak;
  });
  let lockChecked = false;
  const until = async (f, ms, list = all) => { const t = Date.now(); while (!await H.evaluate(f)) { if (Date.now() - t > ms) throw Error('timeout ' + f + await H.evaluate(() => JSON.stringify([pub.s.phase, pub.s.round, pub.s.turn]))); if (!lockChecked && await H.evaluate(() => pub.s.phase === 'guess' && !pub.s.guessed[pub.who.indexOf(0)])) { A(await H.isDisabled('#lock')); lockChecked = true; }
    for (const p of list) { const l = await step(p); checks++; if (l) leaks++; } await H.waitForTimeout(15); } };

  // A real trade between two friends
  await until(() => room.s.phase === 'trade', 30000); await H.evaluate(() => { room.s.ready.fill(false); });
  await friends[0].click('#trade'); const seatBen = await H.evaluate(() => room.who.indexOf(2)); await friends[0].click('#to' + seatBen);
  await friends[0].click('.sides>div:nth-child(1) .tile'); A(await friends[0].isDisabled('#send')); await friends[0].click('.sides>div:nth-child(2) .tile'); await friends[0].click('[id="pay+"]'); 
  const was = await H.evaluate(() => [1, 2].map(i => { const w = room.who.indexOf(i); return [room.s.coins[w], Chain.hand(room.s, w)[0].v]; }));
  await friends[0].click('#send'); await friends[1].click('[data-a=yes]');
  await H.waitForFunction(() => room.s.log.at(-1).t === 'trade'); const now = await H.evaluate(() => [1, 2].map(i => { const w = room.who.indexOf(i); return [room.s.coins[w], Chain.hand(room.s, w)[0].v]; }));
  A.deepEqual(now, [[was[0][0] - 1, was[1][1]], [was[1][0] + 1, was[0][1]]]); // Everyone keeps seeing that trade until the next round's trading starts
  await friends[3].waitForSelector('#c-mid .swap.done'); const left = await friends[3].textContent('#c-clock'); A(/^(20:00|19:\d\d)$/.test(left), left);
  console.log(Math.round(performance.now()/1000) + 's', 'trade ok');

  // Refreshing keeps your seat, for a friend and for the host
  await friends[0].reload(); await friends[0].waitForSelector('#play:not([hidden])', { timeout: 15000 }); A.equal(await friends[0].evaluate(() => me), 1); console.log(Math.round(performance.now()/1000) + 's', 'friend refresh ok');
  await until(() => room.s.round === 3, 40000);
  await H.reload(); await H.click('#resume'); await H.waitForFunction(c => code === c, c0, { timeout: 60000 }); await H.waitForFunction(() => room.players.every(p => p.on), null, { timeout: 40000 }); console.log(Math.round(performance.now()/1000) + 's', 'host refresh ok');
  // Someone leaves for good: a bot finishes for them
  await friends[1].click('#leave'); await friends[1].click('#leave'); await friends[1].waitForSelector('#home:not([hidden])'); const rest = all.filter(p => p !== friends[1]);
  await until(() => room.s.phase === 'over', 60000, rest); await H.waitForTimeout(300);
  const heads = await Promise.all(rest.map(p => p.textContent('.won'))); console.log(Math.round(performance.now()/1000) + 's', 'game over:', heads);
  const ok = await H.evaluate(() => room.s.results.every(r => r.total === r.eq + 3 * r.right - 3 * r.caught + r.coins)); A(ok); A(lockChecked);
  for (const p of rest) A(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'too wide');
  await H.click('#back'); await friends[3].waitForSelector('#lobby:not([hidden])');
  // Ben's seat frees up and the spectator takes it
  await H.click('#out2'); await friends[3].click('[data-a=sit]'); await H.waitForFunction(() => playing().length === 6); await H.click('#start'); await friends[3].waitForSelector('#intro[open]'); console.log(Math.round(performance.now()/1000) + 's', 'spectator now plays');
  await H.click('#closeintro'); await H.click('#leave'); await H.click('#leave'); await friends[0].waitForSelector('#home:not([hidden])'); console.log(await friends[0].textContent('#homenote'));
  console.log(Math.round(performance.now()/1000) + 's', 'views checked', checks, 'leaks', leaks, 'errors', errs); A.equal(leaks, 0); A.equal(errs.length, 0); process.exit();
})().catch(e => { console.error(e); process.exit(1); });
