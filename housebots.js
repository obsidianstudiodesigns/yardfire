// Bots for scanned places: they hide behind real furniture and walls, lean out, shoot and move on.
import {BARREL} from './arena.js?v=5';
const R=Math.random,STAND=1.4,DUCK=.78,now=()=>performance.now();
export class HouseBots{
  constructor(host,map){this.h=host;this.m=map;this.next=0;this.sent=0;this.area=0}
  people(){return [...this.h.P.values()].filter(p=>!p.bot&&p.v&&p.a)}
  // can this player see something at x,z that is y above the floor there?
  seen(q,x,z,y){const f=this.m.height(x,z);return this.m.sees(q.p.x,q.p.y,q.p.z,x,f+y,z)}
  near(p,l){let b=null,d=1e9;for(const q of l){const e=Math.hypot(q.p.x-p.p.x,q.p.z-p.p.z);if(e<d){d=e;b=q}}return b&&{q:b,d}}
  // choose somewhere out of sight, preferably right behind something
  cover(cells,foes,score){
    let best=-1,s=-1e9;const m=this.m;
    for(let i=0;i<70;i++){const c=cells[R()*cells.length|0],x=m.x(c),z=m.z(c);const n=this.near({p:{x,z}},foes);if(!n||n.d<1.4)continue;
      if(foes.some(q=>this.seen(q,x,z,DUCK)||this.seen(q,x,z,.45)))continue;
      let v=score(x,z,n.d)+R()*1.5;const low=foes.some(q=>this.seen(q,x,z,STAND));if(low)v+=2.2; // can stand up and shoot from here
      if([2,-2,800,-800].some(o=>m.wall(c+o)))v+=1.2;if(v>s){s=v;best=c}}
    return best;
  }
  put(p,c){const m=this.m;p.p.x=m.x(c);p.p.z=m.z(c);p.p.y=m.height(p.p.x,p.p.z)+DUCK;p.duck=true;p.path=[];p.st='hide';p.stT=now()+1200+R()*2500;p.v=1;p.jumped=now()}
  // thumbstick players start on open floor near someone who is really there
  spot(p){const f=this.people().filter(q=>q!==p),q=f[0]||p,fl=this.m.flood(q.p.x,q.p.z,6);if(!fl)return[0,0];const c=fl.cells[R()*fl.cells.length|0];return[this.m.x(c),this.m.z(c)]}
  // appear out of sight, a room or so away from a player
  hide(p){
    const f=this.people();p.st='hide';p.path=[];if(!f.length||this.h.phase!=='live'){p.v=0;return false}
    const q=f[R()*f.length|0],fl=this.m.flood(q.p.x,q.p.z,11);if(!fl||fl.cells.length<60){p.v=0;return false}
    const pick=l=>this.cover(l,f,(x,z,d)=>-Math.abs(d-5.5)*.5);let c=pick(fl.cells.slice(0,Math.max(60,fl.cells.length*.4|0))); // spots a short walk away first
    if(c<0)c=pick(fl.cells);if(c<0){p.v=0;return false}
    this.put(p,c);return true;
  }
  go(p,fl,c,st){p.path=this.m.route(fl,c);p.st=st;p.stT=now()+9000}
  think(p,dt,t){
    if(this.h.phase!=='live'){p.v=0;return}
    if(!p.a)return;
    if(!p.v){if(t>(p.tryT||0)){p.tryT=t+500;if(this.hide(p))p.inv=0}return}
    const m=this.m,foes=this.people(),n=this.near(p,foes);if(!n)return;const q=n.q,fl=m.height(p.p.x,p.p.z);
    const sees=n.d<14&&m.sees(p.p.x,p.p.y,p.p.z,q.p.x,q.p.y-.2,q.p.z);
    // the player walked off to another part of the property: turn up near them again
    if((n.d>13||(!sees&&t-p.jumped>(n.d>6.5?4500:14000)))&&!foes.some(f=>this.seen(f,p.p.x,p.p.z,1))&&t>(p.reT||0)){p.reT=t+3000;if(n.d>6.5||R()<.5){this.hide(p);return}}
    let want=p.duck?DUCK:STAND,look=q.p;
    if(p.path?.length){
      const g=p.path[0],dx=g.x-p.p.x,dz=g.z-p.p.z,l=Math.hypot(dx,dz),s=Math.min(l,(p.st==='peek'?1.3:2.1)*dt);if(l>.01){p.p.x+=dx/l*s;p.p.z+=dz/l*s}if(l<.08)p.path.shift();p.duck=false;want=STAND;if(!sees)look=g;
      const c=m.col(p.p.x,p.p.z);if(c<0||m.wall(c)){p.path=[];p.stT=0} // something new is in the way
    }
    p.p.y+=(fl+want-p.p.y)*Math.min(1,dt*7);
    let dy=Math.atan2(p.p.x-look.x,p.p.z-look.z)-p.y;dy=Math.atan2(Math.sin(dy),Math.cos(dy));p.y+=Math.max(-5*dt,Math.min(5*dt,dy));p.pt=sees?Math.atan2(q.p.y-.3-p.p.y,n.d):0;
    if(p.st==='hide'){
      p.duck=true;if(sees&&!p.spot)p.spot=t+450;if(!sees)p.spot=0;
      if(t>p.stT||(p.spot&&t>p.spot)){p.spot=0;
        if(sees||this.seen(q,p.p.x,p.p.z,STAND)){p.duck=false;p.st='shoot';p.shots=2+(R()*3|0);p.aim=t+550+R()*350;p.stT=t+3500;return}
        const f=m.flood(p.p.x,p.p.z,10);if(!f){p.stT=t+1000;return}
        // nearest place with a view of the player
        for(let i=0;i<f.cells.length;i+=3){const c=f.cells[i],x=m.x(c),z=m.z(c);if(Math.hypot(x-q.p.x,z-q.p.z)>1.6&&this.seen(q,x,z,1.15)){this.go(p,f,c,'peek');return}}
        this.move(p,foes,q);
      }
    }else if(p.st==='peek'){if(sees||!p.path.length){p.path=[];p.duck=false;p.st='shoot';p.shots=2+(R()*3|0);p.aim=t+450+R()*300;p.stT=t+3000}}
    else if(p.st==='shoot'){
      p.duck=false;if(sees&&t>p.aim&&Math.abs(dy)<.25){p.aim=t+260+R()*260;this.fire(p,q,n.d);if(--p.shots<=0)this.move(p,foes,q)}
      else if(t>p.stT){if(p.g>0&&n.d>3.5&&n.d<9&&R()<.5)this.lob(p,q,n.d);this.move(p,foes,q)}
    }else if(p.st==='move'){if(!p.path.length||t>p.stT){p.path=[];p.st='hide';p.duck=true;p.stT=t+900+R()*2600;if(n.d<6.5)p.jumped=t}}
  }
  move(p,foes,q){
    const m=this.m,f=m.flood(p.p.x,p.p.z,7);if(!f){p.v=0;return}
    const c=this.cover(f.cells,foes,(x,z,d)=>-Math.abs(d-4)*.6-Math.hypot(x-p.p.x,z-p.p.z)*.25);
    if(c<0){p.st='hide';p.duck=true;p.stT=now()+700+R()*900}else this.go(p,f,c,'move');
  }
  fire(p,q,d){const hit=R()<Math.max(.14,.5-d*.035),s=hit?0:.75,e=[q.p.x+(R()-.5)*s*2,q.p.y-.3+(R()-.5)*s,q.p.z+(R()-.5)*s*2];this.h.ev({k:'fire',id:p.id,e,hit});if(hit)this.h.hurt(p,q,11,false)}
  lob(p,q,d){p.g--;const T=.6+d*.05,e=1.2;this.h.throw(p,[p.p.x,p.p.y,p.p.z],[(q.p.x-p.p.x+(R()-.5)*e)/T,4.9*T-1.2/T,(q.p.z-p.p.z+(R()-.5)*e)/T])}
  // barrels and pickups appear on open floor as the map grows
  tick(t){
    if(t<this.next)return;this.next=t+1200;this.area=this.m.measure();const L=this.h.L,f=this.people();if(!f.length||this.area<7)return;
    const want=[Math.min(8,Math.floor(this.area/12)),Math.min(7,1+Math.floor(this.area/14))];if(L.barrels.length>=want[0]&&L.picks.length>=want[1])return;
    const q=f[R()*f.length|0],fl=this.m.flood(q.p.x,q.p.z,14);if(!fl)return;const spot=gap=>{for(let i=0;i<40;i++){const c=fl.cells[R()*fl.cells.length|0],x=this.m.x(c),z=this.m.z(c);if(f.some(u=>Math.hypot(u.p.x-x,u.p.z-z)<1.8)||[...L.barrels,...L.picks].some(b=>Math.hypot(b.x-x,b.z-z)<gap))continue;return{x:+x.toFixed(2),y:+this.m.height(x,z).toFixed(2),z:+z.toFixed(2)}}};
    if(L.picks.length<want[1]){const s=spot(2.2);if(s){L.picks.push({...s,k:L.picks.length%3===1?'x2':'hp'});this.h.picks.push(0)}}
    if(L.barrels.length<want[0]){const s=spot(2.6);if(s){L.barrels.push(s);this.h.br.push(BARREL.hp);this.h.brBack.push(0)}}
  }
  items(){const L=this.h.L;return[L.barrels.map(b=>[b.x,b.y,b.z]),L.picks.map(p=>[p.x,p.y,p.z,p.k])]}
}
