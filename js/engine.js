// ManaFront rules, ported from mage_grid.py (build_combat_plan and the scoring computer player).
// hero = {elem, cells}: the attacker's commander element and the blessed squares. frontier[r] = last column owned by the left army.
export const ROWS=9,COLS=10,NC=5,HP=5,MP=50,MPMAX=100;
let rng=Math.random;export const setRng=f=>{rng=f||Math.random};
const rint=n=>Math.floor(rng()*n),K=(r,c)=>r*COLS+c;
export const PAIRS=[];for(let a=0;a<NC;a++)for(let b=a+1;b<NC;b++)PAIRS.push([a,b]);
export const ownerLeft=(b,r,c)=>c<=b.frontier[r];
export function makeBoard(leftFirst=true){const frontier=Array(ROWS).fill(4);frontier[4]+=leftFirst?-1:1; // the first defender starts one square ahead
  return{board:Array.from({length:ROWS},()=>Array.from({length:COLS},()=>rint(NC))),frontier,hpL:HP,hpR:HP,mpL:MP,mpR:MP}}
export function findAttack(b,left,pick,wild=null){const out=[];
  for(let r=0;r<ROWS;r++){const lo=left?0:b.frontier[r]+1,hi=left?b.frontier[r]:COLS-1;let run=[];
    const end=()=>{if(run.length>=3)out.push({row:r,cols:left?run.slice().reverse():run});run=[]};
    for(let c=lo;c<=hi;c++)pick.includes(b.board[r][c])||wild?.has(K(r,c))?run.push(c):end();end()}
  return out}
export function findDefense(b,left,pick){const out=[];
  for(let c=0;c<COLS;c++){let run=[];const end=()=>{if(run.length>=3)out.push({id:out.length,cells:run.map(r=>[r,c])});run=[]};
    for(let r=0;r<ROWS;r++)ownerLeft(b,r,c)===left&&pick.includes(b.board[r][c])?run.push(r):end();end()}
  return out}
