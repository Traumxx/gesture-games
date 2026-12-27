import {scene,face,air,darkness} from './world.js'
const images=new Map()
let manifest={},selected,redrawCover
function preload(id,key,url){
 if(images.has(id+'/'+key))return
 const image=new Image()
 image.onload=()=>{
  if(key!=='cover'&&id!==selected)return
  if(key==='cover'){
   const small=document.createElement('canvas');small.width=640;small.height=360
   small.getContext('2d').drawImage(image,0,0,640,360)
   images.set(id+'/'+key,small);redrawCover(id)
  }else images.set(id+'/'+key,image)
 }
 image.src=url
}
export async function loadArt(redraw){
 redrawCover=redraw
 manifest=await (await fetch('./art-index.json')).json()
 for(const [id,paths] of Object.entries(manifest))if(paths.cover)preload(id,'cover',paths.cover)
 if(selected)selectArt(selected)
}
export function selectArt(id){
 selected=id
 for(const k of images.keys())if(!k.endsWith('/cover')&&!k.startsWith(id+'/'))images.delete(k)
 for(const [key,url] of Object.entries(manifest[id]||{}))if(key!=='cover')preload(id,key,url)
}
export function sprite(c,g,i,x,y,k,t){
 const img=images.get(g.slug+'/sprites/item'+i)
 if(!img)return false
 const w=img.width/6
 c.drawImage(img,Math.floor(t/115)%6*w,0,w,img.height,x-k,y-k,2*k,2*k)
 return true
}
function hand(c,x,y,k,pinch){
 c.save();c.translate(x,y);c.scale(k/100,k/100)
 c.fillStyle='#ffdbaf';c.strokeStyle='#362541';c.lineWidth=4;c.lineJoin='round'
 const path=new Path2D('M-9 10 Q0 -10 10 10 L10 39 Q18 28 27 40 Q39 33 46 46 Q61 41 62 60 L58 92 L49 110 L2 110 L-15 80 Z')
 c.fill(path);c.stroke(path)
 c.beginPath();c.moveTo(-7,84);c.quadraticCurveTo(-30,77,-40+pinch*28,40-pinch*30)
 c.lineCap='round';c.lineWidth=23;c.stroke();c.lineWidth=16;c.strokeStyle='#ffca94';c.stroke()
 ring(c,0,9,10,'#ff6241',5);c.restore()
}
export function label(c,s,x,y,size,color='white'){
 c.save();c.font='900 '+size+'px "Microsoft JhengHei",system-ui';c.textAlign='center';c.textBaseline='middle'
 c.fillStyle=color;c.shadowColor='#080f28';c.shadowBlur=8;c.fillText(s,x,y);c.restore()
}
export function ring(c,x,y,r,color,width=4,p=1){
 c.beginPath();c.arc(x,y,r,-Math.PI/2,Math.PI*(2*p-.5));c.strokeStyle=color;c.lineWidth=width;c.stroke()
}
export function background(c,g,w,h){
 const bg=images.get(g.slug+(w>=h?'/bg-landscape':'/bg-portrait'))
 if(bg){const a=Math.max(w/bg.width,h/bg.height);c.drawImage(bg,(w-bg.width*a)/2,(h-bg.height*a)/2,bg.width*a,bg.height*a);return}
 if(["fruit","keeper","wand","beat","dead","ghost"].includes(g.slug))return scene(c,g.slug,w,h)
 const grad=c.createRadialGradient(w*.5,h*.45,0,w*.5,h*.5,Math.max(w,h)*.68)
 grad.addColorStop(0,g.color+'88');grad.addColorStop(1,'#0a1025');c.fillStyle=grad;c.fillRect(0,0,w,h)
}
export function cover(c,g){
 const hero=images.get(g.slug+'/cover')
 if(hero){c.drawImage(hero,0,0,480,300);return}
 background(c,g,480,300)
 if(!g.horror)for(let i=0;i<24;i++){c.save();c.translate(240,150);c.rotate(i*.262);c.fillStyle=g.color+'60';c.fillRect(110+i%3*18,0,80,4);c.restore()}
 if(g.horror)face(c,g.slug==="ghost",240,145,108,0)
 else label(c,g.icon,240,141,174)
 const cue={keeper:'🧤',fruit:'⚡',wand:'🦇',dead:'◎',ghost:'🔦',bunny:'🥕',bubble:'☝️',beat:'⬇',pairs:'🍒',lights:'✦'}
 label(c,cue[g.slug],348,196,91,g.color)
}
// Rasterize each articulated fallback pose once before applying depth blur.
const poses=new Map()
function fallbackEnemy(c,g,o,t){
 const ghost=g.slug==='ghost',i=Math.floor((t+(o.phase||0)*125)/90)%10
 const key=g.slug+i
 if(!poses.has(key)){
  const pose=document.createElement('canvas')
  pose.width=376;pose.height=700
  face(pose.getContext('2d'),ghost,188,148,120,i*Math.PI*25)
  poses.set(key,pose)
 }
 const k=o.r/120
 c.drawImage(poses.get(key),o.x-188*k,o.y-148*k,376*k,700*k)
}
export function item(c,g,o,t){
 if(o.card||o.lamp){
  if(o.clear&&t-o.matched>=470){label(c,'✓',o.x,o.y,o.r*.8,'#92f5d4');return}
  const flip=o.card&&o.open&&t-o.opened<140
  if(o.card&&(!o.open||flip)){
   const frame=flip?230+Math.floor((t-o.opened)/47)*115:o.closed!==undefined?Math.min(230,t-o.closed):230
   if(sprite(c,g,4,o.x,o.y,o.r*1.27,frame)){
    if(o.focus)ring(c,o.x,o.y,o.r*.88,'#fff3b7',4)
    return
   }
  }
  c.beginPath();c.roundRect(o.x-o.r,o.y-o.r,o.r*2,o.r*2,12)
  c.fillStyle=o.lamp?(o.on?'#144873ef':'#161536df'):o.open?'#fff2dd':'#3569b5';c.fill()
  c.lineWidth=o.clear||o.focus?6:o.nextTo?4:3
  c.strokeStyle=o.clear?'#34efac':o.focus?'#ff9358':o.nextTo?'#fff8ba':o.on?'#46efff':'#89bafc';c.stroke()
  if(o.lamp&&t-o.switched<280)ring(c,o.x,o.y,o.r*(.55+.44*(t-o.switched)/280),'#fff4b8',5)
  if((o.open||o.lamp)&&sprite(c,g,o.lamp?+o.on:['🍒','🍇','🍐','🍊'].indexOf(o.icon),o.x,o.y,o.r,o.lamp?o.switched>0?Math.min(345,Math.max(0,t-o.switched)*1.65):345:t))return
  label(c,o.lamp?(o.on?'💡':'○'):o.open?o.icon:'?',o.x,o.y,o.r*1.33)
  return
 }
 if(g.mode==='dual'){
  const k=o.r,col=o.hand==='left'?'#67fffb':'#ff85cb'
  sprite(c,g,o.hand==='left'?0:1,o.x,o.y,k,o.on?260:(o.beat||0)*45+160)
  ring(c,o.x,o.y,k,col,o.on?16:5)
  label(c,o.dir===1?'⬇':'⬆',o.x,o.y,k*1.2,col)
  if(!o.beat)label(c,o.hand==='left'?'左邊':'右邊',o.x,o.y+k+23,22)
  return
 }
 if(o.progress&&!g.horror)ring(c,o.x,o.y,o.r*1.12,'#aaffef',6,o.progress)
 if(o.fill)ring(c,o.x,o.y,o.r*1.12,'#fef482',8,o.fill)
 if(o.lit||o.float)ring(c,o.x,o.y,o.r,o.lit?'gold':'cyan',8)
 if(g.slug==='dead'&&o.order===undefined){
  ring(c,o.x,o.y,o.r*1.04,'#ff796a',4)
  for(let i=0;i<4;i++){c.save();c.translate(o.x,o.y);c.rotate(i*Math.PI/2);c.fillStyle='white';c.fillRect(o.r*.81,-2,o.r*.35,4);c.restore()}
 }
 const idx=g.slug==='fruit'?['🍉','🍋','🍓'].indexOf(o.icon):g.slug==='wand'?o.index||0:0
 let frame=t,k=o.r
 if(g.horror&&o.order!==undefined){
  frame+=Math.round(o.phase*171)
  k=o.actorSize
  if(g.slug==='ghost')frame=o.fill?230+o.fill*220:Math.floor((t+o.phase*700)/410)%2*115
  if(g.slug==='dead'){
   const foot=o.y+k*.84
   c.save();c.translate(o.x,foot);c.scale(1,.16)
   const shadow=c.createRadialGradient(0,0,0,0,0,k*.7)
   shadow.addColorStop(0,'#000000e8');shadow.addColorStop(1,'#00000000')
   c.fillStyle=shadow;c.fillRect(-k,-k,k*2,k*2);c.restore()
  }
 }
 if(g.slug==='bunny'){
  frame=0
  if(!o.fill){
   const y=o.y-1.27*k+Math.sin(t*.006)*5
   c.save();c.fillStyle='#15294ebd';c.beginPath();c.roundRect(o.x-k*.47,y-k*.33,k*.94,k*.71,k*.22);c.fill()
   if(!sprite(c,g,1,o.x,y,k*.35,0))label(c,'🥕',o.x,y,k*.54)
   c.restore()
  }
 }
 if(g.slug==='bubble'){
  k*=1.19
  const film=c.createRadialGradient(o.x,o.y,0,o.x,o.y,k*.72)
  film.addColorStop(0,'#c8ffff22');film.addColorStop(.8,'#6ac9ff55');film.addColorStop(1,'#4a3bbe80')
  c.fillStyle=film;c.beginPath();c.arc(o.x,o.y,k*.72,0,Math.PI*2);c.fill()
  ring(c,o.x,o.y,k*.735,'#ffffffcf',Math.max(2,k*.033))
  c.save();c.fillStyle='white';c.beginPath();c.ellipse(o.x-k*.36,o.y-k*.44,k*.16,k*.055,-.7,0,7);c.fill();c.restore()
 }
 if(g.slug==='wand'&&o.index){
  frame=o.triggered===undefined?0:Math.min(670,t-o.triggered)
  if(o.lit){
   const light=c.createRadialGradient(o.x,o.y,0,o.x,o.y,k*2.7)
   light.addColorStop(0,'#ffd763eb');light.addColorStop(1,'#ff842000');c.fillStyle=light
   c.fillRect(o.x-k*3,o.y-k*3,k*6,k*6)
  }
 }
 if(!sprite(c,g,idx,o.x,o.y,k,frame)){
  if(g.horror)fallbackEnemy(c,g,o,t)
  else if(g.slug==='bubble'){
   const b=c.createRadialGradient(o.x,o.y,0,o.x,o.y,o.r)
   b.addColorStop(0,'#83e6ff33');b.addColorStop(.82,'#92faff80');b.addColorStop(1,'#ffbaf9')
   c.beginPath();c.arc(o.x,o.y,o.r,0,7);c.fillStyle=b;c.fill()
   ring(c,o.x-o.r*.38,o.y-o.r*.45,o.r*.1,'white',o.r*.13)
  }else label(c,o.icon,o.x,o.y,o.r*1.56)
 }}
