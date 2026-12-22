import {THREE,V,G,U,T,tri,mesh,clamp,lerp,sst,damp,len,sculpt,smin,smax,ell,cap,fbm} from './core.js';
import {cols,M,ground,addCyl,rbox} from './world.js';
import {snd} from './audio.js';import {fx} from './fx.js';import {ui} from './hud.js';
export const K={};export const P={p:new V(0,2,18),v:new V(),yaw:0,pit:0,h:1.72,r:.38,S:1,gr:null,coy:0,buf:0,jn:0,jt:0,hp:4,inv:0,mega:0,star:0,ember:0,coins:0,score:0,med:0,st:'walk',t:0,cp:new V(0,2,18),cpy:0,land:0,bob:0,flip:0,lock:0,sh:0,sw:0,sl:0,face:new V(),dead:0,kills:0,time:0};
const EYE=1.55;const f=new V(),r=new V(),w=new V(),tmp=new V();
let mx=0,my=0;export const input={jump:0,pound:0,hit:0,dash:0};
export function bind(cv){
 addEventListener('keydown',e=>{if(e.repeat)return;K[e.code]=1;if(G.play){if(e.code==='Space'){P.buf=.14;input.jump=1;e.preventDefault()}if(['ShiftLeft','ShiftRight','ControlLeft','KeyC'].includes(e.code))input.pound=1;if(e.code==='KeyF'||e.code==='KeyE')input.hit=1}if(['Space','Tab','ArrowUp','ArrowDown'].includes(e.code))e.preventDefault()});
 addEventListener('keyup',e=>{K[e.code]=0});addEventListener('blur',()=>{for(const k in K)K[k]=0});
 addEventListener('mousemove',e=>{if(document.pointerLockElement!==cv||!G.play)return;const s=.0021*(G.opt.sens??1);mx+=clamp(e.movementX,-200,200)*s;my+=clamp(e.movementY,-200,200)*s*(G.opt.invert?-1:1)});
 addEventListener('mousedown',e=>{if(document.pointerLockElement!==cv||!G.play)return;if(e.button===0)input.hit=1;if(e.button===2)input.pound=1;K['M'+e.button]=1});addEventListener('mouseup',e=>K['M'+e.button]=0);addEventListener('contextmenu',e=>e.preventDefault())}
let pb={};function pad(dt){const g=[...(navigator.getGamepads?.()||[])].find(Boolean);P.gx=P.gy=0;if(!g)return;const d=v=>Math.abs(v)<.15?0:v;P.gx=d(g.axes[0]);P.gy=d(g.axes[1]);mx+=d(g.axes[2]||0)*3.1*dt;my+=d(g.axes[3]||0)*2.2*dt;const b=i=>g.buttons[i]?.pressed;const ed=(i,fn)=>{if(b(i)&&!pb[i])fn();pb[i]=b(i)};ed(0,()=>P.buf=.14);ed(1,()=>input.pound=1);ed(6,()=>input.pound=1);ed(2,()=>input.hit=1);ed(7,()=>input.hit=1);K.pj=b(0);K.pc=b(1)||b(6)}
// ---------- collision
const hit={n:new V(),c:null,top:0};
function surf(c,x,z,e){if(c.t==='isle'){if(Math.abs(x-c.x)>c.br||Math.abs(z-c.z)>c.br)return null;const q=c.rho(x,z);return q<1?c.h(x,z,q):null}
 const dx=x-c.x,dz=z-c.z;if(c.t==='cyl'){const d2=dx*dx+dz*dz;if(d2>=(c.r+(c.dome?0:e))**2)return null;return c.dome?c.y1-c.dome*(1-Math.sqrt(1-d2/(c.r*c.r))):c.y1}const lx=dx*c.c-dz*c.s,lz=dx*c.s+dz*c.c;return Math.abs(lx)<c.hx+e&&Math.abs(lz)<c.hz+e?c.y+c.hy:null}
