// Original 15 bars, 4/4. Last bar turns back to D.
export function score(){
  const notes=[]
  const roots=[38,38,34,36,38,41,36,33,34,36,38,41,34,36,33]
  const riffs=[[74,77,81,79],[81,84,77,76],[74,72,69,77],[76,79,81,73]]
  const hz=n=>440*2**((n-69)/12)
  for(let i=0;i<60;i++){
    const t=i*.5,bar=i>>2,b=i%4,accent=b%2===0
    const bass=hz(roots[bar]+[0,12,7,0][b])
    notes.push([t,158,41,.245,accent?.36:.18],[t,bass,bass,.34,.16,0,'triangle'],
      [t+.25,-8800,5300,.093,.28,accent?-.4:.4])
    if(!accent)notes.push([t,-2400,610,.173,.48],[t,246,149,.124,.14])
    if(bar>=4||b===0){
      const lead=hz(riffs[bar===14?3:bar%3][b])
      notes.push([t+(b===1?.125:0),lead,lead,.29,.119,.16,'triangle'])
      if(bar>=8&&bar<14)notes.push([t+.25,lead*1.5,lead*1.5,.18,.068,-.38])
    }
    if(bar>=10||b===3)notes.push([t+.375,-7200,3400,.064,.25,-.3])
  }
  return notes
}
