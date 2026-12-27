import {deck,combinations} from './rules.mjs'
const $=id=>document.getElementById(id)
const hand=[]
const img=c=>`<img alt="" src="${c.src}">`
function render(message='빈칸을 눌러 직접 선택할 수도 있어요.'){
  $('count').textContent=hand.length+' / 3'
  $('hand').replaceChildren()
  for(let i=0;i<3;i++){
    const b=document.createElement('button')
    b.innerHTML=hand[i]?img(hand[i])+hand[i].label:'＋ 추가'
    b.onclick=()=>pick(i)
    $('hand').append(b)
  }
  $('status').textContent=message
  let place=1
  $('results').innerHTML=combinations(hand).map(({name,pair,score,note},i,list)=>{
    if(i && score!==list[i-1].score) place=i+1
    return `<article class="row"><span>${place}위</span><div><strong>${name}</strong><small>${pair.map(c=>c.label).join(' + ')}</small><small>${note}</small></div>${pair.map(img).join('')}</article>`
  }).join('')||'<div class="empty">패를 2장 이상 추가하면 조합을 알려 드려요.</div>'
}
function pick(i){
  $('grid').replaceChildren()
  function update(...cards){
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
$('reset').onclick=()=>{hand.length=0;render()}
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
function match(box,refs){
  const rect=video.getBoundingClientRect()
  const scale=Math.min(video.videoWidth/rect.width,video.videoHeight/rect.height)
  const w=box.width*scale,h=box.height*scale
  const cx=video.videoWidth/2+(box.left+box.width/2-rect.left-rect.width/2)*scale
  const cy=video.videoHeight/2
  const distances=refs.map(()=>Infinity)
  for(const f of [.91,1,1.08]){
    const {pixels,contrast}=features(video,cx-w*f/2,cy-h*f/2,w*f,h*f)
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
let session=0
camera.onclose=()=>{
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
  size.onchange()
  $('notice').textContent='카메라를 준비하고 있어요.'
  $('scan').disabled=true
  camera.showModal()
  try{
    const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280}}})
    if(current!==session)return stream.getTracks().forEach(t=>t.stop())
    video.srcObject=stream
    await video.play()
    await references
    if(current!==session)return
    $('notice').textContent='빛 반사를 피하고 패 전체를 보여 주세요.'
    $('scan').disabled=false
  }catch{
    if(current===session)$('notice').textContent='카메라 권한과 연결을 확인하거나 창을 닫고 직접 선택해 주세요.'
  }
}
$('scan').onclick=async()=>{
  const refs=await references
  const cards=Array.from($('boxes').children,b=>match(b.getBoundingClientRect(),refs))
  const next=cards.length===3?cards:hand.concat(cards)
  if(cards.includes(null)||new Set(next).size!==next.length){
    $('notice').textContent='패가 불분명하거나 중복돼요. 위치를 조정하거나 한 장씩 찍어 주세요.'
    return
  }
  hand.splice(0,3,...next)
  camera.close()
  render('인식한 패를 확인하세요. 틀린 패를 눌러 고칠 수 있어요.')
}
