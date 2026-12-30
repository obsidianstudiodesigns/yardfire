// Yardfire graphics: models, materials, lighting and effects.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RGBELoader} from 'three/addons/loaders/RGBELoader.js';
import {clone as cloneSkinned} from 'three/addons/utils/SkeletonUtils.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),R=Math.random,url=p=>new URL('./assets/'+p,import.meta.url).href;
const share=o=>(o.userData.shared=true,o);
// frees what one object owns and leaves shared models and textures loaded
export const trash=g=>g.traverse(o=>{
  if(o.geometry&&!o.geometry.userData.shared)o.geometry.dispose();
  for(const m of [o.material].flat())if(m&&!m.userData.shared){if(m.map&&!m.map.userData.shared)m.map.dispose();m.dispose()}
  if(o.isInstancedMesh)o.dispose();
});

/* ---------- textures drawn in code ---------- */
function canvasTex(size,draw,srgb=true,wrap=true){
  const c=document.createElement('canvas');c.width=c.height=size;draw(c.getContext('2d'),size);
  const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;if(wrap)t.wrapS=t.wrapT=THREE.MirroredRepeatWrapping;t.anisotropy=8;return share(t);
}
function noise(x,s,base,layers){
  x.fillStyle=base;x.fillRect(0,0,s,s);
  for(const [n,alpha] of layers){
    const c=document.createElement('canvas');c.width=c.height=n;const y=c.getContext('2d'),d=y.createImageData(n,n);
    for(let i=0;i<d.data.length;i+=4){d.data[i]=d.data[i+1]=d.data[i+2]=R()*255;d.data[i+3]=255}
    y.putImageData(d,0,0);x.globalAlpha=alpha;x.imageSmoothingEnabled=true;x.drawImage(c,0,0,s,s);
  }
  x.globalAlpha=1;
}
const blob=(stops)=>canvasTex(128,(x,s)=>{const g=x.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);for(const [a,c] of stops)g.addColorStop(a,c);x.fillStyle=g;x.fillRect(0,0,s,s)},true,false);
const pits=(x,s,n,c)=>{x.fillStyle=c;for(let i=0;i<n;i++){x.globalAlpha=.2+R()*.6;x.beginPath();x.arc(R()*s,R()*s,.5+R()*R()*4,0,7);x.fill()}x.globalAlpha=1};
const T={
  concrete:canvasTex(1024,(x,s)=>{noise(x,s,'#8d8a83',[[5,.2],[17,.16],[90,.1],[512,.13]]);pits(x,s,500,'#4b4945');
    for(let i=0;i<14;i++){const g=x.createLinearGradient(0,0,0,s);g.addColorStop(0,'#3a352d00');g.addColorStop(R()*.6+.2,'#3a352d44');g.addColorStop(1,'#3a352d00');x.fillStyle=g;x.fillRect(R()*s,0,8+R()*50,s)}}),
  concreteB:canvasTex(1024,(x,s)=>{noise(x,s,'#808080',[[60,.2],[256,.25],[1024,.3]]);pits(x,s,500,'#101010')},false),
  cloth:canvasTex(512,(x,s)=>{noise(x,s,'#9a8662',[[6,.18],[60,.1],[512,.12]]);x.globalAlpha=.09;for(let i=0;i<s;i+=4){x.fillStyle=i%8?'#3b3020':'#e6d5ae';x.fillRect(i,0,2,s);x.fillRect(0,i,s,2)}}),
  clothB:canvasTex(512,(x,s)=>{noise(x,s,'#808080',[[12,.35],[128,.15]]);x.globalAlpha=.4;for(let i=0;i<s;i+=8){x.fillStyle='#000';x.fillRect(i,0,3,s);x.fillRect(0,i,s,3)}},false),
  wear:canvasTex(512,(x,s)=>noise(x,s,'#a0a0a0',[[9,.35],[50,.25],[512,.2]]),false),
  smoke:canvasTex(128,(x,s)=>{for(let i=0;i<26;i++){const a=R()*7,r=R()*s*.26,px=s/2+Math.cos(a)*r,py=s/2+Math.sin(a)*r,q=s*(.1+R()*.13),g=x.createRadialGradient(px,py,0,px,py,q);g.addColorStop(0,'#ffffff30');g.addColorStop(1,'#ffffff00');x.fillStyle=g;x.fillRect(0,0,s,s)}},true,false),
  glow:blob([[0,'#fff'],[.2,'#ffe9b8dd'],[.5,'#ff9a3c55'],[1,'#ff7a1000']]),
  flash:canvasTex(256,(x,s)=>{x.translate(s/2,s/2);x.filter='blur(5px)';for(let i=0;i<7;i++){x.rotate(6.283/7+R()*.5);const l=s*(.14+R()*.32),w=s*(.04+R()*.05),g=x.createLinearGradient(0,0,l,0);g.addColorStop(0,'#fffbe6');g.addColorStop(.4,'#ffc65ccc');g.addColorStop(1,'#ff7a1000');x.fillStyle=g;x.beginPath();x.moveTo(0,-w);x.quadraticCurveTo(l*.4,-w*.9,l,0);x.quadraticCurveTo(l*.4,w*.9,0,w);x.fill()}},true,false),
  shade:blob([[0,'#000c'],[.5,'#0007'],[1,'#0000']]),
  hole:canvasTex(64,(x,s)=>{const c=s/2;let g=x.createRadialGradient(c,c,4,c,c,c);g.addColorStop(0,'#cfc9bddd');g.addColorStop(.45,'#b9b3a7aa');g.addColorStop(1,'#b9b3a700');x.fillStyle=g;x.fillRect(0,0,s,s);x.fillStyle='#14110e';x.beginPath();for(let i=0;i<12;i++){const r=6+R()*4;x.lineTo(c+Math.cos(i*.524)*r,c+Math.sin(i*.524)*r)}x.fill()},true,false)
};
const std=o=>share(new THREE.MeshStandardMaterial(o));
for(const k of['cloth','clothB'])T[k].repeat.set(4,2.5);
const M={
  concrete:std({map:T.concrete,bumpMap:T.concreteB,bumpScale:1.2,roughness:.93}),
  sack:std({map:T.cloth,bumpMap:T.clothB,bumpScale:.5,roughness:1}),
  brick:std({color:0xd8cfc6,roughness:.95}),
  metal:std({color:0x2b2d31,metalness:.9,roughness:.62,roughnessMap:T.wear}),
  poly:std({color:0x1c1d1e,roughness:.78,bumpMap:T.wear,bumpScale:.15}),
  tan:std({color:0x7b6a4c,roughness:.72,bumpMap:T.wear,bumpScale:.15}),
  brass:std({color:0xc79a45,metalness:1,roughness:.3}),
  lens:std({color:0x401014,metalness:.6,roughness:.05,transparent:true,opacity:.35}),
  olive:std({color:0x4a5138,roughness:.7,metalness:.1,bumpMap:T.wear,bumpScale:.3}),
  white:std({color:0xe9e6dc,roughness:.6}),
  red:std({color:0xb3221c,roughness:.55}),
  cone:std({color:0xe4551b,roughness:.6}),
  rubber:std({color:0x191919,roughness:.9})
};
{const l=new THREE.TextureLoader(),t=(f,s)=>l.load(url(f),x=>{x.wrapS=x.wrapT=THREE.RepeatWrapping;x.repeat.set(.62,.62);x.anisotropy=8;if(s)x.colorSpace=THREE.SRGBColorSpace;share(x);if(s)M.brick.map=x;else{M.brick.bumpMap=x;M.brick.bumpScale=2}M.brick.needsUpdate=true});t('brick.jpg',true);t('brick_bump.jpg',false)}