function move(dt){const p=P.p,v=P.v,S=P.S,H=P.h*S*(P.crouch?.62:1),rad=P.r*S;
 const vy0=v.y;p.x+=v.x*dt;p.z+=v.z*dt;p.y+=v.y*dt;hit.c=null;let g=-1e9,gc=null;const step=P.gr?.52*S:.28*S;
 for(const c of cols){if(!c.on)continue;if(Math.abs(p.x-c.x)>c.br+rad||Math.abs(p.z-c.z)>c.br+rad)continue;
  if(c.t==='isle'){const q=c.rho(p.x,p.z);if(q>=1)continue;const y=c.h(p.x,p.z,q);if(p.y>=y-.75*S-Math.max(0,-v.y*dt)){if(y>g){g=y;gc=c}}else if(p.y>c.y-c.depth*.35){tmp.set(p.x-c.x,0,p.z-c.z).normalize();const o=(1-q)*c.r*.6;if(o<3){p.addScaledVector(tmp,Math.min(o+.02,.4));const vn=v.dot(tmp);if(vn<0)v.addScaledVector(tmp,-vn);hit.n.copy(tmp);hit.c=c;hit.top=y}}continue}
  let top=c.t==='cyl'?c.y1:c.y+c.hy;const bot=c.t==='cyl'?c.y0:c.y-c.hy;if(p.y>top+.6||p.y+H<bot)continue;
  const s=surf(c,p.x,p.z,rad*.45);if(c.dome)top=s!==null?s:c.y1-c.dome;if(s!==null&&(p.y>=top-step||p.y-vy0*dt>=top-.06)&&vy0<=3){if(top>g){g=top;gc=c}continue}
  if(p.y>=top-.03||c.thru)continue;
  if(P.S>1.5&&c.smash){c.smash();continue}
  let nx,nz,o;if(c.t==='cyl'){const dx=p.x-c.x,dz=p.z-c.z,d=len(dx,dz)||.001;o=c.r+rad-d;if(o<=0)continue;nx=dx/d;nz=dz/d}
  else{const dx=p.x-c.x,dz=p.z-c.z,lx=dx*c.c-dz*c.s,lz=dx*c.s+dz*c.c,ox=c.hx+rad-Math.abs(lx),oz=c.hz+rad-Math.abs(lz);if(ox<=0||oz<=0)continue;let a,b;if(ox<oz){o=ox;a=Math.sign(lx);b=0}else{o=oz;a=0;b=Math.sign(lz)}nx=a*c.c+b*c.s;nz=-a*c.s+b*c.c}
  if(vy0>0&&p.y+H-bot<.45*S+vy0*dt&&o>.12){p.y=bot-H-.01;v.y=Math.min(v.y,-.5);if(c.bonk)c.bonk();else snd('thud',.5);continue}
  if(c.touch)c.touch();
  p.x+=nx*o;p.z+=nz*o;const vn=v.x*nx+v.z*nz;if(vn<0){v.x-=nx*vn;v.z-=nz*vn}hit.n.set(nx,0,nz);hit.c=c;hit.top=top}
 const was=P.gr;P.gr=null;
 if(gc&&v.y<=.01&&(p.y<=g+.02||(was&&p.y-g<.42*S&&P.jt<=0))){p.y=g;P.gr=gc;v.y=0;if(!was)landed(-vy0,gc)}
 else if(gc&&p.y<g){p.y=g}
 if(!P.gr&&was)P.coy=.11}
function landed(s,c){P.air=0;const hard=P.st==='pound';P.land=Math.min(1,s/22);P.chain=.24;c.land?.(s,hard);
 if(c.bounce&&!hard||c.bounce&&hard){P.v.y=c.bounce*(K.Space||K.pj?1.1:1);P.bn=1;P.gr=null;P.jn=0;P.st='air';snd('boing');fx.puff(P.p,10,.8);P.land=1;c.sq=1;P.flip=0;return}
 if(hard){P.st='walk';P.stun=.22;P.sh=Math.max(P.sh,.55*P.S);snd('pound');fx.ring(P.p,3.4*P.S);fx.puff(P.p,26,2.4);G.pound?.(P.p,3.2*P.S);return}
 P.st='walk';if(s>4){snd('land',clamp(s/18,.25,1));fx.puff(P.p,clamp(s*.7|0,3,14),1);if(P.S>1.5){P.sh=.35;fx.ring(P.p,5);G.pound?.(P.p,4)}}}
