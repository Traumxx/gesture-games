import {CONFIG} from '../engine/config.js'

export const speeds={low:6,medium:CONFIG.slash.speed,high:3.5}
export function displayPoint(p,motion,now,width,height,dual=false){
 if(!p||!motion)return p
 const dt=Math.min(1000/60,motion.dt,Math.max(0,now-motion.at))
 const dx=motion.dx*dt/motion.dt,dy=motion.dy*dt/motion.dt
 const factor=Math.min(1,Math.min(width,height)*.06/(Math.hypot(dx,dy)||1))
 const left=dual&&p.x>=width/2?width/2:0,right=dual&&p.x<width/2?width/2:width
 return {...p,x:Math.max(left,Math.min(right,p.x+dx*factor)),y:Math.max(0,Math.min(height,p.y+dy*factor))}
}

export function settings(onSpeed,onPause){
 const panel=document.querySelector('#settings'),speed=document.querySelector('#sensitivity')
 const show=document.querySelector('#showPerf'),output=document.querySelector('#metrics')
 try{
  const key=localStorage.getItem('sensitivity')
  if(Object.hasOwn(speeds,key))speed.value=key
  show.checked=localStorage.getItem('showPerf')==='1'
 }catch{}
 speed.onchange=()=>{
  try{localStorage.setItem('sensitivity',speed.value)}catch{}
  onSpeed(speeds[speed.value])
 }
 show.onchange=()=>{
  try{localStorage.setItem('showPerf',show.checked?'1':'0')}catch{}
  output.hidden=!show.checked
  reset()
 }
 document.querySelector('#options').onclick=()=>{panel.showModal();onPause()}
 panel.onclose=onPause
 let frames,detected,total,start,info
 function reset(){
  start=performance.now();frames=detected=total=0;info=null
  output.hidden=!show.checked;output.textContent='正在量測…'
 }
 reset()
 return {
  get speed(){return speeds[speed.value]},
  get open(){return panel.open},
  reset,
  sample(frame){
   if(!show.checked||!frame.delegate)return
   info=frame;detected++;total+=frame.inferenceMs
  },
  render(now){
   if(!show.checked)return
   frames++
   const elapsed=now-start
   if(elapsed<1000)return
   const fps=n=>(n*1000/elapsed).toFixed(1)
   const size=o=>o.width+'×'+o.height
   output.textContent='畫面 '+fps(frames)+' FPS'+(info?' · '+info.delegate+'\n偵測 '+fps(detected)+' FPS · '+(detected?(total/detected).toFixed(1):'—')+' ms\n鏡頭 '+size(info.camera)+' → '+size(info.detection):' · 鏡頭未就緒')
   start=now;frames=detected=total=0
  }
 }
}