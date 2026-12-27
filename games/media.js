// The local copy and sound banks are supplied by the content team.
export async function prepare(catalog){
 await Promise.all(catalog.map(async game=>{
  const [data,bank]=await Promise.all([
   fetch('./copy/'+game.slug+'.json').then(r=>r.json()),
   import('../audio/'+game.slug+'.js')
  ])
  const touch=s=>s.replaceAll('滑鼠左鍵','手指').replaceAll('左鍵','').replaceAll('滑鼠','手指').replaceAll('游標','指尖').replaceAll('點一下手指','點一下')
  const m=data.mouse
  data.touch={hint:touch(m.hint),voice:touch(m.voice),corrections:m.corrections.map(touch)}
  game.touch=matchMedia('(pointer:coarse)').matches&&!new URLSearchParams(location.search).has('input')
  game.words=data
  game.createAudio=bank.createAudio
 }))
}
export function textMode(game,live){
 return game?.words?.[live?'camera':game?.touch?'touch':'mouse']
}
export function soundFor(game,round){
 const last=round.fx.at(-1)
 if(game.slug==='wand')return {light:'lamp',float:'chest',ice:'ice',bolt:'thunder'}[last?.kind]||'hit'
 if(game.slug==='beat')return last?.hand||'hit'
 if(game.slug==='pairs')return round.items.some(o=>o.open&&!o.clear)?'flip':'match'
 return 'hit'
}
