import {nextLamp} from './lights/hint.js'
import fruit from './fruit/tuning.js'
import keeper from './keeper/tuning.js'
import wand from './wand/tuning.js'
import beat from './beat/tuning.js'
import dead from './dead/tuning.js'
import ghost from './ghost/tuning.js'
import bubble from './bubble/tuning.js'
import bunny from './bunny/tuning.js'
import pairs from './pairs/tuning.js'
import lights from './lights/tuning.js'
const tuning={fruit,keeper,wand,beat,dead,ghost,bubble,bunny,pairs,lights}
import {CONFIG} from '../engine/config.js'
const clamp=x=>Math.min(1,Math.max(0,x))
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
function segment(a,b,o){
 const x=b.x-a.x,y=b.y-a.y
 const t=clamp(((o.x-a.x)*x+(o.y-a.y)*y)/(x*x+y*y||1))
 return dist(o,{x:a.x+x*t,y:a.y+y*t})
}
export function glyph(points,s){
 const path=points.slice(-120)
 for(let i=0;i<path.length-2;i++){
  const p=path.slice(i),a=p[0],b=p.at(-1)
  const xs=p.map(q=>q.x),ys=p.map(q=>q.y)
  const w=Math.max(...xs)-Math.min(...xs),h=Math.max(...ys)-Math.min(...ys)
  if(w<s*.17||h<s*.17||dist(a,b)>Math.max(w,h)*.46)continue
  const x=(Math.max(...xs)+Math.min(...xs))/2,y=(Math.max(...ys)+Math.min(...ys))/2
  const quadrants=new Set(p.map(q=>Number(q.x>x)+2*Number(q.y>y)))
  if(quadrants.size===4)return {x,y,ice:true,r:Math.max(w,h)/2}
 }
 const b=path.at(-1)
 if(!b)return
 for(const a of path){
  if(Math.abs(b.x-a.x)>=s*.27&&Math.abs(b.y-a.y)<s*.08&&path.slice(path.indexOf(a)).every(q=>Math.abs(q.y-a.y)<s*.075))return {a,b}
 }
}
export function create(g,W,H,practice=false,seed=1){
 const id=g.slug,tune=tuning[id],dual=id==='beat',puzzle=!!tune.levels
 let S=Math.min(W,H),mid=H*.54,area=Math.min(W,S*1.52),wave=0,start=0,duration=0,lock=0,combo=0,hold=0
 let leave=false,level=0,first,hide=0,deck=[],lastFocus=null
 const random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296)
 const intense=!puzzle&&!['bubble','bunny'].includes(id)
 const limit=intense?72000:30000
 let nextScare=0,missScare=false
 const shocks=id==='dead'?[23600,63100]:[19200,58900]
 const R={moves:0,limit,intense,best:0,missed:0,freeze:0,stage:1,finale:false,shocks:0,
  get accuracy(){return Math.round(100*this.hits/Math.max(1,this.hits+this.missed))},time:0,hits:0,score:0,items:[],fx:[],done:false,feedback:false,scare:0,slow:0,combo:0,step,action,resize}
 function resize(w,h){
  const sx=w/W,sy=h/H
  for(const o of [...R.items,...R.fx]){o.x*=sx;o.y*=sy;o.r*=Math.min(w,h)/S}
  W=w;H=h;S=Math.min(w,h);mid=H*.54;area=Math.min(W,S*1.52)
  if(puzzle&&!practice)layout()
 }
 function add(x,y,r,icon=g.icon,extra={}){
  R.items.push({x,y,r,icon,...extra})
 }
 function spawn(){
  R.items=[];hold=0;lastFocus=null
  if(practice){
   const left=R.hits%2===0
   add(W*(dual?left?.25:.75:.5),mid,S*(dual?.143:.165),id==='wand'?'🦇':g.icon,{hand:left?'left':'right',dir:R.hits===0?1:-1,card:id==='pairs',lamp:id==='lights',on:false})
   return
  }
  if(puzzle){setup();return}
  const tier=R.finale?3:R.stage-1
  duration=tune.wave*(intense?[1,.93,.84,.79][tier]:1-.28*clamp(R.time/26000))
  if(dual){
   const interval=[2000,1000,1000,500][tier]
   duration=interval
   for(let i=0;i<4;i++){
    const beat=wave+i,left=beat%2===0
    add(0,0,S*tune.r,g.icon,{hand:left?'left':'right',dir:beat%4<2?1:-1,beat:i,base:0})
   }
  }else if(id==='bubble'){
   const total=R.time<10000?2:R.time<20000?3:4
   for(let i=0;i<total;i++)add(0,0,S*tune.r,'🫧',{base:(i-(total-1)/2)*(.72/(total-1)),index:i,phase:random()*6})
  }else if(id==='bunny')add(0,0,S*tune.r,g.icon,{base:(random()-.5)*.62,phase:random()*6})
  else{
   const count=({fruit:[3,4,5,6],keeper:[2,3,4,5],wand:[2,3,4,6],dead:[3,4,5,6],ghost:[2,3,3,4]})[id][tier]
   if(id==='keeper'||id==='ghost')duration+=tier*410
   for(let i=0;i<count;i++){
    const cols=Math.min(count,3),row=Math.floor(i/cols)
    const slot=(i+wave)%cols,base=row&&count===4?0:row&&count===5?(i-3.5)*.42:(slot-(cols-1)/2)*.305
    const icon=id==='fruit'?['🍉','🍋','🍓'][(wave+i+row)%3]:id==='wand'?'🦇':g.icon
    const nearPhase=row?R.items.find(a=>a.slot===slot)?.phase:undefined
    add(0,0,S*tune.r,icon,{base,row,slot,nearPhase,phase:random()*6,index:id==='wand'?0:i,order:i,count})
    if(id==='wand'&&!i){
     add(0,0,S*.078,'🏮',{index:1,base:-.29,phase:0})
     add(0,0,S*.078,'🧰',{index:2,base:.29,phase:2})
    }
   }
  }
  position(R.time)
 }
 function position(t){
  if(practice||puzzle)return
  const u=clamp((t-start)/duration)
  for(const o of R.items){
   const r=S*tune.r
   o.x=W/2+area*o.base
   const z=o.row?0:.5+.5*Math.cos(o.phase+u*1.8)
   if(id==='fruit'){
    const launch=o.refill?clamp((t-o.refill)/(start+duration+180-o.refill)):u
    const v=o.refill?launch:clamp(u*.88+.06+.056*Math.sin(o.phase))
    o.y=H*(.945-4*v*(1-v)*(.39+.093*o.row+.058*Math.sin(o.phase))-.122*o.row)
    if(o.refill)o.y=H*(1.11-4*v*(1-v)*(.54+.19*o.row+.04*Math.sin(o.phase)))
    if(!o.refill&&o.row&&o.nearPhase!==undefined){
     const q=clamp(u*.88+.06+.056*Math.sin(o.nearPhase))
     o.y=Math.min(o.y,H*(.945-4*q*(1-q)*(.39+.058*Math.sin(o.nearPhase)))-S*.197)
    }
    o.x+=S*(.14*(v-.5)*Math.sin(o.phase)+.036*(o.row?1:-1))
    o.spin=(v-.5)*3.2*Math.cos(o.phase)
    o.r=r*(.95+.26*z)
   }
   if(id==='keeper'){
    const eta=(o.order+1)/(o.count+.1)
    const v=clamp(1+(u-eta)*1.45)
    o.past=u>eta+.13
    o.x+=Math.sin(v*Math.PI)*S*.065*Math.cos(o.phase)
    o.y=H*(.31+.44*v-.06*o.row)
    o.r=r*(.39+.55*v);o.progress=v
   }
   if(id==='wand'){
    o.y=o.index?H*.81-(o.float?S*.19:0):H*(.56-.21*o.row)+Math.sin(o.phase+u*5)*S*.072
    if(!o.index){o.x+=S*.056*Math.sin(u*6+o.phase);o.r=r*(.78+.29*z)}
    else o.y+=S*.019*Math.sin(o.phase+u*5)
   }
   if(dual){
    const v=(t-start)/duration-o.beat
    o.x=W*(o.hand==='left'?.25:.75)
    o.y=H*(.64-.122*(1-Math.min(v,1)));o.r=r*(.51+.52*clamp((v+2)/3))
    o.progress=clamp(v);o.on=!o.beat&&t>=start+duration-Math.min(420,duration*.74)
   }
   if(id==='bubble'){
    o.y=H*(.83-.52*u)+Math.sin(o.phase)*S*.056
    o.x+=S*.026*Math.sin(o.phase+u*6)
   }
   if(id==='bunny'){
    o.y=mid+S*(.045+.028*Math.floor(R.time/10000))*Math.sin(6*u)
    o.x+=S*.064*Math.cos(6*u)
   }
   if(g.horror){
    const approach=clamp(.13+.73*u+.15*z-.14*o.row)
    o.r=r*(.45+.63*approach)
    o.y=H*(.4+.27*approach-.112*o.row)+S*.062*Math.sin(o.phase+u*5)
    o.x+=S*.066*Math.sin(u*6+o.phase)
    o.progress=approach
    o.actorSize=o.r*(o.row?1.36:1.78)*Math.min(1.43,Math.max(1,H/W))
    if(id==='dead'){
     o.y=H*(.455+.22*approach-.078*o.row)+S*.027*Math.sin(o.phase+u*7)
     if(o.count===6){
      o.x=W/2+area*((o.slot-1)*.297+(o.row?-.077:.077))+S*.023*Math.sin(u*6+o.phase)
     }else if(o.row)o.x+=(o.slot===2?-1:1)*.078*area
    }
   }
  }
 }
 function reward(o,value=100,kind='hit'){
  R.hits++;R.combo=++combo;R.feedback=true;R.score+=value
  R.best=Math.max(R.best,combo)
  if([10,25,50].includes(combo))R.pulse=R.time
  R.fx.push({...o,life:560,kind,combo,value,frame:R.time})
  if(intense&&!practice)R.freeze=76
  if(!dual&&!practice&&!puzzle&&combo%4===0)R.slow=210
  if(practice){
   leave=true;lock=R.time+530
   if(R.hits===3)R.completeAt=R.time+430
   else spawn()
  }else{
   R.items=R.items.filter(v=>v!==o)
   if(id==='fruit'&&R.finale&&R.time<limit-850&&R.time-start<duration*.63&&!o.refill){
    const delay=wave%2?80+o.slot*65:180
    R.items.push({...o,y:H+o.r,icon:['🍉','🍋','🍓'][(wave+o.index+2)%3],refill:R.time+delay,phase:random()*6})
   }
   // Let the impact finish, then refill a cleared field without speeding up live targets.
   if(intense&&!dual&&!R.items.some(a=>id!=='wand'||!a.index)){
    const rest=({wand:800,keeper:420,ghost:360})[id]??160
    duration=Math.min(duration,R.time-start+rest)
   }
   if(!intense&&!R.items.length)duration=Math.min(duration,Math.max(1350,R.time-start+280))
  }
 }
 function action(e){
  if((R.scare>0&&!R.reduced)||R.done||lock>R.time||R.completeAt||R.advance)return
  const t=R.time-Math.min(e.lag||0,CONFIG.timing.confirmGraceMs)
  if(!practice&&(t<start-60||!puzzle&&t>limit))return
  position(t)
  if(puzzle&&!practice)return flip(e)
  if(id==='wand'){
   if(e.type!=='path')return
   const spell=glyph(e.trace,S)
   if(!spell)return
   e.trace.length=0
   let hit=false
   for(const o of [...R.items]){
    if(spell.ice?dist(spell,o)>spell.r+o.r*1.9:segment(spell.a,spell.b,o)>o.r*1.6)continue
    hit=true
    if(!practice&&o.index){
     if(spell.ice?o.float:o.lit)continue
     o.triggered=R.time
     if(spell.ice)o.float=true
     else o.lit=true
     R.score+=50;R.feedback=true;R.fx.push({...o,life:560,kind:spell.ice?'float':'light'})
    }else reward(o,150,spell.ice?'ice':'bolt')
   }
   if(!hit)return '對著飛怪畫'
   return
  }
  if(g.mode==='fire'&&e.type!=='fire'||['slash','dual'].includes(g.mode)&&e.type!=='slash')return
  if(!['fire','slash','dual'].includes(g.mode))return
  let hit=false
  for(const o of [...R.items]){
   if(o.refill&&(t<o.refill||o.y>H))continue
   if(id==='dead'&&o.actorSize){
    if(Math.hypot((e.x-o.x)/(o.actorSize*.56),(e.y-o.y)/(o.actorSize*.91))>1)continue
   }else if((e.start?segment(e.start,e,o):dist(e,o))>o.r*1.22)continue
   if(dual){
    if(o.beat)continue
    if(e.hand!==o.hand)return '換另一隻手'
    if((e.y-e.start.y)*o.dir<Math.abs(e.x-e.start.x)*.62||e.y===e.start.y)return o.dir>0?'往下揮':'往上揮'
    if(!practice&&!o.on)return '等光圈亮起'
   }
   reward(o);hit=true
   if(g.mode==='fire')break
  }
  if(!hit)return e.start?'劃過目標中心':'對準再捏合'
 }
 function step(dt,p){
  R.fx=R.fx.filter(f=>(f.life-=dt*(R.slow>0?.57:1))>0)
  R.scare=R.reduced?0:Math.max(0,R.scare-dt)
  if(R.done)return
  R.time+=dt
  R.stage=Math.min(3,1+Math.floor(R.time/24000));R.finale=intense&&R.time>=62000
  R.freeze=Math.max(0,R.freeze-dt)
  R.slow=Math.max(0,R.slow-dt)
  if(!practice&&g.horror&&R.time>=shocks[nextScare]){
   nextScare++;if(!R.reduced){R.scare=690;R.shocks++}
  }
  if(R.completeAt&&R.time>=R.completeAt)R.done=true
  if(R.done||R.completeAt)return
  if(!practice&&!puzzle&&R.time>=limit+CONFIG.timing.confirmGraceMs){
   R.missed+=R.items.filter(o=>!(dual&&o.beat)&&!(id==='wand'&&o.index)).length
   R.done=true;return
  }
  if(puzzle&&!practice){
   puzzleTick()
   const focus=deck.findIndex(o=>p&&Math.max(Math.abs(o.x-p.x),Math.abs(o.y-p.y))<=o.r)
   for(const [j,o] of deck.entries()){
    o.focus=j===focus
    o.nextTo=!!(o.lamp&&focus>=0&&Math.abs(j%3-focus%3)+Math.abs((j/3|0)-(focus/3|0))===1)
   }
   return
  }
  if(!R.freeze)position(R.time)
  if(id==='keeper'&&!practice&&R.items.some(o=>o.past)){
   R.missed+=R.items.filter(o=>o.past).length;R.items=R.items.filter(o=>!o.past);R.combo=combo=0
  }
  if((!R.scare||R.reduced)&&['touch','catch','feed','hold'].includes(g.mode)&&R.time>=lock){
   const o=R.items.find(o=>p&&(id==='ghost'&&o.actorSize?Math.hypot((p.x-o.x)/(.56*o.actorSize),(p.y-o.y)/(.94*o.actorSize))<=1:dist(o,p)<o.r*1.2)&&(id!=='keeper'||practice||o.progress>=.69))
   if(R.waitForEntry){leave=!!o;R.waitForEntry=false}
   if(!o)leave=false
   R.needsExit=leave&&practice
   if(leave&&practice)return
   if(o!==lastFocus){hold=0;lastFocus=o}
   if(o){
    hold+=dt
    o.fill=clamp(hold/(tune.dwell||1))
    if(o.fill>=1&&(practice||id!=='keeper'||o.progress>=.69))reward(o)
   }
   for(const a of R.items)if(a!==o)a.fill=0
  }
  if(!practice&&start+duration<limit&&(dual||R.time<limit-800)&&R.time>=start+duration+(dual&&duration===500?155:CONFIG.timing.confirmGraceMs)){
   const missed=R.items.filter(o=>!(dual&&o.beat)&&!(id==='wand'&&o.index)).length
   if(missed){
    R.missed+=missed
    combo=0;R.combo=0
    if(g.horror&&!R.reduced&&!missScare&&R.time<9000){R.scare=690;missScare=true;R.shocks++}
   }
   wave++;start=dual?start+duration:R.time;spawn()
  }
  R.hud=R.score+' 分　'+(intense?'':'第 '+Math.min(3,1+Math.floor(R.time/10000))+' 關　')+Math.max(0,Math.ceil((limit-R.time)/1000))+' 秒'
 }
 function layout(){
  const cols=id==='lights'?3:W>=H?Math.min(4,deck.length/2):deck.length>6?2:Math.min(3,deck.length/2)
  const rows=Math.ceil(deck.length/cols)
  const k=Math.min(W*.89/cols,(H-Math.max(144,H*.26))*.9/rows,Math.max(154,S*.29))
  for(const [i,o] of deck.entries()){
   o.x=W/2+(i%cols-(cols-1)/2)*k
   o.y=(H+Math.max(116,H*.19))/2+(Math.floor(i/cols)-(rows-1)/2)*k
   o.r=k*.43
  }
 }
 function toggle(i){
  for(const [j,o] of deck.entries())if(Math.abs(j%3-i%3)+Math.abs(Math.floor(j/3)-Math.floor(i/3))<=1){o.on=!o.on;o.switched=R.time}
 }
 function setup(){
  first=null;hide=0
  const n=tune.levels[level]
  if(id==='pairs'){
   deck=Array.from({length:n},(_,i)=>({icon:['🍒','🍇','🍐','🍊'][i% (n/2)],card:true}))
   for(let i=n-1;i>0;i--){
    const j=Math.floor(random()*(i+1))
    ;[deck[i],deck[j]]=[deck[j],deck[i]]
   }
  }else{
   deck=Array.from({length:9},()=>({lamp:true,on:true}))
   for(const i of n)toggle(i)
  }
  layout();R.items=deck;R.lastPlay=R.time;R.suggestion=null
 }
 function flip(e){
  if(e.type!=='fire'||hide)return
  const o=deck.find(a=>Math.max(Math.abs(a.x-e.x),Math.abs(a.y-e.y))<=a.r)
  if(!o||o.clear||o.open)return
  R.feedback=true;R.moves++;R.lastPlay=R.time;R.suggestion=null
  const before=deck.filter(v=>v.on).length
  if(o.card){
   o.open=true;o.opened=R.time
   if(!first){first=o;return}
   if(first.icon!==o.icon){R.missed++;R.combo=0;hide=R.time+tune.reveal;return}
   first.clear=o.clear=true;first.matched=o.matched=R.time;first=null;R.score+=200
  }else{
   toggle(deck.indexOf(o))
  }
  if(o.lamp&&deck.filter(v=>v.on).length<before){R.missed++;R.combo=0}
  else{R.hits++;R.best=Math.max(R.best,++R.combo)}
  if(deck.every(a=>a.clear||a.on)){
   R.score+=500;level++;lock=R.time+650
   if(level===3)R.completeAt=lock
   else R.advance=lock
  }
 }
 function puzzleTick(){
  if(R.advance&&R.time>=R.advance){R.advance=0;setup()}
  if(hide&&R.time>=hide){
   for(const o of deck)if(!o.clear&&o.open){o.open=false;o.closed=R.time}
   first=null;hide=0
  }
  if(id==='lights'&&!R.advance&&R.time-R.lastPlay>=12000)R.suggestion??=nextLamp(deck)
  const goal=id==='pairs'?(hide?'記住這兩張':'找兩張一樣的'):R.suggestion?'試試金色這格':'點一格，十字一起變'
  R.hud=R.advance?'✓ 過關':(level+1)+'/3　'+goal+'　'+R.moves+(id==='pairs'?' 翻':' 步')
 }
 spawn();R.hud='0 分'
 return R
}
