import {THREE,G,SUN,V} from './core.js';
const VS='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
export function makePost(rn){
 const sc=new THREE.Scene(),oc=new THREE.OrthographicCamera(-1,1,1,-1,0,1),q=new THREE.Mesh(new THREE.PlaneGeometry(2,2));q.frustumCulled=false;sc.add(q);
 const M=(fs,u)=>new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:'precision highp float;varying vec2 vUv;'+fs,uniforms:u,depthTest:false,depthWrite:false});
 const o={type:THREE.HalfFloatType,depthBuffer:false};const mk=()=>new THREE.WebGLRenderTarget(4,4,o);
 const main=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:2});main.depthTexture=new THREE.DepthTexture(4,4,THREE.UnsignedIntType);
 const ao=[mk(),mk()],dn=[...Array(6)].map(mk),up=[...Array(5)].map(mk),ray=[mk(),mk()];
 const run=(m,t)=>{q.material=m;rn.setRenderTarget(t);rn.render(sc,oc)};const u=v=>({value:v});
 const mAO=M(`uniform sampler2D D;uniform mat4 iP;uniform vec2 px;uniform float pj;
 vec3 vp(vec2 u){float d=texture2D(D,u).r;vec4 c=iP*vec4(u*2.-1.,d*2.-1.,1.);return c.xyz/c.w;}
 void main(){vec3 p=vp(vUv);if(p.z<-140.){gl_FragColor=vec4(1.,-p.z,0,1);return;}
  vec3 a=vp(vUv+vec2(px.x,0))-p,b=p-vp(vUv-vec2(px.x,0)),c=vp(vUv+vec2(0,px.y))-p,d=p-vp(vUv-vec2(0,px.y));vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
  float s=0.,ig=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));float R=clamp(-p.z*.12,.25,1.6);float rs=R*pj/-p.z;
  for(int i=0;i<14;i++){float f=(float(i)+ig)/14.,an=float(i)*2.39996+ig*6.2831;vec2 o=vec2(cos(an),sin(an))*sqrt(f)*rs;vec3 v=vp(vUv+o*vec2(px.x/px.y,1.))-p;float l=dot(v,v);s+=max(0.,dot(v,n)-.012*-p.z*.12-.01)/(l+.02*R)*smoothstep(R*R*2.2,R*R*.4,l)*R;}
  gl_FragColor=vec4(clamp(1.-s*.13,0.,1.),-p.z,0,1);}`,{D:u(main.depthTexture),iP:u(new THREE.Matrix4()),px:u(new THREE.Vector2()),pj:u(1)});
 const mAB=M(`uniform sampler2D A;uniform vec2 px;void main(){vec2 c=texture2D(A,vUv).rg;float s=0.,w=0.;for(int x=-2;x<=1;x++)for(int y=-2;y<=1;y++){vec2 t=texture2D(A,vUv+(vec2(x,y)+.5)*px).rg;float k=exp(-abs(t.g-c.g)/(c.g*.02+.02));s+=t.r*k;w+=k;}gl_FragColor=vec4(s/max(w,.001),c.g,0,1);}`,{A:u(null),px:u(new THREE.Vector2())});
 const mDn=M(`uniform sampler2D A;uniform vec2 px;uniform float first;void main(){vec3 s=vec3(0);float w=0.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){vec3 c=min(texture2D(A,vUv+vec2(x,y)*px).rgb,vec3(40.));if(c.r!=c.r||c.g!=c.g||c.b!=c.b)c=vec3(0.);float k=(2.-abs(float(x)))*(2.-abs(float(y)));if(first>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(1.1,3.2,l);k/=1.+l*.25;}s+=c*k;w+=k;}gl_FragColor=vec4(s/w,1.);}`,{A:u(null),px:u(new THREE.Vector2()),first:u(0)});
 const mUp=M(`uniform sampler2D A,B;uniform vec2 px;void main(){vec3 s=vec3(0);for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)s+=texture2D(A,vUv+vec2(x,y)*px).rgb*(2.-abs(float(x)))*(2.-abs(float(y)));gl_FragColor=vec4(texture2D(B,vUv).rgb+s/16.*.85,1.);}`,{A:u(null),B:u(null),px:u(new THREE.Vector2())});
 const mR0=M(`uniform sampler2D A,D;void main(){float d=texture2D(D,vUv).r;vec3 c=texture2D(A,vUv).rgb;gl_FragColor=vec4(d>=.99999?min(c,vec3(6.)):vec3(0.),1.);}`,{A:u(main.texture),D:u(main.depthTexture)});
 const mR1=M(`uniform sampler2D A;uniform vec2 sp;void main(){vec2 d=(sp-vUv)*.9/36.;float j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));vec2 u=vUv+d*j;vec3 s=vec3(0);float w=1.;for(int i=0;i<36;i++){vec2 q=clamp(u,0.,1.);s+=texture2D(A,q).rgb*w*smoothstep(.7,.0,length((q-sp)*vec2(1.6,1.)));w*=.965;u+=d;}gl_FragColor=vec4(s/36.,1.);}`,{A:u(ray[0].texture),sp:u(new THREE.Vector2())});
 const F=M(`uniform sampler2D A,B,O,Y,D;uniform vec2 px;uniform float rk,uT,hurt,gold,ex,fade,speed;
 vec3 agx(vec3 c){const mat3 a=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104);
  const mat3 b=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116);
  c=mat3(.6274,.0691,.0164,.3293,.9195,.0880,.0433,.0113,.8956)*c;c=mat3(1.6605,-.1246,-.0182,-.5876,1.1329,-.1006,-.0728,-.0083,1.1187)*c;c=a*c;c=clamp((log2(max(c,1e-10))+12.47393)/16.5,0.,1.);vec3 x2=c*c,x4=x2*x2;c=15.5*x4*x2-40.14*x4*c+31.96*x4-6.868*x2*c+.4298*x2+.1191*c-.00232;
  float l=dot(c,vec3(.2126,.7152,.0722));c=pow(max(c,0.),vec3(1.22,1.24,1.27));l=dot(c,vec3(.2126,.7152,.0722));c=l+(c-l)*1.36;c=b*c;return clamp(c,0.,1.);}
 void main(){vec3 c=texture2D(A,vUv).rgb;if(c.r!=c.r||c.g!=c.g||c.b!=c.b)c=vec3(.3);
  vec3 n=(texture2D(A,vUv+vec2(px.x,0)).rgb+texture2D(A,vUv-vec2(px.x,0)).rgb+texture2D(A,vUv+vec2(0,px.y)).rgb+texture2D(A,vUv-vec2(0,px.y)).rgb)*.25;vec3 e=c-n;c+=clamp(e/(1.+abs(e)*4.),-.25,.25)*.42*min(vec3(1.),c+.1);c=max(c,0.);
  float d=texture2D(D,vUv).r;float o=d<.99999?texture2D(O,vUv).r:1.;float lm=dot(c,vec3(.3,.6,.1));o=mix(o,1.,smoothstep(.6,3.,lm)*.7);c*=mix(vec3(1.),mix(vec3(.10,.09,.12),vec3(1.),o),.92);
  c+=texture2D(B,vUv).rgb*.085;c+=texture2D(Y,vUv).rgb*vec3(1.,.82,.58)*rk;
  c*=ex;c=agx(c);vec2 v=vUv-.5;c*=1.-dot(v,v)*.26;
  c=min(c*1.10,1.);c=mix(c,c*c*(3.-2.*c),.34);float l=dot(c,vec3(.3,.6,.1));c+=mix(vec3(-.006,.0,.014),vec3(.012,.004,-.012),smoothstep(.1,.8,l));
  c=mix(c,vec3(.55,.02,.01),hurt*smoothstep(.2,.75,length(v)));c=mix(c,c*vec3(1.12,1.0,.72)+vec3(.12,.07,.0)*smoothstep(.25,.8,length(v)),gold);
  c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.5)-.5)/255.;c=mix(c,vec3(1.,.93,.8),clamp(fade,0.,1.));c=mix(c,vec3(0.),clamp(-fade,0.,1.));gl_FragColor=vec4(c,1.);}`,
  {A:u(main.texture),B:u(up[0].texture),O:u(ao[1].texture),Y:u(ray[1].texture),D:u(main.depthTexture),px:u(new THREE.Vector2()),rk:u(.5),uT:u(0),hurt:u(0),gold:u(0),ex:u(1.42),fade:u(0),speed:u(0)});
 let w=0,h=0;const P={main,F:F.uniforms,rays:.30,size(W,H){w=W;h=H;main.setSize(w,h);ao.forEach(a=>a.setSize(w>>1,h>>1));let a=w>>1,b=h>>1;dn.forEach((t,i)=>{t.setSize(Math.max(2,a),Math.max(2,b));if(i<5)up[i].setSize(Math.max(2,a),Math.max(2,b));a>>=1;b>>=1});ray.forEach(t=>t.setSize(w>>2,h>>2));F.uniforms.px.value.set(1/w,1/h)},
 render(){const cam=G.cam;rn.setRenderTarget(main);rn.render(G.scene,cam);
  if(!P.lite){mAO.uniforms.iP.value.copy(cam.projectionMatrixInverse);mAO.uniforms.px.value.set(1/w,1/h);mAO.uniforms.pj.value=cam.projectionMatrix.elements[5]*.5;run(mAO,ao[0]);mAB.uniforms.A.value=ao[0].texture;mAB.uniforms.px.value.set(2/w,2/h);run(mAB,ao[1])}
  let s=main;dn.forEach((t,i)=>{mDn.uniforms.A.value=s.texture;mDn.uniforms.px.value.set(1/s.width,1/s.height);mDn.uniforms.first.value=i?0:1;run(mDn,t);s=t});
  for(let i=4;i>=0;i--){mUp.uniforms.A.value=s.texture;mUp.uniforms.B.value=dn[i].texture;mUp.uniforms.px.value.set(1/s.width,1/s.height);run(mUp,up[i]);s=up[i]}
  const sp=new V().copy(SUN).multiplyScalar(100).add(cam.position).project(cam),fd=cam.getWorldDirection(new V()).dot(SUN);const k=Math.max(0,Math.min(1,(fd-.15)/.4));F.uniforms.rk.value=k*P.rays;if(k>0){run(mR0,ray[0]);mR1.uniforms.sp.value.set(sp.x*.5+.5,sp.y*.5+.5);run(mR1,ray[1])}
  run(F,null)}};return P}
