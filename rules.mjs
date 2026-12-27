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
  const special=specialsList.find(rule=>rule.matches(x,y))
  return {...result(k,k===9?'갑오':k?k+'끗':'망통',special?.condition),special}
}
export const specialsList=[
  {name:'암행어사',cards:'4열 + 7열',condition:'13·18광땡에 승리',matches:(x,y)=>x.id===6&&y.id===12},
  {name:'땡잡이',cards:'3광 + 7열',condition:'1~9땡에 승리',matches:(x,y)=>x.id===4&&y.id===12},
  {name:'멍텅구리 구사',cards:'4열 + 9열',condition:'장땡 이하 재경기',matches:(x,y)=>x.id===6&&y.id===16},
  {name:'구사',cards:'4월 + 9월',condition:'알리 이하 재경기',matches:(x,y)=>x.m===4&&y.m===9}
]
export function combinations(hand){
  return hand.flatMap((a,i)=>hand.slice(i+1).map(b=>rank(a,b))).sort((a,b)=>b.score-a.score)
}
