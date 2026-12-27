import { bank } from './core.js'
const events={"hit":[[0,-4500,350,0.16,1.3],[0,182,42,0.19,0.52],[0.058,-1600,220,0.25,0.5]],
  "miss":[[0,93,39,0.68,0.27,0,"sawtooth",0.11],[0,-470,90,0.7,0.8]],
  "combo":[[0,450,450,0.21,0.145,0,"triangle"],[0.056,675,675,0.21,0.145,0,"triangle"],[0.112,900,900,0.21,0.145,0,"triangle"]]}
import { horror } from './horror.js'
Object.assign(events,horror(false))
export const createAudio=options=>bank(events,{ambience:12},options)
export const {hit,miss,combo,result,found,countdown,practice,unlock,mute,setReduced,pause,resume,restart,stop,dispose,ambience,scare}=createAudio()
