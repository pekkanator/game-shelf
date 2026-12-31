// Checks that a bad connection or a host whose phone slept does not stop people joining: npm i peer playwright, then node e2e-join.js
const { chromium } = require('playwright'), { PeerServer } = require('peer'), http=require('http'), fs=require('fs');
(async()=>{
 PeerServer({port:9006,host:'127.0.0.1',path:'/',alive_timeout:6000});
 http.createServer((q,r)=>{r.setHeader('content-type','text/html');r.end(fs.readFileSync(__dirname + '/docs/index.html'))}).listen(8086,'127.0.0.1');
 const b=await chromium.launch({executablePath:process.env.CHROME});
 const mk=async()=>{const c=await b.newContext();await c.addInitScript(()=>{window.PEER_OPTIONS={host:'localhost',port:9006,path:'/',config:{iceServers:[]}}});const p=await c.newPage();p.on('pageerror',e=>console.log('ERR',e.message));return p};
 const host=async()=>{const H=await mk();await H.goto('http://localhost:8086/');await H.fill('#name','Kev');await H.click('.sign[data-v=liar]');await H.click('#playthis');await H.waitForFunction(()=>code);return H};
 const join=async(c,n,ms=12000)=>{const p=await mk();await p.goto('http://localhost:8086/#'+c);await p.fill('#name',n);await p.click('#join');const t=Date.now();const r=await p.waitForSelector('#lobby:not([hidden])',{timeout:ms}).then(()=>'joined '+(Date.now()-t)+'ms',async()=>'FAILED: '+await p.textContent('#joinnote'));return [p,r]};
 // 1: one phone whose connection offer the host can't use
 let H=await host(),c=await H.evaluate(()=>code);const [A1]=await join(c,'Ana');
 await H.evaluate(()=>{window.p0=peer});
 const X=await mk();await X.goto('http://localhost:8086/');
 await X.evaluate(async id=>{const p=new Peer(PEER);await new Promise(r=>p.on('open',r));p.socket.send({type:'OFFER',dst:id,payload:{sdp:{type:'offer',sdp:'broken'},type:'data',connectionId:'dc_x',label:'x',reliable:true,serialization:'binary'}})},'game-shelf-v3-'+c);
 await H.waitForTimeout(1500);
 console.log('1 after a bad offer: host peer kept =',await H.evaluate(()=>peer===p0&&!p0.destroyed),', Ana connected =',await H.evaluate(()=>room.players[1].on));
 // 2: host's phone sleeps while they send the code; its line to the matchmaking server dies silently
 H=await host();c=await H.evaluate(()=>code);await join(c,'Ana');
 await H.evaluate(()=>{const s=peer.socket;clearTimeout(s._wsPingTimer);s._scheduleHeartbeat=()=>{};s._socket.onclose=null;s._socket.onmessage=null;
   Object.defineProperty(document,'hidden',{configurable:true,get:()=>window.hid});window.hid=true;document.dispatchEvent(new Event('visibilitychange'))});
 await H.waitForTimeout(14000);
 await H.evaluate(()=>{window.hid=false;document.dispatchEvent(new Event('visibilitychange'))});await H.waitForTimeout(3000);
 console.log('2 after host was away:',(await join(c,'Ben',20000))[1]);
 process.exit()})()