export function demo(c,g,o,t){
 const p=t%1800/1800,a=Math.min(1,Math.max(0,(p-.3)*5)),k=o.r
 const x=o.x+(['slash','wand'].includes(g.mode)?a*2.4-1.2:g.mode==='dual'?0:Math.min(0,p*3-1))*k
 const y=o.y+(g.mode==='dual'?o.dir*(a*2-1)*k:0)
 if(g.slug==='ghost'){
  const light={x:o.x+k*1.9*Math.min(0,p*3-1),y:o.y}
  darkness(c,light,c.canvas.clientWidth,c.canvas.clientHeight)
  if(p>.32)ring(c,o.x,o.y,k*1.05,'#a2fff9',9,Math.min(1,(p-.32)*3.8))
 }
 ring(c,o.x,o.y,k,g.color,6,p)
 if(g.slug==='pairs'){
  for(const d of [-1,1])item(c,g,{card:true,open:p>.45||d<0,x:o.x+d*k*.72,y:o.y,r:k*.62,icon:'🍒'},t)
 }else if(g.slug==='lights'){
  for(let i=0;i<9;i++)item(c,g,{lamp:true,on:p>.45||i%2===0&&i!==4,x:o.x+(i%3-1)*k*.72,y:o.y+((i/3|0)-1)*k*.72,r:k*.32},t)
 }
 if(g.mode==='fire'){
  const px=g.slug==='pairs'?o.x+k*.72:x
  hand(c,px,y,k*.89,a)
  if(a===1)ring(c,px,y,k*.24,'#fff')
 }else if(g.mode==='wand'&&t>=1800){
  const r=k*1.18,u=p*Math.PI*2
  ring(c,o.x,o.y,r,'#80edff',8,p)
  hand(c,o.x+r*Math.sin(u),o.y-r*Math.cos(u),k*.82,0)
 }else{
  if(['slash','wand','dual'].includes(g.mode)){
   c.beginPath();c.moveTo(g.mode==='dual'?x:o.x-k*1.2,g.mode==='dual'?o.y-o.dir*k:y);c.lineTo(x,y);c.strokeStyle='white';c.lineWidth=8;c.stroke()
  }
  if(['feed','catch'].includes(g.mode))label(c,g.mode==='feed'?'🥕':'🧤',x,y,k*.92)
  hand(c,x,y,k*.82,0)
 }
}
export function outline(c,x,y,s,ok){
 c.save();c.translate(x,y);c.scale(s/200,s/200);c.strokeStyle=ok?'#6bffab':'white';c.lineWidth=6
 if(!ok)c.setLineDash([10,7])
 c.stroke(new Path2D('M-39 90 Q-88 32 -90 3 Q-84 -18 -57 13 L-48 23 L-59 -61 Q-55 -84 -37 -65 L-25 -13 L-24 -87 Q-12 -107 0 -87 L4 -17 L12 -75 Q24 -94 35 -69 L31 -9 L49 -51 Q67 -64 72 -41 L62 30 Q53 75 41 90 Z'));c.restore()
}
export function effects(c,g,r,s,soft){
 for(const f of r.fx){
  const p=1-f.life/560,k=f.r
  c.save();c.translate(f.x,f.y);c.globalAlpha=1-p
  if(g.slug==='ghost'&&f.actorSize){
   c.save();c.filter='brightness(2.3)';c.shadowBlur=20;c.shadowColor='#80fcff'
   sprite(c,g,0,0,0,f.actorSize,Math.min(670,345+p*335))
   for(let j=0;j<24;j++){
    c.rotate(2.4);const x=k*(.25+p*(1+j%4))
    c.beginPath();c.moveTo(x,0);c.lineTo(x+k*.22,5);c.lineTo(x+k*.05,-7);c.fillStyle='#beffff';c.fill()
   }
   c.restore()
  }
  if(g.slug==='bubble')sprite(c,g,1,0,0,k*(1+p),560-f.life)
  if(g.slug==='bunny'){
   sprite(c,g,0,0,0,k,Math.min(675,Math.round(690*p)))
   label(c,'♥',0,-k*(1.05+.52*p),k*.58,'#ff598d')
   c.restore();continue
  }
  if(g.slug==='fruit'){
   if(!soft)for(let j=0;j<26;j++){
    const a=j*2.4,dist=k*(.32+p*(1.6+j%5*.48))
    c.save();c.translate(Math.cos(a)*dist,Math.sin(a)*dist+k*p*(1.8*p-.9));c.rotate(a)
    c.fillStyle=j%4===0?'#fff6ca':f.icon==='🍋'?'#ffd42e':f.icon==='🍉'?'#ff4645':'#ff2872'
    c.beginPath();c.ellipse(0,0,k*(.08+.016*(j%5)),k*.052,0,0,7);c.fill();c.restore()
   }
   for(const d of [-1,1]){
    c.save();c.translate(d*k*p*1.65,k*p*(2.3*p-1));c.rotate(d*p*.7);c.beginPath();c.rect(0,-k,d*k,2*k);c.clip()
    if(!sprite(c,g,['🍉','🍋','🍓'].indexOf(f.icon),0,0,k,f.frame||0))label(c,f.icon,0,0,k*1.56)
    c.restore()
   }
  }
  if(f.kind==='bolt'||f.kind==='light'){
   c.save();c.shadowBlur=22;c.shadowColor='gold';c.beginPath();c.moveTo(0,-s)
   for(let i=8;i>=0;i--)c.lineTo(i%2?k*.36:-k*.15,-i*s/10)
   c.lineWidth=9;c.strokeStyle='#fff6ba';c.stroke();c.restore()
  }
  if(f.kind==='ice'||f.kind==='float')for(let i=0;i<8;i++){
   c.rotate(Math.PI/4);c.beginPath();c.moveTo(-k*.3,-k*.7);c.lineTo(0,-k*(1.7+p));c.lineTo(k*.3,-k*.7)
   c.fillStyle='#9df8ffcc';c.fill()
  }
  const color=f.kind==='ice'?'#a0faff':g.color
  ring(c,0,0,k*(.5+p*1.9),color,7*(1-p))
  if(!soft)for(let i=0;i<32;i++){
   c.save();c.translate(0,k*p*p*1.75);c.rotate(i*2.4);c.fillStyle=i%2?color:'white';c.fillRect(k*p*(1+i%4),0,5+k*.25*(1-p),5);c.restore()
  }
  c.globalAlpha=Math.min(1,(1-p)*2)
  label(c,'+'+(f.value||50),0,-60*p,Math.max(24,Math.min(56,s*.065)),'#ffda72')

  c.restore()
 }
}
export function stage(c,g,r,w,h,p,soft){
 const s=Math.min(w,h),m=h*.64
 air(c,g,r,w,h,soft)
 if(g.mode==='dual'){
  const u=r.time%500/500
  for(const a of [.25,.75]){
   const col=a<.5?'#67fffb':'#ff85cb'
   c.fillStyle=col+'15';c.fillRect(a*w-s*.125,h*.22,s*.25,h*.67)
   ring(c,a*w,m,s*(.11+u*.06),col+'90',5)
  }
 }

 if(g.slug==='keeper'&&!images.has(g.slug+(w>=h?'/bg-landscape':'/bg-portrait'))){
  c.save();c.strokeStyle='#e1f7ff55';c.lineWidth=2
  for(let i=0;i<=16;i++){c.strokeRect(.06*w+i*.055*w,.45*h,0,.38*h);c.strokeRect(.06*w,.45*h+i*.02375*h,.88*w,0)}
  c.strokeStyle='white';c.lineWidth=6;c.strokeRect(.06*w,.45*h,.88*w,.38*h);c.restore()
 }
 if(g.slug==='wand'&&!images.has(g.slug+(w>=h?'/bg-landscape':'/bg-portrait'))){
  for(let i=0;i<3;i++){
   const x=(i+.5)*w/3
   c.beginPath();c.arc(x,m,w*.14,Math.PI,2*Math.PI);c.lineTo(x+w*.14,h);c.lineTo(x-w*.14,h)
   c.fillStyle='#17143188';c.fill();c.strokeStyle='#ffdb9155';c.stroke()
  }
 }
}

