// Yardfire arena: map layouts, collision and grenade flight. The host and every phone run the same code.
export const BARREL={r:.29,h:.88,hp:3,blast:3.4},NADE={fuse:2400,blast:4.6,r:.045};
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
// kinds: jersey = concrete barrier, sack = sandbags, brick = wall, box = shipping container
const big={ // half of each map; the other half is the same turned around
  35:{cover:[
    ['box',9.2,-4.6,2.44,6.06,2.6],['box',2.8,-12.4,6.06,2.44,2.6],['box',-13.6,-9.8,2.44,6.06,2.6],
    ['brick',-2.9,-3.2,2.8,.4,2.5],['brick',2.9,-3.2,2.8,.4,2.5],['brick',-4.1,-1.9,.4,2.2,2.5],['brick',-4.1,1.9,.4,2.2,1.15],
    ['sack',0,-7.6,3,.5,1.15],['sack',13.6,1.6,.5,2.8,1.15],['sack',-8.4,-13.2,2.6,.5,1.15],['sack',6,2.2,.5,2.4,1.15],
    ['jersey',-8,-7.2,2.2,.4,1.15],['jersey',12.9,-11,.4,2.2,1.15],['jersey',-9,-1.6,.4,2.2,1.15],['jersey',5.4,-8.2,2.2,.4,1.15],['jersey',-4.4,-10.6,.4,2.2,1.15],
    ['brick',9.6,-14,2.6,.4,1.7],['brick',-12.2,-3.4,2.4,.4,1.7]],
    barrels:[[7.3,-6.4],[-1.1,-13.1],[-11.8,-11.6],[4.8,-3.7],[-7.2,-2.9],[12.9,-8.9]],spawns:[[15,-15],[-15.6,-15],[15.4,-3],[0,-15.4],[-6,-15.6]],picks:[[8,-9.6,'hp'],[-11,-6.6,'x2'],[15,-6.5,'hp']]},
  20:{cover:[
    ['box',6.4,-3.4,2.44,6.06,2.6],['brick',-1.9,-2.1,2.4,.4,2.3],['brick',-3,3.2,.4,2.2,1.7],
    ['sack',1.2,-5.6,2.6,.5,1.15],['sack',-7.6,-.6,.5,2.4,1.15],['jersey',-4.6,-5.2,2.2,.4,1.15],['jersey',-1.8,-7.9,.4,2,1.15],['jersey',3.4,.9,.4,2,1.15]],
    barrels:[[4.6,-5.7],[-4.3,-1.2],[-7.2,-6.8]],spawns:[[8.6,-8.4],[-8.6,-8.4],[0.4,-8.7],[8.8,.8]],picks:[[3.6,-8,'hp'],[-6.2,-2.8,'hp']]}
};
export const realLayout=map=>({size:80,h:40,real:true,map,cover:[],barrels:[],spawns:[[0,0]],picks:[]});
export function layout(size){
  const h=size/2,c=[];
  if(big[size]){
    const m=big[size],turn=l=>l.flatMap(([x,z,...r])=>[[x,z,...r],[-x,-z,...r]]);
    for(const [k,x,z,w,d,ht] of m.cover)for(const s of[1,-1])c.push({k,x:x*s,z:z*s,w,d,h:ht});
    return {size,h,cover:c,barrels:turn(m.barrels).map(([x,z])=>({x,z})),spawns:turn(m.spawns),picks:[{x:0,z:0,k:'x2'},...turn(m.picks).map(([x,z,k])=>({x,z,k}))]};
  }
  const w=clamp(size*.16,.8,2.2),t=.4;
  for(const [x,z,r] of [[.5,.45,0],[-.5,-.45,0],[-.5,.45,1],[.5,-.45,1]])c.push({k:'jersey',x:x*h,z:z*h,w:r?t:w,d:r?w:t,h:1.15});
  if(size>=10)for(const s of[1,-1])c.push({k:'sack',x:0,z:s*h*.62,w:w*1.3,d:t,h:1.15},{k:'brick',x:s*h*.75,z:0,w:t,d:w,h:1.7});
  const e=h*.82;
  return {size,h,cover:c,barrels:size>=10?[{x:h*.52,z:-h*.02},{x:-h*.52,z:h*.02}]:[],spawns:[[e,e],[-e,-e],[e,-e],[-e,e],[0,e],[0,-e],[size<10?e:h*.91,0],[size<10?-e:-h*.91,0]],
    picks:[{x:h*.25,z:0,k:'hp'},{x:-h*.25,z:0,k:'x2'},{x:0,z:h*.9,k:'hp'},{x:0,z:-h*.9,k:'hp'}]};
}
export const blocked=(x,z,L,r=.3)=>L.cover.some(c=>Math.abs(x-c.x)<c.w/2+r&&Math.abs(z-c.z)<c.d/2+r)||L.barrels.some(b=>Math.hypot(x-b.x,z-b.z)<BARREL.r+r);
export function clearPath(ax,az,bx,bz,L){const d=Math.hypot(bx-ax,bz-az),n=Math.ceil(d/.25);for(let i=1;i<=n;i++)if(blocked(ax+(bx-ax)*i/n,az+(bz-az)*i/n,L,.28))return false;return true}
// alive: list of barrel strengths, 0 once it has blown up
export function collide(p,L,alive=[]){
  const r=.3,m=L.h-.3;
  if(L.map){const w=(x,z)=>{const c=L.map.col(x,z);return c<0||L.map.wall(c)},o=p.ok;if(o&&w(p.x,p.z)&&!w(o.x,o.z)){if(!w(p.x,o.z))p.z=o.z;else if(!w(o.x,p.z))p.x=o.x;else{p.x=o.x;p.z=o.z}}p.ok={x:p.x,z:p.z}}
  for(const c of L.cover){
    const dx=p.x-c.x,dz=p.z-c.z,ox=c.w/2+r-Math.abs(dx),oz=c.d/2+r-Math.abs(dz);
    if(ox>0&&oz>0){if(ox<oz)p.x+=(dx<0?-ox:ox);else p.z+=(dz<0?-oz:oz)}
  }
  L.barrels.forEach((b,i)=>{if(!alive[i])return;const dx=p.x-b.x,dz=p.z-b.z,d=Math.hypot(dx,dz),o=BARREL.r+r-d;if(o>0&&d>.001){p.x+=dx/d*o;p.z+=dz/d*o}});
  p.x=clamp(p.x,-m,m);p.z=clamp(p.z,-m,m);
}
// one sixtieth of a second of grenade flight, with bounces
export function nadeStep(n,L){
  const {p,v}=n,dt=1/60,r=NADE.r,q={x:p.x,y:p.y,z:p.z};v.y-=9.8*dt;p.x+=v.x*dt;p.y+=v.y*dt;p.z+=v.z*dt;let hit=0;
  const land=y=>{p.y=y;if(v.y<-1.2){hit=-v.y;v.y*=-.36;v.x*=.68;v.z*=.68}else{v.y=0;v.x*=.94;v.z*=.94}};
  for(const c of L.cover){
    const dx=p.x-c.x,dz=p.z-c.z,ox=c.w/2+r-Math.abs(dx),oz=c.d/2+r-Math.abs(dz),oy=c.h+r-p.y;if(ox<=0||oz<=0||oy<=0)continue;
    if(oy<=Math.min(ox,oz)||oy<.12&&v.y<0)land(c.h+r);
    else if(ox<oz){p.x+=dx<0?-ox:ox;hit=Math.abs(v.x);v.x*=-.42}else{p.z+=dz<0?-oz:oz;hit=Math.abs(v.z);v.z*=-.42}
  }
  if(L.map){ // bounce off the scanned house
    const s=(x,y,z)=>L.map.solid(x,y,z);
    if(s(p.x,p.y,p.z)&&!s(q.x,q.y,q.z)){if(!s(q.x,p.y,p.z)){hit=Math.abs(v.x);p.x=q.x;v.x*=-.42}else if(!s(p.x,p.y,q.z)){hit=Math.abs(v.z);p.z=q.z;v.z*=-.42}else if(p.y>L.map.height(p.x,p.z)+.2){const down=v.y<0;p.y=q.y;if(down)land(q.y);else v.y*=-.3}}
    const f=L.map.height(p.x,p.z)+r;if(p.y<f)land(f);return hit;
  }
  if(p.y<r)land(r);return hit;
}