/* ---------- cover and props ---------- */
const cast=o=>(o.castShadow=o.receiveShadow=true,o);
function extrude(pts,depth,bevel){
  const g=new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p=>new THREE.Vector2(...p))),{depth:depth-bevel*2,bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelOffset:-bevel,bevelSegments:2,steps:1});
  g.translate(0,0,-(depth-bevel*2)/2);return g;
}
const sackGeo=(()=>{ // a stuffed bag: fat in the middle, pinched at the ends
  const g=new THREE.SphereGeometry(.5,20,12),p=g.attributes.position,v=V();
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).multiplyScalar(2);const f=(a,e)=>Math.sign(a)*Math.abs(a)**e;p.setXYZ(i,f(v.x,.55)*.5,f(v.y,.75)*.5,f(v.z,.6)*.5)}
  g.computeVertexNormals();return share(g)})();
export function shadeBlob(w,d,o=1){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),new THREE.MeshBasicMaterial({map:T.shade,transparent:true,opacity:o,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.y=.006;m.renderOrder=-1;return m}
export function coverModel(c,i){
  const g=new THREE.Group(),long=c.w>=c.d,len=long?c.w:c.d,t=long?c.d:c.w,h=c.h;
  if(h>1.5){
    const w=extrude([[-len/2,0],[len/2,0],[len/2,h-.07],[-len/2,h-.07]],t*.72,.006),P=w.attributes.position,N=w.attributes.normal;
    for(let i=0;i<P.count;i++)w.attributes.uv.setXY(i,Math.abs(N.getX(i))>.6?P.getZ(i):P.getX(i),P.getY(i)); // keep courses level on the ends
    const b=cast(new THREE.Mesh(w,M.brick));
    const cap=cast(new THREE.Mesh(new RoundedBoxGeometry(len+.05,.08,t*.9,2,.012),M.concrete));cap.position.y=h-.04;g.add(b,cap);
  }else if(i>=4){
    const rows=8,rh=h/rows,sl=.46,n=Math.max(2,Math.round(len/sl)),m=cast(new THREE.InstancedMesh(sackGeo,M.sack,rows*(n+1))),q=new THREE.Matrix4(),e=new THREE.Euler(),k=new THREE.Quaternion(),col=new THREE.Color();let u=0;
    for(let r=0;r<rows;r++){const off=r%2,cnt=off?n+1:n;for(let j=0;j<cnt;j++){
      const end=off&&(j===0||j===n),w=len/n*(end?.55:1.04),x=off?(j===0?-len/2+w/2:j===n?len/2-w/2:-len/2+j*len/n):-len/2+(j+.5)*len/n;
      k.setFromEuler(e.set((R()-.5)*.08,(R()-.5)*.1,(R()-.5)*.06));q.compose(V(x,(r+.5)*rh,(R()-.5)*.03),k,V(w,rh*1.32,t*(.98-r*.02)));m.setMatrixAt(u,q);m.setColorAt(u++,col.setHSL(.1,.05+R()*.14,.66+R()*.22))}}
    m.count=u;m.computeBoundingSphere();g.add(m);
  }else{
    const a=t/2,geo=extrude([[-a,0],[a,0],[a,.09],[a*.62,.3],[a*.4,h],[-a*.4,h],[-a*.62,.3],[-a,.09]],len,.014);geo.rotateY(Math.PI/2);
    g.add(cast(new THREE.Mesh(geo,M.concrete)));
    for(const s of[-1,1]){const hook=cast(new THREE.Mesh(new THREE.TorusGeometry(.032,.008,8,16,Math.PI),M.metal));hook.position.set(s*len*.28,h-.005,0);g.add(hook)}
  }
  if(!long)g.rotation.y=Math.PI/2;g.add(shadeBlob(len*1.25,t*3,.8));g.position.set(c.x,0,c.z);return g;
}
export function pickupModel(kind){
  const g=new THREE.Group(),add=(geo,m,x,y,z)=>{const o=cast(new THREE.Mesh(geo,m));o.position.set(x,y,z);g.add(o);return o};
  if(kind==='hp'){
    add(new RoundedBoxGeometry(.36,.24,.14,3,.025),M.white,0,0,0);add(new THREE.BoxGeometry(.365,.012,.145),M.rubber,0,.03,0);
    for(const s of[-1,1]){add(new THREE.BoxGeometry(.12,.036,.004),M.red,0,-.03,s*.071);add(new THREE.BoxGeometry(.036,.12,.004),M.red,0,-.03,s*.071)}
    add(new THREE.TorusGeometry(.05,.01,8,16,Math.PI),M.rubber,0,.12,0);
  }else{
    add(new RoundedBoxGeometry(.34,.2,.17,2,.012),M.olive,0,0,0);add(new RoundedBoxGeometry(.36,.035,.19,2,.01),M.olive,0,.1,0);
    const h=add(new THREE.TorusGeometry(.07,.008,8,16,Math.PI),M.metal,0,.115,0);h.scale.y=.5;add(new THREE.BoxGeometry(.03,.07,.012),M.metal,.1,.07,.09);
    for(let i=0;i<4;i++)add(new THREE.CylinderGeometry(.011,.011,.09,10),M.brass,-.09+i*.028,.0,.09);
  }
  return g;
}
export function coneModel(){
  const g=new THREE.Group(),c=cast(new THREE.Mesh(new THREE.CylinderGeometry(.025,.12,.42,20),M.cone));c.position.y=.23;
  const b=cast(new THREE.Mesh(new RoundedBoxGeometry(.32,.035,.32,2,.01),M.rubber));b.position.y=.018;
  const s=new THREE.Mesh(new THREE.CylinderGeometry(.056,.081,.11,20,1,true),M.white);s.position.y=.27;g.add(c,b,s,shadeBlob(.55,.55,.7));return g;
}

/* ---------- rifle ---------- */
const RIFLE=(()=>{
  const by={metal:[],poly:[],tan:[],lens:[]};
  const put=(k,g)=>by[k].push(g.index?g.toNonIndexed():g);
  const side=(k,pts,th,b=.003)=>{const g=extrude(pts,th,b);g.rotateY(Math.PI/2);put(k,g)};
  const box=(k,w,h,l,x,y,f,r=.002)=>{const g=new RoundedBoxGeometry(w,h,l,2,r);g.translate(x,y,-f);put(k,g)};
  const tube=(k,r1,r2,l,y,f,seg=18,open=false,x=0)=>{const g=new THREE.CylinderGeometry(r1,r2,l,seg,1,open);g.rotateX(-Math.PI/2);g.translate(x,y,-f);put(k,g)};
  side('metal',[[-.1,.018],[.125,.018],[.125,.052],[.115,.06],[-.09,.06],[-.1,.05]],.042);
  side('metal',[[-.1,-.004],[-.085,-.014],[.035,-.014],[.035,-.03],[.105,-.03],[.115,.02],[-.1,.02]],.036);
  side('poly',[[-.062,-.01],[-.018,-.01],[-.03,-.05],[-.034,-.105],[-.074,-.108],[-.078,-.09]],.03,.006);
  side('tan',[[.042,-.02],[.1,-.02],[.108,-.075],[.126,-.14],[.078,-.153],[.055,-.08]],.026,.003);
  for(let i=0;i<4;i++)box('metal',.028,.004,.05,0,-.05-i*.024,.077+i*.006,.001);
  side('poly',[[-.13,.05],[-.3,.054],[-.312,.05],[-.312,-.068],[-.296,-.07],[-.25,-.022],[-.17,.004],[-.13,.008]],.034,.006);
  tube('metal',.014,.014,.1,.035,-.12);box('poly',.038,.12,.012,0,-.008,-.314,.004);
  side('metal',[[-.02,-.014],[.035,-.014],[.035,-.018],[.028,-.044],[-.008,-.044],[-.018,-.018]],.006,.001);
  const hg=new THREE.CylinderGeometry(.029,.029,.23,8);hg.rotateY(Math.PI/8);hg.rotateX(-Math.PI/2);hg.translate(0,.036,-.24);put('tan',hg);
  for(let i=0;i<22;i++)box('metal',.021,.006,.0085,0,.067,-.075+i*.0195,.001);
  box('metal',.017,.006,.43,0,.062,.13,.001);
  for(const s of[-1,1])for(let i=0;i<4;i++){box('poly',.004,.012,.036,s*.0275,.036,.165+i*.05,.0015)}
  tube('metal',.0085,.0085,.16,.036,.42);tube('metal',.013,.013,.035,.036,.385);tube('metal',.0135,.0125,.055,.036,.51);
  for(let i=0;i<3;i++)tube('poly',.0142,.0142,.004,.036,.493+i*.014);
  box('metal',.006,.03,.012,0,.085,.335,.001);box('metal',.016,.012,.05,.024,.045,.0,.002);box('metal',.012,.009,.03,-.024,.052,-.05,.002);
  box('metal',.03,.014,.07,0,.077,-.01,.003);tube('metal',.021,.021,.075,.103,-.01,22,true);tube('metal',.0185,.0185,.075,.103,-.01,22,true);
  tube('lens',.0184,.0184,.002,.103,.022,22);
  for(const s of[-1,1]){const r=new THREE.TorusGeometry(.0198,.0024,8,22);r.translate(0,.103,.01+s*.0375);put('metal',r)}
  return Object.entries(by).map(([k,l])=>[share(mergeGeometries(l)),k]);
})();
export function gunModel(){
  const g=new THREE.Group();for(const [geo,k] of RIFLE)g.add(cast(new THREE.Mesh(geo,M[k])));
  const f=new THREE.Group();f.position.set(0,.036,-.56);
  const sp=(s,map)=>{const o=new THREE.Sprite(new THREE.SpriteMaterial({map,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));o.scale.setScalar(s);f.add(o);return o};
  f.userData.star=sp(.26,T.flash);sp(.2,T.glow);f.visible=false;g.add(f);g.userData.flash=f;return g;
}

/* ---------- soldiers ---------- */
let soldier=null;
export const hasSoldier=()=>!!soldier;
export const ready=new GLTFLoader().loadAsync(url('soldier.glb')).then(g=>{
  g.scene.traverse(o=>{if(o.isMesh){share(o.geometry);for(const m of[o.material]){m.userData.shared=true;if(m.map){share(m.map);m.map.anisotropy=8}}}});soldier=g;return true;
}).catch(()=>false);
const a_=V(),b_=V(),c_=V(),d_=V(),e_=V(),q_=new THREE.Quaternion(),p_=new THREE.Quaternion();
function swing(bone,from,to){ // turn a bone so direction "from" points along "to"
  q_.setFromUnitVectors(from.normalize(),to.normalize());bone.getWorldQuaternion(p_);p_.premultiply(q_);
  bone.parent.getWorldQuaternion(q_).invert();bone.quaternion.copy(q_.multiply(p_));bone.updateWorldMatrix(false,true);
}
function reach(up,low,end,target,pole){ // two-bone limb solver
  up.getWorldPosition(a_);low.getWorldPosition(b_);end.getWorldPosition(c_);
  const l1=a_.distanceTo(b_),l2=b_.distanceTo(c_),dir=d_.copy(target).sub(a_),d=Math.min(Math.max(dir.length(),.05),(l1+l2)*.998);dir.normalize();
  const x=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-x*x)),n=e_.copy(pole).addScaledVector(dir,-pole.dot(dir)).normalize();
  const knee=V().copy(a_).addScaledVector(dir,x).addScaledVector(n,h),tip=V().copy(a_).addScaledVector(dir,d);
  swing(up,b_.sub(a_),knee.clone().sub(a_));low.getWorldPosition(b_);end.getWorldPosition(c_);swing(low,c_.sub(b_),tip.sub(b_));
}
const SC=.9;
export function makeSoldier(color){
  const root=new THREE.Group(),m=cloneSkinned(soldier.scene),mats=[];m.scale.setScalar(SC);
  m.traverse(o=>{if(o.isMesh){cast(o);o.frustumCulled=false;const k=o.material=o.material.clone();k.userData={};k.roughness=o.name.includes('visor')?.12:.82;k.metalness=o.name.includes('visor')?.6:.05;
    k.color.lerp(new THREE.Color(color),o.name.includes('visor')?.7:.38);mats.push(k)}});
  const B={};m.traverse(o=>{if(o.isBone)B[o.name.replace(/^mixamorig:?/,'')]=o});
  const mix=new THREE.AnimationMixer(m),act={};for(const n of['Idle','Walk','Run']){act[n]=mix.clipAction(THREE.AnimationClip.findByName(soldier.animations,n));act[n].play();act[n].setEffectiveWeight(n==='Idle'?1:0)}mix.update(R()*2);
  const gun=gunModel();
  root.add(m);const blobs=shadeBlob(.9,.9,.75);root.add(blobs);
  const keep=Object.values(B).map(b=>[b,b.quaternion.clone(),b.position.clone()]);
  return {root,m,mats,B,keep,mix,act,gun,blobs,sp:0,last:null,fall:0};
}
const fw=V(),rt=V(),tg=V(),pole=V(),lf=V(),rf=V(),lq=new THREE.Quaternion(),rq=new THREE.Quaternion();
// pos: phone position. The body stands .25 m behind it, matching the hit test.
export function poseSoldier(s,pos,yaw,pitch,dt,dead){
  fw.set(-Math.sin(yaw),0,-Math.cos(yaw));rt.set(Math.cos(yaw),0,-Math.sin(yaw));
  if(!s.last)s.last=pos.clone();
  const vx=(pos.x-s.last.x)/Math.max(dt,.001),vz=(pos.z-s.last.z)/Math.max(dt,.001);s.last.copy(pos);
  let v=Math.hypot(vx,vz);if(v>9)v=0;s.sp+=(v-s.sp)*Math.min(1,dt*8);s.back=(vx*fw.x+vz*fw.z)<-.2;
  const w=Math.min(1,s.sp/1),r=Math.min(1,Math.max(0,(s.sp-1.6)/1.4)),A=s.act;
  A.Idle.setEffectiveWeight(1-w);A.Walk.setEffectiveWeight(w*(1-r));A.Run.setEffectiveWeight(w*r);
  const ts=Math.max(.6,s.sp/1.5)*(s.back?-1:1);A.Walk.timeScale=ts;A.Run.timeScale=Math.max(.7,s.sp/3.6)*(s.back?-1:1);
  // the mixer skips unchanged tracks, so undo our own bone edits first
  for(const [b,q,p] of s.keep){b.quaternion.copy(q);b.position.copy(p)}
  s.mix.update(dt);for(const [b,q,p] of s.keep){q.copy(b.quaternion);p.copy(b.position)}
  s.fall+=((dead?1:0)-s.fall)*(dead?Math.min(1,dt*5):1);
  s.root.position.set(pos.x-fw.x*.25,0,pos.z-fw.z*.25);s.root.rotation.set(0,yaw,0);s.m.rotation.x=0;s.m.position.set(0,0,0);
  const B=s.B,crouch=dead?0:Math.min(.62,Math.max(0,1.36-pos.y));
  s.root.updateMatrixWorld(true);
  if(crouch>.02){
    B.LeftFoot.getWorldPosition(lf).addScaledVector(fw,crouch*.4);B.RightFoot.getWorldPosition(rf).addScaledVector(fw,-crouch*.45);B.LeftFoot.getWorldQuaternion(lq);B.RightFoot.getWorldQuaternion(rq);
    B.Hips.position.z-=crouch*100/SC;B.Hips.updateWorldMatrix(false,true);pole.copy(fw).setY(.35).addScaledVector(rt,-.15);reach(B.LeftUpLeg,B.LeftLeg,B.LeftFoot,lf,pole);pole.copy(fw).setY(.1).addScaledVector(rt,.25);reach(B.RightUpLeg,B.RightLeg,B.RightFoot,rf,pole);
    for(const [f,q] of[[B.LeftFoot,lq],[B.RightFoot,rq]]){f.parent.getWorldQuaternion(p_).invert();f.quaternion.copy(p_.multiply(q));f.updateWorldMatrix(false,true)}
  }
  // lean the chest into the aim, turned side-on to the rifle
  for(const [n,p,y] of[['Spine',.28,-.12],['Spine1',.28,-.14],['Spine2',.24,-.14],['Neck',.12,.2],['Head',.1,.18]]){
    const b=B[n];b.getWorldQuaternion(p_);p_.premultiply(q_.setFromAxisAngle(rt,pitch*p)).premultiply(q_.setFromAxisAngle(V(0,1,0),y));b.parent.getWorldQuaternion(q_).invert();b.quaternion.copy(q_.multiply(p_));b.updateWorldMatrix(false,true);
  }
  B.RightArm.getWorldPosition(tg);
  s.gun.position.copy(tg).addScaledVector(rt,-.055).addScaledVector(fw,.3*Math.cos(pitch)).add(V(0,.035+.3*Math.sin(pitch),0));s.gun.rotation.set(pitch,yaw,0,'YXZ');s.gun.updateMatrixWorld(true);
  const wrist=(b,q)=>{b.getWorldQuaternion(p_);b.parent.getWorldQuaternion(q_).invert();b.quaternion.copy(q_.multiply(p_.premultiply(q)));b.updateWorldMatrix(false,true)};
  tg.set(.012,-.075,.085).applyMatrix4(s.gun.matrixWorld);pole.copy(rt).multiplyScalar(.75).setY(-1);reach(B.RightArm,B.RightForeArm,B.RightHand,tg,pole);
  tg.set(-.03,-.035,-.13).applyMatrix4(s.gun.matrixWorld);pole.copy(rt).multiplyScalar(-.45).setY(-1);reach(B.LeftArm,B.LeftForeArm,B.LeftHand,tg,pole);
  for(const n of['Index','Middle','Ring','Pinky'])for(const [sd,k] of[['Left',.7],['Right',.95]])for(let i=1;i<4;i++){const b=B[sd+'Hand'+n+i];if(b)b.rotation.set(k,0,0)}
  if(s.fall>.01){ // topple backwards about the heels
    const f=s.fall;s.root.rotation.set(0,yaw,0);s.root.updateMatrixWorld(true);const inv=s.root.matrixWorld.clone().invert(),gm=s.gun.matrixWorld.clone().premultiply(inv);
    s.root.rotation.set(f*1.5,yaw,0,'YXZ');s.root.position.y=f*.1;s.root.updateMatrixWorld(true);gm.premultiply(s.root.matrixWorld).decompose(s.gun.position,s.gun.quaternion,s.gun.scale);s.gun.scale.setScalar(1);
  }
  s.blobs.visible=s.fall<.3;
}

