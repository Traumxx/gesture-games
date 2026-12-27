// Only extend a stroke that the unchanged gesture engine has already recognized.
export function extendCut(stroke,point,hand,frameTime){
 if(!stroke||stroke.hand!==hand||frameTime-stroke.time>230)return null
 const {p,a}=stroke
 const dot=(point.x-p.x)*(p.x-a.x)+(point.y-p.y)*(p.y-a.y)
 if(dot<=0)return null
 return {...stroke,p:point}
}
