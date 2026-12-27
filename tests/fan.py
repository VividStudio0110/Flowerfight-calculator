from playwright.sync_api import sync_playwright

with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 t=b.new_page()
 t.goto('http://127.0.0.1:8080')
 t.add_script_tag(url='/vendor/opencv.js')
 t.wait_for_function('!!window.cv?.Mat')
 results=t.evaluate("""async()=>{
 const {deck}=await import('./rules.mjs')
 const classify=(await import('./vision.mjs')).classifier(new Uint8Array(await (await fetch('model.bin')).arrayBuffer()))
 const c=document.createElement('canvas');c.width=640;c.height=480
 const g=c.getContext('2d'),results=[]
 for(let i=0;i<4;i++){
 g.resetTransform();g.fillStyle='#574444';g.fillRect(0,0,640,480)
 const ids=[[10,3],[6,10,3],[0,4,14],[10,6]][i]
 for(const [j,id] of ids.entries()){
 let img=new Image();img.src=deck[id].src;await img.decode()
 g.resetTransform();g.translate(320+(j-1)*84,230);g.rotate((j-1)*.38+.04+(id===10?Math.PI:0));g.filter="blur(.55px) contrast(.82)"
 g.transform(.94,.03,.06,1,0,0);g.drawImage(img,-95,-155,190,310)
 }
 g.resetTransform();g.filter='none';g.fillStyle='#d88e68';g.beginPath();g.ellipse(270,366,148,65,-.27,0,Math.PI*2);g.fill()
 let start=performance.now()
 results.push([ids,classify(g.getImageData(0,0,640,480)).map(x=>[x.id,x.score]),performance.now()-start])
 }
 return results}""")
 for expected,hits,ms in results:
  assert expected==[hit[0] for hit in hits],(expected,hits)
  print(expected,round(ms),'ms')