/* ---------- light ---------- */
export function setupLight(renderer,scene){
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
  const sun=new THREE.DirectionalLight(0xfff1dc,2.2),fill=new THREE.HemisphereLight(0xdfeaff,0x5b5346,.5);sun.position.set(4,9,5);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0004;sun.shadow.normalBias=.02;sun.shadow.radius=4;
  scene.add(sun,sun.target,fill);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(60,60),new THREE.ShadowMaterial({opacity:.42}));ground.rotation.x=-Math.PI/2;ground.position.y=.003;ground.receiveShadow=true;ground.renderOrder=-2;scene.add(ground);
  new RGBELoader().loadAsync(url('sky.hdr')).then(t=>{const p=new THREE.PMREMGenerator(renderer);scene.environment=p.fromEquirectangular(t).texture;t.dispose();p.dispose()}).catch(()=>{fill.intensity=1.8});
  const muzzle=[0,1].map(()=>{const l=new THREE.PointLight(0xffb45e,0,7,2);scene.add(l);return l});
  const c=document.createElement('canvas');c.width=16;c.height=12;const x=c.getContext('2d',{willReadFrequently:true}),cur={l:.5,r:1,g:1,b:1},want={...cur};let next=0;
  const api={sun,ground,muzzle,
    size(h){const s=sun.shadow.camera,k=h*1.15+1;Object.assign(s,{left:-k,right:k,top:k,bottom:-k,near:.5,far:30+h});sun.position.set(.38,.86,.42).multiplyScalar(12+h);s.updateProjectionMatrix()},
    flash(p,i){const l=muzzle[i];l.position.copy(p);l.intensity=2.6;l.userData.t=performance.now()},
    // copy brightness and colour cast from the camera picture
    update(t,video){
      for(const l of muzzle)if(l.intensity&&t-l.userData.t>45)l.intensity=0;
      if(t>next&&video&&video.videoWidth){next=t+350;try{x.drawImage(video,0,0,16,12);const d=x.getImageData(0,0,16,12).data;let r=0,g=0,b=0;for(let i=0;i<d.length;i+=4){r+=d[i];g+=d[i+1];b+=d[i+2]}const n=d.length/4*255;r/=n;g/=n;b/=n;const l=.3*r+.59*g+.11*b+.001;
        const tint=v=>Math.min(1.25,Math.max(.8,1+(v/l-1)*.45));Object.assign(want,{l,r:tint(r),g:tint(g),b:tint(b)})}catch{}}
      for(const k in cur)cur[k]+=(want[k]-cur[k])*.04;api.apply();
    },
    apply(){const e=Math.min(1.7,Math.max(.22,cur.l*2.05));sun.intensity=2.2*e;fill.intensity=.5*e;sun.color.setRGB(cur.r,cur.g*.96,cur.b*.88);fill.color.setRGB(cur.r*.9,cur.g*.95,cur.b);ground.material.opacity=.24+.24*Math.min(1,cur.l*1.6);api.env=e*.85},
    env:.85,want
  };
  api.size(5);return api;
}

