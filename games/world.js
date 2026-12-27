// Static scenery is rendered once at the current viewport. Dynamic light is composited over live actors.
let cache,cacheKey
function line(c,x,y,X,Y,color,width){
 c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.lineWidth=width;c.strokeStyle=color;c.stroke()
}
function glow(c,x,y,r,color){
 const b=c.createRadialGradient(x,y,0,x,y,r);b.addColorStop(0,color);b.addColorStop(1,'transparent')
 c.fillStyle=b;c.fillRect(x-r,y-r,2*r,2*r)
}
function polygon(c,color,...points){
 c.beginPath();for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
 c.closePath();c.fillStyle=color;c.fill()
}
function noise(c,w,h){
 const a=document.createElement('canvas');a.width=256;a.height=256
 const k=a.getContext('2d'),pixels=k.createImageData(256,256)
 for(let j=0;j<pixels.data.length;j+=4){
  const n=Math.random()*255
  pixels.data.set([n,n,n,24],j)
 }
 k.putImageData(pixels,0,0);c.fillStyle=c.createPattern(a,'repeat');c.fillRect(0,0,w,h)
}
function tunnel(c,w,h,ghost){
 const x=w/2,y=h*.46
 c.fillStyle=ghost?'#10111a':'#151b1d';c.fillRect(0,0,w,h)
 for(const d of [-1,1]){
  const edge=x+d*w*.5
  polygon(c,ghost?'#3c3944':'#475357',edge,0,x,y,edge,h)
  for(let i=0;i<=12;i++)line(c,x,y,edge,i*h/12,'#04080b77',2)
  for(let i=10;i>=0;i--){
   const q=.54*Math.pow(.78,i),a=x+w*q*d,b=x+w*q*.79*d
   const top=y-h*q*.88,bottom=y+h*q*.98
   line(c,a,top,a,bottom,'#222832',4)
   if(i%2===1){
    polygon(c,'#080a0f',a,top+h*q*.21,b,y-h*q*.52,b,y+h*q*.75,a,bottom)
    line(c,a,top+.21*h*q,a,bottom,'#7e8381',5*q)
    line(c,b,y-h*q*.52,b,y+h*q*.75,'#16171c',10*q)
    const color=ghost?'#a2a7cc':'#ff5b3b'
    glow(c,a,y-.73*h*q,h*q*.42,color+'90')
    line(c,a,y-.73*h*q,b,y-.57*h*q,color,8*q)
   }
   line(c,x-w*q,y+h*q,x+w*q,y+h*q,'#7b8e9030',2)
  }
  for(const f of [.05,.13,.26,.39,.48]){
   line(c,x,y,x+d*w*f,0,'#010407',h*.022)
   line(c,x,y,x+d*w*f,0,'#53616a',h*.004)
   line(c,x,y,x+d*w*f,h,'#05070877',3)
  }
  line(c,x,y,edge,h*.69,'#120f0c',h*.027)
  line(c,x,y,edge,h*.68,ghost?'#766880':'#9b502e',h*.008)
  for(let i=0;i<240;i++){
   const a=Math.random()*w*.5
   line(c,x+d*a,y-a*h/w*.6,x+d*a,y-a*h/w*(.6-Math.random()*.4),'#05080d33',Math.random()*3)
  }
 }
 for(let i=0;i<8;i++){
  const q=.39*Math.pow(.65,i)
  const color=ghost?'#9ca4bf':'#dbfff0'
  glow(c,x,y-h*q,h*q*.75,color+'7a')
  line(c,x-.19*w*q,y-h*q,x+.19*w*q,y-h*q,color,h*q*.027)
  glow(c,x,y+h*q,h*q*.4,color+'30')
 }
 glow(c,x,y,w*.27,ghost?'#302938':'#98b1ad')
 for(let i=0;i<440;i++){
  const yy=h*(.56+Math.random()*.45)
  line(c,Math.random()*w,yy,Math.random()*w,yy,'#91aead09',1)
 }
 noise(c,w,h)
}
export function scene(c,id,w,h){
 const key=id+w+'x'+h
 if(cacheKey!==key){
  cacheKey=key;cache=document.createElement('canvas');cache.width=w;cache.height=h
  const b=cache.getContext('2d')
  if(id==='dead'||id==='ghost')tunnel(b,w,h,id==='ghost')
  else{
   const colors={fruit:['#131127','#68352e','#291525'],keeper:['#050e26','#277da0','#074a43'],wand:['#111430','#513063','#1b102e'],beat:['#110c26','#442473','#0b0c23']}[id]
   const grad=b.createLinearGradient(0,0,0,h)
   colors.forEach((color,i)=>grad.addColorStop(i*.5,color));b.fillStyle=grad;b.fillRect(0,0,w,h)
   if(id==='fruit'){
    for(let i=0;i<11;i++){
     const a=i*w/10
     line(b,a,0,a,h,'#0c0a193d',6);line(b,a+4,0,a+4,h,'#ffcb791c',2)
     for(let j=0;j<44;j++){
      const v=a+Math.random()*w*.1
      line(b,v,Math.random()*h,v,Math.random()*h,'#ffb58208',Math.random()*4)
     }
    }
    glow(b,w*.5,h*.5,w*.55,'#f9883c57')
    for(let i=0;i<38;i++)glow(b,Math.random()*w,Math.random()*h,h*Math.random()*.07,'#ffcc7640')
   }
   if(id==='keeper'){
    for(let i=0;i<2700;i++)line(b,Math.random()*w,h*(.27+Math.random()*.28),w/2,h*.72,'#ffffff03',1)
    b.fillStyle='#185343';b.fillRect(0,h*.58,w,h*.42)
    for(let i=-6;i<=6;i+=2)polygon(b,'#248359',w/2+i*w/12,h*.58,w/2+(i+1)*w/12,h*.58,w/2+(i+1)*w/6,h,w/2+i*w/6,h)
    for(let i=0;i<13;i++)glow(b,w*i/12,h*.27,h*.11,'#d4fcffcc')
   }
   if(id==='beat'){
    for(let i=-8;i<=8;i++)line(b,w/2,h*.26,w/2+i*w*.18,h,i<0?'#53ecea66':'#ff66c666',3)
    for(let i=0;i<16;i++)line(b,0,h*(.26+.74*(i/16)**2),w,h*(.26+.74*(i/16)**2),'#b39bea44',2)
   }
   if(id==='wand'){
    for(let i=0;i<400;i++){b.fillStyle='#fff8c68c';b.fillRect(Math.random()*w,Math.random()*h,2,2)}
    for(let i=0;i<5;i++)glow(b,w*i/4,h*.88,h*.4,'#ff996288')
   }
   noise(b,w,h)
  }
 }
 c.drawImage(cache,0,0)
}
export function air(c,g,r,w,h,soft){
 const t=r.time
 if(g.horror){
  if(g.slug==='dead'){
   const pulse=soft?.22:.22+.22*Math.sin(t*.004)
   c.save();c.globalAlpha=pulse
   glow(c,w*.1,h*.45,w*.32,'#bb2d1b')
   glow(c,w*.84,h*.76,w*.19,'#971e16')
   c.restore()
  }
  if(!soft&&t%5300>5100&&Math.sin(t*.04)>.4){c.fillStyle='#01050bc0';c.fillRect(0,0,w,h)}
  for(let i=0;i<6;i++)glow(c,w*((t/24000+i*.21)%1),h*(.59+.09*Math.cos(i)),h*.31,'#c8dfea20')
  const v=c.createRadialGradient(w*.5,h*.5,0,w*.5,h*.5,Math.max(w,h)*.61)
  v.addColorStop(0,'#01020b00');v.addColorStop(1,'#000008f7');c.fillStyle=v;c.fillRect(0,0,w,h)
 }
 if(r.intense&&!soft){
  for(let i=0;i<55;i++){
   const x=(Math.sin(i*131)*.49+.5)*w+Math.sin(t*.001+i)*13,y=(i*.317+1-(t/6500)%1)%1*h
   c.fillStyle=g.horror?'#f4f5ee55':g.color+'9a';c.fillRect(x,y,2,i%3+2)
  }
 }
}
export function darkness(c,p,w,h){
 const x=p?.x??w*.5,y=p?.y??h*.53,s=Math.min(w,h)
 const v=c.createRadialGradient(x,y,0,x,y,s*.40)
 for(const [q,col] of [[0,'#ffeaa033'],[.55,'#f5f6ff10'],[.84,'#010309d9'],[1,'#010208f7']])v.addColorStop(q,col)
 c.fillStyle=v;c.fillRect(0,0,w,h)
}
export function face(c,ghost,x,y,k,t,attack=false){
 c.save();c.translate(x,y);c.scale(k,k)
 const oval=(x,y,w,h,color,angle=0)=>{
  c.beginPath();c.ellipse(x,y,w,h,angle,0,Math.PI*2);c.fillStyle=color;c.fill()
 }
 const v=Math.sin(t*.008),pale=ghost?'#d0c8be':'#a2a58a'
 if(!attack){
  for(const d of [-1,1]){
   const step=v*d*.2
   line(c,.39*d,2,.46*d,3.15+step,'#11161a',.48)
   line(c,.46*d,3.15+step,.54*d,4.06+step,'#131519',.39)
   oval(.55*d,4.08+step,.32,.16,'#080a0c')
  }
  oval(0,1.52,1.05,1.25,'#10151b')
  polygon(c,ghost?'#35323b':'#273132',-.6,.3,-1.23,.83,-.8,2.7,.68,2.6,1.05,.86,.49,.34)
  for(const d of [-1,1]){
   polygon(c,'#12161ccc',d*.15,.79,d*.78,.64,d*.32,1.48,0,1.9)
   line(c,d*.05,1,d*.12,2.45,'#69757055',.045)
   for(let i=0;i<5;i++)line(c,d*.15,1.4+i*.2,d*.65,1.21+i*.21,'#6c736f2a',.032)
   const reach=.46+v*d*.46
   line(c,d*.83,1.1,d*1.04,reach,'#141719',.44)
   oval(d*1.04,reach,.21,.23,'#626560')
   for(let i=0;i<4;i++)line(c,d*(.91+i*.09),reach,d*(.84+i*.13),reach-.31-.12*Math.sin(i),'#868476',.059)
  }
 }
 if(attack)c.rotate(ghost?-.13:.085)
 const skin=c.createLinearGradient(-.62,-.32,.57,.26)
 skin.addColorStop(0,'#22272a');skin.addColorStop(.32,pale);skin.addColorStop(.73,ghost?'#7f7985':'#686e5f');skin.addColorStop(1,'#13181d')
 oval(0,-.19,.78,.94,'#0d0d13')
 oval(0,-.2,.68,.85,skin)
 polygon(c,skin,-.62,.02,-.35,.86,.31,.86,.63,.02)
 for(const d of [-1,1]){
  if(ghost)for(let i=0;i<24;i++){
   c.beginPath();c.moveTo(d*(.12+i*.012),-1.02);c.quadraticCurveTo(d*(.76+i*.016),-.48,d*(.48+i*.021+.1*v),1.97-i*.04)
   c.strokeStyle=i%3?'#0d0b13':'#27222b';c.lineWidth=.04;c.stroke()
  }
  polygon(c,'#171619bf',d*.63,-.48,d*.065,-.29,d*.11,-.01,d*.42,.07)
  oval(.307*d,-.182,.211,.115,'#040407',-.22*d)
  glow(c,.303*d,-.18,.22,ghost?'#e6efffa8':'#ff491cb8')
  oval(.303*d,-.18,.047,.057,ghost?'#fcffff':'#ffdc8b')
  polygon(c,'#201f237f',d*.58,.07,d*.28,.16,d*.38,.5)
  oval(d*.078,.083,.047,.021,'#18161b',.4*d)
  for(let i=0;i<8;i++)line(c,d*(.2+.026*i),-.1,d*(.16+.027*i),.02+.08*Math.sin(i*17),'#24252d80',.009)
 }
 for(let i=0;i<32;i++){
  const x=Math.sin(i*43)*.43,y=-.83+(i%8)*.075
  line(c,x,y,x+Math.sin(i)*.13,y+.13,'#16132140',.007)
 }
 const a=attack?.338:.133+.04*v
 oval(0,.42,.227,a,'#090709')
 for(const d of [-1,1])for(let i=-3;i<=3;i++){
  const b=.42+d*a*(.88-.05*i*i)
  polygon(c,'#a69b83',i*.052-.022,b,i*.052+.022,b,i*.052,b-d*(.04+.03*Math.cos(i)))
 }
 c.restore()
}