export function hurt(from,d=1){if(P.inv>0||P.dead||P.star>0||P.S>1.3||P.st==='cannon')return;P.hp-=d;P.inv=1.6;G.post.F.hurt.value=1;P.sh=.6;snd('hurt');ui.hearts();if(from){tmp.subVectors(P.p,from).setY(0).normalize();P.v.x=tmp.x*8;P.v.z=tmp.z*8;P.v.y=7;P.gr=null;P.lock=.3}if(P.hp<=0)die()}
export function die(){if(P.dead)return;P.dead=1.5;snd('fall');G.post.F.hurt.value=.8}
function respawn(){P.p.copy(P.cp);P.p.y+=.3;P.v.set(0,0,0);P.yaw=P.cpy;P.pit=0;P.hp=4;P.inv=2;P.st='walk';P.dead=0;P.gr=null;P.flip=0;P.mega=0;P.coins=Math.max(0,P.coins-10);ui.hearts();ui.coins();G.reset?.();G.post.F.fade.value=-1}
export function bounceUp(y=11){P.v.y=(K.Space||K.pj)?y*1.28:y;P.bn=1;P.gr=null;P.st='air';P.jt=.1;P.jn=1;P.chain=0}
function jump(){P.buf=0;P.coy=0;P.jt=.12;const hs=len(P.v.x,P.v.z);P.air=0;
 if(P.crouchK&&hs>4.5&&P.S<1.3){f.set(-Math.sin(P.yaw),0,-Math.cos(P.yaw));P.v.x=f.x*15.5;P.v.z=f.z*15.5;P.v.y=8.4;P.jn=0;P.st='long';snd('long');P.gr=null;fx.puff(P.p,8,1);return}
 let n=(P.chain>0&&hs>4)?(P.jn%3)+1:1;P.jn=n;P.v.y=[0,10.4,12.4,15.6][n]*(P.S>1.3?1.25:1);P.st='air';P.gr=null;snd('jump'+n);if(n===3){if(G.opt.flip!==false)P.flip=1;fx.puff(P.p,14,1.5);G.tut?.('triple')}G.tut?.('jump')}
