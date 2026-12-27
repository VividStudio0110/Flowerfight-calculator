from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 t=b.new_page(viewport=dict(width=390,height=844))
 t.on('console',lambda m:print(m.text[:220],flush=True))
 t.on('pageerror',lambda e:print(e))
 t.add_init_script("""navigator.mediaDevices.getUserMedia=async()=>{
 const c=document.createElement('canvas');c.width=640;c.height=480
 const g=c.getContext('2d')
 window.clearFeed=()=>{g.resetTransform();g.fillStyle='#574444';g.fillRect(0,0,640,480)}
 clearFeed()
 for(const [j,id] of ['03','04','07'].entries()){
 let img=new Image();img.src='cards/m'+id+'-01.svg';await img.decode()
 g.resetTransform();g.translate(320+(j-1)*141,230);g.rotate((j-1)*.23+.04)
 g.transform(.94,.03,.06,1,0,0);g.drawImage(img,-95,-155,190,310)
 }
 return c.captureStream(10)
 }""")
 t.goto('http://127.0.0.1:8080')
 t.wait_for_function('!scan.disabled')
 t.click('#scan')
 t.evaluate('clearFeed()')
 t.wait_for_function('!scan.disabled')
 print(t.inner_text('#hand'))
 t.get_by_role('button',name='암행어사',exact=True).click()
 assert t.locator('#hand .lit').all_text_contents()==['4월 열','7월 열']
 t.click('#scan')
 t.wait_for_function('!scan.disabled')
 assert t.locator('#hand canvas').count()==0
 t.click('#toggle')
 assert t.evaluate('!document.querySelector("video").srcObject')
 print('passed')
