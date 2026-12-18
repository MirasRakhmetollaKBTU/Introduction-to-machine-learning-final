import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
export function install(app){
 const root=document.querySelector('main'),bank=document.querySelector('.bank')
 let renderer
 try{renderer=new T.WebGLRenderer({alpha:true,antialias:true})}catch{return}
 renderer.setPixelRatio(Math.min(devicePixelRatio,2))
 root.append(renderer.domElement)
 const scene=new T.Scene(),cam=new T.OrthographicCamera(0,1,0,-1,1,500)
 cam.position.z=300
 const light=new T.DirectionalLight(0xfff8ed,3)
 light.position.set(-3,5,4)
 scene.add(light,new T.HemisphereLight(0xffffff,0xa79c87,1.75))
 function part(g,geo,color,x=0,y=0,z=0){
 let m=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.54,metalness:.18}))
 m.position.set(x,y,z);g.add(m);return m}
 const box=(x,y,z,r)=>new RoundedBoxGeometry(x,y,z,2,r)
 const disk=(g,r,z,c)=>{let m=part(g,new T.CylinderGeometry(r,r+1,5,48),c,0,0,z);m.rotation.x=Math.PI/2;return m}
 let items=Array.from(root.querySelectorAll('.mechanism'),(el,i)=>{
 let g=new T.Group(),m=new T.Group(),kind=app.kind(i)
 scene.add(g);g.add(m)
 if(kind==='lever'){
 part(m,box(39,21,13,3),0x292b28)
 part(m,box(35,2,1,.4),0xefdfc0,0,0,7)
 m.rotation.x=.22
 }else if(kind==='dial'){
 disk(g,26,0,0x77756b);disk(m,23,5,0x222522);disk(m,19,9,0x373932)
 part(m,box(3,15,2,.5),0xffe3ae,0,11,13)
 for(let j=0;j<25;j++){let a=j*Math.PI*2/25;part(m,box(2,3,4,.5),0x191b19,22*Math.sin(a),22*Math.cos(a),6).rotation.z=-a}
 }else{
 disk(g,17,0,0x939084);disk(g,12,4,0x252622)
 part(m,box(11,30,12,5),0xb5b4ad,0,13,11)
 part(m,box(16,19,16,6),0xa03323,0,26,14)
 }
 return {el,i,m,g,kind}})
 const plates=[...root.querySelectorAll('h2')].map(el=>{
   const surface=document.createElement('canvas'),ctx=surface.getContext('2d')
   const texture=new T.CanvasTexture(surface)
   texture.colorSpace=T.SRGBColorSpace
   const mesh=new T.Mesh(new T.BoxGeometry(1,1,2),new T.MeshBasicMaterial({map:texture}))
   scene.add(mesh)
   return ()=> {
     const r=el.getBoundingClientRect(),base=root.getBoundingClientRect()
     const css=getComputedStyle(el)
     const title=el.tagName==='H2'
     const text=title?el.textContent.toUpperCase():el.textContent
     surface.width=r.width*2;surface.height=r.height*2
     ctx.scale(2,2)
     ctx.font=(title?'bold ':'')+css.fontSize+' Arial'
     mesh.visible=r.width>600||title&&r.width>400
     el.style.opacity=mesh.visible?'0':'1'
     if(!mesh.visible)return
     const grad=ctx.createLinearGradient(0,0,0,r.height)
     grad.addColorStop(0,'#eee9da');grad.addColorStop(1,'#ddd7c8')
     ctx.fillStyle=grad;ctx.fillRect(0,0,r.width,r.height)
     ctx.textBaseline='middle'
     for(const [offset,col] of [[1,'#fffdf4'],[-1,'#574538'],[0,title?'#ad392a':'#41433f']]){
       ctx.fillStyle=col;ctx.fillText(text,title?0:12,r.height/2+offset,r.width-16)
     }
     texture.needsUpdate=true
     mesh.scale.set(r.width,r.height,1)
     mesh.position.set(r.left-base.left+r.width/2-1,base.top-r.top-r.height/2+1,0)
   }
 })
 let frame=0
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 function animate(){
   frame=0
   let again=false
   for(const item of items){
     const {m,i,kind}=item
     const goal=app.ratio(i)
     if(item.v===undefined||reduced.matches||Math.abs(goal-item.v)<.0004)item.v=goal
     else {item.v+=(goal-item.v)*(kind==='lever'?.32:.21);again=true}
     if(kind==='lever')m.position.y=(item.v-.5)*88
     else if(kind==='toggle'){
       m.rotation.x=(1-item.v)*Math.PI
       m.position.z=31*(1-item.v)
     }else m.rotation.z=(.5-item.v)*4.54
   }
   renderer.render(scene,cam)
   if(again)frame=requestAnimationFrame(animate)
 }
 function refresh(){if(!frame)frame=requestAnimationFrame(animate)}
 function draw(){
 let rect=root.getBoundingClientRect(),w=root.clientWidth,h=bank.offsetTop+bank.offsetHeight
 renderer.setSize(w,h);cam.right=w;cam.bottom=-h;cam.updateProjectionMatrix()
 for(let {el,g} of items){
 const r=el.getBoundingClientRect()
 g.position.set(r.left-rect.left+r.width/2-1,rect.top-r.top-r.height/2+1,0)
 }
 plates.forEach(update=>update())
 refresh();root.classList.add('rendered')
 }
 new ResizeObserver(draw).observe(bank)
 new MutationObserver(refresh).observe(bank,{attributes:true,subtree:true,attributeFilter:['style']})
 renderer.domElement.onwebglcontextlost=()=>{root.classList.remove('rendered');root.querySelectorAll('h2').forEach(e=>e.style.opacity='1')}
 draw()
}
