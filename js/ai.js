// ManaFront search AI, ported from ai_state.py, ai_value.py and ai_search.py: looks whole turns ahead and judges the
// boards it reaches with the trained value model (model.json) blended with a handmade score. Runs in a worker.
import*as E from'./engine.js';
const{ROWS:R,COLS:C,NC,PAIRS}=E,BF=R*C*(1+NC),SE=BF+34,NF=SE+4*R*C+4;
// ---- seeded randomness, so sibling moves are compared on the same luck ----
export const seeded=s=>{let a=s>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
const mix=(a,b)=>Math.imul(a^b,0x9E3779B1)^(a>>>7)^Math.imul(b,0x85EBCA6B);
const using=(r,f)=>{E.setRng(r);try{return f()}finally{E.setRng(null)}};
// ---- game state: {b, left, elems, def, pending, cast, heroes, poison:[left's, right's]} ----
const actor=s=>s.def?!s.left:s.left,el=(s,l)=>s.elems[l?0:1],hero=s=>({elem:el(s,s.left),cells:s.heroes}),over=b=>b.hpL<=0||b.hpR<=0;
const follow=(cells,p)=>{if(!cells.size)return cells;const to=new Set(p.slide.values()),n=new Set();for(const k of cells)if(p.slide.has(k))n.add(p.slide.get(k));else if(!p.spawn.has(k)&&!to.has(k))n.add(k);return n};
const shift=(cells,p)=>{if(!cells.size)return cells;const d=new Set(p.dead.map(x=>x[0])),n=new Set();for(const k of cells)if(!d.has(k))n.add(p.slide.get(k)??k);return n};
function bless(b,left,e,heroes,r){const n=E.blessCount(e,r());if(!n)return heroes;const c=[];for(let y=0;y<R;y++)for(let x=left?0:b.frontier[y]+1;x<=(left?b.frontier[y]:C-1);x++)if(b.board[y][x]===e&&!heroes.has(y*C+x))c.push(y*C+x);const h=new Set(heroes);for(let i=Math.min(n,c.length);i--;)h.add(c.splice(Math.floor(r()*c.length),1)[0]);return h}
export function applySpell(s,sp,r){const l=actor(s),p=using(r,()=>E.castSpell(s.b,l,sp[0],sp[1],sp[2],el(s,l)));return{...s,b:p.final,cast:true,heroes:shift(s.heroes,p),poison:s.poison.map(q=>shift(q,p))}}
export function applyMove(s,sp,mv,r){if(sp)s=applySpell(s,sp,r);
  if(!s.def&&mv)return{...s,def:true,pending:mv,cast:false};
  const p=using(r,()=>s.def?mv?E.buildPlan(s.b,s.left,s.pending,mv,null,hero(s)):E.buildPlan(s.b,s.left,s.pending,[],'def',hero(s)):E.buildPlan(s.b,s.left,[],[],'atk'));
  let heroes=follow(s.heroes,p),poison=s.poison.map(q=>follow(q,p)),b=p.final;const dl=!s.left;
  if(p.poisonRows.length){const i=dl?0:1,t=new Set(poison[i]);for(const y of p.poisonRows)for(let x=dl?0:b.frontier[y]+1;x<=(dl?b.frontier[y]:C-1);x++)if(!p.spawn.has(y*C+x))t.add(y*C+x);poison[i]=t}
  const nl=!s.left,ei=nl?1:0;if(poison[ei].size&&!over(b)){const q=using(r,()=>E.poisonDeaths(b,nl,poison[ei]));b=q.final;heroes=shift(heroes,q);poison[ei]=new Set()}
  return{b,left:nl,elems:s.elems,def:false,pending:null,cast:false,heroes:bless(b,nl,el(s,nl),heroes,r),poison}}
// ---- seeing the board: always from the thinker's own side, with elements renamed by role ----
export function canon(s,me){const b=s.b,mir=c=>me?c:C-1-c,fr=me?b.frontier:b.frontier.map(f=>C-2-f),bd=b.board.map(r=>me?r:r.slice().reverse()),es=el(s,me),eo=el(s,!me),n=[0,0,0,0,0];
  for(let y=0;y<R;y++)for(let x=0;x<=fr[y];x++)n[bd[y][x]]++;const m=Array(5).fill(-1);m[es]=0;let q=1;if(m[eo]<0)m[eo]=q++;for(const v of[0,1,2,3,4].filter(v=>m[v]<0).sort((a,b)=>n[b]-n[a]||a-b))m[v]=q++;
  const B=bd.map(r=>r.map(v=>m[v])),hs=[],ho=[];for(const k of s.heroes){const y=k/C|0,x=mir(k%C);(x<=fr[y]?hs:ho).push(y*C+x)}
  const mp=p=>[...p].map(k=>(k/C|0)*C+mir(k%C)),sets=[hs,ho,mp(s.poison[me?0:1]),mp(s.poison[me?1:0])],at=s.left===me,hp=me?[b.hpL,b.hpR]:[b.hpR,b.hpL],ma=me?[b.mpL,b.mpR]:[b.mpR,b.mpL];
  const key=(B,f,S)=>{const a=[];for(const r of B)a.push(...r);for(const v of f)a.push(v+1);a.push(Math.max(0,hp[0]),Math.max(0,hp[1]),ma[0],ma[1],at?1:0);for(const c of S){for(const k of c.slice().sort((a,b)=>a-b))a.push(k/C|0,k%C);a.push(255)}return String.fromCharCode(...a)};
  const B2=B.slice().reverse(),f2=fr.slice().reverse(),S2=sets.map(c=>c.map(k=>(R-1-(k/C|0))*C+k%C)),k1=key(B,fr,sets),k2=key(B2,f2,S2);
  return k2<k1?{B:B2,f:f2,S:S2,key:k2,hp,mp:ma,at}:{B,f:fr,S:sets,key:k1,hp,mp:ma,at}}
const MEM=[0,1,2,3,4].map(v=>PAIRS.map((p,i)=>p.includes(v)?i:-1).filter(i=>i>=0)),OUT=[0,1,2,3,4].map(v=>PAIRS.map((p,i)=>p.includes(v)?-1:i).filter(i=>i>=0));
function runs(B,f,left){const pw=new Int32Array(10),th=new Int32Array(10),wl=new Int32Array(10),n=new Int32Array(10);let near=0;
  for(let y=0;y<R;y++){const lo=left?0:f[y]+1,hi=left?f[y]:C-1,en=left?C-1-f[y]:f[y]+1;n.fill(0);let pv=-1,same=1;const end=i=>{if(n[i]>=3){pw[i]+=n[i]-2;if(n[i]-2>en)th[i]++}n[i]=0};
    for(let x=lo;x<=hi;x++){const v=B[y][x];for(const i of MEM[v])n[i]++;for(const i of OUT[v])end(i);if(v===pv)same++;else{if(same===2)near++;same=1}pv=v}for(let i=0;i<10;i++)end(i);if(same===2)near++}
  for(let x=0;x<C;x++){n.fill(0);const end=i=>{if(n[i]>=3)wl[i]+=n[i];n[i]=0};for(let y=0;y<R;y++)if((x<=f[y])===left){const v=B[y][x];for(const i of MEM[v])n[i]++;for(const i of OUT[v])end(i)}else for(let i=0;i<10;i++)end(i);for(let i=0;i<10;i++)end(i)}
  const pos=a=>a.reduce((s,v)=>s+(v>0),0);return[Math.max(...pw),pos(pw),Math.max(...th),Math.max(...wl),pos(wl),near]}
export function features(c){const x=new Float32Array(NF),{B,f,hp,mp}=c;let i=0,t=0;for(let y=0;y<R;y++)for(let q=0;q<C;q++){if(q<=f[y]){x[i]=1;t++}x[i+1+B[y][q]]=1;i+=6}
  const s=runs(B,f,true),o=runs(B,f,false),ds=f.map(v=>C-1-v),dO=f.map(v=>v+1),sum=a=>a.reduce((p,q)=>p+q,0),q25=v=>Math.min(3,Math.floor(v/25));
  x.set([hp[0],hp[1],hp[0]-hp[1],mp[0]/25,mp[1]/25,(mp[0]-mp[1])/25,q25(mp[0]),q25(mp[1]),c.at?1:0,t,90-t,2*t-90,s[0],o[0],s[0]-o[0],s[1],o[1],s[2],o[2],s[2]>=hp[1]?1:0,o[2]>=hp[0]?1:0,s[3],o[3],s[4],o[4],s[5],o[5],Math.min(...ds),Math.min(...dO),ds.filter(v=>v<=2).length,dO.filter(v=>v<=2).length,sum(ds)/R,sum(dO)/R,s[1]+1],BF);
  c.S.forEach((v,k)=>{for(const p of v)x[SE+k*90+p]=1;x[SE+360+k]=v.length});return x}
let M=null;export const setModel=m=>{M=m?{...m,bags:m.bags.map(b=>({b:b.b,w:Float64Array.from(b.w)}))}:null};
const sig=v=>1/(1+Math.exp(-v));
export function predict(x,weight=1){const raw=10.0521*x[BF+2]+1.4776*.5*x[BF+11]+.0949*25*x[BF+5]+.6*x[BF+14]+2*(x[BF+19]-x[BF+20]),ph=sig((M?M.k:.055)*raw);if(!M)return ph;
  const ps=M.bags.map(({w,b})=>{let v=b;for(let i=0;i<NF;i++)if(x[i])v+=w[i]*x[i];return sig(v)}),p=ps.reduce((a,v)=>a+v,0)/ps.length,sp=Math.sqrt(ps.reduce((a,v)=>a+(v-p)**2,0)/ps.length);
  let far=0;for(let i=0;i<34;i++)far+=Math.min(4,Math.max(0,Math.abs((x[BF+i]-M.mu[i])/M.sd[i])-2.5));let c=Math.min(1,Math.max(0,Math.max(0,1-sp/.25)*Math.exp(-2*far/34)));if(c<.15)c=0;c*=weight;return c*p+(1-c)*ph}
// ---- shortlists ----
const take=(r,a,n)=>{const x=a.slice(),o=[];while(o.length<n&&x.length)o.push(x.splice(Math.floor(r()*x.length),1)[0]);return o},best=(l,n)=>l.sort((a,b)=>b[0]-a[0]||a[1][0]-b[1][0]||a[1][1]-b[1][1]).slice(0,n);
const wild=s=>E.wilds(hero(s)),wh=w=>w?{elem:0,cells:w}:null;
export function rankAttack(b,left,r,plan,top,nd,w){const f=PAIRS.map(p=>[E.findAttack(b,left,p,w),p]).filter(x=>x[0].length);if(!f.length)return[];if(!plan)return best(f.map(([l,p])=>[l.reduce((a,q)=>a+q.cols.length-2,0),p]),top);
  const ds=take(r,PAIRS,nd);return best(f.map(([,p])=>[ds.reduce((a,d)=>a+E.score(using(r,()=>E.buildPlan(b,left,p,d,null,wh(w))),b),0)/ds.length,p]),top)}
export function rankDefense(b,al,r,plan,top){if(!plan)return best(PAIRS.map(p=>[E.findDefense(b,!al,p).reduce((a,d)=>a+d.cells.length,0),p]),top);let at=rankAttack(b,al,r,false,3,3,null).map(x=>x[1]);if(!at.length)at=take(r,PAIRS,3);
  return best(PAIRS.map(d=>[-at.reduce((t,a)=>t+E.score(using(r,()=>E.buildPlan(b,al,a,d)),b),0)/at.length,d]),top)}
function spells(s,r){const l=actor(s),b=s.b,e=el(s,l),mp=l?b.mpL:b.mpR,c=[],atk=!s.def;if(mp>=25)for(const k of['disband','transmute'])for(const[y,x]of E.targets(b,l,k,e))c.push([k,y,x]);if(mp>=50)for(const v of new Set(E.targets(b,l,'recall').map(([y,x])=>b.board[y][x])))c.push(['recall',v,0]);if(!c.length)return[];
  return using(r,()=>{const base=E.potential(b,l,atk),q={};for(const[k,y,x]of c){const[bs]=E.outcomes(b,l,k,y,x,e,null),g=bs.reduce((a,z)=>a+E.potential(z,l,atk),0)/bs.length-base;if(g>0&&(!q[k]||g>q[k][0]))q[k]=[g,[k,y,x]]}return Object.values(q).sort((a,b)=>b[0]-a[0]).map(v=>v[1])})}
// ---- search ----
export const LEVELS={easy:{depth:1,root:4,inner:3,def:3,chance:1,spells:1,temp:.15,weight:.5,nodes:1500,ms:500},medium:{depth:2,root:4,inner:2,def:2,chance:1,spells:2,temp:.065,weight:1,nodes:4000,ms:1000},hard:{depth:2,root:5,inner:3,def:3,chance:2,spells:2,temp:0,weight:1,nodes:12000,ms:1500},expert:{depth:3,root:4,inner:2,def:2,chance:1,spells:2,temp:0,weight:1,nodes:30000,ms:4000}};
const STOP={},norm=n=>{const w=[.7,.2,.1,.06,.04].slice(0,n),s=w.reduce((a,b)=>a+b,0);return w.map(v=>v/s)};
export function makeSearch(cfg,seeds){const tt=new Map(),st={nodes:0,leaves:0,end:cfg.ms?performance.now()+cfg.ms:0};
  const count=()=>{if(++st.nodes>cfg.nodes||st.end&&!(st.nodes&31)&&performance.now()>st.end)throw STOP};
  const turn=(s,d,me,ply,al,be)=>{if(over(s.b)){const{hpL,hpR}=s.b;if(hpL<=0&&hpR<=0)return .5;return(hpR<=0)===me?Math.max(.5,1-.001*ply):Math.min(.5,.001*ply)}
    const c=canon(s,me),k=c.key+String.fromCharCode(1000+Math.max(0,d)),h=tt.get(k);if(h!==undefined)return h;let v;
    if(d<=0){st.leaves++;v=predict(features(c),cfg.weight)}
    else{const mx=s.left===me,r=seeded(mix(seeds[0],ply*7919+13));v=mx?-1:2;for(const mv of[...rankAttack(s.b,s.left,r,false,cfg.inner,3,wild(s)).map(x=>x[1]),null]){const q=action(s,null,mv,d,me,ply);if(mx){v=Math.max(v,q);al=Math.max(al,v)}else{v=Math.min(v,q);be=Math.min(be,v)}if(al>=be)break}}
    tt.set(k,v);return v};
  const action=(s,sp,mv,d,me,ply)=>{let a=0;if(!mv){for(const x of seeds){count();a+=turn(applyMove(s,sp,null,seeded(x)),d-1,me,ply+1,0,1)}return a/seeds.length}
    let pol,w=0;seeds.forEach((x,i)=>{const mid=applyMove(s,sp,mv,seeded(x));if(!i){const l=rankDefense(mid.b,mid.left,null,false,cfg.def),n=norm(l.length);pol=l.map((q,j)=>[q[1],n[j]])}
      pol.forEach(([p,g],j)=>{count();a+=g*turn(applyMove(mid,null,p,seeded(mix(x,j*8191+1))),d-1,me,ply+1,0,1);w+=g})});return a/w};
  return{turn,action,count,st}}
export function decide(s,cfg,r=Math.random){const seeds=Array.from({length:cfg.chance},()=>Math.floor(r()*4294967296)),S=makeSearch(cfg,seeds),me=actor(s),acts=[];
  const list=(q,sp,n)=>s.def?rankDefense(q.b,s.left,r,true,n):rankAttack(q.b,s.left,r,true,n,3,wild(q));
  for(const[o,p]of list(s,null,cfg.root))acts.push([null,p,o]);acts.push([null,null,-1e9]);
  if(!s.cast)for(const sp of spells(s,r).slice(0,cfg.spells)){const q=applySpell(s,sp,seeded(seeds[0])),l=list(q,sp,2);for(const[o,p]of l)acts.push([sp,p,o]);if(!l.length&&!s.def)acts.push([sp,null,-1e9])}
  let hyp=null,hw;if(s.def){hyp=rankAttack(s.b,s.left,r,true,3,3,wild(s)).map(x=>x[1]);if(!hyp.length)hyp=take(r,PAIRS,3);hw=norm(hyp.length)}
  let res=null,depth=0;try{for(let d=1;d<=cfg.depth;d++){const lv=acts.map(([sp,mv])=>{if(!s.def)return S.action(s,sp,mv,d,me,0);let a=0;hyp.forEach((h,i)=>{for(const x of seeds){S.count();a+=hw[i]*S.turn(applyMove({...s,pending:h},sp,mv,seeded(mix(x,h[0]*10+h[1]))),d-1,me,1,0,1)/seeds.length}});return a});res=lv;depth=d;if(Math.max(...lv)>=.999)break}}catch(e){if(e!==STOP)throw e}
  if(!res)res=acts.map(a=>a[2]);const top=Math.max(...res),c=acts.map((a,i)=>[a,res[i]]).filter(x=>x[1]>=top-.35).sort((a,b)=>b[1]-a[1]);let pick=c[0];
  if(cfg.temp<=1e-9){const t=c.filter(x=>x[1]>=top-1e-12);pick=t[Math.floor(r()*t.length)]}else{const w=c.map(x=>Math.exp((x[1]-top)/cfg.temp));let q=r()*w.reduce((a,b)=>a+b,0);for(let i=0;i<c.length;i++){q-=w[i];pick=c[i];if(q<=0)break}}
  return{spell:pick[0][0],move:pick[0][1],value:pick[1],depth,nodes:S.st.nodes,leaves:S.st.leaves}}
// ---- worker side ----
if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope){const ready=fetch(new URL('./model.json',import.meta.url)).then(r=>r.ok?r.json():null).catch(()=>null).then(setModel);
  self.onmessage=async({data:{id,state,level}})=>{await ready;try{self.postMessage({id,out:decide(state,LEVELS[level])})}catch(e){self.postMessage({id,error:String(e)})}}}
