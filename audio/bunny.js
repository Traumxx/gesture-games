import { bank } from './core.js'
const events={"hit":[[0,-2400,480,0.082,0.68],[0,330,126,0.09,0.15],[0.125,-2400,480,0.082,0.68],[0.125,330,126,0.09,0.15],[0.231,-2400,480,0.082,0.68],[0.231,330,126,0.09,0.15]],
  "miss":[[0,540,275.4,0.19,0.07,0,"triangle"]],
  "combo":[[0,540,540,0.21,0.145,0,"sine"],[0.056,810,810,0.21,0.145,0,"sine"],[0.112,1080,1080,0.21,0.145,0,"sine"]]}
export const createAudio=options=>bank(events,{},options)
export const {hit,miss,combo,result,found,countdown,practice,unlock,mute,setReduced,pause,resume,restart,stop,dispose}=createAudio()
