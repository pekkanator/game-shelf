const L=require('./src/ludo-rules.js'),A=require('assert');
A.equal(L.TRACK.length,52);A.equal(new Set(L.TRACK.map(String)).size,52);
L.TRACK.forEach((c,i)=>{const n=L.TRACK[(i+1)%52];A(Math.max(Math.abs(c[0]-n[0]),Math.abs(c[1]-n[1]))===1,'gap '+i)});
for(let s=0;s<4;s++)for(let p=50;p<55;p++){const a=L.cell(s,0,p),b=L.cell(s,0,p+1);A.equal(Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1]),1,'lane '+s+' '+p)}
const base=()=>{const s=L.create(2);s.turn=0;return s};
let s=base();L.roll(s,3);A.equal(s.phase,'pass');L.next(s);A.equal(s.turn,1);
s=base();L.roll(s,6);A(L.move(s,0));A.equal(s.tokens[0][0],0);A.equal(s.turn,0);A.equal(s.phase,'roll');
s=base();s.tokens[0][0]=2;s.tokens[1][0]=31;/* abs 57%52=5 */L.roll(s,3);L.move(s,0);A.equal(s.tokens[1][0],-1);A.equal(s.turn,0);
s=base();s.tokens[0][0]=5;s.tokens[1][0]=34;/* abs 8, safe */L.roll(s,3);L.move(s,0);A.equal(s.tokens[1][0],34);A.equal(s.turn,1);
s=base();s.tokens[0]=[54,-1,-1,-1];L.roll(s,3);A.equal(s.phase,'pass');
s=base();s.tokens[0]=[54,-1,-1,-1];L.roll(s,2);A(L.move(s,0));A.equal(s.tokens[0][0],56);A.equal(s.turn,0);
s=base();s.tokens[0][0]=1;s.sixes=2;L.roll(s,6);A.equal(s.phase,'pass');
A.equal(L.move(s,0),false);
let tot=0,wins=[0,0,0,0];
for(let g=0;g<2000;g++){const n=2+g%3,s=L.create(n);let k=0;while(s.phase!=='over'){A(++k<20000);if(s.phase==='roll')L.roll(s,1+Math.floor(Math.random()*6));else if(s.phase==='move')A(L.move(s,L.choose(s)));else L.next(s);}
A.equal(new Set(s.places).size,n);tot+=k;if(n===4)wins[s.places[0]]++}
console.log('ok; avg steps',tot/2000|0,'4p wins',wins);
