import {deck,combinations,specialsList} from './rules.mjs'
const $=id=>document.getElementById(id)
const hand=[]
const img=c=>`<img alt="" src="${c.src}">`
const photos=[]
function selectPair(row,pair){
  for(const tr of $('results').querySelectorAll('tbody tr')){
    tr.classList.toggle('selected',tr===row)
    tr.querySelector('button')?.setAttribute('aria-pressed',String(tr===row))
  }
  Array.from($('hand').children).forEach((button,i)=>{
    button.classList.toggle('lit',pair.includes(hand[i]))
    button.classList.toggle('dim',!!hand[i]&&!pair.includes(hand[i]))
  })
  if($('hand').getBoundingClientRect().top<0)$('hand').scrollIntoView({block:'start'})
}
function table(headers,rows){
  const el=document.createElement('table')
  el.innerHTML='<thead><tr>'+headers.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead>'
  const body=el.createTBody()
  for(const {cells,pair} of rows){
    const tr=body.insertRow()
    for(const cell of cells)tr.insertCell().textContent=cell
    if(pair){
      const b=document.createElement('button')
      b.textContent=cells[1]
      tr.cells[1].replaceChildren(b)
      tr.onclick=()=>selectPair(tr,pair)
    }else tr.className='missing'
  }
  return el
}
function render(message='빈칸을 눌러 직접 선택할 수도 있어요.'){
  $('count').textContent=hand.length+' / 3'
  $('hand').replaceChildren()
  for(let i=0;i<3;i++){
    const b=document.createElement('button')
    b.innerHTML=hand[i]?img(hand[i])+hand[i].label:'＋ 추가'
    if(photos[i])b.firstChild.replaceWith(photos[i])
    b.onclick=()=>pick(i)
    $('hand').append(b)
  }
  const list=combinations(hand)
  $('status').textContent=list.length?'족보를 누르면 두 패가 강조돼요. 패를 눌러 수정하세요.':message
  if(!list.length){
    $('results').innerHTML='<div class="empty">패를 2장 이상 추가하면 조합을 알려 드려요.</div>'
    return
  }
  const labels=pair=>pair.map(c=>c.label).join(' + ')
  const top=table(['순위','기본 족보','사용 패'],list.slice(0,3).map(({score,name,pair})=>({
    pair,cells:[(1+list.findIndex(r=>r.score===score))+'위',name,labels(pair)]
  })))
  const title=document.createElement('h2')
  title.textContent='특수 족보 · '+list.filter(r=>r.special).length+'개 가능'
  const specialRows=specialsList.flatMap(rule=>{
    const found=list.filter(r=>r.special===rule)
    if(!found.length)return [{cells:['—',rule.name,rule.cards,rule.condition]}]
    return found.map(({pair})=>({pair,cells:['가능',rule.name,labels(pair),rule.condition]}))
  })
  specialRows.sort((a,b)=>Number(!!b.pair)-Number(!!a.pair))
  $('results').replaceChildren(top,title,table(['보유','특수 족보','사용 패','효과'],specialRows))
  selectPair(top.rows[1],list[0].pair)
}
function pick(i){
  $('grid').replaceChildren()
  function update(...cards){
    if(!cards.length)photos.splice(i,1)
    hand.splice(i,1,...cards)
    $('pick').close()
    render('패를 누르면 변경하거나 뺄 수 있어요.')
  }
  for(const c of deck){
    const b=document.createElement('button')
    b.disabled=hand.includes(c)
    b.innerHTML=img(c)+c.label
    b.onclick=()=>update(c)
    $('grid').append(b)
  }
  $('remove').hidden=!hand[i]
  $('remove').onclick=()=>update()
  $('pick').showModal()
}
$('reset').onclick=()=>{hand.length=photos.length=0;render()}
$('info').onclick=()=>$('guide').showModal()
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close())
render()

const video=document.querySelector('video')
const scan=$('scan'),notice=$('notice'),toggle=$('toggle')
const worker=new Worker('./worker.js')
let session=0,ready=false,active=false,frame=null
function refresh(){
  scan.disabled=!active||!ready||!!frame
  if(!scan.disabled)notice.textContent='패 1~3장을 크게 보여 주세요. 그림이 보일 때 검증을 누르세요.'
}
function stop(){
  session++
  active=false
  video.srcObject?.getTracks().forEach(track=>track.stop())
  video.srcObject=null
  $('state').textContent='카메라 꺼짐'
  toggle.textContent='카메라 켜기'
  notice.textContent='카메라를 켜거나 아래에서 직접 선택하세요.'
  refresh()
}
async function start(){
  const current=++session
  toggle.textContent='끄기'
  $('state').textContent='카메라 연결 중'
  try{
    const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280}}})
    if(session!==current)return stream.getTracks().forEach(t=>t.stop())
    video.srcObject=stream
    stream.getVideoTracks()[0].onended=()=>{if(session===current)stop()}
    await video.play()
    if(session!==current)return
    active=true
    $('state').textContent='● 실시간'
    refresh()
  }catch{
    if(session!==current)return
    stop()
    notice.textContent='HTTPS 연결과 카메라 권한을 확인한 뒤 다시 켜 주세요.'
  }
}
toggle.onclick=()=>toggle.textContent==='끄기'?stop():start()
window.addEventListener('pagehide',stop)
window.addEventListener('pageshow',e=>{if(e.persisted)start()})
start()

function crop(hit){
  const out=document.createElement('canvas')
  out.width=200
  out.height=326
  const ctx=out.getContext('2d')
  ctx.setTransform(new DOMMatrix(hit.matrix).inverse())
  ctx.drawImage(frame,0,0)
  return out
}
scan.onclick=()=>{
  if(video.readyState<2)return
  const scale=Math.min(1,720/Math.max(video.videoWidth,video.videoHeight))
  frame=document.createElement('canvas')
  frame.width=Math.round(video.videoWidth*scale)
  frame.height=Math.round(video.videoHeight*scale)
  const ctx=frame.getContext('2d')
  ctx.drawImage(video,0,0,frame.width,frame.height)
  const pixels=ctx.getImageData(0,0,frame.width,frame.height)
  worker.postMessage(pixels,[pixels.data.buffer])
  scan.disabled=true
  $('hand').inert=$('reset').disabled=true
  notice.textContent='검증 중…'
}
function failed(){
  frame=null
  ready=false
  $('hand').inert=$('reset').disabled=false
  refresh()
  notice.textContent='인식 오류가 발생했습니다. 새로고침하거나 패를 직접 선택하세요.'
}
worker.onerror=failed
worker.onmessage=({data})=>{
  if(data.failed)return failed()
  if(data.ready){ready=true;refresh();return}
  const hits=data.hits
  photos.splice(0,photos.length,...hits.map(crop))
  hand.splice(0,hand.length,...hits.map(hit=>deck[hit.id]))
  frame=null
  $('hand').inert=$('reset').disabled=false
  refresh()
  notice.textContent=hits.length?hits.length+'장 인식 · 아래에서 패를 확인하세요.':'패를 찾지 못했어요. 그림이 더 보이도록 펼쳐 주세요.'
  render('다시 검증하거나 빈칸을 눌러 패를 추가하세요.')
  if(hits.length)$('hand').scrollIntoView({block:'start'})
}
