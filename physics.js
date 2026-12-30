// Yardfire physics: ragdolls, dropped rifles and loose props.
// Everything here is for show and runs on each phone. Hits and scores still come from the host.
import * as THREE from 'three';
import * as CANNON from 'cannon-es';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),R=Math.random,G=9.8,STEP=1/120;

/* ---------- ragdoll ---------- */
// name: [bone, collision radius, weight]
const PTS={LH:['LeftUpLeg',.11,3],RH:['RightUpLeg',.11,3],S:['Spine1',.12,4],LS:['LeftArm',.09,2.5],RS:['RightArm',.09,2.5],N:['Neck',.09,2],H:['HeadTop_End',.09,2],
  LE:['LeftForeArm',.05,1],LW:['LeftHand',.045,.7],RE:['RightForeArm',.05,1],RW:['RightHand',.045,.7],LK:['LeftLeg',.07,1.6],LF:['LeftFoot',.07,1],LT:['LeftToeBase',.035,.4],RK:['RightLeg',.07,1.6],RF:['RightFoot',.07,1],RT:['RightToeBase',.035,.4]};
const STICK=['LH RH','LH S','RH S','S LS','S RS','LS RS','N LS','N RS','N S','N H','LS LE','LE LW','RS RE','RE RW','LH LK','LK LF','LF LT','RH RK','RK RF','RF RT'];
// joint limits as distances: [pair, shortest, longest] in shares of the straight length
const LIMIT=[['LH LS',.82,1.06],['RH RS',.82,1.06],['LH RS',.84,1.06],['RH LS',.84,1.06],['H LS',.72,1.2],['H RS',.72,1.2],['H S',.88,1.04],['LK LT',.8,1.12],['RK RT',.8,1.12]];
// [pair, metres] parts that must not pass through each other
const APART=[['LK RK',.17],['LF RF',.15],['LK RF',.14],['RK LF',.14],['LW S',.2],['RW S',.2],['LE S',.21],['RE S',.21],['LW H',.17],['RW H',.17],['LF LH',.36],['RF RH',.36],['LW LS',.16],['RW RS',.16],['LK S',.24],['RK S',.24],['LW RW',.08]];
const d_=V(),e_=V(),x_=V(),y_=V(),z_=V(),m_=new THREE.Matrix4(),q_=new THREE.Quaternion(),p_=new THREE.Quaternion();
export class Ragdoll{
  constructor(sol,swing,o){
    this.s=sol;this.swing=swing;this.gy=o.floor||0;this.t=0;this.acc=0;this.still=0;this.asleep=false;const B=sol.B;sol.root.updateMatrixWorld(true);
    this.p={};for(const k in PTS){const [b,r,w]=PTS[k],x=B[b].getWorldPosition(V());this.p[k]={x,o:x.clone(),r,im:1/w}}
    const P=this.p,pair=s=>s.split(' ').map(k=>P[k]);
    this.sticks=STICK.map(s=>{const [a,b]=pair(s);return{a,b,l:a.x.distanceTo(b.x)}});
    const straight={'LH LS':.5,'RH RS':.5,'LH RS':.55,'RH LS':.55};
    this.limits=LIMIT.map(([s,lo,hi])=>{const [a,b]=pair(s),l=a.x.distanceTo(b.x),f=straight[s]?Math.max(l,straight[s]*.9):l;return{a,b,lo:f*lo,hi:f*hi}});
    this.apart=APART.map(([s,l])=>{const [a,b]=pair(s);return{a,b,l:Math.min(l,a.x.distanceTo(b.x))}});
    // starting motion: how they were moving, plus the push from the bullet
    const dir=o.dir||V(0,0,0),at=o.at||P.N.x;
    for(const k in P){const q=P[k],near=Math.exp(-q.x.distanceToSquared(at)/.09),v=o.vel.clone().addScaledVector(dir,(1.5+2.8*near)*(o.head?1.1:1)*(/[FT]$/.test(k)?.1:/K$/.test(k)?.35:/^[LR]H$/.test(k)?.7:1.2));v.y+=.25*near;v.x+=(R()-.5)*.35;v.z+=(R()-.5)*.35;q.o.copy(q.x).addScaledVector(v,-STEP)}
    // remember the pose so bones can be rebuilt from the points each frame
    this.rest=Object.values(B).map(b=>[b,b.quaternion.clone(),b.position.clone()]);
    const off=(basis,b)=>basis.clone().invert().multiply(b.getWorldQuaternion(new THREE.Quaternion()));
    const pel=this.basis('p'),che=this.basis('c');this.off={hip:off(pel,B.Hips),sp:off(pel,B.Spine),sp1:off(che,B.Spine1),sp2:off(che,B.Spine2)};
    this.hipOff=B.Hips.getWorldPosition(V()).sub(P.LH.x.clone().add(P.RH.x).multiplyScalar(.5)).applyQuaternion(pel.clone().invert());
  }
  basis(w){const P=this.p;if(w==='p'){x_.subVectors(P.RH.x,P.LH.x);y_.addVectors(P.LH.x,P.RH.x).multiplyScalar(-.5).add(P.S.x)}else{x_.subVectors(P.RS.x,P.LS.x);y_.subVectors(P.N.x,P.S.x)}
    x_.normalize();z_.crossVectors(x_,y_).normalize();y_.crossVectors(z_,x_);return new THREE.Quaternion().setFromRotationMatrix(m_.makeBasis(x_,y_,z_))}
  push(from,dir,len,power){ // a later bullet hits the body
    let hit=false;for(const k in this.p){const q=this.p[k],a=d_.copy(q.x).sub(from),t=a.dot(dir);if(t<0||t>len)continue;const m=a.addScaledVector(dir,-t).length();if(m<.24){q.o.addScaledVector(dir,-power*STEP*(1-m/.24));hit=true}}
    if(hit){this.asleep=false;this.still=0}return hit;
  }
  blast(at,radius){
    const c=this.p.S.x,l=c.distanceTo(at),k=1-l/(radius*1.35);if(k<=0)return;const dir=V().subVectors(c,at).setY(0).normalize();
    for(const n in this.p){const q=this.p[n],near=1-Math.min(1,q.x.distanceTo(at)/(radius*1.35));q.o.addScaledVector(dir,-STEP*(4.5*k+3*near));q.o.y-=STEP*(2.1*k+1.3*near+R()*.6)*(/[KFT]$/.test(n)?1.35:.85);q.o.x+=(R()-.5)*.008;q.o.z+=(R()-.5)*.008}this.asleep=false;this.still=0;
  }
  solve(a,b,l,k=1){d_.subVectors(b.x,a.x);const d=d_.length()||1e-6,f=(d-l)/d/(a.im+b.im)*k;a.x.addScaledVector(d_,f*a.im);b.x.addScaledVector(d_,-f*b.im)}
  hinge(a,j,b,f,sign){ // stop knees and elbows folding the wrong way
    d_.subVectors(b.x,a.x);const L=d_.lengthSq()||1e-6;e_.subVectors(j.x,a.x);e_.addScaledVector(d_,-e_.dot(d_)/L);const w=e_.dot(f)*sign;if(w<0){j.x.addScaledVector(f,-w*sign*.25);b.x.addScaledVector(f,w*sign*.25)}
  }
  step(boxes){
    const P=this.p;let move=0;
    for(const k in P){const q=P[k];d_.subVectors(q.x,q.o).multiplyScalar(.9985);const l=d_.length();if(l>.09)d_.multiplyScalar(.09/l);move=Math.max(move,l);q.o.copy(q.x);q.x.add(d_);q.x.y-=G*STEP*STEP}
    for(let i=0;i<8;i++){
      for(const c of this.limits){const d=c.a.x.distanceTo(c.b.x);if(d<c.lo)this.solve(c.a,c.b,c.lo,.6);else if(d>c.hi)this.solve(c.a,c.b,c.hi,.6)}
      for(const c of this.apart)if(c.a.x.distanceTo(c.b.x)<c.l)this.solve(c.a,c.b,c.l,.5);
      this.basis('p');const f=z_.clone().negate();this.hinge(P.LH,P.LK,P.LF,f,1);this.hinge(P.RH,P.RK,P.RF,f,1);
      this.basis('c');f.copy(z_).negate();this.hinge(P.LS,P.LE,P.LW,f,-1);this.hinge(P.RS,P.RE,P.RW,f,-1);
      for(const c of this.sticks)this.solve(c.a,c.b,c.l);
      for(const k in P){const q=P[k],x=q.x;
        for(const b of boxes){const ox=b.w/2+q.r-Math.abs(x.x-b.x),oz=b.d/2+q.r-Math.abs(x.z-b.z),oy=b.h+q.r-x.y;if(ox<=0||oz<=0||oy<=0)continue;
          if(oy<Math.min(ox,oz)){x.y+=oy;this.rub(q,.12)}else{const o=Math.min(ox,oz,.012),s=ox<oz?'x':'z',g=x[s]<b[s]?-o:o;x[s]+=g;q.o[s]+=(x[s]-q.o[s])*.6;q.o.y+=(x.y-q.o.y)*.02}}
        if(x.y<q.r+this.gy){x.y=q.r+this.gy;this.rub(q,.1)}}
    }
    // settle: bleed off the last little movements, then stop simulating
    if(move<.0028){this.still+=STEP;for(const k in P)P[k].o.lerp(P[k].x,.06)}else this.still=Math.max(0,this.still-STEP*2);
    if(this.still>.7||this.t>9)this.asleep=true;
  }
  rub(q,f){q.o.x+=(q.x.x-q.o.x)*f;q.o.z+=(q.x.z-q.o.z)*f;if(q.o.y>q.x.y)q.o.y=q.x.y}
  world(b,q,pos){b.parent.getWorldQuaternion(q_).invert();b.quaternion.copy(q_.multiply(q));if(pos)b.position.copy(b.parent.worldToLocal(pos));b.updateWorldMatrix(false,true)}
  aim(b,end,to,from){b.getWorldPosition(e_);const cur=end.getWorldPosition(V()).sub(e_);this.swing(b,cur,V().subVectors(to.x,from.x))}
  pose(){
    const P=this.p,B=this.s.B;for(const [b,q,p] of this.rest){b.quaternion.copy(q);b.position.copy(p)}B.Hips.parent.updateWorldMatrix(true,true);
    const pel=this.basis('p'),che=this.basis('c'),mid=P.LH.x.clone().add(P.RH.x).multiplyScalar(.5).add(this.hipOff.clone().applyQuaternion(pel));
    this.world(B.Hips,pel.clone().multiply(this.off.hip),mid);
    this.world(B.Spine,pel.clone().slerp(che,.35).multiply(this.off.sp));this.world(B.Spine1,che.clone().slerp(pel,.25).multiply(this.off.sp1));this.world(B.Spine2,che.clone().multiply(this.off.sp2));
    this.aim(B.Neck,B.HeadTop_End,P.H,P.N);
    for(const [s,n] of[['L','Left'],['R','Right']]){const b=k=>B[n+k];
      this.aim(b('Arm'),b('ForeArm'),P[s+'E'],P[s+'S']);this.aim(b('ForeArm'),b('Hand'),P[s+'W'],P[s+'E']);
      this.aim(b('UpLeg'),b('Leg'),P[s+'K'],P[s+'H']);this.aim(b('Leg'),b('Foot'),P[s+'F'],P[s+'K']);this.aim(b('Foot'),b('ToeBase'),P[s+'T'],P[s+'F'])}
    const inv=this.s.blobs;inv.visible=true;inv.position.copy(this.s.root.worldToLocal(P.S.x.clone().setY(this.gy+.006)));
  }
  update(dt,boxes){this.t+=dt;if(this.asleep)return;this.acc=Math.min(this.acc+dt,.05);let n=0;while(this.acc>=STEP){this.acc-=STEP;this.step(boxes);n++}if(n)this.pose()}
}

