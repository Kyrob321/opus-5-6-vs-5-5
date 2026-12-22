import * as THREE from 'three';
export {THREE};
export const V=THREE.Vector3;
export const SUN=new V(.78,.40,-.56).normalize();
export const SUNCOL=new THREE.Color(1.0,.74,.46);
export const U={uTime:{value:0},uPl:{value:new V()},uWind:{value:1},uHit:{value:0}};
export const G={scene:new THREE.Scene(),cam:new THREE.PerspectiveCamera(78,1,.05,5000),tick:[],t:0,opt:{}};
export const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,sst=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)},damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt));
let sd=1;export const seed=s=>{sd=s>>>0||1},R=()=>{sd=(sd+0x6D2B79F5)>>>0;let t=sd;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296},rr=(a,b)=>a+(b-a)*R();
const h3=(x,y,z)=>{let h=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(z,2147483647-1274126177);h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
export function n3(x,y,z){const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z);x-=X;y-=Y;z-=Z;const u=x*x*(3-2*x),v=y*y*(3-2*y),w=z*z*(3-2*z);
 return lerp(lerp(lerp(h3(X,Y,Z),h3(X+1,Y,Z),u),lerp(h3(X,Y+1,Z),h3(X+1,Y+1,Z),u),v),lerp(lerp(h3(X,Y,Z+1),h3(X+1,Y,Z+1),u),lerp(h3(X,Y+1,Z+1),h3(X+1,Y+1,Z+1),u),v),w)}
