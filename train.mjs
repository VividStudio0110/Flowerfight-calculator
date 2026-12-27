import {describe} from './vision.mjs'
import {deck} from './rules.mjs'

export async function train(){
  const canvas=document.createElement('canvas')
  canvas.width=260
  canvas.height=386
  const g=canvas.getContext('2d'),data=[]
  for(const card of deck){
    const img=new Image()
    img.src=card.src
    await img.decode()
    for(const [sx,sy,skew,cover,blur=0] of [[1,1,0,0],[.72,.72,0,0],[.82,1,.13,1],[.92,.86,-.14,-1],[.65,.59,.04,0,.7],[.87,.78,-.05,0,1.1]]){
      g.resetTransform()
      g.fillStyle='#696455'
      g.fillRect(0,0,260,386)
      g.setTransform(sx,0,skew,sy,130,193)
      g.filter=blur?`blur(${blur}px) contrast(.82)`:"none"
      g.drawImage(img,-100,-163,200,326)
      g.filter="none"
      if(cover){
        g.fillStyle='#ae4934'
        g.fillRect(cover>0?51:-100,-163,49,326)
      }
      const {points,bytes,cols}=describe(canvas)
      points.forEach(({x,y},i)=>{
        const v=(y-193)/sy,u=(x-130-skew*v)/sx
        if(Math.abs(u)>98||Math.abs(v)>161||cover*u>40)return
        data.push(card.id,Math.round(u+100),Math.round((v+163)/2),...bytes.slice(i*cols,(i+1)*cols))
      })
    }
  }
  return new Uint8Array(data)
}
