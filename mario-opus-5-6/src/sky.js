import {THREE,G,SUN,V} from './core.js';
const f=x=>x.toFixed(4),S=`vec3(${f(SUN.x)},${f(SUN.y)},${f(SUN.z)})`;
const BAKE=`precision highp float;varying vec2 vUv;uniform float uMode,uSeed;
#define PI 3.14159265
const vec3 SD=${S};
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
mat3 M=mat3(0.,.8,.6,-.8,.36,-.48,-.6,-.48,.64);
float fbm(vec3 p,int o){float s=0.,a=.5;for(int i=0;i<7;i++){if(i>=o)break;s+=a*vn(p);p=M*p*2.02;a*=.5;}return s;}
float bil(vec3 p,int o){float s=0.,a=.5;for(int i=0;i<6;i++){if(i>=o)break;s+=a*(1.-abs(vn(p)*2.-1.));p=M*p*2.07;a*=.52;}return s;}
vec2 rsi(vec3 r0,vec3 rd,float sr){float b=dot(rd,r0),c=dot(r0,r0)-sr*sr,d=b*b-c;if(d<0.)return vec2(1e5,-1e5);d=sqrt(d);return vec2(-b-d,-b+d);}
vec3 atm(vec3 r){vec3 r0=vec3(0,6372e3,0);float I=26.;float rA=6471e3,rP=6371e3;vec3 kR=vec3(5.5e-6,13.0e-6,22.4e-6);float kM=16e-6,sR=8e3,sM=1.2e3,g=.76;vec2 p=rsi(r0,r,rA);vec2 q=rsi(r0,r,rP);if(q.x>0.)p.y=min(p.y,q.x);p.x=max(p.x,0.);float st=(p.y-p.x)/24.,t=0.,oR=0.,oM=0.;vec3 tR=vec3(0),tM=vec3(0);float mu=dot(r,SD),pR=3./(16.*PI)*(1.+mu*mu),pM=3./(8.*PI)*((1.-g*g)*(mu*mu+1.))/(pow(1.+g*g-2.*mu*g,1.5)*(2.+g*g));
 for(int i=0;i<24;i++){vec3 x=r0+r*(t+st*.5);float h=length(x)-rP;float a=exp(-h/sR)*st,b=exp(-h/sM)*st;oR+=a;oM+=b;float js=rsi(x,SD,rA).y/8.,jt=0.,jR=0.,jM=0.;for(int j=0;j<8;j++){vec3 y=x+SD*(jt+js*.5);float k=length(y)-rP;jR+=exp(-k/sR)*js;jM+=exp(-k/sM)*js;jt+=js;}vec3 at=exp(-(kM*(oM+jM)+kR*(oR+jR)));tR+=a*at;tM+=b*at;t+=st;}
 return I*(pR*kR*tR+pM*kM*tM);}
float dens(vec3 p,int o){
 float r=length(p.xz);float big=fbm(vec3(p.xz*.00042,uSeed+3.),3);
 float top=mix(-95.,-30.,smoothstep(500.,1500.,r))+ (big-.42)*260.+ smoothstep(900.,2600.,r)*smoothstep(.50,.72,big)*760.;
 float d=(top-p.y)/230.;if(d<-.9)return 0.;
 vec3 q=p*.0042;float n=bil(q*vec3(1.,1.15,1.),o)-.52;
 return clamp((min(d,1.)+n*1.35)*2.2,0.,1.);}
float puff(vec3 p,int o){vec3 q=p*vec3(1.,1.75,1.);float d=.62-length(q-vec3(0,-.12,0));d=max(d,.42-length(q-vec3(.42,-.16,.1)));d=max(d,.40-length(q-vec3(-.45,-.2,0.)));d=max(d,.34-length(q-vec3(-.12,.28,0.)));
 float n=bil(p*2.6+uSeed*7.,o)-.55;return clamp((d*2.1+n*1.15-.05)*3.,0.,1.);}
float hg(float c,float g){return (1.-g*g)/(4.*PI*pow(1.+g*g-2.*g*c,1.5));}
void main(){
 vec3 sunC=vec3(1.,.70,.42)*11.;
 if(uMode>.5){vec2 q=vUv*2.-1.;vec3 ro=vec3(q.x*1.12,q.y*.72,1.3),rd=vec3(0,0,-1);float T=1.;vec3 L=vec3(0);vec3 sd=normalize(vec3(.75,.55,.15));
  for(int i=0;i<56;i++){vec3 p=ro+rd*(float(i)+.5)*(2.6/56.);float d=puff(p,6);if(d<.01)continue;float s=0.;for(int j=1;j<6;j++)s+=puff(p+sd*float(j)*.07,3)*.07;float lt=exp(-s*9.)*.8+exp(-s*2.2)*.28;vec3 c=sunC*lt*.115*(.55+.45*d)+vec3(.42,.52,.72)*(.42+.35*(p.y+.5));float a=1.-exp(-d*.55);L+=T*a*c;T*=1.-a;if(T<.01)break;}
  float al=1.-T;gl_FragColor=vec4(L/max(al,.001),smoothstep(.0,1.,al));return;}
 float ph=(vUv.x-.5)*2.*PI,th=(vUv.y-.5)*PI;vec3 rd=vec3(cos(th)*cos(ph),sin(th),cos(th)*sin(ph));
 vec3 sr=normalize(vec3(rd.x,max(rd.y,.004),rd.z));vec3 col=atm(sr);
 col=mix(col,col*vec3(.92,.98,1.08),smoothstep(.1,.6,rd.y));
 // cirrus
 if(rd.y>.02){vec2 c=rd.xz/(rd.y+.12);float w=fbm(vec3(c*1.4,1.),4);float ci=fbm(vec3(c.x*1.1+w*1.6,c.y*3.6+w,4.),6);ci=smoothstep(.47,.85,ci)*smoothstep(.02,.22,rd.y);float s=max(dot(rd,SD),0.);col=mix(col,vec3(1.25,1.0,.82)*(.75+1.3*pow(s,6.)),ci*.55);}
 vec3 hz=atm(normalize(vec3(rd.x,.03,rd.z)));
 float mu=dot(rd,SD),pf=mix(hg(mu,.72),hg(mu,-.18),.55)*1.15+.045;
 float t=60.+20.*h31(vec3(gl_FragCoord.xy,1.)),T=1.;vec3 L=vec3(0);float dt;float wd=0.,wt=0.;
 for(int i=0;i<190;i++){dt=max(9.,t*.021);vec3 p=rd*t+vec3(0,18.,0);if((rd.y>0.&&p.y>980.)||t>26000.)break;if(p.y<-560.){break;}
  float d=dens(p,t<2500.?6:5);if(d>.004){float s=0.,ss=16.;vec3 y=p;for(int j=0;j<6;j++){y+=SD*ss;s+=dens(y,3)*ss;ss*=1.55;}
   float lt=exp(-s*.030)+.32*exp(-s*.0075);float pw=1.-.55*exp(-d*4.);vec3 c=sunC*lt*pf*pw+mix(vec3(.30,.36,.52),vec3(.52,.62,.82),clamp((p.y+330.)/420.,0.,1.))*.62;
   float a=1.-exp(-d*.034*dt);float fg=1.-exp(-t*.00017);c=mix(c,hz*1.02,fg);L+=T*a*c;wd+=T*a*t;T*=1.-a;if(T<.012)break;}
  t+=d>.004?dt*.8:dt;}
 if(rd.y<0.)col=mix(col,hz,smoothstep(0.,-.02,rd.y));
 col=col*T+L;gl_FragColor=vec4(min(col,vec3(14.)),1.);}`;