/* ---------- loose props ---------- */
const share=o=>(o.userData.shared=true,o);
function tex(size,draw){const c=document.createElement('canvas');c.width=c.height=size;draw(c.getContext('2d'),size);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return share(t)}
const wood=tex(256,(x,s)=>{
  for(let i=0;i<4;i++){const y=i*s/4;x.fillStyle=`hsl(${30+R()*6},${34+R()*8}%,${38+R()*9}%)`;x.fillRect(0,y,s,s/4);x.globalAlpha=.16;for(let j=0;j<26;j++){x.strokeStyle=R()<.6?'#2c1c0c':'#e9c897';x.lineWidth=.5+R()*1.4;const v=y+R()*s/4;x.beginPath();x.moveTo(0,v);x.bezierCurveTo(s*.3,v+R()*8-4,s*.6,v+R()*8-4,s,v);x.stroke()}x.globalAlpha=1;x.fillStyle='#160e06';x.fillRect(0,y,s,2.5)}
  x.fillStyle='#6d4d2b';for(const [a,b,w,h] of[[0,0,s*.13,s],[s*.87,0,s*.13,s]])x.fillRect(a,b,w,h);x.fillStyle='#1b120899';x.fillRect(s*.13,0,2,s);x.fillRect(s*.87,0,2,s);
  x.fillStyle='#2b2825';for(let i=0;i<4;i++)for(const a of[.065,.935]){x.beginPath();x.arc(a*s,(i+.5)*s/4,3,0,7);x.fill()}});
