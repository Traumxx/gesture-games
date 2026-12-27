import { bank } from './core.js'
const events={"hit":[[0,590,1330,0.25,0.19],[0.045,602,1370,0.25,0.12]],
  "miss":[[0,780,2140,0.41,0.12,0,"sawtooth",0.07],[0,-2300,850,0.48,0.62]],
  "combo":[[0,480,480,0.21,0.145,0,"triangle"],[0.056,720,720,0.21,0.145,0,"triangle"],[0.112,960,960,0.21,0.145,0,"triangle"]]}
import { horror } from './horror.js'
Object.assign(events,horror(true))
export const createAudio=options=>bank(events,{ambience:12},options)
export const {hit,miss,combo,result,found,countdown,practice,unlock,mute,setReduced,pause,resume,restart,stop,dispose,ambience,scare}=createAudio()