const TRI=[[0,4],[1,3],[-1,3],[2,2],[-2,2],[3,1],[-3,1]];
export const wilds=h=>h&&h.elem===0&&h.cells.size?h.cells:null;
export function buildPlan(o,left,atk,def,reinforce=null,hero=null){
  if(hero&&!hero.cells.size)hero=null;const power_=hero?hero.elem:-1,back=left?COLS-1:0;
  const defLeft=!left,dir=left?1:-1,atkF=findAttack(o,left,atk,wilds(hero)),defF=findDefense(o,defLeft,def);
  const wall=new Map();for(const d of defF)for(const[r,c]of d.cells)wall.set(K(r,c),d.id);
  for(const f of atkF)f.hero=!!hero&&f.cols.some(c=>hero.cells.has(K(f.row,c)));
  atkF.sort((a,b)=>b.hero-a.hero||a.row-b.row||(left?b.cols[0]-a.cols[0]:a.cols[0]-b.cols[0]));
  const fmtCells=new Set(atkF.flatMap(f=>f.cols.map(c=>K(f.row,c))));
  const F=o.frontier.slice(),hit=new Set(),atkGone=new Set(fmtCells),defGone=new Set(),holes=new Set(),bt=new Map(),marches=[];
  const isDef=(r,c)=>left?c>F[r]:c<=F[r],inB=(r,c)=>r>=0&&r<ROWS&&c>=0&&c<COLS,hitBack=r=>bt.set(r,(bt.get(r)||0)+1);
  const crumbled=new Set(),zapped=new Set(),blastRows=new Set(),poisonRows=[];
  // lightning: a victim's death floods through touching enemies of its element; walls pass it on, the back row passes it to the back line
  const chain=(r0,c0)=>{const el=o.board[r0][c0],links=[],seen=new Set([K(r0,c0)]),q=[[r0,c0,0]];
    for(let i=0;i<q.length;i++){const[r,c,d]=q[i];for(const[dr,dc]of[[-1,0],[1,0],[0,-1],[0,1]]){const a=r+dr,b=c+dc,k=K(a,b);if(!inB(a,b)||seen.has(k)||defGone.has(k)||!isDef(a,b)||o.board[a][b]!==el)continue;seen.add(k);
      const w=wall.has(k)&&!crumbled.has(wall.get(k))?wall.get(k):null;let zap=false;
      if(w!==null){hit.add(w);if(b===back&&!zapped.has(w)){zapped.add(w);hitBack(a);zap=true}}else{defGone.add(k);holes.add(k);if(b===back){hitBack(a);zap=true}}
      links.push({from:[r,c],to:[a,b],depth:d+1,wall:w,zap});q.push([a,b,d+1])}}return links};
  for(const f of atkF){const r=f.row;let power=f.cols.length-2,blocked=null,blockedCol=null,through=false,crumble=null,chainBack=null,blockZap=false;const bursts=new Map(),smash=f.hero&&power_===4,zapper=f.hero&&power_===2;const events=[],start=F[r];
    while(power>0){const c=left?F[r]+1:F[r];if(c<0||c>=COLS){through=true;break}
      const k=K(r,c);if(defGone.has(k)){events.push(['hole',c]);F[r]+=dir;continue}
      if(wall.has(k)&&!crumbled.has(wall.get(k))){const id=wall.get(k);hit.add(id);
        if(smash){events.push(['kill',c]);crumble={col:c,wall:id};crumbled.add(id);defGone.add(k);F[r]+=dir;power--;break}
        blocked=id;blockedCol=c;break}
      const plain=!wall.has(k);events.push(['kill',c]);defGone.add(k);F[r]+=dir;power--;
      if(zapper&&plain){if(c===back&&power===0){hitBack(r);chainBack=c}const l=chain(r,c);if(l.length)bursts.set(c,l)}}
    const kc=events.filter(e=>e[0]==='kill').map(e=>e[1]),kills=kc.length,trig=kills+(blocked!==null?1:0);
    const flank=Array.from({length:trig},()=>[]),flankWalls=Array.from({length:trig},()=>[]),stop=new Set();
    for(let m=1;m<trig;m++)for(let j=0;j<Math.min(m,kills);j++){const s=m-j,c=kc[j];
      for(const d of[1,-1]){const sk=j*2+(d>0?1:0);if(stop.has(sk))continue;const rr=r+d*s,k=K(rr,c),ok=rr>=0&&rr<ROWS&&isDef(rr,c);
        if(ok&&wall.has(k)&&!defGone.has(k)&&!crumbled.has(wall.get(k))){hit.add(wall.get(k));flankWalls[m].push(wall.get(k));stop.add(sk);continue}
        if(!ok||defGone.has(k)){stop.add(sk);continue}
        flank[m].push([rr,c]);defGone.add(k);holes.add(k)}}
    if(through)hitBack(r);
    // fire: the line's death blasts the squares ahead, above and below where it ended
    let blast=null;if(f.hero&&power_===1&&!through){const cx=events.length?events[events.length-1][1]:left?start:start+1,fc=cx+dir;blast={at:[r,cx],cells:[],walls:[],back:false};
      if(fc<0||fc>=COLS){blast.back=true;hitBack(r)}else{const k=K(r,fc);if(!defGone.has(k)){if(wall.has(k)){const id=wall.get(k);hit.add(id);if(id!==blocked)blast.walls.push(id)}else{defGone.add(k);holes.add(k);blast.cells.push([r,fc])}}}
      for(const rr of[r-1,r+1]){if(rr<0||rr>=ROWS)continue;const k=K(rr,cx);if(isDef(rr,cx)){if(defGone.has(k))continue;if(wall.has(k)){hit.add(wall.get(k));blast.walls.push(wall.get(k))}else{defGone.add(k);holes.add(k);blast.cells.push([rr,cx])}}
        else if(!atkGone.has(k)){atkGone.add(k);blast.cells.push([rr,cx]);blastRows.add(rr)}}}
    const poisons=f.hero&&power_===3;if(poisons&&!poisonRows.includes(r))poisonRows.push(r);
    if(zapper&&blocked!==null){if(blockedCol===back&&!zapped.has(blocked)){zapped.add(blocked);hitBack(r);blockZap=true}const l=chain(r,blockedCol);if(l.length)bursts.set('wall',l)}
    marches.push({row:r,cols:f.cols,start,events,blocked,through,flank,flankWalls,kills,hero:f.hero,crumble,bursts,chainBack,blockZap,blast,poisons})}
  // flanked rows fall back, but never past a standing wall
  const flankRows=new Map();for(const k of holes){const r=k/COLS|0;if(isDef(r,k%COLS))flankRows.set(r,(flankRows.get(r)||0)+1)}
  const wc=new Map();for(const k of wall.keys())if(!defGone.has(k)&&!crumbled.has(wall.get(k))){const r=k/COLS|0;wc.has(r)||wc.set(r,[]);wc.get(r).push(k%COLS)}
  for(const[r,h]of flankRows){let nf;const w=(wc.get(r)||[]).slice();
    if(left){nf=F[r]+h;for(const c of w.sort((a,b)=>a-b))if(F[r]<c&&c<=nf){nf=c-1;break}}
    else{nf=F[r]-h;for(const c of w.sort((a,b)=>b-a))if(nf<=c&&c<=F[r]){nf=c;break}}
    F[r]=nf}
  const pushed=F.slice(),btRows=[];
  for(const[r,n]of bt)for(let i=0;i<n;i++){btRows.push(r);for(const[ds,t]of TRI){const rr=r+ds;if(rr<0||rr>=ROWS)continue;F[rr]=left?Math.min(F[rr],COLS-1-t):Math.max(F[rr],t-1)}}
  for(const id of hit)for(const[r,c]of defF[id].cells)defGone.add(K(r,c));
  const reclaimed=new Set();for(let r=0;r<ROWS;r++){if(left)for(let c=F[r]+1;c<=o.frontier[r];c++)reclaimed.add(K(r,c));else for(let c=o.frontier[r]+1;c<=F[r];c++)reclaimed.add(K(r,c))}
  for(const k of reclaimed)atkGone.add(k);
  const recalled=[];
  if(reinforce){const rl=reinforce==='atk'?left:defLeft;for(let r=0;r<ROWS;r++)for(let c=rl?0:o.frontier[r]+1;c<=(rl?o.frontier[r]:COLS-1);c++){const k=K(r,c);if(!atkGone.has(k)&&!defGone.has(k))recalled.push(k)}
    for(const k of recalled)(reinforce==='atk'?atkGone:defGone).add(k)}
  const final={board:o.board.map(x=>x.slice()),frontier:F,hpL:o.hpL-(left?0:btRows.length),hpR:o.hpR-(left?btRows.length:0)};
  // mana: 1 per captured square for the attacker; 2 per blow a wall absorbs and 5 per back-line hit for the defender
  let took=0;for(let r=0;r<ROWS;r++)took+=(pushed[r]-o.frontier[r])*dir;
  const saved=2*marches.reduce((a,m)=>a+(m.blocked!==null?1:0)+m.flankWalls.reduce((x,w)=>x+w.length,0)+(m.blast?m.blast.walls.length:0),0)+5*btRows.length;
  final.mpL=Math.min(MPMAX,o.mpL+(left?took:saved));final.mpR=Math.min(MPMAX,o.mpR+(left?saved:took));
  const changed=[];for(let r=0;r<ROWS;r++)if(F[r]!==o.frontier[r])changed.push(r);
  const slide=new Map(),spawn=new Set(),range=(a,b)=>{const x=[];for(let i=a;i<b;i++)x.push(i);return x};
  const move=(r,a,b)=>{slide.set(K(r,a),K(r,b));final.board[r][b]=o.board[r][a]},fresh=(r,c)=>{final.board[r][c]=rint(NC);spawn.add(K(r,c))};
  const aRows=new Set([...atkF.map(f=>f.row),...changed,...blastRows]);if(reinforce==='atk')for(let r=0;r<ROWS;r++)aRows.add(r);
  for(const r of aRows){const f=F[r],oc=left?range(0,o.frontier[r]+1):range(o.frontier[r]+1,COLS),nt=left?range(0,f+1):range(f+1,COLS);
    let s=oc.filter(c=>!atkGone.has(K(r,c))&&!defGone.has(K(r,c)));const n=Math.min(s.length,nt.length);
    if(left){s=n?s.slice(-n):[];const np=n?nt.slice(-n):[];s.forEach((c,i)=>move(r,c,np[i]));(n?nt.slice(0,-n):nt).forEach(c=>fresh(r,c))}
    else{s=s.slice(0,n);s.forEach((c,i)=>move(r,c,nt[i]));nt.slice(n).forEach(c=>fresh(r,c))}}
  const dRows=new Set([...[...defGone].map(k=>k/COLS|0),...[...reclaimed].map(k=>k/COLS|0),...changed]);
  for(const r of dRows){const f=F[r],reg=c=>defLeft?c<=f:c>f,oc=defLeft?range(0,o.frontier[r]+1):range(o.frontier[r]+1,COLS),fl=flankRows.has(r);
    const s=oc.filter(c=>!defGone.has(K(r,c))&&(fl||reg(c))),n=s.length;
    if(fl){s.forEach((c,i)=>move(r,c,defLeft?i:COLS-n+i));for(const c of defLeft?range(n,f+1):range(f+1,COLS-n))fresh(r,c)}
    else if(defLeft){s.forEach((c,i)=>move(r,c,f-n+1+i));for(const c of range(0,f-n+1))fresh(r,c)}
    else{s.forEach((c,i)=>move(r,c,f+1+i));for(const c of range(f+1+n,COLS))fresh(r,c)}}
  for(const k of reclaimed)fresh(k/COLS|0,k%COLS);
  return{left,marches,walls:defF,hit,btRows,pushed,final,slide,spawn,reclaimed,recalled,reinforce,poisonRows}}