export function stepPlayer(dt){const p=P.p,v=P.v;P.t+=dt;
 P.jt-=dt;P.coy-=dt;P.buf-=dt;P.inv-=dt;P.lock-=dt;P.stun=(P.stun||0)-dt;if(P.gr)P.chain-=dt;else P.air=(P.air||0)+dt;
 if(P.dead){P.dead-=dt;v.x*=.98;v.z*=.98;if(P.p.y>-60)v.y-=20*dt;p.addScaledVector(v,dt);G.post.F.fade.value=-sst(1.1,.3,P.dead);if(P.dead<=0)respawn();return}
 if(P.star>0){P.star-=dt;if(P.star<=0){ui.power('');snd('down')}}if(P.mega>0){P.mega-=dt;if(P.mega<=0){snd('down');ui.power(P.ember?'ember':'')}}
 P.S=damp(P.S,P.mega>0?3.1:1,P.mega>0?3:5,dt);if(P.mega<=0&&P.S<1.02)P.S=1;
 if(P.st==='cannon'){P.ct+=dt;const c=P.can,t=P.ct/c.T;if(P.ct<0){p.copy(c.a);p.y-=1.3*sst(-1.1,-.6,P.ct);v.set(0,0,0);return}if(!P.cf){P.cf=1;snd('cannon');P.sh=1.2;fx.puff(c.a,40,4);fx.fire(c.a,30)}
   const q=Math.min(t,1);p.lerpVectors(c.a,c.b,q);p.y=lerp(c.a.y,c.b.y,q)+4*c.h*q*(1-q);v.subVectors(c.b,c.a).multiplyScalar(1/c.T);v.y+=4*c.h*(1-2*q)/c.T;if(t>=1){P.st='air';P.gr=null;v.multiplyScalar(.35);v.y=-6}return}
 if(P.st==='mantle'){P.mt+=dt/.34;const t=Math.min(1,P.mt);p.x=lerp(P.m0.x,P.m1.x,sst(.35,1,t));p.z=lerp(P.m0.z,P.m1.z,sst(.35,1,t));p.y=lerp(P.m0.y,P.m1.y,sst(0,.75,t));v.set(0,0,0);if(t>=1){P.st='walk';P.gr=null;v.y=-1}return}
 // wish direction
 let ix=(K.KeyD||K.ArrowRight?1:0)-(K.KeyA||K.ArrowLeft?1:0)+(P.gx||0),iz=(K.KeyS||K.ArrowDown?1:0)-(K.KeyW||K.ArrowUp?1:0)+(P.gy||0);if(P.bot){ix=P.bot.x;iz=P.bot.z}
 const l=len(ix,iz);if(l>1){ix/=l;iz/=l}const sy=Math.sin(P.yaw),cy=Math.cos(P.yaw);w.set(ix*cy+iz*sy,0,-ix*sy+iz*cy);if(P.lock>0||P.stun>0||G.freeze)w.set(0,0,0);
 P.crouchK=K.ShiftLeft||K.ShiftRight||K.ControlLeft||K.KeyC||K.M2||K.pc||P.bot?.c;P.crouch=!!(P.gr&&P.crouchK&&len(v.x,v.z)<4);
 const hs=len(v.x,v.z);P.run=damp(P.run||0,l>.5&&P.gr?1:l>.5?P.run||0:0,1.4,dt);const top=(P.crouch?2.6:lerp(7.6,10.2,P.run))*(P.S>1.3?1.45:1)*(P.star>0?1.25:1);
 if(P.gr){const a=l>0?11:14;v.x=damp(v.x,w.x*top,a,dt);v.z=damp(v.z,w.z*top,a,dt)}
 else if(P.st!=='pound'){if(v.y<=0)P.bn=0;const m=Math.max(top,P.st==='long'?15.5:hs*.995),a=P.st==='long'?1.2:P.lock>0?0:4.2;if(l>0){v.x=damp(v.x,w.x*Math.min(m,Math.max(top,hs)),a,dt);v.z=damp(v.z,w.z*Math.min(m,Math.max(top,hs)),a,dt)}else if(P.lock<=0){v.x=damp(v.x,0,1.6,dt);v.z=damp(v.z,0,1.6,dt)}}
 // jump family
 if(P.buf>0&&!G.freeze){if(P.gr||P.coy>0)jump();else if(P.wall>0&&P.st!=='pound'){P.buf=0;v.x=P.wn.x*9;v.z=P.wn.z*9;v.y=11.6;P.st='air';P.jn=1;P.lock=.16;P.wall=0;P.jt=.1;snd('jump2');fx.puff(p,8,1);G.tut?.('wall')}}
 if(input.pound){input.pound=0;if(!P.gr&&P.st!=='pound'&&P.st!=='long'&&(P.air||0)>.08&&!G.freeze){P.st='pound';P.pt=.2;snd('spin');P.flip=G.opt.flip!==false?.999:0;P.pf=1}}
 if(P.st==='pound'){P.pt-=dt;if(P.pt>0){v.set(0,1.2,0)}else{v.x=v.z=0;v.y=Math.max(v.y-140*dt,-30)}}
 else{const held=K.Space||K.pj||P.bot?.j;const gr=v.y>0?(held||P.bn||P.st==='long'?25:46):31;v.y=Math.max(v.y-gr*dt,-38)}
 P.wall=(P.wall||0)-dt;move(dt);
 if(hit.c&&!P.gr&&P.st!=='pound'){const into=-(w.x*hit.n.x+w.z*hit.n.z);const up=hit.top-p.y;
  if(into>.35&&up>.3&&up<2.05*P.S&&v.y<5&&!hit.c.tree&&!hit.c.noM&&P.S<1.4){P.st='mantle';P.mt=0;P.m0=p.clone();P.m1=p.clone().addScaledVector(hit.n,-.85);P.m1.y=hit.top+.04;if(hit.c.t==='isle')P.m1.y=Math.max(P.m1.y,ground(P.m1.x,P.m1.z,p.y+3.5)+.04);snd('grab');return}
  if(up>1.2&&hit.c.t!=='isle'&&!hit.c.tree){P.wall=.16;P.wn=hit.n.clone();if(into>.3&&v.y<-2.6){v.y=damp(v.y,-2.6,12,dt);P.slide=.1;if(Math.random()<dt*20)fx.puff(p,1,.3)}}}
 else if(hit.c&&P.gr&&hit.top-p.y>.5&&hit.top-p.y<1.0&&!hit.c.noM&&!hit.c.tree&&-(w.x*hit.n.x+w.z*hit.n.z)>.5&&P.S<1.4){P.st='mantle';P.mt=.3;P.m0=p.clone();P.m1=p.clone().addScaledVector(hit.n,-.75);P.m1.y=hit.top+.04}
 if(p.y<G.killY(p))die()}
