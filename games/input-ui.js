const pointer={
 fruit:'按住劃過水果',keeper:'移動手套擋球',wand:'按住橫劃或畫圈',beat:'按住順箭頭劃',dead:'點殭屍射擊',ghost:'移動光圈照住鬼影',bubble:'碰一下泡泡',bunny:'拖胡蘿蔔餵兔子',pairs:'點兩張相同的牌',lights:'點一格切換十字燈'
}
export function instruction(game,live){
 const mode=game.words?.[live?'camera':game.touch?'touch':'mouse']
 if(mode)return mode.hint
 return live?game.hint:pointer[game.slug]
}
export function advice(text,live){
 if(live)return text
 return ({'對準再捏合':'點在目標上','換另一隻手':'從另一側起劃','往下揮':'按住往下劃','往上揮':'按住往上劃','對著飛怪畫':'按住對飛怪畫'})[text]||text
}