const can=[['#a92a22','#f1e7d2'],['#24507e','#f0ede4'],['#3f7a3a','#f3e8c8']].map(([a,b])=>tex(128,(x,s)=>{x.fillStyle=a;x.fillRect(0,0,s,s);x.fillStyle=b;x.fillRect(0,s*.3,s,s*.34);x.fillStyle=a;for(let i=0;i<4;i++)x.fillRect(i*s/4+6,s*.4,s/4-12,s*.13);x.fillStyle='#c9c9c4';x.fillRect(0,0,s,s*.05);x.fillRect(0,s*.95,s,s*.05)}));
const std=o=>share(new THREE.MeshStandardMaterial(o)),MT={wood:std({map:wood,roughness:.9}),can:can.map(m=>std({map:m,metalness:.35,roughness:.4})),tin:std({color:0xc4c5c2,metalness:.9,roughness:.35}),tyre:std({color:0x1b1b1c,roughness:.95})};
const GEO={crate:share(new THREE.BoxGeometry(.34,.34,.34)),can:share(new THREE.CylinderGeometry(.036,.036,.115,18)),tyre:share((()=>{const g=new THREE.LatheGeometry([[.17,-.07],[.2,-.088],[.27,-.088],[.3,-.06],[.305,0],[.3,.06],[.27,.088],[.2,.088],[.17,.07],[.19,0],[.17,-.07]].map(p=>new THREE.Vector2(...p)),28);return g})())};

