// Player profiles, match statistics and achievements. Same records and targets as the original game's save file.
export const LEVELS=['easy','medium','hard'],SIDES=['left','right'];
const zeros=n=>Array(n).fill(0),lv=()=>Object.fromEntries(SIDES.map(s=>[s,Object.fromEntries(LEVELS.map(l=>[l,zeros(11)]))])),mm=()=>({min:null,max:null});
export const blankStats=()=>({hvh_wins:{left:zeros(11),right:zeros(11)},hvc_played:lv(),hvc_wins:lv(),hvh_turns:mm(),hvc_turns:{win:mm(),loss:mm()},win_always:zeros(5),win_never:zeros(5),hvh_flawless:{left:zeros(11),right:zeros(11)},hvc_flawless:lv()});
const sum=a=>a.reduce((x,y)=>x+y,0);
export const total=o=>sum(SIDES.flatMap(s=>LEVELS.map(l=>sum(o[s][l]))));
const lvl=(o,l)=>sum(SIDES.map(s=>sum(o[s][l]))),side=(s,a,b,t)=>sum(s[a][t])+sum(LEVELS.map(l=>sum(s[b][t][l]))),duels=s=>sum(s.hvh_wins.left)+sum(s.hvh_wins.right);
const wins=(s,t)=>side(s,'hvh_wins','hvc_wins',t),clean=(s,t)=>side(s,'hvh_flawless','hvc_flawless',t),yes=c=>[c?1:0,1];
const longest=s=>Math.max(0,s.hvh_turns.max??0,s.hvc_turns.win.max??0,s.hvc_turns.loss.max??0);
// [id, name, how to earn it, progress(stats) -> [have, need]]
export const AWARDS=[
['start_human','Starter','Start a game',null],
['finish_human','Finisher','Finish a game',s=>yes(total(s.hvc_played)+duels(s)>=1)],
['finish_hvh','Face to Face','Finish a two-player game',s=>yes(duels(s)>=1)],
['finish_hvc','Man vs Machine','Finish a game against the computer',s=>yes(total(s.hvc_played)>=1)],
['win_easy','Warm-Up','Beat the Easy computer',s=>yes(lvl(s.hvc_wins,'easy')>=1)],
['win_medium','Contender','Beat the Medium computer',s=>yes(lvl(s.hvc_wins,'medium')>=1)],
['win_hard','Giant Slayer','Beat the Hard computer',s=>yes(lvl(s.hvc_wins,'hard')>=1)],
['play10','Regular','Play 10 games against the computer',s=>[total(s.hvc_played),10]],
['play50','Veteran','Play 50 games against the computer',s=>[total(s.hvc_played),50]],
['play100','Centurion','Play 100 games against the computer',s=>[total(s.hvc_played),100]],
['cpuwin10','On a Roll','Beat the computer 10 times',s=>[total(s.hvc_wins),10]],
['cpuwin50','Conqueror','Beat the computer 50 times',s=>[total(s.hvc_wins),50]],
['left5','Southpaw','Win 5 games with the cream army',s=>[wins(s,'left'),5]],
['right5','Orthodox','Win 5 games with the black army',s=>[wins(s,'right'),5]],
['hvh5','Duelist','Finish 5 two-player games',s=>[duels(s),5]],
['easy10','Easy Street','Beat the Easy computer 10 times',s=>[lvl(s.hvc_wins,'easy'),10]],
['med10','Middleweight','Beat the Medium computer 10 times',s=>[lvl(s.hvc_wins,'medium'),10]],
['hard10','Heavyweight','Beat the Hard computer 10 times',s=>[lvl(s.hvc_wins,'hard'),10]],
['flaw_any','Untouchable','Win a game without losing a heart',s=>yes(clean(s,'left')+clean(s,'right')>=1)],
['flaw_hvh','Clean Duel','Win a two-player game without losing a heart',s=>yes(sum(s.hvh_flawless.left)+sum(s.hvh_flawless.right)>=1)],
['flaw_cpu','Unscathed','Beat the computer without losing a heart',s=>yes(total(s.hvc_flawless)>=1)],
['flaw_hard','Immortal','Beat the Hard computer without losing a heart',s=>yes(lvl(s.hvc_flawless,'hard')>=1)],
['flaw_sides','Ambidextrous','Win without losing a heart, once with each army',s=>[SIDES.filter(t=>clean(s,t)>=1).length,2]],
['blitz','Blitz','Beat the computer in 20 turns or fewer',s=>yes(s.hvc_turns.win.min!==null&&s.hvc_turns.win.min<=20)],
['quickdraw','Quick Draw','Finish a two-player game within 10 turns',s=>yes(s.hvh_turns.min!==null&&s.hvh_turns.min<=10)],
['marathon','Marathon','Fight a game that lasts 60 turns or more',s=>yes(longest(s)>=60)],
...[['w','Tidecaller','Water'],['f','Pyromaniac','Fire'],['l','Storm Herald','Lightning'],['n','Wildheart','Nature'],['r','Stonebound','Rock']].map(([k,n,e],i)=>['always_'+k,n,`Beat the computer picking ${e} every turn`,s=>yes(s.win_always[i]>=1)]),
...[['w','Drought','Water'],['f','Fireproof','Fire'],['l','Grounded','Lightning'],['n','Barren','Nature'],['r','Featherweight','Rock']].map(([k,n,e],i)=>['never_'+k,n,`Beat the computer without ever picking ${e}`,s=>yes(s.win_never[i]>=1)])];
const IDS=new Set(AWARDS.map(a=>a[0]));

