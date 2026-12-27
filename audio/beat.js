import { bank } from './core.js'
const events={"left":[[0,-6200,430,0.125,0.83,-0.8],[0,240,68,0.18,0.37,-0.7]],
  "right":[[0,-6200,430,0.125,0.83,0.8],[0,320,92,0.18,0.37,0.7]],
  "hit":[[0,-6200,430,0.125,0.83,-0.8],[0,240,68,0.18,0.37,-0.7]],
  "miss":[[0,420,214.20000000000002,0.19,0.14,0,"triangle"]],
  "combo":[[0,420,420,0.21,0.145,0,"triangle"],[0.056,630,630,0.21,0.145,0,"triangle"],[0.112,840,840,0.21,0.145,0,"triangle"]]}
import { score } from './score.js'
events.music=score()
export const createAudio=options=>bank(events,{music:30},options)
export const {hit,miss,combo,result,found,countdown,practice,unlock,mute,setReduced,pause,resume,restart,stop,dispose,left,right,music}=createAudio()
