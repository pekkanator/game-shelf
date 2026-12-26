global.GAMES=[];require('vm').runInThisContext(require('fs').readFileSync(__dirname+'/src/grids.js','utf8'));const A=require('assert');
for(const g of GAMES){const w=[0,0,0];let worst=0;for(let n=0;n<12;n++){const s=g.create(2);let k=0;while(s.phase!=='over'){A(++k<70);let a;if(s.turn===0){const t=Date.now();a=g.bot(s);worst=Math.max(worst,Date.now()-t)}else{const m=g.logic.moves(s);a={t:'play',m:m[Math.random()*m.length|0]}}A(g.act(s,a));}
A(!g.act(s,{t:'play',m:0}));w[s.draw?2:s.places[0]]++}console.log(g.id,'bot/random/draw',w,'slowest ms',worst);A(w[0]>=10)}
const r=GAMES[1],s=r.create(2);A.deepEqual(r.logic.moves(s),[19,26,37,44]);A(!r.act(s,{t:'play',m:0}));
const f=GAMES[0],q=f.create(2);q.turn=0;for(const c of[0,1,0,1,0,1,0])A(f.act(q,{t:'play',m:c}));A.equal(q.places[0],0);A.equal(q.line.length,4);