export async function makeSky(rn,prog){
 const sc=new THREE.Scene(),c=new THREE.OrthographicCamera(-1,1,1,-1,0,1),m=new THREE.ShaderMaterial({vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:BAKE,uniforms:{uMode:{value:0},uSeed:{value:2.3}},depthTest:false,depthWrite:false});sc.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),m));
 const W=4096,H=2048,rt=new THREE.WebGLRenderTarget(W,H,{type:THREE.HalfFloatType,depthBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,wrapS:THREE.RepeatWrapping});
 rt.scissorTest=true;const nx=8,ny=8;for(let j=0;j<ny;j++){for(let i=0;i<nx;i++){rt.scissor.set(i*W/nx,j*H/ny,W/nx,H/ny);rn.setRenderTarget(rt);rn.render(sc,c);rn.getContext().flush()}prog&&prog((j+1)/ny);await new Promise(r=>setTimeout(r,0))}
 rt.scissorTest=false;rt.texture.mapping=THREE.EquirectangularReflectionMapping;
 const puffs=[];m.uniforms.uMode.value=1;for(let i=0;i<4;i++){m.uniforms.uSeed.value=i*3.7+1;const p=new THREE.WebGLRenderTarget(512,320,{type:THREE.HalfFloatType,depthBuffer:false,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});rn.setRenderTarget(p);rn.render(sc,c);puffs.push(p.texture)}
 rn.setRenderTarget(null);const pm=new THREE.PMREMGenerator(rn);const env=pm.fromEquirectangular(rt.texture).texture;G.scene.environment=env;G.scene.environmentIntensity=.62;
 const sm=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{t:{value:rt.texture},uDay:{value:1}},vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
  fragmentShader:`varying vec3 d;uniform sampler2D t;uniform float uDay;void main(){vec3 r=normalize(d);vec2 u=vec2(atan(r.z,r.x)/6.2831853+.5,asin(clamp(r.y,-1.,1.))/3.14159265+.5);vec3 c=textureLod(t,u,0.).rgb;float m=dot(r,${S});c+=vec3(1.,.72,.42)*(smoothstep(.99982,.99994,m)*90.+pow(max(m,0.),900.)*3.+pow(max(m,0.),60.)*.35);gl_FragColor=vec4(c*uDay,1.);}`});
 const sk=new THREE.Mesh(new THREE.SphereGeometry(100,48,24),sm);sk.frustumCulled=false;sk.renderOrder=-10;G.scene.add(sk);G.sky=sm;
 const sun=new THREE.DirectionalLight(new THREE.Color(1,.75,.48),5.4);sun.castShadow=true;sun.shadow.mapSize.set(3072,3072);const s=sun.shadow.camera;s.left=s.bottom=-46;s.right=s.top=46;s.near=1;s.far=260;sun.shadow.bias=-.0004;sun.shadow.normalBias=.05;sun.shadow.radius=2.2;G.scene.add(sun,sun.target);G.sun=sun;
 const P=new V(),q=new V(),up=new V(0,1,0),rt1=new V().crossVectors(up,SUN).normalize(),up1=new V().crossVectors(SUN,rt1),tx=92/3072;
 G.tick.push(()=>{G.cam.getWorldDirection(q);q.y=0;q.normalize();P.copy(G.cam.position).addScaledVector(q,27);const a=Math.round(P.dot(rt1)/tx)*tx,b=Math.round(P.dot(up1)/tx)*tx,c=P.dot(SUN);sun.target.position.set(0,0,0).addScaledVector(rt1,a).addScaledVector(up1,b).addScaledVector(SUN,c);sun.position.copy(sun.target.position).addScaledVector(SUN,130)});
 return puffs}