export function makePhysics(GFX,scene){
  const world=new CANNON.World({gravity:new CANNON.Vec3(0,-G,0),allowSleep:true});world.defaultContactMaterial.friction=.45;world.defaultContactMaterial.restitution=.22;world.solver.iterations=8;
  const ground=new CANNON.Body({mass:0,shape:new CANNON.Plane()});ground.quaternion.setFromEuler(-Math.PI/2,0,0);world.addBody(ground);
  let boxes=[],fixed=[],props=[],guns=[],corpses=[],layout=null;const people=new Map();
  const sync=p=>{p.mesh.quaternion.copy(p.body.quaternion);p.mesh.position.copy(p.body.position);if(p.off)p.mesh.position.sub(d_.copy(p.off).applyQuaternion(p.mesh.quaternion))};
  function body(mesh,shape,mass,pos,o={}){
    const b=new CANNON.Body({mass,position:new CANNON.Vec3(pos.x,pos.y,pos.z),linearDamping:.08,angularDamping:o.spin??.2,allowSleep:true,sleepSpeedLimit:.18,sleepTimeLimit:.5});b.addShape(shape);if(o.quat)b.quaternion.set(o.quat.x,o.quat.y,o.quat.z,o.quat.w);else if(o.turn)b.quaternion.setFromEuler(0,o.turn,0);
    world.addBody(b);const p={mesh,body:b,off:o.off,home:{...pos,q:b.quaternion.clone()}};mesh.traverse(m=>{if(m.isMesh&&!m.material.isMeshBasicMaterial){m.castShadow=m.receiveShadow=true;m.userData.prop=p}});mesh.userData.prop=p;scene.add(mesh);sync(p);return p;
  }
  function put(kind,x,y,z,turn=0){
    if(kind==='crate')return props.push(body(new THREE.Mesh(GEO.crate,MT.wood),new CANNON.Box(new CANNON.Vec3(.17,.17,.17)),6,{x,y:y+.17,z},{turn}));
    if(kind==='tyre')return props.push(body(new THREE.Mesh(GEO.tyre,MT.tyre),new CANNON.Cylinder(.305,.305,.176,14),8,{x,y:y+.088,z},{turn}));
    if(kind==='can')return props.push(body(new THREE.Mesh(GEO.can,[MT.can[props.length%3],MT.tin,MT.tin]),new CANNON.Cylinder(.036,.036,.115,10),.25,{x,y:y+.0585,z},{turn,spin:.35}));
    const m=GFX.coneModel();props.push(body(m,new CANNON.Cylinder(.05,.17,.44,10),1.4,{x,y:y+.22,z},{off:V(0,.22,0),turn}));
  }
  const drop=(list,p)=>{world.removeBody(p.body);scene.remove(p.mesh);GFX.trash(p.mesh);const i=list.indexOf(p);if(i>=0)list.splice(i,1)};
  const bury=c=>{scene.remove(c.s.root);GFX.trash(c.s.root);corpses.splice(corpses.indexOf(c),1)};
  const api={
    setFloor(y){if(ground.position.y!==y)ground.position.y=y},
    build(L){
      layout=L;boxes=L.cover;for(const b of fixed)world.removeBody(b);fixed=L.cover.map(c=>{const b=new CANNON.Body({mass:0,shape:new CANNON.Box(new CANNON.Vec3(c.w/2,c.h/2,c.d/2)),position:new CANNON.Vec3(c.x,c.h/2,c.z)});world.addBody(b);return b});
      const free=(x,z)=>Math.abs(x)<L.h&&Math.abs(z)<L.h&&!L.cover.some(c=>Math.abs(x-c.x)<c.w/2+.12&&Math.abs(z-c.z)<c.d/2+.12)&&!L.barrels.some(b=>Math.hypot(x-b.x,z-b.z)<.6);
      api.clear();while(props.length)drop(props,props[0]);const h=L.h;
      if(L.real)return;for(const [x,z] of[[-h,-h],[h,-h],[-h,h],[h,h]])put('cone',x,0,z,x);
      let stacks=0;L.cover.forEach((c,i)=>{if(c.k!=='jersey'&&c.k!=='sack')return;const long=c.w>=c.d,len=long?c.w:c.d;if(c.k==='jersey')for(const [n,f] of[-.32,-.05,.24].entries())put('can',c.x+(long?f*len:0),c.h,c.z+(long?0:f*len),n);
        if(L.cover.length<5?i<1:c.k==='sack'&&stacks++%2===0&&stacks<8){const e=(len/2+.3)*(stacks%4===1?1:-1),x=c.x+(long?e:0),z=c.z+(long?0:e);if(free(x,z)&&free(x+.4,z)&&free(x-.4,z)){put('crate',x,0,z,.2);put('crate',x+.01,.342,z,.55);if(long&&len>1)put('crate',x+(e>0?.42:-.42),0,z+.08,-.3)}}});
      L.cover.filter(c=>c.k==='brick'&&c.h<2).slice(0,4).forEach(c=>{const z=c.z+c.d/2+.4;if(!free(c.x,z))return;put('tyre',c.x,0,z);put('tyre',c.x+.03,.178,z+.02,.5);put('tyre',c.x-.02,.356,z,1)});
    },
    reset(){for(const p of props){const h=p.home;p.body.position.set(h.x,h.y,h.z);p.body.quaternion.copy(h.q);p.body.velocity.setZero();p.body.angularVelocity.setZero();p.body.wakeUp()}},
    clear(){while(corpses.length)bury(corpses[0]);while(guns.length)drop(guns,guns[0])},
    meshes:()=>props.map(p=>p.mesh),
    // turn a soldier into a ragdoll and let go of the rifle
    kill(sol,o){
      sol.rag=new Ragdoll(sol,GFX.swing,o);sol.rag.boxes=o.boxes;if(o.blast)sol.rag.blast(o.blast,o.radius);
      const g=sol.gun,copy=GFX.gunModel();g.updateMatrixWorld(true);g.visible=false;api.dropGun(copy,g.getWorldPosition(V()),g.getWorldQuaternion(new THREE.Quaternion()),o.vel.clone().addScaledVector(o.dir||V(),.9).add(V((R()-.5)*.8,.9,(R()-.5)*.8)));
    },
    dropGun(mesh,pos,quat,vel){
      const off=V(0,0,-.12);mesh.remove(mesh.userData.flash);const p=body(mesh,new CANNON.Box(new CANNON.Vec3(.024,.075,.36)),3,pos.clone().add(off.clone().applyQuaternion(quat)),{off,quat});p.body.velocity.set(vel.x,vel.y,vel.z);p.body.angularVelocity.set((R()-.5)*5,(R()-.5)*4,(R()-.5)*7);p.life=11;p.body.collisionFilterMask=~2;guns.push(p);if(guns.length>12)drop(guns,guns[0]);
    },
    dropMag(mesh,pos,quat,vel){const off=V(0,-.085,-.088),p=body(mesh,new CANNON.Box(new CANNON.Vec3(.014,.068,.035)),.5,pos.clone().add(off.clone().applyQuaternion(quat)),{off,quat});p.body.collisionFilterMask=~2;p.body.velocity.set(vel.x,vel.y,vel.z);p.body.angularVelocity.set((R()-.5)*8,(R()-.5)*4,(R()-.5)*8);p.life=6;guns.push(p);if(guns.length>12)drop(guns,guns[0])},
    // the burnt drum is thrown into the air
    wreck(x,z,y=0){const p=body(GFX.barrelModel(true),new CANNON.Cylinder(.28,.28,.88,12),14,{x,y:y+.5,z},{off:V(0,.44,0)});p.body.velocity.set((R()-.5)*3,5.5+R()*2,(R()-.5)*3);p.body.angularVelocity.set((R()-.5)*9,(R()-.5)*3,(R()-.5)*9);p.life=9;guns.push(p)},
    // shove everything away from an explosion
    blast(at,radius,extra){
      for(const p of[...props,...guns]){const b=p.body,d=V(b.position.x-at.x,b.position.y-at.y+.25,b.position.z-at.z),l=d.length(),R0=radius*1.35;if(l>R0)continue;const k=(1-l/R0)*b.mass**.8*11;d.normalize();d.y+=.45;b.wakeUp();b.applyImpulse(new CANNON.Vec3(d.x*k,d.y*k,d.z*k),new CANNON.Vec3((R()-.5)*.12,(R()-.5)*.12,(R()-.5)*.12));const v=b.velocity.length();if(v>13)b.velocity.scale(13/v,b.velocity)}
      for(const g of[...corpses.map(c=>c.s.rag),...extra])g?.blast(at,radius);
    },
    // the body stays behind after its player respawns
    leave(sol){GFX.trash(sol.gun);scene.remove(sol.gun);corpses.push({s:sol,t:0});if(corpses.length>4)bury(corpses[0])},
    // a bullet passes along this line: shove whatever is in the way
    bullet(from,to,extra){
      const dir=V().subVectors(to,from),len=dir.length();if(len<.05)return;dir.divideScalar(len);const far=len+.25;
      const r=new THREE.Raycaster(from,dir,0,far),seen=new Set();
      for(const h of r.intersectObjects([...props,...guns].map(p=>p.mesh),true)){let o=h.object;const p=o.userData.prop;if(!p||seen.has(p))continue;seen.add(p);const b=p.body,k=Math.min(4.5,1.1*b.mass**.55*2.2);b.wakeUp();b.applyImpulse(new CANNON.Vec3(dir.x*k,dir.y*k+k*.18,dir.z*k),new CANNON.Vec3(h.point.x-b.position.x,h.point.y-b.position.y,h.point.z-b.position.z));
        const l=9/b.velocity.length();if(l<1)b.velocity.scale(l,b.velocity)}
      for(const g of[...corpses.map(c=>c.s.rag),...extra])g?.push(from,dir,far,2.4);
    },
    // players shove props out of the way as they walk
    person(id,pos,on,dt){
      let b=people.get(id);if(!on){if(b){world.removeBody(b);people.delete(id)}return}
      if(!b){b=new CANNON.Body({type:CANNON.Body.KINEMATIC,mass:0,collisionFilterGroup:2});for(const y of[.27,.75])b.addShape(new CANNON.Sphere(.27),new CANNON.Vec3(0,y,0));b.position.set(pos.x,ground.position.y,pos.z);world.addBody(b);people.set(id,b)}
      const vx=(pos.x-b.position.x)/dt,vz=(pos.z-b.position.z)/dt;if(Math.hypot(vx,vz)>7){b.position.set(pos.x,0,pos.z);b.velocity.setZero()}else{b.velocity.set(vx,0,vz);if(Math.hypot(vx,vz)>.1)for(const p of props)if(p.body.sleepState&&Math.hypot(p.body.position.x-pos.x,p.body.position.z-pos.z)<.9)p.body.wakeUp()}
    },
    update(dt,active){
      dt=Math.max(dt,.001);const n=Math.min(3,Math.ceil(dt/(1/60)));for(let i=0;i<n;i++)world.step(Math.min(dt/n,1/40));
      for(const p of props){if(p.body.sleepState!==2)sync(p);if(p.body.position.y<-1||Math.abs(p.body.position.x)>layout.h+6||Math.abs(p.body.position.z)>layout.h+6){const h=p.home;p.body.position.set(h.x,h.y,h.z);p.body.velocity.setZero();p.body.angularVelocity.setZero()}}
      for(const p of[...guns]){sync(p);if((p.life-=dt)<0)drop(guns,p)}
      for(const g of active)g.update(dt,g.boxes||boxes);
      for(const c of[...corpses]){c.t+=dt;c.s.rag.update(dt,c.s.rag.boxes||boxes);if(c.t>6){const k=Math.max(0,1-(c.t-6)/1.2);for(const m of c.s.mats){m.transparent=true;m.opacity=k}c.s.blobs.material.opacity=.75*k;c.s.root.traverse(o=>{if(o.isMesh)o.castShadow=k>.5});if(!k)bury(c)}}
    },
    get stats(){return{props:props.length,guns:guns.length,corpses:corpses.length,awake:props.filter(p=>p.body.sleepState!==2).length}},props,guns,corpses
  };
  return api;
}
