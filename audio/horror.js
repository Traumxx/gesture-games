export function horror(ghost){
  const ambience=[]
  // Paired inhalation and exhalation behind the player
  for(const t of [0,3.9,7.6]){
    ambience.push([t,-460,1650,1.55,.28,-.38,'sine',.78],
      [t+1.62,-1100,210,1.97,.38,.34,'sine',.49],
      [t,ghost?58:43,ghost?49:36,3.69,.095,0,'sine',1.42])
  }
  const step=ghost?128:96
  ;[.75,1.68,4.23,5.08,7.45,8.11,8.72,9.24,10.01].forEach((t,i)=>{
    const p=i%2?.48:-.48
    ambience.push([t,step,36,.29,.06+i*.018,p],[t,-810,130,.32,.26+i*.05,p],
      [t+.17,-560,170,.31,.16,-p])
  })
  for(const t of [2.29,2.36,5.7,6.01,6.12,10.63,10.74,11.03])
    ambience.push([t,-5100,1800,.057,.31,.6],[t,120,119,.19,.038,.6,'sawtooth'])
  const h=ghost?1530:490
  const scare=[[0,-7600,290,.35,1.65],[0,196,31,.35,.62],
    [0,h,h*.28,.34,.24,-.34,'sawtooth'],[.009,h*1.07,h*.36,.33,.21,.36,'triangle'],
    [.052,-1100,4700,.26,1.23],[.102,97,28,.248,.38]]
  return {ambience,scare}
}
