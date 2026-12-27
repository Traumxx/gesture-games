import { bank } from './core.js'
const events={"hit":[[0,-7200,490,0.17,0.86],[0.024,460,115,0.12,0.23],[0.05,-3100,800,0.1,0.54]],
  "miss":[[0,330,168.3,0.19,0.14,0,"triangle"]],
  "combo":[[0,330,330,0.21,0.145,0,"triangle"],[0.056,495,495,0.21,0.145,0,"triangle"],[0.112,660,660,0.21,0.145,0,"triangle"]]}
export const createAudio=options=>bank(events,{},options)
export const {hit,miss,combo,result,found,countdown,practice,unlock,mute,setReduced,pause,resume,restart,stop,dispose}=createAudio()
