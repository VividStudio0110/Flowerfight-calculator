import {motifMatches} from './motifs.mjs'
// Each neighbour stores a card id and a position in a canonical 200 x 326 card.
export function describe(canvas){
  const rgba=canvas.data?cv.matFromImageData(canvas):cv.imread(canvas),gray=new cv.Mat(),mask=new cv.Mat()
  const key=new cv.KeyPointVector(),desc=new cv.Mat(),detector=new cv.AKAZE()
  try{
    cv.cvtColor(rgba,gray,cv.COLOR_RGBA2GRAY)
    detector.detectAndCompute(gray,mask,key,desc)
    const points=Array.from({length:key.size()},(_,i)=>key.get(i).pt)
    return {points,bytes:desc.data.slice(),cols:desc.cols}
  }finally{
    for(const item of [rgba,gray,mask,key,desc,detector])item.delete()
  }
}

function locate(matches,id){
  if(matches.length<6)return null
  const src=cv.matFromArray(matches.length,1,cv.CV_32FC2,matches.flatMap(m=>[m.u,m.v]))
  const dst=cv.matFromArray(matches.length,1,cv.CV_32FC2,matches.flatMap(m=>[m.x,m.y]))
  const mask=new cv.Mat()
  let transform
  try{
    transform=cv.estimateAffine2D(src,dst,mask,cv.RANSAC,6)
    if(transform.empty())return null
    const [a,b,c,d,e,f]=transform.data64F
    const w=Math.hypot(a,d),h=Math.hypot(b,e)
    if(w<.25||w>3||w/h<.55||w/h>1.65||a*e-b*d<.75*w*h)return null
    const hits=matches.filter((_,i)=>mask.data[i])
    const spread=k=>Math.max(...hits.map(m=>m[k]))-Math.min(...hits.map(m=>m[k]))
    // Distinctive, spatially consistent fragments can survive heavy overlap.
    const unique=hits.filter(m=>m.unique)
    const cells=new Set(unique.map(m=>Math.floor(m.u/18)+':'+Math.floor(m.v/18)))
    if((hits.length<15&&(unique.length<6||cells.size<4))||spread('u')<23||spread('v')<32)return null
    return {id,score:hits.length,x:a*100+b*163+c,y:d*100+e*163+f,w:w*200,matrix:[a,d,b,e,c,f]}
  }finally{
    src.delete(); dst.delete(); mask.delete(); transform?.delete()
  }
}

export function classifier(data){
  // Multi-table hashing limits the Hamming search to similar descriptors.
  const tables=Array.from({length:14},()=>new Map())
  const hash=(arr,k,t)=>arr[k+t*4]*16+(arr[k+t*4+3]>>4)
  tables.forEach((map,t)=>{
    for(let k=0;k<data.length;k+=64){
      const h=hash(data,k+3,t)
      if(!map.has(h))map.set(h,[])
      map.get(h).push(k)
    }
  })
  const bits=Uint8Array.from({length:256},(_,i)=>i.toString(2).split('1').length-1)
  return canvas=>{
    const {points,bytes,cols}=describe(canvas)
    const groups=Array.from({length:20},()=>[])
    points.forEach((p,i)=>{
      let best=100,other=130,j=-1
      const k=i*cols
      tables.forEach((map,t)=>{
        const bucket=map.get(hash(bytes,k,t))
        if(!bucket)return
        for(const offset of bucket){
          let dist=0
          for(let b=0;b<cols&&dist<other;b++)dist+=bits[bytes[k+b]^data[offset+3+b]]
          if(dist<best){
            if(j>=0&&data[offset]!==data[j])other=best
            best=dist
            j=offset
          }else if(dist<other&&data[offset]!==data[j])other=dist
        }
      })
      if(j>=0)groups[data[j]].push({...p,unique:best<other*.78,u:data[j+1],v:data[j+2]*2})
    })
    const found=[]
    for(const hit of groups.map(locate).filter(Boolean).sort((a,b)=>b.score-a.score)){
      if(!found.some(p=>Math.hypot(hit.x-p.x,hit.y-p.y)<.32*Math.min(p.w,hit.w)))found.push(hit)
    }
    if(found.length<3&&canvas.data){
      for(const hit of motifMatches(canvas)){
        if(!found.some(p=>p.id===hit.id||Math.hypot(hit.x-p.x,hit.y-p.y)<.45*Math.min(p.w,hit.w)))found.push(hit)
      }
    }
    return found.slice(0,3).sort((a,b)=>a.x-b.x)
  }
}