// ---------- hands and body
const H={};export function rig(){
 const pal=(x,y,z)=>{const q=[Math.abs(x)-.012,Math.abs(y)-.032,Math.abs(z)-.028];return len(Math.max(q[0],0),Math.max(q[1],0),Math.max(q[2],0))+Math.min(Math.max(...q),0)-.02};
 const wr=(x,y,z)=>{let d=cap(x,y,z,[0,0,.03],[0,0,.1],.031,.036);const rz=z-.128,q=len(x,y);d=smin(d,Math.max(Math.abs(q-.043-(z-.1)*.18)-.0045,Math.abs(rz)-.034),.012);d=smin(d,len(q-.0455,z-.104)-.0045,.004);return d};
 const fist=(x,y,z)=>{let d=smin(pal(x-.002,y,z+.005),wr(x,y,z),.03),F=9;[.037,.0125,-.012,-.035].forEach((yi,i)=>{const r=[.0158,.0165,.016,.0142][i],s=[0,.004,.001,-.006][i];const a=[.024,yi,-.038-s],b=[-.018,yi*.97,-.063-s],c=[-.036,yi*.95,-.03],e=[-.02,yi*.95,-.012];F=smin(F,Math.min(smin(cap(x,y,z,a,b,r),cap(x,y,z,b,c,r*.96),.006),cap(x,y,z,c,e,r*.9)),.0035)});d=smin(d,F,.010);const t=smin(cap(x,y,z,[-.004,.04,.035],[-.036,.055,-.008],.0205,.017),cap(x,y,z,[-.036,.055,-.008],[-.031,.038,-.052],.017,.0148),.008);d=smin(d,t,.007);return d+.0006*Math.sin(x*190+y*60)*Math.sin(z*150+y*90)*sst(.0,.05,z)-Math.exp(-((len(x-.036,y*.0,z+.012))**2)*9e3)*.0012};
 const open=(x,y,z)=>{const X=x,Y=y;let d=smin((()=>{const q=[Math.abs(X)-.026,Math.abs(Y)-.006,Math.abs(z)-.03];return len(Math.max(q[0],0),Math.max(q[1],0),Math.max(q[2],0))+Math.min(Math.max(...q),0)-.017})(),wr(x,y,z),.032),F=9;[-.036,-.012,.012,.034].forEach((xi,i)=>{const r=[.0148,.0155,.0152,.0135][i],l=[.94,1.06,1,.8][i];const a=[xi,0,-.038],b=[xi*1.22,.003,-.038-.045*l],c=[xi*1.36,-.012,-.038-.078*l],e=[xi*1.4,-.032,-.038-.098*l];F=Math.min(F,smin(smin(cap(x,y,z,a,b,r),cap(x,y,z,b,c,r*.95),.006),cap(x,y,z,c,e,r*.9,r*.82),.006))});d=smin(d,F,.012);d=smin(d,smin(cap(x,y,z,[-.03,-.006,.02],[-.066,-.014,-.012],.0195,.016),cap(x,y,z,[-.066,-.014,-.012],[-.078,-.02,-.046],.016,.0138),.007),.014);return d+.0005*Math.sin(x*190+z*60)*Math.sin(z*150)*sst(.0,.05,z)};
 const slv=(x,y,z)=>{const q=len(x,y*1.04),t=clamp((z-.13)/.4),R=.052+.028*t+.0035*Math.sin(z*95+Math.sin(Math.atan2(y,x)*2)*1.6)*(1-t*.3)+.002*Math.sin(z*210+x*60);let d=smax(q-R,Math.abs(z-.36)-.225,.012);const c=smax(Math.abs(q-.058)-.0055,Math.abs(z-.152)-.019,.006);return Math.min(d,c)};
 const lo=[-.105,-.075,-.17],hi=[.08,.085,.18],st=.0034;const shade=(x,y,z,a,b,c)=>[1,1,1];
 const gm=tri('leather',{s:9,ns:1.7,space:'o',flat:1,color:0x8f5a2c,rough:1,envMapIntensity:.45,extra:'float g=fb(P*42.),g2=fb(P*160.);diffuseColor.rgb*=.55+.6*g+.35*(g2-.5);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.22,.14,.075),smoothstep(.55,.8,fb(P*70.))*.28+smoothstep(-.045,-.075,P.z)*.2);float sm=smoothstep(.0028,.0012,abs(P.y-.012*sin(P.z*30.)-.002))*step(-.03,P.z)*step(.0,P.x);diffuseColor.rgb*=1.-.55*sm;rgh=.66+.28*g;'});
 const cm=tri('cloth',{s:11,ns:.9,space:'o',flat:1,color:0x0f6a66,rough:1.1,extra:'diffuseColor.rgb*=.7+.6*fb(P*30.);rgh=.92;'});
 const gf=sculpt(fist,lo,hi,st),go=sculpt(open,lo,hi,st),gs=sculpt(slv,[-.1,-.1,.115],[.1,.1,.6],.0075);
 const rigG=H.g=new THREE.Group();G.cam.add(rigG);G.scene.add(G.cam);
 for(const s of[1,-1]){const h=new THREE.Group(),a=mesh(gf,gm,0,0,0,0),b=mesh(go,gm,0,0,0,0),c=mesh(gs,cm,0,0,0,0);h.add(a,b,c);if(s<0){for(const m of[a,b,c])m.scale.x=-1;const ga=new THREE.Group();const ring=mesh(new THREE.TorusGeometry(.0585,.006,12,40),M.gold,0,0,.196,0),dial=mesh(new THREE.CylinderGeometry(.026,.028,.014,32),M.gold,0,.064,.196,0),fc=mesh(new THREE.CircleGeometry(.022,32).rotateX(-Math.PI/2),new THREE.MeshPhysicalMaterial({map:dialT(),roughness:.15,clearcoat:1}),0,.0716,.196,0);ga.add(ring,dial,fc);h.add(ga);H.dial=fc}rigG.add(h);H[s]={h,a,b}}
 // body seen when looking down, plus an unseen head that only casts a shadow
 const B=H.body=new THREE.Group();G.scene.add(B);const ov=tri('cloth',{s:6,ns:1,space:'o',flat:1,color:0x80552a,extra:'diffuseColor.rgb*=.7+.6*fb(P*14.);rgh=.93;'}),bt=tri('leather',{s:5,ns:.8,space:'o',flat:1,color:0x4a2c18,extra:'diffuseColor.rgb*=.6+.8*fb(P*22.);rgh=.42+.3*fb(P*30.);'});
 const belly=sculpt((x,y,z)=>{let d=smin(ell(x,y-.86,z,.27,.30,.25),ell(x,y-1.12,z-.02,.23,.2,.17),.1);return d+.004*Math.sin(y*46+x*9)},[-.36,.5,-.34],[.36,1.36,.32],.024);
 const boot=sculpt((x,y,z)=>{let d=smin(ell(x,y-.07,z+.07,.075,.085,.15),cap(x,y,z,[0,.08,.03],[0,.27,.035],.066,.078),.05);d=smin(d,len(len(x,z-.035)-.078,y-.27)-.014,.01);d=smax(d,-y,.01);d=smin(d,smax(ell(x,y-.0,z+.055,.085,.05,.165),Math.max(y-.028,-y),.004),.004);return d},[-.13,-.02,-.26],[.13,.32,.16],.0095);
 const leg=sculpt((x,y,z)=>cap(x,y,z,[0,.24,.03],[0,.62,.04],.082,.115)+.005*Math.sin(y*60+x*20),[-.16,.12,-.12],[.16,.78,.2],.016);
 H.belly=mesh(belly,ov);H.belly.position.z=.05;H.belly.scale.set(.92,1,.92);for(const s of[-1,1]){const k=mesh(new THREE.CylinderGeometry(.028,.028,.014,20),M.gold,s*.10,1.215,-.155);k.rotation.x=-1.0;const st=mesh(rbox(.055,.32,.012,.005,0,5),ov,s*.115,1.27,-.06);st.rotation.x=-1.05;H.belly.add(k,st)}const pk=mesh(rbox(.17,.13,.012,.006,.004,6),ov,0,1.04,-.215);pk.rotation.x=.12;H.belly.add(pk);B.add(H.belly);H.legs=[-1,1].map(s=>{const l=new THREE.Group();l.position.set(s*.125,.72,0);const i=new THREE.Group();i.position.y=-.72;i.add(mesh(boot,bt),mesh(leg,ov));l.add(i);B.add(l);return l});
 const hm=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false});const head=sculpt((x,y,z)=>{let d=ell(x,y-1.5,z,.16,.19,.17);d=smin(d,ell(x,y-1.63,z,.20,.11,.21),.03);d=Math.min(d,ell(x,y-1.60,z+.2,.17,.018,.14));for(const s of[-1,1])d=smin(d,cap(x,y,z,[s*.02,1.42,-.17],[s*.16,1.40,-.13],.035,.012),.02);return d},[-.3,1.25,-.4],[.3,1.8,.3],.03);H.head=mesh(head,hm);B.add(H.head);
 H.arms=[-1,1].map(s=>{const o=mesh(new THREE.CapsuleGeometry(.06,.45,4,8),hm,s*.31,1.05,0);B.add(o);return o});}
