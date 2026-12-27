import { bank } from './core.js'
const events={"hit":[[0,235,930,0.095,0.16,0,"square"],[0.064,930,930,0.13,0.14]],
  "off":[[0,660,150,0.11,0.15,0,"triangle"]],
  "miss":[[0,600,306,0.19,0.14,0,"triangle"]],
  "combo":[[0,600,600,0.21,0.145,0,"sine"],[0.056,900,900,0.21,0.145,0,"sine"],[0.112,1200,1200,0.21,0.145,0,"sine"]]}
export const createAudio=options=>bank(events,{},options)
export const {hit,miss,combo,result,found,countdown,practice,unlock,mute,setReduced,pause,resume,restart,stop,dispose,off}=createAudio()
