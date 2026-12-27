// Sparse colour landmarks, in units of 1/200 of a card width. Only the
// exposed portions are required. Each colour group has its own quorum.
const motifs=[
  // Blue wing tips, yellow butterfly wings, white gap and black peony leaves.
  [10,[
    [1,2,[30,56,42,43,61,40]],
    [2,3,[30,72,46,69,72,54,87,88,62,201]],
    [3,4,[11,14,85,11,49,159,36,188,7,55]],
    [4,2,[34,112,68,109,82,63]],
    [5,2,[30,141,52,136,68,132]]
  ]],
  // Plum blossom centres, scarlet petals, ribbon and dark branches.
  [3,[
    [2,2,[48,172,121,128,97,254]],
    [3,7,[27,12,143,10,45,133,134,148,89,102,122,212,28,56,177,88,194,234]],
    [4,3,[54,109,124,77,162,141,132,226,159,175]],
    [5,1,[22,118,92,54]]
  ]],
  // Cuckoo's head and wings against a red crescent and white sky.
  [6,[
    [2,5,[49,120,73,116,84,75,113,46,131,102,80,149]],
    [3,4,[39,12,119,15,7,58,40,63,53,80]],
    [4,4,[57,42,35,99,113,76,69,171,43,147]],
    [5,1,[158,37,39,172]]
  ]]
]
function colour(r,g,b){
  if(b>r*1.18&&b>g*1.08&&b>50)return 1
  if(r>95&&g>.51*r&&g<1.09*r&&b<.53*g)return 2
  if(r>85&&g<.49*r&&b<.55*r)return 3
  if(g>100&&b>.55*g&&g>.62*r)return 4
  return Math.max(r,g,b)<105?5:0
}
export function motifMatches({data,width,height}){
  const labels=new Uint8Array(width*height)
  const anchors=[[],[],[]]
  for(let i=0;i<labels.length;i++){
    const k=4*i
    const v=labels[i]=colour(data[k],data[k+1],data[k+2])
    if((v===1||v===2)&&i%width%4===0&&Math.floor(i/width)%4===0)anchors[v].push(i)
  }
  const found=[]
  for(const [id,groups] of motifs){
    const [first,,[ax,ay]]=groups[0]
    if(!anchors[first].length||anchors[first].length>labels.length/100)continue
    let best
    for(let w=84;w<=Math.min(width*1.2,height*1.3);w*=1.08){
      for(let deg=-180;deg<180;deg+=5){
        const a=Math.cos(deg*Math.PI/180)*w/200,b=Math.sin(deg*Math.PI/180)*w/200
        const offsets=groups.map(([v,min,xy])=>{
          const points=[]
          for(let i=0;i<xy.length;i+=2){
            const x=xy[i]-ax,y=xy[i+1]-ay
            points.push([Math.round(a*x-b*y),Math.round(b*x+a*y)])
          }
          return [v,min,points]
        })
        candidates:for(const index of anchors[first]){
          const x=index%width,y=(index-x)/width
          let score=0
          for(const [v,min,points] of offsets){
            let misses=points.length-min
            for(const [dx,dy] of points){
              if(x+dx>=0&&x+dx<width&&labels[index+dx+dy*width]===v)score++
              else if(--misses<0)continue candidates
            }
          }
          if(score<16||score<=(best?.score||0))continue
          const tx=x-a*ax+b*ay,ty=y-b*ax-a*ay
          // Confirm the two visible edges to reject scattered lookalike colours.
          let border=0
          for(const [u,v] of [[12,12],[45,10],[82,10],[111,10],[10,43],[10,85],[10,117]]){
            const px=Math.round(tx+a*u-b*v),py=Math.round(ty+b*u+a*v)
            if(px>=0&&px<width&&labels[py*width+px]===3)border++
          }
          if(border<5)continue
          best={id,score,w,x:tx+a*100-b*153,y:ty+b*100+a*153,matrix:[a,b,-b*.94,a*.94,tx,ty]}
        }
      }
    }
    if(best)found.push(best)
  }
  return found
}
