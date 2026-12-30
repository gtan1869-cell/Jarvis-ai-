
import * as THREE from
"https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

const canvas=document.getElementById("jarvisCatCanvas");
const stage=document.getElementById("catStage");

if(canvas && stage){
 const scene=new THREE.Scene();
 const camera=new THREE.PerspectiveCamera(35,1,.1,100);
 camera.position.set(0,1.4,7);
 camera.lookAt(0,1.6,0);

 const renderer=new THREE.WebGLRenderer({
  canvas,alpha:true,antialias:true
 });
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
 renderer.outputColorSpace=THREE.SRGBColorSpace;

 scene.add(new THREE.HemisphereLight(0xffffff,0x553322,2));
 const light=new THREE.DirectionalLight(0xffffff,3);
 light.position.set(-3,5,6);
 scene.add(light);

 const mat=(color)=>new THREE.MeshStandardMaterial({color,roughness:.75});
 const orange=mat(0xe98232), green=mat(0x159447);
 const black=mat(0x171d25), white=mat(0xffffff);
 const dark=mat(0x171018), pink=mat(0xf28b91);

 const cat=new THREE.Group(); scene.add(cat);

 function ball(parent,m,x,y,z,a,b,c){
  const o=new THREE.Mesh(new THREE.SphereGeometry(1,24,18),m);
  o.position.set(x,y,z); o.scale.set(a,b,c);
  parent.add(o); return o;
 }
 function rod(parent,m,x,y,z,a,b,h){
  const o=new THREE.Mesh(new THREE.CylinderGeometry(a,b,h,24),m);
  o.position.set(x,y,z); parent.add(o); return o;
 }

 // Legs and shoes
 rod(cat,black,-.2,.48,0,.16,.17,.75);
 rod(cat,black,.2,.48,0,.16,.17,.75);
 ball(cat,black,-.2,.12,.08,.22,.13,.34);
 ball(cat,black,.2,.12,.08,.22,.13,.34);

 // Green shirt
 rod(cat,green,0,1.43,0,.43,.53,1.05);

 // Arms
 const arm=rod(cat,orange,.56,1.43,0,.14,.13,.83);
 arm.rotation.z=.23;
 rod(cat,orange,-.56,1.43,0,.14,.13,.83);
 ball(cat,orange,.62,1,.03,.16,.16,.16);

 // Head
 const head=new THREE.Group();
 head.position.y=2.35; cat.add(head);
 ball(head,orange,0,.28,0,.69,.66,.58);

 for(const x of [-.44,.44]){
  const ear=new THREE.Mesh(new THREE.ConeGeometry(.23,.58,4),orange);
  ear.position.set(x,.91,0); head.add(ear);
  ball(head,pink,x,.78,.17,.105,.24,.055);
 }

 const eyes=[];
 for(const x of [-.25,.25]){
  const eye=ball(head,white,x,.36,.49,.17,.21,.075);
  eyes.push(eye);
  ball(head,dark,x,.36,.555,.085,.12,.035);
  ball(head,white,x-.025,.405,.59,.035,.04,.018);
 }
 ball(head,pink,0,.08,.59,.075,.055,.045);
 ball(head,dark,0,-.055,.57,.045,.09,.025);

 // Curved tail
 const curve=new THREE.CatmullRomCurve3([
  new THREE.Vector3(0,.65,-.15),
  new THREE.Vector3(.65,.8,-.3),
  new THREE.Vector3(.85,1.25,-.3),
  new THREE.Vector3(.62,1.55,-.25)
 ]);
 cat.add(new THREE.Mesh(new THREE.TubeGeometry(curve,24,.09,10,false),orange));

 function resize(){
  const w=canvas.clientWidth||250,h=canvas.clientHeight||290;
  renderer.setSize(w,h,false);
  camera.aspect=w/h; camera.updateProjectionMatrix();
 }
 resize();
 if(window.ResizeObserver) new ResizeObserver(resize).observe(canvas);

 const clock=new THREE.Clock();
 function animate(){
  requestAnimationFrame(animate);
  const t=clock.getElapsedTime();
  const thinking=stage.classList.contains("thinking");
  cat.position.y=Math.sin(t*2)*.05;
  head.rotation.y=Math.sin(t)*.12;
  head.rotation.z=thinking?Math.sin(t*9)*.12:Math.sin(t*1.5)*.025;
  arm.rotation.z=.23+(window.speechSynthesis?.speaking?Math.sin(t*9)*.16:0);
  const blink=Math.sin(t*1.25)>.992;
  eyes.forEach(e=>e.scale.y=blink?.025:.21);
  renderer.render(scene,camera);
 }
 animate();
}
