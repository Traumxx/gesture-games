import { bank } from './core.js'
const events={"flip":[[0,-980,4800,0.14,0.55,0,"sine",0.055],[0.088,-2200,690,0.07,0.53]],
  "match":[[0,659,659,0.24,0.2],[0.095,988,988,0.32,0.24]],
  "hit":[[0,659,659,0.24,0.2],[0.095,988,988,0.32,0.24]],
  "miss":[[0,570,290.7,0.19,0.14,0,"triangle"]],
  "combo":[[0,570,570,0.21,0.145,0,"sine"],[0.056,855,855,0.21,0.145,0,"sine"],[0.112,1140,1140,0.21,0.145,0,"sine"]]}
export const createAudio=options=>bank(events,{},options)
export const {hit,miss,combo,result,found,countdown,practice,unlock,mute,setReduced,pause,resume,restart,stop,dispose,flip,match}=createAudio()