// Start of the poisoner's turn: marked enemies fall, their rows retreat, and the poisoner's army steps forward.
export function poisonDeaths(o,left,cells){const F=o.frontier.slice(),board=o.board.map(x=>x.slice()),rows=new Map(),slide=new Map(),spawn=new Set(),dead=[];
  for(const k of[...cells].sort((a,b)=>a-b)){const r=k/COLS|0,c=k%COLS;if(left?c>o.frontier[r]:c<=o.frontier[r]){rows.has(r)||rows.set(r,[]);rows.get(r).push(c)}}
  for(const[r,cs]of rows){const h=cs.length,f=o.frontier[r],own=[],mine=[];F[r]=left?f+h:f-h;for(let c=0;c<COLS;c++)(left?c>f:c<=f)?own.push(c):mine.push(c);
    const s=own.filter(c=>!cs.includes(c)),mv=(a,b)=>{slide.set(K(r,a),K(r,b));board[r][b]=o.board[r][a]};
    (left?cs.slice().sort((a,b)=>a-b):cs.slice().sort((a,b)=>b-a)).forEach((c,i)=>dead.push([K(r,c),i]));
    s.forEach((c,i)=>mv(c,left?COLS-s.length+i:i));for(const c of mine)mv(c,left?c+h:c-h);
    for(let i=0;i<h;i++){const c=left?i:COLS-h+i;board[r][c]=rint(NC);spawn.add(K(r,c))}}
  const m=left?'mpL':'mpR';return{final:{...o,board,frontier:F,[m]:Math.min(MPMAX,o[m]+dead.length)},slide,spawn,dead}}
