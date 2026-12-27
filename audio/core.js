// [start, Hz (negative = filtered noise), end Hz, duration, gain, pan, waveform, attack]
export function bank(events, loops={}, {reduced=false, muted=false, context}={}) {
  let ctx=context, bus, limiter, ready, disposed=false
  const buffers={}, active=new Map()
  const common={
    found:[[0,1046,1046,.12,.22]],
    countdown:[[0,520,460,.095,.25],[1,520,460,.095,.25],[2,780,780,.15,.26]],
    ...Object.fromEntries([523,659,784].map((hz,i)=>['practice'+(i+1),[[0,hz,hz,.18,.25]]]))
  }
  for(let n=0;n<=3;n++) common['stars'+n]=[523,659,784,1047].slice(0,n+1).map((hz,i)=>[i*.135,hz,hz,.42,.24])
  async function render(key,notes) {
    const length=loops[key]||Math.max(...notes.map(([t,,,d])=>t+d))
    const c=new OfflineAudioContext(2,Math.ceil(length*ctx.sampleRate),ctx.sampleRate)
    let seed=193
    for(const [t,h,end,d,v,p=0,type='sine',a=.003] of notes){
      let src,out
      if(h<0){
        src=c.createBufferSource()
        src.buffer=c.createBuffer(1,Math.ceil(d*c.sampleRate),c.sampleRate)
        const data=src.buffer.getChannelData(0)
        for(let i=0;i<data.length;i++){
          seed=(Math.imul(seed,1664525)+1013904223)>>>0
          data[i]=seed/2147483648-1
        }
        out=c.createBiquadFilter()
        out.type='bandpass'
        out.Q.value=1.6
        src.connect(out)
      }else{
        src=out=c.createOscillator()
        src.type=type
      }
      out.frequency.setValueAtTime(Math.abs(h),t)
      out.frequency.exponentialRampToValueAtTime(end,t+d)
      const env=c.createGain(), pan=c.createStereoPanner()
      pan.pan.value=p
      env.gain.setValueAtTime(0,t)
      env.gain.linearRampToValueAtTime(v,t+a)
      env.gain.exponentialRampToValueAtTime(v*.025,t+d*.94)
      env.gain.linearRampToValueAtTime(0,t+d)
      out.connect(env).connect(pan).connect(c.destination)
      src.start(t)
      src.stop(t+d)
    }
    buffers[key]=await c.startRendering()
  }
  function unlock(){
    if(disposed)throw Error('Disposed')
    ctx??=new AudioContext()
    const resumed=ctx.resume()
    if(!ready){
      bus=ctx.createGain()
      bus.gain.value=muted?0:1
      limiter=ctx.createWaveShaper()
      limiter.curve=Float32Array.from({length:4097},(_,i)=>.72*Math.tanh((i/2048-1)*1.45))
      bus.connect(limiter).connect(ctx.destination)
      ready=Promise.all(Object.entries({...common,...events}).map(([k,v])=>render(k,v)))
    }
    return Promise.all([resumed,ready]).then(()=>undefined)
  }
  function stop(key){
    for(const [s,k] of active)if(!key||k===key){
      s.stop()
      s.disconnect()
      active.delete(s)
    }
  }
  function play(key,ms=0){
    if(disposed||!buffers[key]||(reduced&&key==='scare'))return false
    if(loops[key]||key==='countdown'||key==='scare')stop(key)
    const s=ctx.createBufferSource()
    s.buffer=buffers[key]
    s.loop=!!loops[key]
    s.connect(bus)
    active.set(s,key)
    s.onended=()=>active.delete(s)
    s.start(0,Math.max(0,ms/1000)%s.buffer.duration)
    return true
  }
  const clamp=(n,min)=>Math.max(min,Math.min(3,Math.round(n)))
  return {
    unlock, stop, pause:()=>stop(),
    resume:(ms=0)=>Object.keys(loops).forEach(k=>play(k,ms)),
    restart:()=>{stop();Object.keys(loops).forEach(k=>play(k))},
    mute:(on=true)=>{muted=on;if(bus)bus.gain.value=on?0:1},
    setReduced:on=>{reduced=on;if(on)stop('scare')},
    practice:(n=1)=>play('practice'+clamp(n,1)),
    result:(n=3)=>{stop();return play('stars'+clamp(n,0))},
    dispose:()=>{disposed=true;stop();bus?.disconnect();limiter?.disconnect();if(!context)return ctx?.close()},
    ...Object.fromEntries(['found','countdown',...Object.keys(events)].map(k=>[k,(ms=0)=>play(k,ms)]))
  }
}
