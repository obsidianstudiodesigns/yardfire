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
  steel:canvasTex(512,(x,s)=>{noise(x,s,'#e8e8e8',[[7,.12],[80,.1]]);for(let i=0;i<40;i++){const a=R()*s,b=R()*s,q=4+R()*R()*34,g=x.createRadialGradient(a,b,0,a,b,q);g.addColorStop(0,'#5a2f16cc');g.addColorStop(.5,'#6b3a1c66');g.addColorStop(1,'#6b3a1c00');x.fillStyle=g;x.fillRect(a-q,b-q,q*2,q*2);x.fillStyle='#6b3a1c22';x.fillRect(a-2,b,4,q*4)}}),
  drum:canvasTex(512,(x,s)=>{x.save();noise(x,s,'#a3231a',[[9,.16],[90,.12]]);for(let i=0;i<60;i++){x.fillStyle=`rgba(60,32,18,${R()*.5})`;x.beginPath();x.ellipse(R()*s,R()*s,2+R()*9,1+R()*5,R()*3,0,7);x.fill()}x.restore();
    for(let i=0;i<2;i++){const cx=s*(.25+i*.5);x.fillStyle='#f0c12c';x.beginPath();x.moveTo(cx,s*.38);x.lineTo(cx+46,s*.6);x.lineTo(cx-46,s*.6);x.closePath();x.fill();x.fillStyle='#1a1512';x.beginPath();x.moveTo(cx,s*.42);x.quadraticCurveTo(cx+22,s*.5,cx+13,s*.56);x.quadraticCurveTo(cx,s*.6,cx-13,s*.56);x.quadraticCurveTo(cx-20,s*.5,cx,s*.42);x.fill()}},true,false),
  scorch:canvasTex(256,(x,s)=>{for(let i=0;i<70;i++){const a=R()*7,q=R()*s*.3,l=s*(.05+R()*.16),px=s/2+Math.cos(a)*q,py=s/2+Math.sin(a)*q,g=x.createRadialGradient(px,py,0,px,py,l);g.addColorStop(0,'#0b080626');g.addColorStop(1,'#0b080600');x.fillStyle=g;x.fillRect(0,0,s,s)}},true,false),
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
  lens:std({color:0x1b1030,metalness:.7,roughness:.04}),
  olive:std({color:0x4a5138,roughness:.7,metalness:.1,bumpMap:T.wear,bumpScale:.3}),
  white:std({color:0xe9e6dc,roughness:.6}),
  red:std({color:0xb3221c,roughness:.55}),
  drum:std({map:T.drum,bumpMap:T.wear,bumpScale:.4,roughness:.5,metalness:.35}),
  burnt:std({color:0x1d1a18,map:T.steel,roughness:.95,metalness:.3}),
  bead:std({color:0x7dff6a,emissive:0x59ff3c,emissiveIntensity:1.6}),
  stripe:std({color:0xd8b23a,roughness:.6}),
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
// join a prop's meshes so each material is one draw
function bake(g){
  const by=new Map();for(const o of[...g.children]){if(!o.isMesh)continue;o.updateMatrix();const q=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();q.applyMatrix4(o.matrix);for(const k in q.attributes)if(!['position','normal','uv'].includes(k))q.deleteAttribute(k);(by.get(o.material)||by.set(o.material,[]).get(o.material)).push(q);o.geometry.dispose();g.remove(o)}
  for(const [m,l] of by){g.add(cast(new THREE.Mesh(mergeGeometries(l),m)));l.forEach(q=>q.dispose())}return g;
}
const paint=[0x2f4f63,0x7a3a2a,0x4d5a3c,0x8a7a55];
function container(len,wid,h,i){
  const g=new THREE.Group(),n=Math.round(len/.28),st=len/n,a=wid/2-.03,b=a-.035,top=[],bot=[],mat=share(new THREE.MeshStandardMaterial({color:paint[i%4],map:T.steel,bumpMap:T.wear,bumpScale:.4,roughness:.72,metalness:.25}));
  for(let j=0;j<n;j++){const x=-len/2+j*st;for(const [f,y] of[[0,b],[.25,b],[.38,a],[.87,a]]){top.push([x+f*st,y]);bot.push([x+f*st,-y])}}
  top.push([len/2,b]);bot.push([len/2,-b]);const geo=extrude([...bot,...top.reverse()],h-.16,0);geo.rotateX(-Math.PI/2);geo.translate(0,h/2,0);g.add(cast(new THREE.Mesh(geo,mat)));
  const bar=(w,hh,d,x,y,z,m=mat)=>{const o=cast(new THREE.Mesh(new RoundedBoxGeometry(w,hh,d,1,.01),m));o.position.set(x,y,z);g.add(o)};
  for(const s of[-1,1]){for(const e of[-1,1]){bar(.12,h,.12,e*(len/2-.06),h/2,s*(wid/2-.06));for(const y of[.06,h-.06])bar(.17,.12,.17,e*(len/2-.08),y,s*(wid/2-.08),M.metal)}bar(len,.12,.09,0,h-.06,s*(wid/2-.045));bar(len,.14,.09,0,.07,s*(wid/2-.045));bar(.09,.12,wid,s*(len/2-.045),h-.06,0);bar(.09,.14,wid,s*(len/2-.045),.07,0)}
  for(const z of[-.75,-.35,.35,.75]){const r=cast(new THREE.Mesh(new THREE.CylinderGeometry(.017,.017,h-.3,8),M.metal));r.position.set(len/2+.012,h/2,z*wid/2.44);g.add(r);bar(.03,.03,.2,len/2+.03,h*.42,z*wid/2.44+.08,M.metal)}
  return bake(g);
}
export function barrelModel(wreck){
  const g=new THREE.Group(),m=wreck?M.burnt:M.drum,o=cast(new THREE.Mesh(new THREE.LatheGeometry([[0,0],[.28,0],[.29,.02],[.28,.04],[.28,.28],[.293,.3],[.28,.32],[.28,.56],[.293,.58],[.28,.6],[.28,.85],[.29,.865],[.283,.88],[.27,.862],[0,.862]].map(p=>new THREE.Vector2(...p)),32),m));
  const cap=cast(new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,.018,14),M.metal));cap.position.set(.15,.87,0);g.add(o,cap);if(!wreck)g.add(shadeBlob(1.1,1.1,.75));return g;
}
export function nadeModel(){
  const g=new THREE.Group(),b=new THREE.SphereGeometry(.034,18,14);b.scale(1,1.22,1);g.add(cast(new THREE.Mesh(b,M.olive)));
  const n=cast(new THREE.Mesh(new THREE.CylinderGeometry(.011,.014,.024,12),M.metal));n.position.y=.046;const l=cast(new THREE.Mesh(new RoundedBoxGeometry(.012,.062,.006,1,.002),M.metal));l.position.set(0,.028,.036);l.rotation.x=-.22;const y=new THREE.Mesh(new THREE.TorusGeometry(.0335,.0022,6,24),M.stripe);y.rotation.x=Math.PI/2;y.position.y=.018;g.add(n,l,y);return g;
}
export function coverModel(c,i){
  const g=new THREE.Group(),long=c.w>=c.d,len=long?c.w:c.d,t=long?c.d:c.w,h=c.h;
  if(c.k==='box')g.add(container(len,t,h,i));
  else if(c.k==='brick'){
    const w=extrude([[-len/2,0],[len/2,0],[len/2,h-.07],[-len/2,h-.07]],t*.72,.006),P=w.attributes.position,N=w.attributes.normal;
    for(let i=0;i<P.count;i++)w.attributes.uv.setXY(i,Math.abs(N.getX(i))>.6?P.getZ(i):P.getX(i),P.getY(i)); // keep courses level on the ends
    const b=cast(new THREE.Mesh(w,M.brick));
    const cap=cast(new THREE.Mesh(new RoundedBoxGeometry(len+.05,.08,t*.9,2,.012),M.concrete));cap.position.y=h-.04;g.add(b,cap);
  }else if(c.k==='sack'){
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
  const by={};let part='base';
  const put=(k,g)=>((by[part]??={})[k]??=[]).push(g.index?g.toNonIndexed():g);
  const side=(k,pts,th,b=.003)=>{const g=extrude(pts,th,b);g.rotateY(Math.PI/2);put(k,g)};
  const box=(k,w,h,l,x,y,f,r=.002)=>{const g=new RoundedBoxGeometry(w,h,l,2,r);g.translate(x,y,-f);put(k,g)};
  const tube=(k,r1,r2,l,y,f,seg=18,open=false,x=0)=>{const g=new THREE.CylinderGeometry(r1,r2,l,seg,1,open);g.rotateX(-Math.PI/2);g.translate(x,y,-f);put(k,g)};
  side('metal',[[-.1,.018],[.125,.018],[.125,.052],[.115,.06],[-.09,.06],[-.1,.05]],.042);
  side('metal',[[-.1,-.004],[-.085,-.014],[.035,-.014],[.035,-.03],[.105,-.03],[.115,.02],[-.1,.02]],.036);
  side('poly',[[-.062,-.01],[-.018,-.01],[-.03,-.05],[-.034,-.105],[-.074,-.108],[-.078,-.09]],.03,.006);
  part='mag';side('tan',[[.042,-.02],[.1,-.02],[.108,-.075],[.126,-.14],[.078,-.153],[.055,-.08]],.026,.003);
  for(let i=0;i<4;i++)box('metal',.028,.004,.05,0,-.05-i*.024,.077+i*.006,.001);
  for(let i=0;i<2;i++){const c=new THREE.CylinderGeometry(.0048,.0048,.05,8);c.rotateX(-Math.PI/2);c.translate(i?.004:-.004,-.013-i*.006,-.071);put('brass',c)}
  part='base';
  side('poly',[[-.13,.05],[-.3,.054],[-.312,.05],[-.312,-.068],[-.296,-.07],[-.25,-.022],[-.17,.004],[-.13,.008]],.034,.006);
  tube('metal',.014,.014,.1,.035,-.12);box('poly',.038,.12,.012,0,-.008,-.314,.004);
  side('metal',[[-.02,-.014],[.035,-.014],[.035,-.018],[.028,-.044],[-.008,-.044],[-.018,-.018]],.006,.001);
  const hg=new THREE.CylinderGeometry(.029,.029,.23,8);hg.rotateY(Math.PI/8);hg.rotateX(-Math.PI/2);hg.translate(0,.036,-.24);put('tan',hg);
  for(let i=0;i<22;i++)box('metal',.021,.006,.0085,0,.067,-.075+i*.0195,.001);
  box('metal',.017,.006,.43,0,.062,.13,.001);
  for(const s of[-1,1])for(let i=0;i<4;i++){box('poly',.004,.012,.036,s*.0275,.036,.165+i*.05,.0015)}
  tube('metal',.0085,.0085,.16,.036,.42);tube('metal',.013,.013,.035,.036,.385);tube('metal',.0135,.0125,.055,.036,.51);
  for(let i=0;i<3;i++)tube('poly',.0142,.0142,.004,.036,.493+i*.014);
  // front sight post between two guards
  box('metal',.0022,.0245,.004,0,.0835,.335,.0006);{const d=new THREE.SphereGeometry(.0016,10,8);d.translate(0,.0945,-.332);put('bead',d)}for(const s of[-1,1])box('metal',.003,.03,.014,s*.009,.081,.335,.001);box('metal',.022,.008,.02,0,.067,.335,.001);
  box('metal',.016,.012,.05,.024,.045,.0,.002);box('metal',.012,.009,.03,-.024,.052,-.05,.002);
  part='bolt';box('metal',.036,.007,.022,0,.0575,-.112,.002);box('metal',.022,.009,.012,-.026,.0575,-.108,.003);
  part='rear';{ // iron rear sight: a ring you look through
    box('metal',.024,.01,.022,0,.07,-.06,.002);for(const s of[-1,1])box('metal',.002,.016,.008,s*.0125,.078,-.06,.0008);
    const r=new THREE.TorusGeometry(.0105,.0014,8,28);r.translate(0,.096,.06);put('metal',r)}
  part='scope';{
    const y=.118;for(const f of[-.045,.055]){box('metal',.026,.03,.018,0,.086,f,.002);tube('metal',.0205,.0205,.016,y,f,20)}
    tube('metal',.0165,.0165,.17,y,.005,24);tube('metal',.0165,.026,.04,y,-.095,24);tube('metal',.024,.0165,.03,y,.105,24);tube('metal',.0245,.0245,.05,y,.143,24);tube('metal',.0225,.0225,.05,y,.143,24);
    tube('lens',.0222,.0222,.002,y,.15,24);tube('lens',.024,.024,.002,y,-.105,24);
    const c=new THREE.CylinderGeometry(.009,.01,.02,16);c.translate(0,y+.024,-.005);put('metal',c);const d=new THREE.CylinderGeometry(.009,.01,.02,16);d.rotateZ(-Math.PI/2);d.translate(.024,y,-.005);put('metal',d)}
  return Object.entries(by).map(([p,m])=>[p,Object.entries(m).map(([k,l])=>[share(mergeGeometries(l)),k])]);
})();
export const SIGHT={scope:.118,iron:.096};
export function magModel(){const g=new THREE.Group();for(const [geo,k] of RIFLE.find(p=>p[0]==='mag')[1])g.add(cast(new THREE.Mesh(geo,M[k])));return g}
// Reload in milliseconds: tilt, drop the empty magazine, bring up a new one, then slap the locked bolt forward if the gun was dry.
export const RELOAD={empty:2000,part:1650,out:340,seat:1150,rack:1540};
// How a hand holds each part, in rifle space: finger direction, then the way the palm faces.
const hold=(f,p)=>{const y=new THREE.Vector3(...f).normalize(),z=new THREE.Vector3(...p);z.addScaledVector(y,-z.dot(y)).normalize();return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(y,z),y,z))};
export const GRIP={trigger:{p:[.03,-.035,.135],q:hold([-.12,-.3,-1],[-1,.05,.1])},fore:{p:[-.07,-.05,-.165],q:hold([.8,.12,-.62],[-.1,1,.1])},mag:{p:[-.045,-.125,-.005],q:hold([.1,.12,-1],[1,.1,.1])},slap:{p:[-.06,-.03,.0],q:hold([.12,.72,-.7],[1,-.1,.05])}};
const HAND=[[0,...GRIP.fore.p,'fore'],[230,-.045,-.125,-.005,'mag'],[340,-.045,-.175,0,'mag'],[560,-.12,-.44,.08,'mag'],[820,-.1,-.34,.06,'mag'],[1050,-.047,-.19,0,'mag'],[1150,-.045,-.125,-.005,'mag'],[1230,-.045,-.13,-.005,'mag']];
const HEND={true:[[1380,-.12,-.05,.02,'slap'],[1450,-.12,-.045,.02,'slap'],[1540,...GRIP.slap.p,'slap'],[1590,-.066,-.03,0,'slap'],[1880,...GRIP.fore.p,'fore'],[2000,...GRIP.fore.p,'fore']],false:[[1500,...GRIP.fore.p,'fore'],[1650,...GRIP.fore.p,'fore']]};
const ease=x=>x*x*(3-2*x),ramp=(t,a,b)=>ease(Math.min(1,Math.max(0,(t-a)/(b-a))));
export function reloadPose(ms,empty){
  const k=[...HAND,...HEND[!!empty]],hand=new THREE.Vector3(...k[0].slice(1,4)),q=GRIP.fore.q.clone(),end=empty?RELOAD.empty:RELOAD.part;
  for(let i=1;i<k.length;i++)if(ms<k[i][0]){const u=ease((ms-k[i-1][0])/(k[i][0]-k[i-1][0]));for(let j=0;j<3;j++)hand.setComponent(j,k[i-1][j+1]+(k[i][j+1]-k[i-1][j+1])*u);q.slerpQuaternions(GRIP[k[i-1][4]].q,GRIP[k[i][4]].q,u);break}else hand.set(...k[i].slice(1,4));
  let mag=0,vis=true;if(ms<RELOAD.out)mag=-.05*ramp(ms,220,RELOAD.out);else if(ms<760)vis=false;else mag=-.23*(1-ramp(ms,800,RELOAD.seat));
  const thump=t=>ms>t?Math.exp(-(ms-t)/70):0;
  return {hand,q,mag,vis,tilt:ramp(ms,0,260)*(1-ramp(ms,end-380,end)),bolt:empty?.055*(1-ramp(ms,RELOAD.rack,RELOAD.rack+45)):0,jolt:thump(RELOAD.seat)+(empty?thump(RELOAD.rack+20)*.8:0)};
}
export function setReload(gun,p){const u=gun.userData;u.mag.visible=!p||p.vis;u.mag.position.set(0,p?p.mag:0,p?p.mag*-.12:0);u.bolt.position.z=p?p.bolt:0}
export function gunModel(){
  const g=new THREE.Group();for(const [p,l] of RIFLE){const o=new THREE.Group();for(const [geo,k] of l)o.add(cast(new THREE.Mesh(geo,M[k])));g.add(o);g.userData[p]=o}g.userData.rear.visible=false;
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
export function swing(bone,from,to){ // turn a bone so direction "from" points along "to"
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
const f_=V(),h_=V(),y_=V(),gq=new THREE.Quaternion(),hq=new THREE.Quaternion();
function grasp(fore,hand,gun,q){ // set the wrist, and roll the forearm part of the way so the sleeve does not wring
  gun.getWorldQuaternion(gq);hq.copy(gq).multiply(q);fore.getWorldQuaternion(p_);y_.set(0,1,0).applyQuaternion(p_);f_.set(0,0,1).applyQuaternion(p_);h_.set(0,0,1).applyQuaternion(hq);h_.addScaledVector(y_,-h_.dot(y_)).normalize();
  const a=Math.atan2(d_.crossVectors(f_,h_).dot(y_),f_.dot(h_));p_.premultiply(q_.setFromAxisAngle(y_,a*.6));fore.parent.getWorldQuaternion(q_).invert();fore.quaternion.copy(q_.multiply(p_));fore.updateWorldMatrix(false,true);
  hand.parent.getWorldQuaternion(q_).invert();hand.quaternion.copy(q_.multiply(hq));hand.updateWorldMatrix(false,true);
}
const SC=.9;
export function makeSoldier(color){
  const root=new THREE.Group(),m=cloneSkinned(soldier.scene),mats=[];m.scale.setScalar(SC);
  m.traverse(o=>{if(o.isMesh){cast(o);o.frustumCulled=false;const k=o.material=o.material.clone();k.userData={};k.roughness=o.name.includes('visor')?.12:.82;k.metalness=o.name.includes('visor')?.6:.05;
    k.color.lerp(new THREE.Color(color),o.name.includes('visor')?.7:.38);mats.push(k)}});
  const B={};m.traverse(o=>{if(o.name.startsWith('mixamorig'))B[o.name.replace(/^mixamorig:?/,'')]=o});
  const mix=new THREE.AnimationMixer(m),act={};for(const n of['Idle','Walk','Run']){act[n]=mix.clipAction(THREE.AnimationClip.findByName(soldier.animations,n));act[n].play();act[n].setEffectiveWeight(n==='Idle'?1:0)}mix.update(R()*2);
  const gun=gunModel();
  root.add(m);const blobs=shadeBlob(.9,.9,.75);root.add(blobs);
  const keep=Object.values(B).map(b=>[b,b.quaternion.clone(),b.position.clone()]);
  return {root,m,mats,B,keep,mix,act,gun,blobs,sp:0,last:null,hurt:0,side:1,vel:V()};
}
export function makeArms(){ // the soldier's own arms, cut from the model for the first-person view
  const root=new THREE.Group(),m=cloneSkinned(soldier.scene),keep=/^mixamorig:?(Left|Right)(Arm|ForeArm|Hand)/,B={},rest=[];m.scale.setScalar(SC*1.12);
  const mix=new THREE.AnimationMixer(m);mix.clipAction(THREE.AnimationClip.findByName(soldier.animations,'Idle')).play();mix.update(0);
  m.traverse(o=>{if(o.name.startsWith('mixamorig'))B[o.name.replace(/^mixamorig:?/,'')]=o;
    if(o.isSkinnedMesh){const s=o.geometry,J=s.attributes.skinIndex,W=s.attributes.skinWeight,ok=[],bones=o.skeleton.bones.map(b=>keep.test(b.name)),I=s.index;
      for(let i=0;i<J.count;i++){let w=0;for(const f of['getX','getY','getZ','getW'])if(bones[J[f](i)])w+=W[f](i);ok.push(w>.55)}
      const n=[];for(let i=0;i<I.count;i+=3){const a=I.getX(i),b=I.getX(i+1),c=I.getX(i+2);if(ok[a]&&ok[b]&&ok[c])n.push(a,b,c)}
      const g=new THREE.BufferGeometry();for(const k in s.attributes)g.setAttribute(k,s.attributes[k]);g.setIndex(n);o.geometry=share(g);o.visible=n.length>0;o.frustumCulled=false;o.material=o.material.clone();o.material.userData={}}});
  root.add(m);root.updateMatrixWorld(true);const mid=B.LeftArm.getWorldPosition(V()).add(B.RightArm.getWorldPosition(V())).multiplyScalar(.5);m.position.sub(mid);
  for(const n in B)if(/Arm|Hand/.test(n))rest.push([B[n],B[n].quaternion.clone()]);
  const L=V(),P=V(),X=V(),q=new THREE.Quaternion();
  const curl=(sd,k,th)=>{for(const n of['Index','Middle','Ring','Pinky'])for(let i=1;i<4;i++){const b=B[sd+'Hand'+n+i];if(b)b.rotation.set(sd==='Right'&&n==='Index'?k*.55:k,0,0)}};
  return {root,B,pose(gun,left,lq,open){
    for(const [b,r] of rest)b.quaternion.copy(r);root.updateWorldMatrix(true,true);gun.updateWorldMatrix(true,false);root.getWorldQuaternion(q);X.set(1,0,0).applyQuaternion(q);const up=V(0,1,0).applyQuaternion(q);
    P.copy(X).multiplyScalar(.7).sub(up);reach(B.RightArm,B.RightForeArm,B.RightHand,L.set(...GRIP.trigger.p).applyMatrix4(gun.matrixWorld),P);grasp(B.RightForeArm,B.RightHand,gun,GRIP.trigger.q);
    P.copy(X).multiplyScalar(-.55).sub(up);reach(B.LeftArm,B.LeftForeArm,B.LeftHand,L.copy(left).applyMatrix4(gun.matrixWorld),P);grasp(B.LeftForeArm,B.LeftHand,gun,lq);
    curl('Left',open?.55:.6);curl('Right',.95);
  }};
}
const fw=V(),rt=V(),tg=V(),pole=V(),lf=V(),rf=V(),lq=new THREE.Quaternion(),rq=new THREE.Quaternion();
// pos: phone position. The body stands .25 m behind it, matching the hit test.
export function poseSoldier(s,pos,yaw,pitch,dt,rl=-1,fl=0){
  const rp=rl>=0&&rl<RELOAD.empty?reloadPose(rl,true):null;setReload(s.gun,rp);
  fw.set(-Math.sin(yaw),0,-Math.cos(yaw));rt.set(Math.cos(yaw),0,-Math.sin(yaw));
  if(!s.last)s.last=pos.clone();
  const vx=(pos.x-s.last.x)/Math.max(dt,.001),vz=(pos.z-s.last.z)/Math.max(dt,.001);s.last.copy(pos);if(Math.hypot(vx,vz)<6)s.vel.lerp(tg.set(vx,0,vz),Math.min(1,dt*10));
  let v=Math.hypot(vx,vz);if(v>9)v=0;s.sp+=(v-s.sp)*Math.min(1,dt*8);s.back=(vx*fw.x+vz*fw.z)<-.2;
  const w=Math.min(1,s.sp/1),r=Math.min(1,Math.max(0,(s.sp-1.6)/1.4)),A=s.act;
  A.Idle.setEffectiveWeight(1-w);A.Walk.setEffectiveWeight(w*(1-r));A.Run.setEffectiveWeight(w*r);
  const ts=Math.max(.6,s.sp/1.5)*(s.back?-1:1);A.Walk.timeScale=ts;A.Run.timeScale=Math.max(.7,s.sp/3.6)*(s.back?-1:1);
  // the mixer skips unchanged tracks, so undo our own bone edits first
  for(const [b,q,p] of s.keep){b.quaternion.copy(q);b.position.copy(p)}
  s.mix.update(dt);for(const [b,q,p] of s.keep){q.copy(b.quaternion);p.copy(b.position)}
s.hurt=Math.max(0,s.hurt-dt*4.5);
  s.root.position.set(pos.x-fw.x*.25,fl,pos.z-fw.z*.25);s.root.rotation.set(0,yaw,0);s.m.rotation.x=0;s.m.position.set(0,0,0);
  const B=s.B,crouch=Math.min(.62,Math.max(0,1.36-pos.y+fl));
  s.root.updateMatrixWorld(true);
  if(crouch>.02){
    B.LeftFoot.getWorldPosition(lf).addScaledVector(fw,crouch*.4);B.RightFoot.getWorldPosition(rf).addScaledVector(fw,-crouch*.45);B.LeftFoot.getWorldQuaternion(lq);B.RightFoot.getWorldQuaternion(rq);
    B.Hips.position.z-=crouch*100/SC;B.Hips.updateWorldMatrix(false,true);pole.copy(fw).setY(.35).addScaledVector(rt,-.15);reach(B.LeftUpLeg,B.LeftLeg,B.LeftFoot,lf,pole);pole.copy(fw).setY(.1).addScaledVector(rt,.25);reach(B.RightUpLeg,B.RightLeg,B.RightFoot,rf,pole);
    for(const [f,q] of[[B.LeftFoot,lq],[B.RightFoot,rq]]){f.parent.getWorldQuaternion(p_).invert();f.quaternion.copy(p_.multiply(q));f.updateWorldMatrix(false,true)}
  }
  // lean the chest into the aim, turned side-on to the rifle
  for(const [n,p,y] of[['Spine',.28,-.12],['Spine1',.28,-.14],['Spine2',.24,-.14],['Neck',.12,.2],['Head',.1,.18]]){
    const b=B[n];b.getWorldQuaternion(p_);p_.premultiply(q_.setFromAxisAngle(rt,pitch*p+s.hurt*.09)).premultiply(q_.setFromAxisAngle(V(0,1,0),y+s.hurt*s.side*.1));b.parent.getWorldQuaternion(q_).invert();b.quaternion.copy(q_.multiply(p_));b.updateWorldMatrix(false,true);
  }
  B.RightArm.getWorldPosition(tg);
  s.gun.position.copy(tg).addScaledVector(rt,-.055).addScaledVector(fw,.3*Math.cos(pitch)).add(V(0,.035+.3*Math.sin(pitch),0));s.gun.rotation.set(pitch+(rp?rp.tilt*.25-rp.jolt*.06:0),yaw,rp?rp.tilt*.45:0,'YXZ');s.gun.updateMatrixWorld(true);
  const wrist=(b,q)=>{b.getWorldQuaternion(p_);b.parent.getWorldQuaternion(q_).invert();b.quaternion.copy(q_.multiply(p_.premultiply(q)));b.updateWorldMatrix(false,true)};
  tg.set(.02,-.045,.1).applyMatrix4(s.gun.matrixWorld);pole.copy(rt).multiplyScalar(.75).setY(-1);reach(B.RightArm,B.RightForeArm,B.RightHand,tg,pole);grasp(B.RightForeArm,B.RightHand,s.gun,GRIP.trigger.q);
  (rp?tg.copy(rp.hand).setZ(rp.hand.z+.04*(1-rp.tilt)):tg.set(-.055,-.045,-.12)).applyMatrix4(s.gun.matrixWorld);pole.copy(rt).multiplyScalar(-.45).setY(-1);reach(B.LeftArm,B.LeftForeArm,B.LeftHand,tg,pole);grasp(B.LeftForeArm,B.LeftHand,s.gun,rp?rp.q:GRIP.fore.q);
  for(const n of['Index','Middle','Ring','Pinky'])for(const [sd,k] of[['Left',.7],['Right',.95]])for(let i=1;i<4;i++){const b=B[sd+'Hand'+n+i];if(b)b.rotation.set(k,0,0)}
}

/* ---------- light ---------- */
export function setupLight(renderer,scene){
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
  const sun=new THREE.DirectionalLight(0xfff1dc,2.2),fill=new THREE.HemisphereLight(0xdfeaff,0x5b5346,.5);sun.position.set(4,9,5);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0004;sun.shadow.normalBias=.02;sun.shadow.radius=4;
  scene.add(sun,sun.target,fill);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(60,60),new THREE.ShadowMaterial({opacity:.42}));ground.rotation.x=-Math.PI/2;ground.position.y=.003;ground.receiveShadow=true;ground.renderOrder=-2;scene.add(ground);
  new RGBELoader().loadAsync(url('sky.hdr')).then(t=>{const p=new THREE.PMREMGenerator(renderer);scene.environment=p.fromEquirectangular(t).texture;t.dispose();p.dispose()}).catch(()=>{fill.intensity=1.8});
  const boom=new THREE.PointLight(0xff9a48,0,16,1.6);scene.add(boom);
  const muzzle=[0,1].map(()=>{const l=new THREE.PointLight(0xffb45e,0,7,2);scene.add(l);return l});
  const c=document.createElement('canvas');c.width=16;c.height=12;const x=c.getContext('2d',{willReadFrequently:true}),cur={l:.5,r:1,g:1,b:1},want={...cur};let next=0;
  const api={sun,ground,muzzle,
    dir:V(.38,.86,.42).normalize(),span:6,
    size(h){const s=sun.shadow.camera,k=api.span=Math.min(h*1.15+1,13);api.h=h;Object.assign(s,{left:-k,right:k,top:k,bottom:-k,near:.5,far:50});s.updateProjectionMatrix()},
    flash(p,i){const l=muzzle[i];l.position.copy(p);l.intensity=2.6;l.userData.t=performance.now()},
    boom(p){boom.position.copy(p).y+=.6;boom.userData.t=performance.now()},
    // copy brightness and colour cast from the camera picture
    update(t,video,at){
      const s=api.h>11&&at?1:0,g=api.span/32;sun.target.position.set(s*Math.round(at.x/g)*g,0,s*Math.round(at.z/g)*g);sun.position.copy(api.dir).multiplyScalar(26).add(sun.target.position);
      const bk=1-(t-(boom.userData.t??-1e9))/420;boom.intensity=bk>0?70*bk*bk:0;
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

/* ---------- hiding behind real things ---------- */
// Draws the phone's distance picture into the depth buffer first, so anything virtual that is further away stays hidden.
export function makeOccluder(scene){
  let tex=null;const u={map:{value:null},scale:{value:1},m:{value:new THREE.Matrix4()},P:{value:new THREE.Matrix4()},two:{value:1}};
  const q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({uniforms:u,colorWrite:false,depthWrite:true,depthTest:true,depthFunc:THREE.LessEqualDepth,
    vertexShader:'varying vec2 v;void main(){v=vec2(uv.x,1.-uv.y);gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`uniform highp sampler2D map;uniform highp float scale;uniform mat4 m;uniform highp mat4 P;uniform float two;varying vec2 v;
      void main(){vec4 c=texture2D(map,(m*vec4(v,0.,1.)).xy);highp float d=(two>.5?c.r*255.+c.g*65280.:c.r)*scale;if(d<=0.)discard;
      d=max(d*1.04+.1,.95);gl_FragDepth=clamp(.5*(-P[2][2]*d+P[3][2])/d+.5,0.,1.);}`}));
  q.frustumCulled=false;q.renderOrder=-1000;q.visible=false;scene.add(q);
  return {hide(){q.visible=false},show(info,format,proj){
    const fl=format==='float32';if(!tex||tex.image.width!==info.width||tex.image.height!==info.height){tex?.dispose();tex=new THREE.DataTexture(null,info.width,info.height,fl?THREE.RedFormat:THREE.RGFormat,fl?THREE.FloatType:THREE.UnsignedByteType);tex.unpackAlignment=1;tex.minFilter=tex.magFilter=THREE.NearestFilter;u.map.value=tex}
    tex.image.data=fl?new Float32Array(info.data):new Uint8Array(info.data);tex.needsUpdate=true;u.two.value=fl?0:1;u.scale.value=info.rawValueToMeters;u.m.value.fromArray(info.normDepthBufferFromNormView.matrix);u.P.value.fromArray(proj);q.visible=true;
  }};
}
// blocky model of the scanned place, for phones that cannot see it through the camera
export function placeModel(list){
  const n=list.length,m=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),M.concrete,Math.max(1,n)),q=new THREE.Matrix4(),c=new THREE.Color();
  list.forEach((b,i)=>{const h=Math.max(.1,b.h+.2);q.makeScale(b.w,h,b.d).setPosition(b.x,h/2-.2,b.z);m.setMatrixAt(i,q);m.setColorAt(i,c.setHSL(.09,.12,b.h>1.3?.72:.5))});m.count=n;m.computeBoundingSphere();return cast(m);
}

/* ---------- effects ---------- */
export function makeFx(scene){
  let gy=0;const L=[],holes=[],ray=new THREE.Raycaster(),holeGeo=share(new THREE.PlaneGeometry(.075,.075)),holeMat=share(new THREE.MeshBasicMaterial({map:T.hole,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4})),shellGeo=share(new THREE.CylinderGeometry(.0045,.005,.026,8));
  const debrisGeo=share(new THREE.BoxGeometry(.06,.05,.05)),ringGeo=share(new THREE.RingGeometry(.86,1,48)),scorchGeo=share(new THREE.PlaneGeometry(3,3)),scorchMat=share(new THREE.MeshBasicMaterial({map:T.scorch,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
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
      add(m,1.6,(f,dt)=>{v.y-=9.8*dt;m.position.addScaledVector(v,dt);if(m.position.y<gy+.01){m.position.y=gy+.01;v.set(v.x*.4,Math.abs(v.y)*.35,v.z*.4)}else{m.rotation.x+=14*dt;m.rotation.z+=9*dt}})},
    set floor(y){gy=y},
    impact(from,to,solids,body,surf){
      const dir=to.clone().sub(from).normalize();
      if(body){for(let i=0;i<3;i++)puff(to.clone(),V(R()-.5,R()*.5,R()-.5),.05,.22,.35,0x8d8576,.5);return}
      ray.set(from,dir);ray.far=from.distanceTo(to)+.7;const h=surf?{point:surf.p,face:{normal:surf.n},object:{matrixWorld:new THREE.Matrix4(),userData:{}}}:ray.intersectObjects(solids,true).find(h=>h.object.material&&!h.object.material.isMeshBasicMaterial);
      let p=to,n=V(0,1,0);if(h){p=h.point;n=h.face.normal.clone();if(h.object.isInstancedMesh){n=dir.clone().negate()}else n.transformDirection(h.object.matrixWorld)}else if(to.y>gy+.06)return;
      for(let i=0;i<4;i++)puff(p.clone(),n.clone().multiplyScalar(.5+R()*1.1).add(V(R()-.5,R()*.5,R()-.5).multiplyScalar(.7)),.04,.3+R()*.2,.5+R()*.5,h?0xb5aea2:0x9a8f7c,.5);
      for(let i=0;i<5;i++)spark(p,n);
      if(h&&!h.object.userData.prop){const d=new THREE.Mesh(holeGeo,holeMat);d.position.copy(p).addScaledVector(n,.003);d.lookAt(a_.copy(d.position).add(n));d.rotateZ(R()*6);d.scale.setScalar(.7+R()*.6);scene.add(d);holes.push(d);if(holes.length>60)scene.remove(holes.shift())}
    },
    boom(p,size=1){
      const q=p.clone();q.y=Math.max(q.y,gy+.12);
      const sp=(map,color,pos,vel,s0,s1,life,op,add_,drag=2.2)=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map,color,transparent:true,opacity:op,depthWrite:false,rotation:R()*6,blending:add_?THREE.AdditiveBlending:THREE.NormalBlending,toneMapped:!add_})),spin=(R()-.5)*1.4;s.position.copy(pos);
        add(s,life,(f,dt,k)=>{s.position.addScaledVector(vel,dt);vel.multiplyScalar(1-Math.min(.9,dt*drag));s.material.rotation+=spin*dt;s.scale.setScalar(s0+(s1-s0)*(1-(1-k)**3));s.material.opacity=op*Math.min(1,(1-k)*(add_?1.6:1.25))})};
      const out=(u,v)=>V(R()-.5,R()*v,R()-.5).normalize().multiplyScalar(u*(.5+R()*.8));
      sp(T.glow,0xffffff,q,V(),.6,5.2*size,.13,1,true);
      for(let i=0;i<9;i++)sp(T.smoke,[0xffd27a,0xff9a3a,0xff6a1c][i%3],q.clone().add(out(.25,.6)),out(3.4*size,.9).add(V(0,1.1,0)),.5,2*size,.3+R()*.28,1,true,3.4);
      for(let i=0;i<5;i++)sp(T.glow,0xff8a30,q.clone().add(out(.2,.6)),out(2.6*size,.9),.3,1.3*size,.24+R()*.16,.9,true);
      for(let i=0;i<10;i++)sp(T.smoke,[0x2a2622,0x3d3833,0x5a534a][i%3],q.clone().add(out(.3,.7)),out(1.9*size,.8).add(V(0,1.5+R(),0)),.5,2.5*size,1.5+R()*1.5,.75,false,1.6);
      for(let i=0;i<12;i++){const a=i*.524;sp(T.smoke,0xa89a80,V(q.x,gy+.12,q.z),V(Math.cos(a)*5*size,.25,Math.sin(a)*5*size),.3,1.3*size,.7+R()*.4,.55,false,3.6)}
      for(let i=0;i<22;i++)spark(q,out(1.7,1.3).add(V(0,.8,0)));
      for(let i=0;i<14;i++){const m=new THREE.Mesh(debrisGeo,i%3?M.burnt:M.concrete),v=out(6*size,1.5).add(V(0,2.6+R()*2,0));m.scale.set(.4+R(),.3+R()*.7,.4+R());m.position.copy(q);m.castShadow=true;add(m,1.3+R()*.7,(f,dt)=>{v.y-=9.8*dt;m.position.addScaledVector(v,dt);if(m.position.y<gy+.02){m.position.y=gy+.02;v.set(v.x*.45,Math.abs(v.y)*.3,v.z*.45)}else{m.rotation.x+=9*dt;m.rotation.y+=7*dt}})}
      const ring=new THREE.Mesh(ringGeo,new THREE.MeshBasicMaterial({color:0xffe3b0,transparent:true,opacity:.5,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending}));ring.rotation.x=-Math.PI/2;ring.position.set(q.x,gy+.04,q.z);add(ring,.3,(f,dt,k)=>{ring.scale.setScalar(.4+k*4.4*size);ring.material.opacity=.5*(1-k)});
      if(p.y<gy+.7){const d=new THREE.Mesh(scorchGeo,scorchMat);d.rotation.set(-Math.PI/2,0,R()*6);d.position.set(p.x,gy+.0045+R()*.001,p.z);d.scale.setScalar(size);scene.add(d);holes.push(d)}
    },
    flame(p){for(let i=0;i<2;i++)puff(p.clone().add(V((R()-.5)*.3,0,(R()-.5)*.3)),V(0,1.2+R(),0),.12,.35,.8,0x2c2824,.5);const s=new THREE.Sprite(new THREE.SpriteMaterial({map:T.smoke,color:0xff8f34,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,rotation:R()*6}));s.position.copy(p).add(V((R()-.5)*.24,0,(R()-.5)*.24));add(s,.34,(f,dt,k)=>{s.position.y+=dt*1.1;s.scale.setScalar(.34*(1-k*.6));s.material.opacity=1-k})},
    clearHoles(){for(const h of holes)scene.remove(h);holes.length=0},
    update(dt){for(let i=L.length;i--;){const f=L[i];f.t+=dt;if(f.t>=f.life){kill(f);L.splice(i,1)}else f.step(f,dt,f.t/f.life)}}
  };
}
export {M};
