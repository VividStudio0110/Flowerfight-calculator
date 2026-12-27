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

// Compare local brightness and chroma on a reduced grid in both orientations.
const video=document.querySelector('video')
const canvas=document.createElement('canvas')
canvas.width=12
canvas.height=20
const ctx=canvas.getContext('2d',{willReadFrequently:true})
function features(source,x,y,w,h){
  ctx.fillStyle='white'
  ctx.fillRect(0,0,12,20)
  ctx.imageSmoothingQuality='high'
  ctx.drawImage(source,x,y,w,h,0,0,12,20)
  const data=ctx.getImageData(0,0,12,20).data
  const pixels=[]
  for(let i=0;i<data.length;i+=4){
    const [r,g,b]=data.subarray(i,i+3)
    pixels.push([(r+g+b)/3,r-g,b-g])
  }
  const mean=pixels.reduce((s,p)=>s+p[0],0)/pixels.length
  const contrast=Math.sqrt(pixels.reduce((s,p)=>s+(p[0]-mean)**2,0)/pixels.length)
  return {contrast,pixels:pixels.map(([l,r,b])=>[(l-mean)*65/Math.max(20,contrast),r*.65,b*.65])}
}
const references=Promise.all(deck.map(async c=>{
  const image=new Image()
  image.src=c.src
  await image.decode()
  return features(image,0,0,image.width,image.height).pixels
}))
function capture(box){
  const rect=video.getBoundingClientRect()
  const scale=Math.min(video.videoWidth/rect.width,video.videoHeight/rect.height)
  const w=box.width*scale,h=box.height*scale
  const cx=video.videoWidth/2+(box.left+box.width/2-rect.left-rect.width/2)*scale
  const cy=video.videoHeight/2
  const crop=document.createElement('canvas')
  crop.width=246
  crop.height=400
  crop.getContext('2d').drawImage(video,cx-w/2,cy-h/2,w,h,0,0,246,400)
  return crop
}
function match(crop,refs){
  const w=crop.width,h=crop.height
  const distances=refs.map(()=>Infinity)
  for(const f of [.91,1]){
    const {pixels,contrast}=features(crop,w*(1-f)/2,h*(1-f)/2,w*f,h*f)
    if(contrast<18) continue
    for(const sample of [pixels,pixels.slice().reverse()]){
      refs.forEach((ref,id)=>{
        let sum=0,n=0
        for(let i=0;i<240;i++){
          if(i%12===0||i%12===11||i<12||i>=228) continue
          for(let j=0;j<3;j++)sum+=Math.abs(sample[i][j]-ref[i][j])
          n++
        }
        distances[id]=Math.min(distances[id],sum/n)
      })
    }
  }
  const best=Math.min(...distances)
  return best<100?deck[distances.indexOf(best)]:null
}
const camera=$('camera'),size=$('size')
size.onchange=()=>{
  const n=Number(size.value)
  $('frame').style.aspectRatio=String(.614*n/(1-.03*(n-1)))
  $('boxes').innerHTML='<div></div>'.repeat(n)
}
let session=0,timer
camera.onclose=()=>{
  clearInterval(timer)
  session++
  video.srcObject?.getTracks().forEach(t=>t.stop())
  video.srcObject=null
}
$('open').onclick=async()=>{
  const current=++session
  size.replaceChildren()
  for(let i=1;i<=3-hand.length;i++)size.add(new Option(i+'장 추가',i))
  if(hand.length)size.add(new Option('3장 새로 촬영 (기존 패 교체)',3))
  size.value=hand.length===3?3:Math.min(2,3-hand.length)
  size.value=hand.length?size.value:3
  size.onchange()
  $('notice').textContent='카메라를 준비하고 있어요.'
  $('scan').disabled=true
  camera.showModal()
  try{
    const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280}}})
    if(current!==session)return stream.getTracks().forEach(t=>t.stop())
    video.srcObject=stream
    await video.play()
    const refs=await references
    if(current!==session)return
    function read(){
      const boxes=Array.from($('boxes').children)
      const crops=boxes.map(b=>capture(b.getBoundingClientRect()))
      const cards=crops.map(c=>match(c,refs))
      boxes.forEach((b,i)=>b.textContent=cards[i]?.label||'위치 조정')
      const next=cards.length===3?cards:hand.concat(cards)
      const valid=!cards.includes(null)&&new Set(next).size===next.length
      $('notice').textContent=valid?'패가 맞으면 검증을 누르세요.':'패가 불분명하거나 중복돼요. 위치를 조정해 주세요.'
      $('scan').disabled=!valid
      return {valid,next,crops}
    }
    read()
    timer=setInterval(read,300)
    $('scan').onclick=()=>{
      const {valid,next,crops}=read()
      if(!valid)return
      if(crops.length===3)photos.length=0
      photos.length=next.length-crops.length
      photos.push(...crops)
      hand.splice(0,3,...next)
      camera.close()
      render('한 장 더 추가하면 족보를 확인할 수 있어요.')
      $('hand').scrollIntoView({block:'start'})
    }
  }catch{
    if(current===session)$('notice').textContent='카메라 권한과 연결을 확인하거나 창을 닫고 직접 선택해 주세요.'
  }
}