// How many units a commander blesses this turn, from one random roll (same odds as the original).
export const BLESS={1:.50,2:.92,3:.52,4:.87};
export function blessCount(elem,u){if(elem===0){const x=.16;return u<x/8?4:u<x*.375?3:u<x*.875?2:u<x*1.875?1:0}return u<(BLESS[elem]??.5)?1:0}

// ---- spells ----
export const COST={disband:25,transmute:25,recall:50};
const ownCols=(b,left,r)=>{const x=[];for(let c=left?0:b.frontier[r]+1;c<=(left?b.frontier[r]:COLS-1);c++)x.push(c);return x};
// recall uses r as the chosen element
export function targets(b,left,key,elem){const t=[];for(let r=0;r<ROWS;r++)for(const c of ownCols(b,left,r))if(key!=='transmute'||b.board[r][c]!==elem)t.push([r,c]);return t}
export function castSpell(o,left,key,r,c,elem){const board=o.board.map(x=>x.slice()),slide=new Map(),spawn=new Set(),dead=[];let morph=null;const mv=(r,a,b)=>{if(a!==b)slide.set(K(r,a),K(r,b));board[r][b]=o.board[r][a]};
  if(key==='disband'){dead.push([K(r,c),0]);if(left){for(let i=0;i<c;i++)mv(r,i,i+1);board[r][0]=rint(NC);spawn.add(K(r,0))}else{for(let i=c+1;i<COLS;i++)mv(r,i,i-1);board[r][COLS-1]=rint(NC);spawn.add(K(r,COLS-1))}}
  else if(key==='transmute'){morph=[K(r,c),elem];board[r][c]=elem}
  else for(let q=0;q<ROWS;q++){const own=ownCols(o,left,q),keep=own.filter(x=>o.board[q][x]!==r),gone=own.filter(x=>o.board[q][x]===r);if(!gone.length)continue;const front=left?own[own.length-1]:own[0];for(const x of gone)dead.push([K(q,x),Math.abs(front-x)]);
    const to=left?own.slice(gone.length):own.slice(0,keep.length);keep.forEach((x,i)=>mv(q,x,to[i]));for(const x of left?own.slice(0,gone.length):own.slice(keep.length)){let v=rint(NC-1);if(v>=r)v++;board[q][x]=v;spawn.add(K(q,x))}}
  const m=left?'mpL':'mpR';return{final:{...o,board,frontier:o.frontier.slice(),[m]:o[m]-COST[key]},slide,spawn,dead,morph}}
