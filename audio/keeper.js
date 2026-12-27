import { bank } from './core.js'
const events={"hit":[[0,157,48,0.19,0.43],[0,-660,170,0.17,0.94],[0.018,-1650,510,0.08,0.48]],
  "miss":[[0,360,183.6,0.19,0.14,0,"triangle"]],
  "combo":[[0,360,360,0.21,0.145,0,"triangle"],[0.056,540,540,0.21,0.145,0,"triangle"],[0.112,720,720,0.21,0.145,0,"triangle"]]}
export const createAudio=options=>bank(events,{},options)
export const {hit,miss,combo,result,found,countdown,practice,unlock,mute,setReduced,pause,resume,restart,stop,dispose}=createAudio()
