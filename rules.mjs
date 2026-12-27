export const deck = Array.from({length:20},(_,id)=>{
  const m = 1+(id>>1)
  const type = id%2 ? (m===8?'열':'띠') : [1,3,8].includes(m)?'광':'열'
  return {id,m,type,label:m+'월 '+type,src:'cards/m'+String(m).padStart(2,'0')+'-0'+(1+id%2)+'.svg'}
})
export function rank(a,b){
  const [x,y]=[a,b].sort((a,b)=>a.id-b.id)
  const key=x.m+'-'+y.m
  const pair=[x,y]
  const result=(score,name,note='')=>({pair,score,name,note})
  if(x.type==='광' && y.type==='광') return result(key==='3-8'?32:31,x.m+''+y.m+'광땡')
  if(x.m===y.m) return result(20+x.m,x.m===10?'장땡':x.m+'땡')
  const specials=['1-2','1-4','1-9','1-10','4-10','4-6']
  const i=specials.indexOf(key)
  if(i>=0) return result(16-i,['알리','독사','구삥','장삥','장사','세륙'][i])
  const k=(x.m+y.m)%10
  const both=x.type==='열' && y.type==='열'
  const note={'4-9':both?'멍텅구리 구사 · 장땡 이하 재경기':'구사 · 알리 이하 재경기',
    '3-7':x.type==='광' && y.type==='열'?'땡잡이 · 1~9땡 상대 시 승리':'',
    '4-7':both?'암행어사 · 13·18광땡 상대 시 승리':''}
  return result(k,k===9?'갑오':k?k+'끗':'망통',note[key])
}
export function combinations(hand){
  return hand.flatMap((a,i)=>hand.slice(i+1).map(b=>rank(a,b))).sort((a,b)=>b.score-a.score)
}
