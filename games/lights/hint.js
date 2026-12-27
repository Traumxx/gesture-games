// Each of the nine switches needs at most one press in a solution.
export function nextLamp(items){
 if(items.length!==9||items.every(o=>o.on))return
  for(let mask=1;mask<512;mask++){
   if(items.every(({on},i)=>{
    let lit=on
    for(let j=0;j<9;j++)if((mask>>j)&1&&Math.abs(i%3-j%3)+Math.abs((i/3|0)-(j/3|0))<=1)lit=!lit
    return lit
   }))return items[Math.log2(mask&-mask)]
  }
}
