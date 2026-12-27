import { bank } from './core.js'
const events={"hit":[[0,310,1350,0.105,0.32],[0.043,820,1630,0.09,0.12]],
  "miss":[[0,510,260.1,0.19,0.07,0,"triangle"]],
  "combo":[[0,510,510,0.21,0.145,0,"sine"],[0.056,765,765,0.21,0.145,0,"sine"],[0.112,1020,1020,0.21,0.145,0,"sine"]]}
export const createAudio=options=>bank(events,{},options)
export const {hit,miss,combo,result,found,countdown,practice,unlock,mute,setReduced,pause,resume,restart,stop,dispose}=createAudio()