export const fbm=(x,y,z,o=4)=>{let s=0,a=.5,t=0;for(let i=0;i<o;i++){s+=a*n3(x,y,z);t+=a;x=x*2.03+7;y=y*2.03+3;z=z*2.03+5;a*=.5}return s/t};
// ---------- textures
export const mgr=new THREE.LoadingManager();G.pend=0;mgr.onStart=()=>{G.pend=1};mgr.onLoad=()=>{G.pend=0};const TL=new THREE.TextureLoader(mgr);
export function tex(n,srgb){const t=TL.load('assets/tex/'+n+'.jpg');t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t}
const TC={};export const T=n=>TC[n]??=tex(n,n.endsWith('_d'));
export const ptex=(n,srgb)=>{const t=TL.load('assets/plants/'+n);t.flipY=false;t.anisotropy=8;t.wrapS=t.wrapT=THREE.RepeatWrapping;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t};
// ---------- aerial perspective replaces three's fog everywhere
const f=x=>x.toFixed(4),C=THREE.ShaderChunk;
export const AIR=`vec3 airCol(vec3 d){float s=max(dot(d,vec3(${f(SUN.x)},${f(SUN.y)},${f(SUN.z)})),0.);return mix(vec3(.46,.62,.86),vec3(1.10,.84,.58),.22+.35*pow(s,2.))+vec3(1.5,.85,.40)*pow(s,9.)*.5;}
vec3 air(vec3 c,vec3 v,float cy){float d=length(v);vec3 r=v/max(d,1e-4);float y1=cy+v.y;float h=exp(-max(min(cy,y1)+14.,0.)*.018)*.55+.45;float a=1.-exp(-d*.00088*h-d*d*9e-7);return mix(c,airCol(r),clamp(a,0.,.965));}`;
C.fog_pars_vertex='#ifdef USE_FOG\nvarying vec3 vFogV;\n#endif';
C.fog_vertex='#ifdef USE_FOG\nvFogV=transpose(mat3(viewMatrix))*mvPosition.xyz;\n#endif';
C.fog_pars_fragment='#ifdef USE_FOG\nvarying vec3 vFogV;\n'+AIR+'\n#endif';
C.fog_fragment='#ifdef USE_FOG\ngl_FragColor.rgb=air(gl_FragColor.rgb,vFogV,cameraPosition.y);\n#endif';
G.scene.fog=new THREE.Fog(0xffffff,1,2);
// ---------- materials
export const NOISE=`float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return vn(p)*.5+vn(p*2.1+3.)*.3+vn(p*4.3+7.)*.2;}`;
let tid=0;
// triplanar PBR. space 'o' object or 'w' world. extra = glsl run after albedo (has: diffuseColor, P, N, rgh, mtl)
export function tri(name,o={}){const{s=.5,ns=1,space='w',phys,extra='',tint,rough=1,keepRough,flat,nor,...mp}=o;
 const m=new(phys?THREE.MeshPhysicalMaterial:THREE.MeshStandardMaterial)({roughness:.9,metalness:0,...mp});const id='tri'+tid++;
 m.onBeforeCompile=q=>{q.uniforms.tD={value:T(name+'_d')};q.uniforms.tN={value:T((nor||name)+'_n')};q.uniforms.tR={value:T(name+'_r')};q.uniforms.uTime=U.uTime;m.userData.sh=q;for(const k in m.userData.u||{})q.uniforms[k]=m.userData.u[k];
  q.vertexShader=q.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vTP,vTN,vWP;').replace('#include <fog_vertex>',`#include <fog_vertex>
  {vec4 wp=vec4(transformed,1.);vec3 wn=objectNormal;
  #ifdef USE_INSTANCING
  wp=instanceMatrix*wp;wn=mat3(instanceMatrix)*wn;
  #endif
  vWP=(modelMatrix*wp).xyz;${space==='w'?'vTP=vWP;vTN=normalize(mat3(modelMatrix)*wn);':'vTP=position;vTN=normal;'}}`);
  q.fragmentShader=q.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vTP,vTN,vWP;uniform sampler2D tD,tN,tR;uniform float uTime;uniform mat3 normalMatrix;'+(m.userData.decl||'')+NOISE+'\nvec3 tbw;float rgh=1.,mtl=0.;')
  .replace('#include <map_fragment>',`{tbw=pow(abs(normalize(vTN)),vec3(5.));tbw/=tbw.x+tbw.y+tbw.z;vec3 q=vTP*${f(s)};vec3 P=vTP,N=normalize(vTN);
   ${flat?'':`vec3 al=texture2D(tD,q.zy).rgb*tbw.x+texture2D(tD,q.xz).rgb*tbw.y+texture2D(tD,q.xy).rgb*tbw.z;diffuseColor.rgb*=al;`}
   float rx=${keepRough?'1.':(['leather','cloth','gold','rust','marble','rock'].includes(name)?`(texture2D(tR,q.zy).r*tbw.x+texture2D(tR,q.xz).r*tbw.y+texture2D(tR,q.xy).r*tbw.z)`:`(texture2D(tR,q.zy).g*tbw.x+texture2D(tR,q.xz).g*tbw.y+texture2D(tR,q.xy).g*tbw.z)`)};rgh=rx*${f(rough)};mtl=metalness;
   ${extra}}`).replace('#include <roughnessmap_fragment>',keepRough?'float roughnessFactor=roughness*rgh;':'float roughnessFactor=clamp(rgh,.04,1.);').replace('#include <metalnessmap_fragment>','float metalnessFactor=mtl;')
  .replace('#include <normal_fragment_maps>',`{vec3 q=vTP*${f(s)};vec3 a=texture2D(tN,q.zy).xyz*2.-1.,b=texture2D(tN,q.xz).xyz*2.-1.,c=texture2D(tN,q.xy).xyz*2.-1.;
   vec3 n=normalize(vTN)*(gl_FrontFacing?1.:-1.)+(tbw.x*vec3(0,a.y,a.x)+tbw.y*vec3(b.x,0,b.y)+tbw.z*vec3(c.x,c.y,0))*${f(ns)};normal=normalize(${space==='w'?'mat3(viewMatrix)':'normalMatrix'}*n);}`)};
 m.customProgramCacheKey=()=>id;return m}
export const mesh=(g,m,x=0,y=0,z=0,sh=1)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=!!sh;o.receiveShadow=true;return o};
// ---------- SDF sculpting (surface nets)
export const len=Math.hypot,smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25},smax=(a,b,k)=>-smin(-a,-b,k);
export const ell=(x,y,z,a,b,c)=>{const k0=len(x/a,y/b,z/c),k1=len(x/(a*a),y/(b*b),z/(c*c));return k1<1e-9?-Math.min(a,b,c):k0*(k0-1)/k1};
export const cap=(x,y,z,a,b,r1,r2=r1)=>{const bx=b[0]-a[0],by=b[1]-a[1],bz=b[2]-a[2],px=x-a[0],py=y-a[1],pz=z-a[2],h=clamp((px*bx+py*by+pz*bz)/(bx*bx+by*by+bz*bz));return len(px-bx*h,py-by*h,pz-bz*h)-lerp(r1,r2,h)};
export function sculpt(fn,lo,hi,step,col){const n=[0,1,2].map(i=>Math.ceil((hi[i]-lo[i])/step)+1),[nx,ny,nz]=n,F=new Float32Array(nx*ny*nz),id=(i,j,k)=>i+nx*(j+ny*k);
 for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)F[id(i,j,k)]=fn(lo[0]+i*step,lo[1]+j*step,lo[2]+k*step);
 const vi=new Int32Array(nx*ny*nz).fill(-1),P=[],ix=[];
 for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){let m=0,x=0,y=0,z=0,c=0;const v=[];for(let q=0;q<8;q++){const f=F[id(i+(q&1),j+(q>>1&1),k+(q>>2))];v.push(f);if(f<0)m|=1<<q}if(!m||m===255)continue;
  for(let a=0;a<8;a++)for(let b=0;b<3;b++){const e=a|1<<b;if(e===a||(m>>a&1)===(m>>e&1))continue;const t=v[a]/(v[a]-v[e]);x+=(a&1)+(b===0?t:0);y+=(a>>1&1)+(b===1?t:0);z+=(a>>2)+(b===2?t:0);c++}
  vi[id(i,j,k)]=P.length/3;P.push(lo[0]+(i+x/c)*step,lo[1]+(j+y/c)*step,lo[2]+(k+z/c)*step)}
 for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const a=F[id(i,j,k)]<0;const Q=(p,q,r,s,fl)=>{if(p<0||q<0||r<0||s<0)return;fl?ix.push(p,q,r,p,r,s):ix.push(p,r,q,p,s,r)};
  if(a!==F[id(i+1,j,k)]<0)Q(vi[id(i,j-1,k-1)],vi[id(i,j,k-1)],vi[id(i,j,k)],vi[id(i,j-1,k)],a);
  if(a!==F[id(i,j+1,k)]<0)Q(vi[id(i-1,j,k-1)],vi[id(i-1,j,k)],vi[id(i,j,k)],vi[id(i,j,k-1)],a);
  if(a!==F[id(i,j,k+1)]<0)Q(vi[id(i-1,j-1,k)],vi[id(i,j-1,k)],vi[id(i,j,k)],vi[id(i-1,j,k)],a)}
 const N=[],K=[],e=step*.35;for(let p=0;p<P.length;p+=3){let x=P[p],y=P[p+1],z=P[p+2],a,b,c;for(let q=0;q<2;q++){const f=fn(x,y,z);a=fn(x+e,y,z)-fn(x-e,y,z);b=fn(x,y+e,z)-fn(x,y-e,z);c=fn(x,y,z+e)-fn(x,y,z-e);const l=len(a,b,c)||1;a/=l;b/=l;c/=l;if(!q){const s=clamp(f,-step*.5,step*.5);x-=a*s;y-=b*s;z-=c*s}}P[p]=x;P[p+1]=y;P[p+2]=z;N.push(a,b,c);if(col)K.push(...col(x,y,z,a,b,c))}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));if(col)g.setAttribute('color',new THREE.Float32BufferAttribute(K,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(P.length/3*2),2));g.setIndex(ix);return g}