// Close-up sheets place the eyes above the midpoint. Keep both eyes inside the view as the face advances.
function rush(c,g,w,h,age){
 const u=Math.min(1,age/155),enter=1-(1-u)**2
 const close= Math.max(0,Math.min(1,(age-95)/240))
 const x=w*(.5+.012*Math.sin(age*.055))
 const y=h*(.46+.013*Math.sin(age*.072))
 const ghost=g.slug==='ghost'
 const img=images.get(g.slug+'/sprites/item1')
 if(img){
  const frame=Math.min(5,Math.floor(age/82))
  const size=img.width/6
  const anchor=ghost?[.47,.41,.36,.34,.32,.34][frame]:[.5,.49,.46,.43,.415,.39][frame]
  const k=.06*h+enter*Math.max(w*.53,h*.44)+close*Math.max(w*.078,h*.052)
  const top=y-2*k*anchor
  c.drawImage(img,frame*size,0,size,img.height,x-k,top,k*2,k*2)
  if(ghost){
   // Feather the borders of the photographic plate during the zoom.
   const mask=c.createLinearGradient(0,top,0,top+2*k)
   for(const [stop,color] of [[0,'#060409'],[.06,'#060409'],[.2,'#06040900'],[.8,'#06040900'],[.94,'#060409'],[1,'#060409']])mask.addColorStop(stop,color)
   c.fillStyle=mask;c.fillRect(x-k-1,top-1,k*2+2,k*2+2)
  }
 }else face(c,ghost,x,y,Math.max(w*.6,h*.57)*(.15+.85*enter),age,true)
 const v=c.createRadialGradient(x,y,0,x,y,Math.max(w,h)*.57)
 v.addColorStop(0,'#08051000');v.addColorStop(.57,'#1403092e');v.addColorStop(1,ghost?'#080619ee':'#390304d9')
 c.fillStyle=v;c.fillRect(-18,-18,w+36,h+36)
}
export function actors(c,g,r,w,h,p,soft,teach){
 const list=[...r.items].sort((a,b)=>(a.actorSize||a.r)-(b.actorSize||b.r))
 for(const o of list){
  c.save()
  if(!teach&&r.intense){
   if((o.row&&!o.fill)||o.beat>1){c.globalAlpha=.8;c.filter='blur(1px)'}
   c.shadowBlur=13;c.shadowOffsetY=8;c.shadowColor='#070821af'
   if(g.slug==='fruit'){
    const skin=['#ff5b52','#ffd143','#ff87a7'][o.index%3]
    c.beginPath();c.ellipse(o.x,o.y+o.r*.84,o.r*.74,o.r*.118,0,0,7);c.fillStyle='#0f061644';c.fill()
    for(let j=0;j<5;j++){
     c.fillStyle=skin+'66';c.beginPath();c.arc(o.x+Math.sin(o.phase+j*9)*o.r*.83,o.y+o.r*(.8+j*.17),o.r*(.09-j*.013),0,7);c.fill()
    }
   }
  }
  if(o.spin){c.translate(o.x,o.y);c.rotate(o.spin);c.translate(-o.x,-o.y)}
  if(g.slug==='ghost'&&teach){
   c.filter='brightness(1.85)';c.shadowBlur=18;c.shadowColor='#aafaff'
  }
  if(g.slug==='ghost'&&!teach){
   const k=o.actorSize,light=Math.max(0,1-Math.hypot(o.x-(p?.x??w/2),o.y-(p?.y??h*.53))/(Math.min(w,h)*.37))
   if(light||o.fill){
    const power=Math.max(light,o.fill||0)
    c.globalAlpha=1
    c.shadowBlur=12+power*25;c.shadowColor='#b7faff';c.shadowOffsetY=0
    c.filter='brightness('+(1.35+power*.85)+') contrast(1.14)'
    if(o.fill){
     for(let j=0;j<Math.ceil(22*o.fill);j++){
      const a=j*2.4+r.time*.001,b=k*(.24+.73*o.fill)*(1+j%3*.18)
      c.save();c.translate(o.x+b*Math.cos(a),o.y+b*Math.sin(a));c.rotate(a)
      c.beginPath();c.moveTo(0,-3);c.lineTo(5,3);c.lineTo(k*.14,-1);c.fillStyle='#afffff';c.fill();c.restore()
     }
    }
   }
  }
  item(c,g,o,r.time);c.restore()
 }
 if(g.slug==='ghost'&&!teach){
  darkness(c,p,w,h)
  for(const o of list)for(const d of [-1,1]){
   if(!o.fill&&Math.hypot(o.x-(p?.x??w/2),o.y-(p?.y??h*.53))>Math.min(w,h)*.23){
    c.globalAlpha=.18+.82*Math.pow(Math.max(0,Math.cos(r.time*.004+o.phase)),2)
    const x=o.x+d*o.actorSize*.032,y=o.y-o.actorSize*.72
    c.save();c.shadowColor='#d4d2ff';c.shadowBlur=10;c.fillStyle='#f1eeffed'
    c.beginPath();c.arc(x,y,Math.max(2.2,o.r*.033),0,7);c.fill();c.restore();c.globalAlpha=1
   }
  }
 }
 if(g.horror&&r.scare&&!soft){
  const u=690-r.scare
  c.save();c.fillStyle='#060409';c.fillRect(-15,-15,w+30,h+30)
  rush(c,g,w,h,u)
  if(u<75){c.fillStyle='#fffceecc';c.fillRect(-15,-15,w+30,h+30)}
  c.restore()
 }
}
export function scoreBar(c,g,r,w,h){
 const s=Math.min(w,h),k=Math.min(30,s*.047),y=h<480?76:Math.max(96,h*.142),width=Math.min(w*.93,810)
 const col=r.finale?'#ff9769':g.horror?'#ffb59e':g.color
 c.save();c.translate(w/2,y)
 c.beginPath();c.roundRect(-width/2,-k*1.02,width,k*2.1,k*.68);c.fillStyle='#080c1de6';c.fill()
 label(c,r.score+' 分',-width*.36,0,k)
 label(c,r.finale?'最後衝刺':r.stage+' / 3 波',-width*.08,0,k,col)
 label(c,Math.max(0,Math.ceil((r.limit-r.time)/1000))+' 秒',width*.395,0,k)
 for(let n=0;n<3;n++){
  const a=width/3-6,x=-width/2+n*width/3+3
  c.fillStyle='#ffffff30';c.fillRect(x,k*.91,a,5)
  c.fillStyle=col;c.fillRect(x,k*.91,a*Math.max(0,Math.min(1,r.time/24000-n)),5)
 }
 if(r.combo>1){
  const pulse=Math.sin(Math.PI*Math.min(1,(r.time-(r.pulse??-500))/360))
  const scale=r.combo>=100?1:1.08+.38*pulse
  label(c,'×'+r.combo,width*.177,0,k*scale,'#ffdb76')
 }
 c.restore()
}