export const blankProfile=i=>({name:`Player ${i+1}`,ach:{},ach_new:[],stats:blankStats(),choice:[0,-1],side:0,hp:5,crest:0,vol:{music:.6,sfx:1,mute:false}});
const int=v=>{const n=Math.trunc(Number(v));return Number.isFinite(n)&&n>0?n:0},ints=(v,n)=>Array.from({length:n},(_,i)=>Array.isArray(v)?int(v[i]):0),range=v=>({min:v?.min==null?null:int(v.min),max:v?.max==null?null:int(v.max)});
export function tidyStats(v){const s=blankStats();for(const t of SIDES){for(const k of['hvh_wins','hvh_flawless'])s[k][t]=ints(v?.[k]?.[t],11);for(const k of['hvc_played','hvc_wins','hvc_flawless'])for(const l of LEVELS)s[k][t][l]=ints(v?.[k]?.[t]?.[l],11)}
  s.hvh_turns=range(v?.hvh_turns);for(const k of['win','loss'])s.hvc_turns[k]=range(v?.hvc_turns?.[k]);s.win_always=ints(v?.win_always,5);s.win_never=ints(v?.win_never,5);return s}
export const tidyChoice=c=>Array.isArray(c)&&c.length===2&&c.every((v,i)=>Number.isInteger(v)&&v>=(i?-1:0)&&v<5)?c.slice():[0,-1];
export const tidyVol=v=>({music:v?.music>=0&&v.music<=1?+v.music:.6,sfx:v?.sfx>=0&&v.sfx<=1?+v.sfx:1,mute:!!v?.mute});
export const tidyName=(n,i)=>(typeof n==='string'?n:'').trim().slice(0,18)||`Player ${i+1}`;
// Whatever was stored, this returns three usable profiles.
export function tidy(d){return{active:Number.isInteger(d?.active)&&d.active>=0&&d.active<3?d.active:0,profiles:[0,1,2].map(i=>{const p=d?.profiles?.[i];if(!p||typeof p!=='object')return blankProfile(i);
  return{name:tidyName(p.name,i),ach:Object.fromEntries([...IDS].filter(k=>p.ach?.[k]===true).map(k=>[k,true])),ach_new:Array.isArray(p.ach_new)?p.ach_new.filter(k=>IDS.has(k)):[],stats:tidyStats(p.stats),choice:tidyChoice(p.choice),side:p.side===1?1:0,hp:Number.isInteger(p.hp)&&p.hp>=1&&p.hp<=10?p.hp:5,crest:[1,2,3].includes(p.crest)?p.crest:0,vol:tidyVol(p.vol)}})}}

export function unlock(p,id){if(p.ach[id])return false;p.ach[id]=true;if(!p.ach_new.includes(id))p.ach_new.push(id);return true}
// Unlocks everything the statistics now earn and returns the new ids.
export const check=p=>AWARDS.filter(([id,,,f])=>{if(!f||p.ach[id])return false;const[a,b]=f(p.stats);return a>=b&&unlock(p,id)}).map(a=>a[0]);
const bump=(d,v)=>{d.min=d.min===null?v:Math.min(d.min,v);d.max=d.max===null?v:Math.max(d.max,v)};
// m: {level: 'easy'|'medium'|'hard'|null for two players, seat: 0|1 (the human's side), hp:[left,right], max, turn, picks:[[a,b],...]}
export function record(p,m){const s=p.stats,h=m.hp.map(v=>Math.max(0,Math.min(10,v))),cap=Math.max(1,Math.min(10,m.max)),w=m.hp[1]<=0&&m.hp[0]>0?0:m.hp[0]<=0&&m.hp[1]>0?1:-1;
  if(!m.level){if(w>=0){s.hvh_wins[SIDES[w]][h[w]]++;if(m.hp[w]>=m.max)s.hvh_flawless[SIDES[w]][cap]++}bump(s.hvh_turns,m.turn)}
  else{const t=SIDES[m.seat],l=m.level;s.hvc_played[t][l][h[m.seat]]++;if(w===m.seat){s.hvc_wins[t][l][h[w]]++;if(m.hp[w]>=m.max)s.hvc_flawless[t][l][cap]++;bump(s.hvc_turns.win,m.turn);
    for(let e=0;e<5;e++){if(m.picks.length&&m.picks.every(q=>q.includes(e)))s.win_always[e]++;if(!m.picks.some(q=>q.includes(e)))s.win_never[e]++}}else bump(s.hvc_turns.loss,m.turn)}
  return check(p)}
