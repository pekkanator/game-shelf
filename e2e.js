const {chromium}=require('playwright'),{PeerServer}=require('peer'),http=require('http'),fs=require('fs'),A=require('assert');
(async()=>{
PeerServer({port:9000,host:'127.0.0.1',path:'/'});http.createServer((q,r)=>{r.setHeader('content-type','text/html');r.end(fs.readFileSync('docs/index.html'))}).listen(8080,'127.0.0.1');
const b=await chromium.launch({executablePath:fs.existsSync('/usr/bin/google-chrome')?'/usr/bin/google-chrome':undefined,args:['--disable-features=WebRtcHideLocalIpsWithMdns']});
const errs=[];const mk=async(w=1280,h=800)=>{const c=await b.newContext({viewport:{width:w,height:h},reducedMotion:'no-preference'});await c.addInitScript(()=>{window.PEER_OPTIONS={host:'localhost',port:9000,path:'/',config:{iceServers:[]}}});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.stack));return p};
const shot=(p,n)=>p.screenshot({path:'/tmp/'+n+'.png'});
const H=await mk();await H.goto('http://localhost:8080/');await H.waitForTimeout(500);await shot(H,'home');
await H.click('.box >> nth=0');await H.fill('#name0','Kev');await H.press('#name0','Enter');
await H.click('#invite');await H.waitForFunction(()=>code);const link=await H.inputValue('#link');console.log(link);
const g=[];for(const n of['Ana','Ben']){const p=await mk(390,844);await p.goto(link);if(n==='Ana')await shot(p,'invite');await p.fill('#joinname',n);await p.click('#joinform button');await p.waitForSelector('#lobby:not([hidden])',{timeout:15000});g.push(p)}
await H.click('#addbot');await H.waitForTimeout(300);await shot(H,'lobby');await shot(g[1],'lobbym');
await H.click('#start');for(const p of g)await p.waitForSelector('#play:not([hidden])');
const all=[H,...g];
const step=async()=>{for(const p of all){await p.evaluate(()=>{const r=document.querySelector('#roll');if(r&&!r.disabled)return r.click();const c=[...document.querySelectorAll('.pawn.can')];if(c.length)return c[Math.random()*c.length|0].click();const x=[...document.querySelectorAll('.cols button:not(:disabled),.cells button:not(:disabled)')];if(x.length)x[Math.random()*x.length|0].click()}).catch(()=>{})}};
const until=async(f,ms,p=H)=>{const t=Date.now();while(!await p.evaluate(f)){if(Date.now()-t>ms)throw Error('timeout '+f);await step();await p.waitForTimeout(60)}};
await until(()=>room.s.tokens.flat().filter(x=>x>=0).length>=5,150000);await shot(H,'ludo');await shot(g[0],'ludom');
await H.waitForTimeout(1500);
// cheating: guest acting out of turn
const seq=await H.evaluate(()=>room.s.seq);
// guest refresh keeps the seat
await g[0].reload();await g[0].waitForSelector('#play:not([hidden])',{timeout:15000});A.equal(await g[0].evaluate(()=>me),1);console.log('guest refresh ok');
// host refresh keeps the room
const c0=await H.evaluate(()=>code);await H.reload();await H.click('#resume');await H.waitForFunction(c=>code===c,c0,{timeout:90000});
await H.waitForFunction(()=>room.players.every(p=>p.on),null,{timeout:60000});console.log('host refresh ok');
// near the end, then finish
await H.evaluate(()=>{room.s.tokens=room.s.tokens.map(()=>[56,56,56,50]);room.s.phase='roll';room.s.seq++;changed()});
await until(()=>room.s.phase==='over',150000);await H.waitForTimeout(1500);await shot(H,'over');
console.log('ludo over',await Promise.all(all.map(p=>p.textContent('#status'))));
// player drops: bot takes over
await H.click('#other');await H.click('#pick button:nth-child(2)');await H.waitForTimeout(300);await shot(H,'lobby4');
A.equal(await H.evaluate(()=>playing().length),2);await H.click('#start');
await until(()=>room.s.phase==='over',60000);await H.waitForTimeout(700);await shot(H,'four');await shot(g[1],'fourwatch');console.log('four',await Promise.all(all.map(p=>p.textContent('#status'))));
await H.click('#other');await H.click('#pick button:nth-child(3)');await H.click('#start');
await until(()=>room.s.seq>12,60000);await shot(g[0],'revm');await shot(H,'rev');
await g[0].context().close();all.splice(1,1);await until(()=>room.s.phase==='over',200000);console.log('dropout finished; players',await H.evaluate(()=>JSON.stringify(room.players)));
for(const p of all)A(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
const M=await mk(390,844);await M.goto('http://localhost:8080/');await M.waitForTimeout(400);await shot(M,'homem');A(await M.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
await H.click('#leave');await g[1].waitForSelector('#home:not([hidden])');console.log(await g[1].textContent('#homenote'));
console.log('errors',errs);process.exit()})().catch(e=>{console.error(e);process.exit(1)});
