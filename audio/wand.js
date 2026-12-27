import { bank } from './core.js'
const events={"thunder":[[0,-5900,120,0.5,1],[0.03,143,31,0.56,0.39,0,"triangle"],[0.11,-1400,180,0.42,0.8]],
  "ice":[[0,1260,1234.8,0.35,0.15],[0.036,1892,1854.1599999999999,0.35,0.15],[0.072,2525,2474.5,0.35,0.15],[0.10799999999999998,3170,3106.6,0.35,0.15]],
  "lamp":[[0,600,600,0.45,0.21],[0,1540,1540,0.27,0.14]],
  "chest":[[0,165,660,0.62,0.29,0,"triangle",0.14]],
  "hit":[[0,-5900,120,0.5,1],[0.03,143,31,0.56,0.39,0,"triangle"],[0.11,-1400,180,0.42,0.8]],
  "miss":[[0,390,198.9,0.19,0.14,0,"triangle"]],
  "combo":[[0,390,390,0.21,0.145,0,"triangle"],[0.056,585,585,0.21,0.145,0,"triangle"],[0.112,780,780,0.21,0.145,0,"triangle"]]}
export const createAudio=options=>bank(events,{},options)
export const {hit,miss,combo,result,found,countdown,practice,unlock,mute,setReduced,pause,resume,restart,stop,dispose,thunder,ice,lamp,chest}=createAudio()
