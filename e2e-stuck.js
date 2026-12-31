// A phone that can't open its line reloads itself once, rejoins, and never asks the server for an id: npm i peer playwright, then node e2e-stuck.js
const { chromium } = require('playwright'), { PeerServer } = require('peer'), http = require('http'), net = require('net'), fs = require('fs'), A = require('assert');
(async () => {
  PeerServer({ port: 9011, host: '127.0.0.1', path: '/' }); net.createServer(() => {}).listen(9012, '127.0.0.1');
  http.createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end(fs.readFileSync(__dirname + '/docs/index.html')); }).listen(8091, '127.0.0.1');
  const b = await chromium.launch({ executablePath: process.env.CHROME }), url = 'http://localhost:8091/';
  // heals: only the first page load gets the dead line
  const mk = async mode => { const p = await (await b.newContext()).newPage(); p.loads = 0; p.ids = 0; p.on('load', () => p.loads++); p.on('request', q => { if (/peerjs\/id/.test(q.url())) p.ids++; });
    await p.addInitScript(mode => { const n = +sessionStorage.n || 0; sessionStorage.n = n + 1; window.PEER_OPTIONS = { host: 'localhost', port: mode === 'dead' || mode === 'heals' && !n ? 9012 : 9011, path: '/', config: { iceServers: [] } }; }, mode); return p; };
  const H = await mk(); await H.goto(url); await H.fill('#name', 'Kev'); await H.click('#create'); await H.waitForFunction(() => code); const c = await H.evaluate(() => code);
  const join = async (p, n) => { await p.goto(url + '#' + c); await p.fill('#name', n); await p.click('#join'); };
  const [ok, heals, dead] = [await mk(), await mk('heals'), await mk('dead')]; await Promise.all([join(ok, 'Ok'), join(heals, 'Heals'), join(dead, 'Dead')]);
  await ok.waitForSelector('#lobby:not([hidden])', { timeout: 9000 }); A.equal(ok.ids, 0); A.equal(ok.loads, 1);
  await heals.waitForSelector('#lobby:not([hidden])', { timeout: 40000 }); A.equal(heals.loads, 2); A.deepEqual(await H.evaluate(() => room.players.map(p => p.name)), ['Kev', 'Ok', 'Heals']);
  await dead.waitForFunction(() => /can’t reach the service/.test(document.querySelector('#joinnote').textContent), null, { timeout: 40000 }); await dead.waitForTimeout(14000); A.equal(dead.loads, 2);
  console.log('stuck phones ok'); process.exit();
})().catch(e => { console.error(e); process.exit(1); });