function dialT(){const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.fillStyle='#efe6cf';x.fillRect(0,0,256,256);x.translate(128,128);x.strokeStyle='#2a2119';for(let i=0;i<=20;i++){const a=-2.4+i*.24;x.lineWidth=i%5?3:7;x.beginPath();x.moveTo(Math.cos(a-1.57)*108,Math.sin(a-1.57)*108);x.lineTo(Math.cos(a-1.57)*(i%5?92:80),Math.sin(a-1.57)*(i%5?92:80));x.stroke()}x.fillStyle='#b3221a';x.rotate(.7);x.fillRect(-4,-88,8,100);x.fillStyle='#2a2119';x.beginPath();x.arc(0,0,14,0,7);x.fill();const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
let sx=0,sz=0,hy=0,eye=EYE,roll=0,fov=78,wx=0,wy=0,ph=0,pfoot=0;
export function view(dt){const c=G.cam,p=P.p,v=P.v,hs=len(v.x,v.z);pad(dt);
 if(!G.freezeLook){P.yaw-=mx;P.pit=clamp(P.pit-my,-1.5,1.5)}wx=damp(wx,clamp(mx/Math.max(dt,.004)*.012,-.09,.09),9,dt);wy=damp(wy,clamp(my/Math.max(dt,.004)*.012,-.07,.07),9,dt);mx=my=0;
 if(P.gr&&hs>1){ph+=dt*(3.6+hs*.82)/Math.pow(P.S,.7);const k=Math.floor(ph/Math.PI);if(k!==pfoot){pfoot=k;snd('step',P.S>1.3?1:.35);if(P.S>1.3){P.sh=Math.max(P.sh,.16);fx.puff(p,5,2)}else if(hs>8.5)fx.puff(p,1,.35)}}
 P.land=damp(P.land,0,7,dt);P.sh=damp(P.sh,0,6,dt);const bb=P.gr?Math.min(1,hs/8):0;const bo=G.opt.bob===false?0:1;
 eye=damp(eye,P.crouch?.95:EYE,14,dt);const y=(eye+Math.abs(Math.sin(ph))*.055*bb*bo-P.land*.28)*P.S;
 const side=(v.x*Math.cos(P.yaw)-v.z*Math.sin(P.yaw));roll=damp(roll,-side*.0032*bo,8,dt);
 let fl=0;if(P.flip>0){P.flip-=dt/(P.pf?.34:.62);if(P.flip<=0){P.flip=0;P.pf=0}const t=1-P.flip;fl=-(t*t*(3-2*t))*Math.PI*2}
 hy=damp(hy,p.y,P.gr?22:60,dt);if(Math.abs(hy-p.y)>.7)hy=p.y;
 const s=P.sh*.05;c.position.set(p.x+Math.cos(P.yaw)*Math.sin(ph)*.028*bb*bo*P.S,hy+y,p.z-Math.sin(P.yaw)*Math.sin(ph)*.028*bb*bo*P.S);
 c.rotation.set(P.pit+fl+(Math.random()-.5)*s-P.land*.05,P.yaw+(Math.random()-.5)*s,roll+(Math.random()-.5)*s,'YXZ');
 fov=damp(fov,(G.opt.fov||80)+clamp((hs-8)*1.3,0,12)+(P.st==='cannon'&&P.ct>0?16:0)+(P.S>1.3?6:0),6,dt);if(Math.abs(c.fov-fov)>.02){c.fov=fov;c.updateProjectionMatrix()}U.uPl.value.copy(p);
 // hands
 P.sw=Math.max(0,P.sw-dt/.36);const pu=P.sw>0?Math.sin((1-P.sw)**.6*Math.PI):0,air=!P.gr,bs=Math.sin(ph)*bb,op=(P.st==='air'&&v.y<2)||P.st==='mantle'||P.st==='cannon'||P.st==='long';H.o=damp(H.o||0,op?1:0,12,dt);H.ai=damp(H.ai||0,air?1:0,9,dt);
 for(const q of[1,-1]){const h=H[q],main=q===(P.arm||1);let x=.27,yy=-.27,z=-.50,rx=.25,ry=.16,rz=.12;const b=bs*q;z+=-b*.085;yy+=Math.max(0,b)*.05-Math.abs(bs)*.01;rx+=b*.28;yy+=Math.sin(G.t*1.7+q)*.0035;
  const ai=H.ai;x+=ai*.075;yy+=ai*(clamp(-v.y*.011,-.07,.12)+.03);rx+=ai*.2;rz-=ai*.3;
  if(P.st==='long'||P.st==='cannon'&&P.ct>0){x=.17;yy=-.13;z=-.5;rx=.12;rz=-.1}if(P.st==='pound'){x=.17;yy=-.27;z=-.34;rx=-.5}
  if(P.st==='mantle'){const t=P.mt;x=.2;yy=lerp(.04,-.34,sst(.1,1,t));z=-.42;rx=.35;rz=0}
  if(P.slide>0&&q===1){x=.18;yy=.0;z=-.46;rx=.8}
  if(main&&pu>0){x=lerp(x,.045,pu);yy=lerp(yy,P.up?.06:-.085,pu);z=lerp(z,-.64,pu);rx=lerp(rx,P.up?.9:.06,pu);rz=lerp(rz,.5,pu)}
  h.h.position.set(q*(x+0)-wx*.35,yy+wy*.35-P.land*.05,z);h.h.rotation.set(rx-wy*.6,q*ry-wx*.8,-q*rz);const o=H.o>.5&&!(main&&pu>.02);h.a.visible=!o;h.b.visible=o;if(o)h.h.rotation.z-=q*(.2)}
 P.slide=(P.slide||0)-dt;H.g.scale.setScalar(.80);if(H.fl){H.fl.visible=!!P.ember}
 const B=H.body;B.visible=true;B.position.set(p.x,hy,p.z);B.rotation.y=P.yaw;B.scale.setScalar(P.S);B.position.x+=Math.sin(P.yaw)*.20*P.S;B.position.z+=Math.cos(P.yaw)*.20*P.S;H.legs.forEach((l,i)=>{const s=i?1:-1;l.rotation.x=P.gr?Math.sin(ph)*s*.75*bb:P.st==='long'?1.1:(i?.55:-.35)});H.arms.forEach((a,i)=>{const s=i?1:-1;a.rotation.x=-Math.sin(ph)*s*.8*bb+(P.gr?0:-1.4)});H.head.rotation.x=0;const hide=P.flip>0||G.mode==='title'||P.st==='cannon'||P.st==='mantle';H.belly.visible=!hide&&P.pit<-.25;H.legs.forEach(l=>l.visible=!hide);H.g.visible=G.mode!=='title'&&!P.dead}
export {H};
