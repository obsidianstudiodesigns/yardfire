// Yardfire real-world map: builds a 3D grid of the house or yard from the phone's distance readings.
// Cells are 20 cm. Each phone scans what it sees and shares it with the others.
export const C=.2,N=400,HALF=40,NY=20,Y0=-1.2;
const OCC=4;
export class RealMap{
  constructor(){this.hits=new Int8Array(N*N*NY);this.floor=new Float32Array(N*N).fill(NaN);this.fn=new Uint8Array(N*N);this.rmask=new Uint32Array(N*N);this.rfloor=new Float32Array(N*N).fill(NaN);this.dirty=new Set();this.paint=new Set();this.known=new Set();this.ver=0;this.area=0}
  col(x,z){const i=Math.floor((x+HALF)/C),j=Math.floor((z+HALF)/C);return i<1||j<1||i>=N-1||j>=N-1?-1:i+j*N}
  x(c){return (c%N+.5)*C-HALF}
  z(c){return (Math.floor(c/N)+.5)*C-HALF}
  forget(){this.hits.fill(0);this.floor.fill(NaN);this.fn.fill(0);for(const c of this.known)this.paint.add(c);this.ver++} // after the start point moves
  touch(c){this.dirty.add(c);this.paint.add(c);this.known.add(c)}
  // pts: x,y,z,up for each reading; up is 1 when the surface faces the sky
  add(cam,pts){
    for(let i=0;i<pts.length;i+=4){
      const x=pts[i],y=pts[i+1],z=pts[i+2],dx=x-cam.x,dy=y-cam.y,dz=z-cam.z,d=Math.hypot(dx,dy,dz);if(d<.3)continue;
      // the line of sight up to the surface must be empty
      let last=-1;for(let s=.4;s<d-.32;s+=.14){const v=this.vox(cam.x+dx/d*s,cam.y+dy/d*s,cam.z+dz/d*s);if(v<0||v===last)continue;last=v;const h=this.hits[v];if(h>-4){this.hits[v]=h-1;if(h===OCC)this.touch(Math.floor(v/NY))}}
      const c=this.col(x,z);if(c<0)continue;
      const v=this.vox(x,y,z);if(v>=0){const h=this.hits[v];this.hits[v]=Math.min(12,h+3);if(h<OCC&&h+3>=OCC)this.touch(c)}
      if(pts[i+3]&&y<.32){ /* higher flat surfaces are tables and seats */ const f=this.floor[c];
        if(!(f===f)||y<f-.14){this.floor[c]=y;this.fn[c]=1;this.touch(c)}else if(y<f+.14){this.floor[c]=f+(y-f)*.2;if(this.fn[c]<250)this.fn[c]++}}
    }
    this.ver++;
  }
  vox(x,y,z){const c=this.col(x,z),k=Math.floor((y-Y0)/C);return c<0||k<0||k>=NY?-1:c*NY+k}
  occ(c,k){const h=this.hits[c*NY+k];return h>=OCC||(h>-2&&(this.rmask[c]>>>k&1)===1)}
  floorAt(c){ // floor height, borrowing from neighbours where the scan has small holes
    let f=this.floor[c];if(f===f)return f;f=this.rfloor[c];if(f===f)return f;let s=0,n=0;
    for(const o of[1,-1,N,-N,N+1,N-1,-N+1,-N-1]){let g=this.floor[c+o];if(g!==g)g=this.rfloor[c+o];if(g===g){s+=g;n++}}return n>=3?s/n:NaN;
  }
  height(x,z){const c=this.col(x,z),f=c<0?NaN:this.floorAt(c);return f===f?f:0}
  wall(c){ // something between knee and head height
    const f=this.floorAt(c),b=f===f?f:0,a=Math.max(0,Math.ceil((b+.28-Y0)/C-.5)),e=Math.min(NY,Math.floor((b+1.7-Y0)/C));for(let k=a;k<e;k++)if(this.occ(c,k))return true;return false;
  }
  free(c){if(c<N+1||c>N*N-N-2)return false;const f=this.floorAt(c);return f===f&&!this.wall(c)&&!this.wall(c+1)&&!this.wall(c-1)&&!this.wall(c+N)&&!this.wall(c-N)}
  solid(x,y,z){const c=this.col(x,z);if(c<0)return false;const f=this.floorAt(c);if(f===f&&y<f)return true;const k=Math.floor((y-Y0)/C);return k>=0&&k<NY&&this.occ(c,k)&&!(f===f&&y<f+.24)}
  ray(o,d,max=20,from=.3){for(let t=from;t<max;t+=.07)if(this.solid(o.x+d.x*t,o.y+d.y*t,o.z+d.z*t))return t;return Infinity}
  sees(ax,ay,az,bx,by,bz){const dx=bx-ax,dy=by-ay,dz=bz-az,l=Math.hypot(dx,dy,dz);if(l<.4)return true;return this.ray({x:ax,y:ay,z:az},{x:dx/l,y:dy/l,z:dz/l},l-.25,.25)===Infinity}
  nearFree(x,z,r=5){const c=this.col(x,z);if(c<0)return -1;let best=-1,b=1e9;for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){const q=c+i+j*N,d=i*i+j*j;if(d<b&&q>0&&q<N*N&&this.free(q)){b=d;best=q}}return best}
  // every spot that can be walked to, with the way back
  flood(x,z,max=9){
    const s=this.nearFree(x,z);if(s<0)return null;const from=new Map([[s,-1]]),q=[s],lim=(max/C)**2,si=s%N,sj=Math.floor(s/N);
    for(let h=0;h<q.length&&q.length<9000;h++){const c=q[h],f=this.floorAt(c);for(const o of[1,-1,N,-N]){const n=c+o;if(from.has(n))continue;const i=n%N-si,j=Math.floor(n/N)-sj;if(i*i+j*j>lim||!this.free(n)||Math.abs(this.floorAt(n)-f)>.24)continue;from.set(n,c);q.push(n)}}
    return {cells:q,from};
  }
  route(fl,c){const p=[];while(c>=0){p.push(c);c=fl.from.get(c)}p.reverse();const out=[];let a=0; // keep only the corners
    while(a<p.length-1){let b=Math.min(p.length-1,a+14);while(b>a+1&&!this.straight(p[a],p[b]))b--;out.push({x:this.x(p[b]),z:this.z(p[b])});a=b}return out}
  straight(a,b){const ax=this.x(a),az=this.z(a),bx=this.x(b),bz=this.z(b),n=Math.ceil(Math.hypot(bx-ax,bz-az)/.12);for(let i=1;i<n;i++){const c=this.col(ax+(bx-ax)*i/n,az+(bz-az)*i/n);if(!this.free(c))return false}return true}
  measure(){let n=0;for(const c of this.known){const f=this.floorAt(c);if(f===f&&!this.wall(c))n++}return this.area=n*C*C}
  mask(c){let m=0;for(let k=0;k<NY;k++)if(this.hits[c*NY+k]>=OCC)m|=1<<k;return m>>>0}
  take(max=240){const o=[];for(const c of this.dirty){this.dirty.delete(c);const f=this.floor[c];o.push(c,this.mask(c),f===f?Math.round(f*100):-999);if(o.length>=max*3)break}return o}
  give(a){for(let i=0;i+2<a.length;i+=3){const c=a[i]|0;if(c<0||c>=N*N)continue;this.rmask[c]=a[i+1]>>>0;this.rfloor[c]=a[i+2]===-999?NaN:Math.max(-1.2,Math.min(1,a[i+2]/100));this.known.add(c);this.paint.add(c)}this.ver++}
  resend(){for(const c of this.known){const f=this.floor[c];if(f===f||this.mask(c))this.dirty.add(c)}}
  // merge solid cells into boxes, for drawing and for bodies to fall against
  boxes(x,z,r){
    const out=[],a=Math.max(1,Math.floor((x-r+HALF)/C)),b=Math.min(N-2,Math.floor((x+r+HALF)/C)),e=Math.max(1,Math.floor((z-r+HALF)/C)),g=Math.min(N-2,Math.floor((z+r+HALF)/C));
    for(let j=e;j<=g;j++){let s=null;for(let i=a;i<=b+1;i++){const c=i+j*N;let t=0;if(i<=b&&this.wall(c)){let k=NY-1;while(k>=0&&!this.occ(c,k))k--;t=k+1}
      if(s&&s.t===t)s.n++;else{if(s)out.push({x:(s.i+s.n/2)*C-HALF,z:(j+.5)*C-HALF,w:s.n*C,d:C,h:Y0+s.t*C});s=t?{i,n:1,t}:null}}}
    return out;
  }
}
