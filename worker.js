async function initialize(){
  importScripts('./vendor/opencv.js')
  const [{classifier},response]=await Promise.all([import('./vision.mjs'),fetch('./model.bin')])
  if(!response.ok)throw Error('Model unavailable')
  const bytes=new Uint8Array(await response.arrayBuffer())
  if(!cv.Mat)await new Promise(resolve=>cv.onRuntimeInitialized=resolve)
  const classify=classifier(bytes)
  self.onmessage=({data})=>{
    try{postMessage({hits:classify(data)})}
    catch(error){console.error(error);postMessage({failed:true})}
  }
  postMessage({ready:true})
}
initialize().catch(error=>{console.error(error);postMessage({failed:true})})