const carry=(h,p)=>{if(!h)return h;const d=new Set(p.dead.map(x=>x[0])),n=new Set();for(const k of h.cells)if(!d.has(k))n.add(p.slide.get(k)??k);return{elem:h.elem,cells:n}};
// ---- computer player ----
const W={tiles:1.4776,hp:10.0521,kill:.2809,loss:.2241,fmt:.6},LV={easy:[.35,.30,.20,.15],medium:[.55,.28,.17],hard:[.85,.15]};
export function score(p,o){const s=p.left?1:-1;let tiles=0,k=0,loss=0;for(let r=0;r<ROWS;r++)tiles+=(p.final.frontier[r]-o.frontier[r])*s;
  for(const m of p.marches){k+=m.kills+m.flank.reduce((a,x)=>a+x.length,0);loss+=m.cols.length}for(const id of p.hit)k+=p.walls[id].cells.length;
  return W.tiles*tiles+W.hp*p.btRows.length+W.kill*k-W.loss*loss+W.fmt*p.hit.size}
const ranked=(l,lv)=>{l.sort((a,b)=>b[0]-a[0]);const d=LV[lv],x=Math.random();let a=0;for(let i=0;i<d.length;i++){a+=d[i];if(x<a||i===d.length-1||i===l.length-1)return l[Math.min(i,l.length-1)][1]}};
export const canAttack=(b,left,h=null)=>PAIRS.filter(p=>findAttack(b,left,p,wilds(h)).length);
export function chooseAttack(b,left,lv,h=null){const f=canAttack(b,left,h);if(!f.length)return null;return ranked(f.map(a=>[PAIRS.reduce((t,d)=>t+score(buildPlan(b,left,a,d,null,h),b),0)/PAIRS.length,a]),lv)}
export function chooseDefense(b,atkLeft,lv,h=null){return ranked(PAIRS.map(d=>[-PAIRS.reduce((t,a)=>t+score(buildPlan(b,atkLeft,a,d,null,h),b),0)/PAIRS.length,d]),lv)}
// Before each pick the computer weighs one spell against not casting: cheap line-up potential first, then a full look at the best of each kind.
const sample=(a,n)=>{const x=a.slice(),o=[];while(o.length<n&&x.length)o.push(x.splice(rint(x.length),1)[0]);return o};
export const potential=(b,left,atk,h)=>Math.max(...PAIRS.map(p=>atk?findAttack(b,left,p,wilds(h)).reduce((a,f)=>a+f.cols.length-2,0):findDefense(b,left,p).reduce((a,d)=>a+d.cells.length,0)));
function bestPick(b,left,atk,h){const s=sample(PAIRS,6);if(atk){const f=canAttack(b,left,h);return Math.max(...(f.length?f:PAIRS).map(a=>s.reduce((t,d)=>t+score(buildPlan(b,left,a,d,null,h),b),0)/s.length))}
  return Math.max(...PAIRS.map(d=>-s.reduce((t,a)=>t+score(buildPlan(b,!left,a,d,null,h),b),0)/s.length))}
export function outcomes(b,left,key,r,c,elem,h){const p=castSpell(b,left,key,r,c,elem),H=carry(h,p),sp=[...p.spawn],w=(f)=>{const n={...p.final,board:p.final.board.map(x=>x.slice())};sp.forEach((k,i)=>n.board[k/COLS|0][k%COLS]=f(i));return n};
  if(!sp.length)return[[p.final],H];if(sp.length===1)return[[0,1,2,3,4].map(v=>w(()=>v)),H];const pool=[0,1,2,3,4].filter(v=>v!==r);return[[0,1,2,3].map(()=>w(()=>pool[rint(4)])),H]}
export function chooseSpell(b,left,atk,lv,elem,h=null){const mp=left?b.mpL:b.mpR,c=[];if(mp>=25)for(const k of['disband','transmute'])for(const[r,x]of targets(b,left,k,elem))c.push([k,r,x]);
  if(mp>=50)for(const v of new Set(targets(b,left,'recall').map(([r,x])=>b.board[r][x])))c.push(['recall',v,0]);if(!c.length)return null;
  const base=potential(b,left,atk,h),best={};for(const[k,r,x]of c){const[bs,H]=outcomes(b,left,k,r,x,elem,h),g=bs.reduce((a,q)=>a+potential(q,left,atk,H),0)/bs.length-base;if(g>0&&(!best[k]||g>best[k][0]))best[k]=[g,k,r,x]}
  const l=Object.values(best);if(!l.length)return null;const acts=[[bestPick(b,left,atk,h),null]];for(const[,k,r,x]of l){const[bs,H]=outcomes(b,left,k,r,x,elem,h);acts.push([bs.reduce((a,q)=>a+bestPick(q,left,atk,H),0)/bs.length-COST[k]*.0949,[k,r,x]])}return ranked(acts,lv)}