/* ---------- effects ---------- */
export function makeFx(scene){
  const L=[],holes=[],ray=new THREE.Raycaster(),holeGeo=share(new THREE.PlaneGeometry(.075,.075)),holeMat=share(new THREE.MeshBasicMaterial({map:T.hole,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4})),shellGeo=share(new THREE.CylinderGeometry(.0045,.005,.026,8));
  const add=(o,life,step)=>{scene.add(o);L.push({o,t:0,life,step});return o};
  const kill=f=>{scene.remove(f.o);trash(f.o)};
  const puff=(p,vel,size,grow,life,color,op)=>{
    const s=new THREE.Sprite(new THREE.SpriteMaterial({map:T.smoke,color,transparent:true,opacity:op,depthWrite:false,rotation:R()*6}));s.position.copy(p);s.scale.setScalar(size);
    add(s,life,(f,dt,k)=>{s.position.addScaledVector(vel,dt);vel.multiplyScalar(1-dt*2.5);s.scale.setScalar(size+grow*Math.sqrt(k));s.material.opacity=op*(1-k)})};
  const spark=(p,n)=>{const v=n.clone().multiplyScalar(1.5+R()*2.5).add(V(R()-.5,R()*.8,R()-.5).multiplyScalar(2.6)),m=new THREE.Mesh(new THREE.BoxGeometry(.004,.004,.05),new THREE.MeshBasicMaterial({color:0xffc873,transparent:true,blending:THREE.AdditiveBlending,toneMapped:false}));m.position.copy(p);
    add(m,.16+R()*.22,(f,dt,k)=>{v.y-=9*dt;m.position.addScaledVector(v,dt);m.lookAt(d_.copy(m.position).add(v));m.material.opacity=1-k})};
  return {
    shot(from,to){ // tracer streak
      const d=from.distanceTo(to);if(d<.4)return;const len=Math.min(1.6,d*.5),dir=to.clone().sub(from).normalize(),m=new THREE.Mesh(new THREE.CylinderGeometry(.0035,.006,len,6),new THREE.MeshBasicMaterial({color:0xffe2a6,transparent:true,opacity:.75,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));
      m.quaternion.setFromUnitVectors(V(0,1,0),dir);const life=Math.max(.05,d/110);add(m,life,(f,dt,k)=>m.position.copy(from).addScaledVector(dir,len/2+(d-len)*k)).position.copy(from).addScaledVector(dir,len/2);
    },
    muzzle(p,dir){for(let i=0;i<2;i++)puff(p.clone(),dir.clone().multiplyScalar(.7+R()*.7).add(V(0,.25,0)),.05,.32,.55+R()*.3,0xc9c6c0,.3)},
    shell(p,right){const v=right.clone().multiplyScalar(1.2+R()*.6).add(V((R()-.5)*.4,1.4+R()*.5,(R()-.5)*.4)),m=new THREE.Mesh(shellGeo,M.brass);m.position.copy(p);m.rotation.set(R()*3,R()*3,R()*3);
      add(m,1.6,(f,dt)=>{v.y-=9.8*dt;m.position.addScaledVector(v,dt);if(m.position.y<.01){m.position.y=.01;v.set(v.x*.4,Math.abs(v.y)*.35,v.z*.4)}else{m.rotation.x+=14*dt;m.rotation.z+=9*dt}})},
    impact(from,to,solids,body){
      const dir=to.clone().sub(from).normalize();
      if(body){for(let i=0;i<3;i++)puff(to.clone(),V(R()-.5,R()*.5,R()-.5),.05,.22,.35,0x8d8576,.5);return}
      ray.set(from,dir);ray.far=from.distanceTo(to)+.7;const h=ray.intersectObjects(solids,true).find(h=>h.object.material!==undefined&&!h.object.material.isMeshBasicMaterial);
      let p=to,n=V(0,1,0);if(h){p=h.point;n=h.face.normal.clone();if(h.object.isInstancedMesh){n=dir.clone().negate()}else n.transformDirection(h.object.matrixWorld)}else if(to.y>.06)return;
      for(let i=0;i<4;i++)puff(p.clone(),n.clone().multiplyScalar(.5+R()*1.1).add(V(R()-.5,R()*.5,R()-.5).multiplyScalar(.7)),.04,.3+R()*.2,.5+R()*.5,h?0xb5aea2:0x9a8f7c,.5);
      for(let i=0;i<5;i++)spark(p,n);
      if(h){const d=new THREE.Mesh(holeGeo,holeMat);d.position.copy(p).addScaledVector(n,.003);d.lookAt(a_.copy(d.position).add(n));d.rotateZ(R()*6);d.scale.setScalar(.7+R()*.6);scene.add(d);holes.push(d);if(holes.length>60)scene.remove(holes.shift())}
    },
    clearHoles(){for(const h of holes)scene.remove(h);holes.length=0},
    update(dt){for(let i=L.length;i--;){const f=L[i];f.t+=dt;if(f.t>=f.life){kill(f);L.splice(i,1)}else f.step(f,dt,f.t/f.life)}}
  };
}
export {M};
