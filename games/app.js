import {settings,displayPoint} from './motion.js'
import {extendCut} from './stroke.js'
import {prepare,textMode,soundFor} from './media.js'
import {instruction,advice} from './input-ui.js'
import {catalog} from './catalog.js'
import {create} from './round.js'
import {loadArt,selectArt,sprite,actors,scoreBar,stage,effects,background,cover,item,label,ring,demo,outline} from './draw.js'
import {GestureEngine} from '../engine/gestures.js'
import {startCamera} from '../engine/camera.js'
import {palm} from '../engine/geometry.js'
import {CONFIG} from '../engine/config.js'
const $=s=>document.querySelector(s), canvas=$('#scene'), c=canvas.getContext('2d'), panel=$('#panel')
const query=new URLSearchParams(location.search), replay=null
let preferred='hand'
try{if(localStorage.getItem('play-input')==='pointer')preferred='pointer'}catch{}
function remember(mode){
 preferred=mode
 try{localStorage.setItem('play-input',mode)}catch{}
}
let W,H,S,phase,elapsed=0,g,round,engine,stop,live=false,mirror,hands=[],cursor=null,previous,trace=[],lastSeen=0
let ready=0,missing=false,manual=false,range='',voice=true,soft=matchMedia('(prefers-reduced-motion: reduce)').matches
let hint='',hintTime=0,hover,hoverTime=0,flash=0,icon='',paused=false,streamFrames,ri=0,rt=0
const blades=new Map()
let menuOrigin,menuMoved=false,rearm=false,palms=false,pauseProgress=0,unassigned=false,idle=0,slashEnd,primary,lastMove=0
let audio,fx,muted=false,suspended=false,initializing=false
const motions=new Map()
const prefs=settings(speed=>engine?.setSlashSpeed(speed),()=>{
 motions.clear();trace=[];cursor=null;blades.clear();slashEnd=null;hoverTime=0
 syncPause()
})
function gameEngine(layout,allowPause=true){
 const filter=!allowPause||['pairs','lights'].includes(g?.slug)?CONFIG.filter:CONFIG.gameFilter
 return new GestureEngine({layout,allowPause,filter,slash:{speed:prefs.speed,...(layout==='dual'?{reverseWindowMs:150}:{})}})
}
function predicted(p,side){
 return live&&phase!=='lobby'&&['practice','play'].includes(phase)&&!['pairs','lights'].includes(g?.slug)
  ?displayPoint(p,motions.get(side),performance.now(),W,H,engine.layout==='dual'):p
}
const volume=document.createElement('button')
volume.id='volume';volume.textContent='🔊';volume.setAttribute('aria-label','音效靜音')
$('header').append(volume)
volume.onclick=()=>{
 muted=!muted;if(muted)window.speechSynthesis?.cancel();fx?.mute(muted);volume.textContent=muted?'🔇':'🔊';volume.setAttribute('aria-pressed',String(muted))
}
function startBank(){
 fx?.dispose();fx=null
 if(!audio||!g.createAudio)return
 const bank=fx=g.createAudio({context:audio,reduced:soft,muted})
 initializing=true
 bank.unlock().then(()=>{
  if(fx===bank){initializing=false;document.body.dataset.sound='ready'}
 }).catch(()=>{if(fx===bank){initializing=false;fx=null;document.body.dataset.sound='error'}})
}
function syncPause(){
 const freeze=paused||document.hidden||prefs.open
 if(freeze===suspended)return
 suspended=freeze
 if(freeze)fx?.pause()
 else if(phase==='play')fx?.resume(round.time)
 else if(phase==='count')fx?.countdown(elapsed)
}
document.addEventListener('visibilitychange',syncPause)
function updateCards(){document.querySelectorAll(".card span").forEach((span,i)=>span.textContent=instruction(catalog[i],live||phase==='start'))}
function ding(freq=660,duration=.12){
 if(!audio||muted||fx)return
 const a=audio.createOscillator(),v=audio.createGain()
 a.frequency.value=freq;v.gain.value=.065;v.gain.exponentialRampToValueAtTime(.001,audio.currentTime+duration)
 a.connect(v).connect(audio.destination);a.start();a.stop(audio.currentTime+duration)
}
function unlock(){
 if(!window.AudioContext)return
 audio??=new AudioContext();audio.resume()
 if(phase==='title'&&!fx)startBank()
}
document.addEventListener('pointerdown',unlock)
document.addEventListener('keydown',unlock)
function size(){
 W=innerWidth;H=innerHeight;S=Math.min(W,H)
 const ratio=Math.min(2,devicePixelRatio)
 canvas.width=W*ratio;canvas.height=H*ratio;c.setTransform(ratio,0,0,ratio,0,0)
 if(round)round.resize?.(W,H)
}
size();addEventListener('resize',size)
await prepare(catalog)
const symbols={slash:'👋',wand:'☝',fire:'🤏',touch:'☝',catch:'🧤',dual:'🙌',feed:'☝',hold:'☝'}
for(const game of catalog){
 const b=document.createElement('button');b.className='card'
 b.innerHTML='<canvas width="480" height="300"></canvas><b><i>'+symbols[game.mode]+'</i>'+game.name+'</b><span>'+instruction(game,true)+'</span>'
 cover(b.firstChild.getContext('2d'),game);b.onclick=()=>{g=game;enter('title')}
 $('#grid').append(b)
}
loadArt(id=>{
 const i=catalog.findIndex(g=>g.slug===id)
 if(i>=0)cover(document.querySelectorAll('.card canvas')[i].getContext('2d'),catalog[i])
 if(g?.slug===id&&$('.titleArt'))cover($('.titleArt').getContext('2d'),g)
}).catch(()=>{})
function say(s){
 if(voice&&!muted&&window.speechSynthesis){speechSynthesis.cancel();let u=new SpeechSynthesisUtterance(s);u.lang='zh-TW';speechSynthesis.speak(u)}
}
$('#speech').onclick=e=>{voice=!voice;e.target.textContent='語音'+(voice?'開':'關');if(!voice)window.speechSynthesis?.cancel()}
function reduced(){ $('#soft').classList.toggle('active',soft);$('#soft').textContent=soft?'已減弱':'減弱效果'}
reduced();$('#soft').onclick=()=>{soft=!soft;fx?.setReduced(soft);reduced()}
function chooseMode(error=''){
 prefs.reset();stop?.();mirror=null;stop=null;streamFrames=null;live=false;manual=missing=false
 $('#cam').textContent='開鏡頭'
 enter('lobby');phase=document.body.dataset.phase='start'
 $('#introText').textContent=error||'伸出食指，跟著示範玩'
 updateCards()
}
function fail(){chooseMode('鏡頭未開啟。請允許鏡頭或選下方玩法')}
function usePointer(){
 remember('pointer');enter('lobby');updateCards()
}
async function openCamera(){
 if(live){chooseMode();return}
 const entry=phase==='start'
 $('#hands').disabled=$('#pointer').disabled=$('#cam').disabled=true
 $('#hands').textContent='正在開啟鏡頭…';$('#cam').textContent='載入中'
 try{
  stop=await startCamera($('video'),(frame,image)=>{prefs.sample(frame);detect(frame,image)},fail)
  prefs.reset();live=true;remember('hand')
  if(entry)enter('lobby')
  else if(phase==='title')enter('title')
  else if(phase!=='lobby')enter('find')
  updateCards();$('#cam').textContent='關鏡頭'
  $('#status').textContent='伸食指選遊戲，停留 1.5 秒或捏合'
 }catch{fail()}finally{
  $('#hands').disabled=$('#pointer').disabled=$('#cam').disabled=false
  $('#hands').textContent='用手來玩（開鏡頭）'
 }
}
$('#hands').onclick=$('#cam').onclick=openCamera
$('#pointer').onclick=usePointer
addEventListener('pagehide',()=>stop?.())
$('#back').onclick=()=>enter('lobby')
function button(text,next){
 const b=document.createElement('button');b.textContent=text;b.onclick=()=>enter(next);panel.append(b)
}
function enter(next){
 phase=document.body.dataset.phase=next;elapsed=ready=hoverTime=hintTime=flash=0;panel.replaceChildren()
 motions.clear();menuOrigin=null;menuMoved=false;hover?.classList.remove('over');hover=null;idle=0;trace=[];slashEnd=null;blades.clear();previous=null;rearm=false;palms=false;pauseProgress=0;manual=missing=paused=false;window.speechSynthesis?.cancel()
 $('#brand').textContent=phase==='lobby'?'手勢遊樂場':g.name
 if(['lobby','title','find','count','result'].includes(next)){
  const layout=['find','count'].includes(next)&&g.mode==='dual'?'dual':'single'
  const menuPhase=['lobby','result','title'].includes(next)
  if(!engine||engine.layout!==layout||engine.paused||menuPhase||!engine.allowPause)engine=gameEngine(layout,!menuPhase)
  hands=[];cursor=null;primary=null
 }
 if(next==='lobby'){
  selectArt(null);fx?.dispose();fx=null;initializing=false;document.body.dataset.sound='idle'
  g=null;round=null;scrollTo(0,0);$('#status').textContent=live?'指向卡片停留 1.5 秒':'點選遊戲，或開鏡頭用手選';return
 }
 if(next==='practice'&&live)round.waitForEntry=true
 if(next==='count')fx?.countdown()
 if(next==='title'){
  selectArt(g.slug);startBank()
  panel.innerHTML='<h1>'+g.name+'</h1><p>'+instruction(g,live)+'</p>'+(g.horror?'<div class="warning">⚠ '+g.words.warning+' 有閃光。</div>':'')
  button('開始練習','find')
  const badge=document.createElement('canvas');badge.width=480;badge.height=300;badge.className='titleArt'
  cover(badge.getContext('2d'),g);panel.prepend(badge)
 }
 if(next==='demo'||next==='play'){
  round=create(g,W,H,next==='demo',Math.random()*4294967296)

  if(next==='demo')say(textMode(g,live).voice)
  else fx?.restart()
 }
 if(next==='result'){
  panel.innerHTML='<h1>'+round.score+' 分</h1><p>'+'★'.repeat(round.intense?(round.accuracy>=75?3:round.accuracy>=40?2:1):round.score>=1500?3:round.score>=400?2:1)+'</p>'
  const stats=document.createElement('div')
  stats.textContent='最高連擊 '+round.best+(round.moves?'　共 '+round.moves+(g.slug==='pairs'?' 翻':' 步'):'　命中率 '+round.accuracy+'%')
  fx?.result(panel.querySelector('p').textContent.length)
  const praise=document.createElement('div');praise.textContent=g.words.result
  panel.append(stats,praise)
  button('再玩一次','count');button('回大廳','lobby')
 }
}
// Keep the physical vertical stroke comparable to 16:9 on wide phones.
function trackingHeight(aspect){
 return Math.max(W*.5625,Math.min(H,W*aspect*1.18))
}
function detect(frame,image){
 if(prefs.open)return
 mirror=image;const vw=W,vh=trackingHeight(frame.camera.height/frame.camera.width),scale=H/vh
 const result=engine.update({...frame,viewport:{width:vw,height:vh}})
 const map=a=>a&&({x:a.x,y:a.y*scale})
 hands=Object.entries(result.hands).filter(([,h])=>h.tracked).map(([side,h])=>({...h,side,aim:map(h.aim)}))
 for(const side of motions.keys())if(!result.hands[side]?.tracked)motions.delete(side)
 unassigned=frame.landmarks.length>0&&!hands.length
 if(phase==='lobby'&&live){
  const s=unassigned?'↔ 把手移到左邊或右邊':!hands.length?'舉起手，伸直食指':!menuMoved?'移動食指選遊戲，停留 1.5 秒確認':'停留 1.5 秒選卡，移到上下緣捲動'
  if($('#status').textContent!==s)$('#status').textContent=s
 }
 range=''
 for(const h of hands){
  const length=palm(h.landmarks)
  if(length<CONFIG.distance.minPalm)range='↔ 靠近鏡頭'
  if(length>CONFIG.distance.maxPalm)range='→ ← 往後退'
 }
 palms=result.bothOpen;pauseProgress=result.pauseProgress
 if(rearm&&!palms){
  // Drop the second palm's tracking history before resuming single-hand play.
  rearm=false;manual=false;primary=null
  engine=gameEngine(engine.layout)
  return detect(frame,image)
 }
 if(manual&&!result.paused)rearm=true
 manual=result.paused||rearm;lastSeen=performance.now()
 if(palms||manual){motions.clear();cursor=null;trace=[];slashEnd=null;blades.clear();return}
 if(!hands.length){cursor=null;trace=[];slashEnd=null;blades.clear();primary=null;return}
 if(engine.layout==='dual'&&hands.length<2){motions.clear();blades.clear();trace=[];cursor=null;return}
 if(engine.layout==='single'){
  const aims=result.events.filter(e=>e.type==='aim'&&e.source==='index')
  if(!aims.some(e=>e.hand===primary))primary=aims[0]?.hand??primary
 }
 for(const event of result.events){
  const {type,hand}=event
  if(engine.layout==='single'&&primary&&hand!==primary)continue
  const lag=Math.max(0,performance.now()-(event.startedAt??event.triggerStartedAt??event.frameTime))
  if(type==='aim'&&event.source==='index')move(map(event.aim),hand,lag,frame.frameTime)
  if(type==='fire'&&event.aim)act('fire',map(event.aim),hand,lag)
  if(type==='slash'){
   const p=map(event.end),a=map(event.start)
   const hits=round?.hits
   act('slash',p,hand,lag,a)
   if(g?.mode==='dual'&&!round?.feedback&&['practice','play'].includes(phase))blades.set(hand,{p,a,hand,time:frame.frameTime})
   slashEnd=g?.mode==='slash'&&phase==='play'?{p,a,hand,time:frame.frameTime,hit:hits!==round?.hits}:null
  }
 }
 if(!result.events.some(e=>e.type==='aim'&&e.source==='index')&&!result.events.some(e=>e.type==='fire')){
  if(hands.every(h=>h.held||!h.aim||h.pose==='FIST'))cursor=null
  if(!cursor)tip('伸直食指')
 }
}
function tip(s){
 const correction=textMode(g,live)?.corrections
 const n={'對準再捏合':0,'換另一隻手':0,'往下揮':1,'往上揮':1,'再揮快一點':0,'劃過目標中心':1,'對著飛怪畫':0}[s]
 hint=n!==undefined&&correction?correction[n]:advice(s,live);hintTime=850
}
function move(p,hand,lag=0,frameTime=0){
 cursor={...p,hand}
 lastMove=performance.now()
 if(live){
  const prev=motions.get(hand),dt=frameTime-prev?.time
  const velocity=dt>0&&dt<=150?{dt,dx:p.x-prev.x,dy:p.y-prev.y}:{dt:1,dx:0,dy:0}
  motions.set(hand,{...p,...velocity,time:frameTime,at:lastMove})
 }
 if(blades.has(hand)){
  const cut=blades.get(hand),next=extendCut(cut,p,hand,frameTime)
  blades.delete(hand)
  if(next){
   const hits=round.hits
   act('slash',p,hand,lag,cut.p,true)
   if(round.hits===hits)blades.set(hand,next)
  }
 }
 if(slashEnd&&hand===slashEnd.hand){
  const b=slashEnd.p
  slashEnd=extendCut(slashEnd,p,hand,frameTime)
  if(slashEnd){
   const hits=round.hits
   act('slash',p,hand,lag,b,slashEnd.hit)
   slashEnd.hit ||= hits!==round.hits
  }
 }
 trace.push({...cursor,t:performance.now()})
 trace=trace.filter(a=>performance.now()-a.t<1250)
 if(g?.mode==='wand'&&(live||previous))act('path',p,hand,lag)
}
function act(type,p,hand,lag=0,start,continuing=false){
 if(paused)return
 if(type==='fire'&&['lobby','title','result'].includes(phase)){target(p)?.click();return}
 if(!['practice','play'].includes(phase))return
 if(type==='fire'&&g.mode!=='fire'||type==='slash'&&!['slash','dual'].includes(g.mode))return
 if(type!=='path'){flash=220;icon=type==='fire'?'◎':'⚡'}
 const msg=round.action({type,...p,hand,lag,start,trace})
 if(msg&&!continuing)tip(msg);else if(round.feedback)hintTime=0
}
function target(p){return document.elementsFromPoint(p.x,p.y).find(e=>e.matches('button:not(:disabled)'))}
canvas.addEventListener('pointercancel',()=>{previous=null;trace=[];cursor=null})
for(const type of ['pointerdown','pointermove','pointerup']){
 canvas.addEventListener(type,e=>{
  if(live)return
  const p={x:e.clientX,y:e.clientY},hand=p.x<W/2?'left':'right'
  if(type==='pointerdown'){previous=p;trace=[];if(e.isTrusted)canvas.setPointerCapture(e.pointerId);act('fire',p,hand)}
  move(p,hand)
  if(previous&&type!=='pointerdown'&&Math.hypot(previous.x-p.x,previous.y-p.y)>S*.094){
   act('slash',p,previous.x<W/2?'left':'right',0,previous);previous=p
  }
  if(type==='pointerup')previous=null
 })
}
function menu(dt){
 if(live&&cursor&&phase==='lobby'&&!menuMoved){
  menuOrigin??=cursor
  menuMoved=Math.hypot(cursor.x-menuOrigin.x,cursor.y-menuOrigin.y)>Math.max(18,S*.04)
  if(!menuMoved)return
 }
 if(live&&cursor&&phase==='lobby'&&document.documentElement.scrollHeight>H){
  const sign=cursor.y>H-Math.max(52,H*.08)?1:cursor.y<90?-1:0
  if(sign&&((sign===1&&scrollY+H<document.documentElement.scrollHeight-1)||(sign===-1&&scrollY>0))){
   hoverTime=0;scrollBy(0,sign*dt*.4);return
  }
 }
 const b=live&&cursor&&!missing?target(cursor):null
 if(b!==hover){hover?.classList.remove('over');hover=b;hoverTime=0}
 if(!b||b.closest('header')&&b.id!=='back')return
 b.classList.add('over');hoverTime+=dt
 b.style.setProperty('--dwell',Math.min(100,hoverTime/15)+'%')
 ring(c,cursor.x,cursor.y,30,'#ffe65a',6,hoverTime/1500)
 if(hoverTime>=1500){hoverTime=0;b.click()}
}
function pointer(){
 if(!cursor)return
 const {x,y}=predicted(cursor,cursor.hand)
 const tail=trace.filter(a=>performance.now()-a.t<(g?.mode==='wand'?900:150))
 for(const hand of ['left','right']){
  c.beginPath();for(const a of tail)if(a.hand===hand)c.lineTo(a.x,a.y)
  c.save()
  c.strokeStyle=hand==='left'?'#64ffef':'#ff92ce';c.lineWidth=8;c.lineCap='round'
  if(g?.mode==='slash'||g?.mode==='wand'){c.shadowBlur=12;c.shadowColor=c.strokeStyle;c.stroke();c.strokeStyle='white';c.lineWidth=3}
  c.stroke();c.restore()
 }
 ring(c,x,y,17,'#10172b',8);ring(c,x,y,17,'#fff');ring(c,x,y,3,'#ffcb52',6)
 if(phase==='play'&&['pairs','lights'].includes(g.slug)){
  const cell=round.items.find(a=>a.focus)
  if(cell&&!cell.clear)ring(c,cell.x,cell.y,cell.r*.94,round.suggestion?'#66faff':'#ffda62',5)
 }
 if(g?.slug==='dead'&&phase==='play'){
  const gap=flash>0?30:20
  c.save();c.strokeStyle='#ffdb90';c.translate(x,y)
  for(let j=0;j<4;j++){
   c.rotate(Math.PI/2);c.lineWidth=3;c.beginPath();c.moveTo(gap,0);c.lineTo(gap+10,0);c.stroke()
  }
  c.restore()
 }
 if(engine.layout==='dual'){
  for(const a of live?hands.map(h=>predicted(h.aim,h.side)).filter(Boolean):[cursor]){
   const col=a.x<W/2?'#67fffb':'#ff85cb'
   const ay=a.y
   c.save();c.shadowBlur=16;c.shadowColor=col;c.beginPath();c.moveTo(a.x,ay);c.lineTo(a.x+(a.x<W/2?1:-1)*S*.095,ay-S*.14);c.lineWidth=12;c.strokeStyle=col;c.stroke();c.lineWidth=4;c.strokeStyle='white';c.stroke();c.restore()
  }
 }
 if(flash>0)label(c,icon,x+24,y-35,36)
}
function banner(text,x,y,size,color){
 c.save()
 c.font='900 '+size+'px "Microsoft JhengHei",system-ui'
 const length=c.measureText(text).width
 const fit=Math.min(1,(W-40)/Math.max(1,length))
 const width=length*fit+30,height=size*fit+18
 c.fillStyle='#08132ade';c.beginPath();c.roundRect(x-width/2,y-height/2,width,height,14);c.fill()
 label(c,text,x,y,size*fit,color)
 c.restore()
}
function find(dt){
 const w=Math.min(W*.92,(H-140)*1.33),h=w*.75,y=Math.max(H*.53,Math.min(H-h/2,174+h*.28))
 if(mirror){
  c.save();if(mirror instanceof HTMLVideoElement){c.translate(W,0);c.scale(-1,1)}
  c.drawImage(mirror,(W-w)/2,y-h/2,w,h);c.restore()
 }
 const ok=!live||(!missing&&!range)
 ready=ok?ready+dt:0
 const dual=g.mode==='dual'
 for(const a of dual?[.28,.72]:[.65])outline(c,W*.5+(a-.5)*w,y,h*.56,ok)
 const message=manual?(rearm?'伸出食指繼續':palms&&pauseProgress>=1?'先放下雙手':'雙掌張開一秒繼續'):unassigned?'↔ 把手往旁邊移':paused?'手不見了':live?range||(ok?'✓ 找到了':dual?'雙手放進框框':'把手放進框框'):g.touch?'✓ 手指觸控':'✓ 滑鼠操作'
 const lines=W<390&&message.length>7?[message.slice(0,4),message.slice(4)]:[message]
 const width=Math.min(W-8,Math.max(...lines.map(s=>s.length))*40+44),height=lines.length*48+12
 const top=Math.max(6,y-h*.28-32-height)
 c.save();c.fillStyle='#071329ec';c.beginPath();c.roundRect((W-width)/2,top,width,height,16);c.fill()
 lines.forEach((line,i)=>label(c,line,W/2,top+30+i*48,40,ok?'#89ffbd':'white'))
 c.restore()
 if(ready>=650&&phase==='find'&&!manual&&!palms&&!initializing){fx?.found();ding();enter('demo')}
}
let last=0
function loop(now){
 const dt=Math.min(100,Math.max(0,now-last));last=now
 if(phase==='start'){requestAnimationFrame(loop);return}
 prefs.render(now)
 if(prefs.open){requestAnimationFrame(loop);return}
 if(streamFrames&&!(phase==='title'&&replay==='pinch'&&!query.has('check'))){
  rt+=dt
  while(ri<streamFrames.length&&streamFrames[ri].frameTime<=rt){
   let f=streamFrames[ri++];detect({...f,frameTime:now-rt+f.frameTime})
  }
 }
 c.clearRect(0,0,W,H)
 missing=live&&(hands.length<(engine.layout==='dual'?2:1)||performance.now()-lastSeen>650)
 paused=live&&['demo','practice','count','play'].includes(phase)&&(manual||missing)
 document.body.dataset.paused=String(paused);syncPause()
 if(!paused&&!document.hidden)elapsed+=dt
 hintTime-=dt;flash-=dt
 if(live&&performance.now()-lastMove>420){cursor=null;trace=[];blades.clear();slashEnd=null}
 if(phase!=='lobby')background(c,g,W,H)
 if(['title','result','lobby'].includes(phase)){
  menu(dt)
  if(live)pointer()
  if(live&&phase!=='lobby'&&unassigned)label(c,'↔ 把手往旁邊移',W/2,H*.9,24)
 }
 else if(phase==='find'||paused)find(dt)
 else if(phase==='count'){
  label(c,Math.max(1,3-Math.floor(elapsed/1000)),W/2,H*.54,S*.45)
  if(elapsed>=3000)enter('play')
 }else{
  const teach=phase!=='play',show=phase==='demo'
  round.reduced=soft
  if(!show&&!document.hidden)round.step(dt,cursor)
  idle+=dt
  if(round.feedback)idle=0
  c.save()
  if(!soft&&round.intense&&(round.freeze||round.scare>480))c.translate(8*Math.sin(now*.11),7*Math.cos(now*.15))
  const visual=cursor&&predicted(cursor,cursor.hand)
  stage(c,g,round,W,H,visual,soft)
  if(!teach&&round.missed>(round.lastMiss||0)){round.lastMiss=round.missed;fx?.miss()}
  if(round.scare&&!round.warned){if(!soft){fx?.scare();ding(94,.38)};round.warned=true}
  if(!round.scare)round.warned=false
  if(!teach&&g.mode==='dual'&&round.beat!==Math.floor(round.time/500)){
   round.beat=Math.floor(round.time/500);ding(round.beat%2?310:620,.065)
  }
  const secondBlade=show&&g.mode==='dual'&&elapsed>=1800
  if(!secondBlade&&!(show&&['pairs','lights'].includes(g.slug)))actors(c,g,round,W,H,visual,soft,teach)
  if(round.suggestion){
   const o=round.suggestion
   ring(c,o.x,o.y,o.r*(1.08+(soft?0:.05*Math.sin(now*.005))),'#ffd34f',6)
  }
  effects(c,g,round,S,soft)
  c.restore()
  if(cursor&&!show&&['catch','feed','wand'].includes(g.mode)&&!sprite(c,g,g.mode==='wand'?3:1,visual.x,visual.y+24,S*.08,round.time))label(c,{catch:'🧤',feed:'🥕',wand:'🪄'}[g.mode],visual.x,visual.y+24,S*.11)
  if(show){
   const target=secondBlade?{...round.items[0],hand:'right',dir:-1,x:W*.75}:round.items[0]
   if(secondBlade)item(c,g,target,elapsed)
   demo(c,g,target,elapsed)
   if(elapsed>=3600)enter('practice')
  }else{
   if(teach&&!round.completeAt){
    const o=round.items[0]
    for(let n=0;n<3;n++)ring(c,W/2+(H<480?-S*.31:(n-1)*32),H<480?H*.54+(n-1)*27:Math.max(139,H*.245),8,n<round.hits?'#93ffdc':'#ffffff88',n<round.hits?12:3)
    if(idle>3700&&idle%4600<1800){
     c.save();c.globalAlpha=.7;demo(c,g,o,idle%4600);c.restore()
    }
    if(round.needsExit)tip(round.hits?'先移開，再碰一次':'先移開，再對準目標')
    else if(idle>3000&&live&&cursor&&g.mode==='slash'&&trace.length>3&&Math.hypot(trace[0].x-cursor.x,trace[0].y-cursor.y)>S*.13)tip('再揮快一點')
   }
   pointer()
  }
  if(live&&!show)menu(dt)
  if(phase==='lobby'){c.clearRect(0,0,W,H);requestAnimationFrame(loop);return}
  if(!teach&&round.intense){if(!round.scare||soft)scoreBar(c,g,round,W,H)}
  else banner(teach?(show?'看一次　':'練習 '+round.hits+'/3　')+instruction(g,live):round.hud,W/2,H<480?76:Math.max(96,H*.16),Math.min(34,S*.052))
  if(round.feedback){
   if(teach)fx?.practice(round.hits)
   else{
    fx?.[soundFor(g,round)]?.()
    if(round.combo&&round.combo%5===0)fx?.combo()
   }
   hintTime=0;ding(640+round.hits%4*95);round.feedback=false}
  if(!teach&&g.slug==='wand'&&round.time<7000&&hintTime<=0)banner('━ 雷擊點燈　◯ 冰封浮箱',W/2,H*.85,Math.min(28,S*.052))
  if(hintTime>0||teach)banner(hintTime>0?hint:live?({fire:'拇指碰食指再放開',slash:'伸直食指，快速揮過',dual:'看顏色，跟箭頭揮',hold:'照到光圈填滿',wand:'食指畫橫線或圓圈'}[g.mode]||'伸出食指移到目標上'):({fire:'點一下目標',slash:'拖曳穿過水果',dual:'從同色側按住拖曳',wand:'按住拖出橫線或圈'}[g.mode]||'移到目標上'),W/2,H*.86,Math.min(30,S*.058),'#ffed9b')
  if(round.done){enter(teach?'count':'result');c.clearRect(0,0,W,H);background(c,g,W,H)}
 }
 if(live&&palms&&!rearm&&pauseProgress<1&&['practice','play','demo','count'].includes(phase)){
  banner(manual?'保持張開，繼續':'保持張開，暫停',W/2,H*.67,Math.min(30,S*.06))
  ring(c,W/2,H*.53,Math.min(46,S*.09),'#9fffea',8,pauseProgress)
 }
 requestAnimationFrame(loop)
}
enter('lobby')
if(!replay&&query.get('input')!=='mouse'&&preferred!=='pointer')chooseMode()
else updateCards()
$('#hands').disabled=$('#pointer').disabled=false
requestAnimationFrame(loop)
