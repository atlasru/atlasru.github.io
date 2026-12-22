// Alpine miniature. All distances are in model space, with the lake at y = 0.
(() => {
'use strict';
const canvas = document.getElementById('relief');
const figure = canvas.closest('figure');
const reset = figure.querySelector('.reset');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let gl;
function fallback() {
  figure.classList.add('still');
  figure.classList.remove('ready');
  canvas.removeAttribute('tabindex');
  canvas.setAttribute('role','img');
  canvas.setAttribute('aria-label','A floating mountain with an alpine lake and a waterfall.');
  canvas.removeAttribute('aria-describedby');
  canvas.removeAttribute('aria-keyshortcuts');
}
try { gl = canvas.getContext('webgl2', {alpha:false, antialias:false, powerPreference:'low-power'}); } catch {}
if (!gl) return fallback();

const {max,min,sin,cos,abs,sqrt,hypot,floor,exp} = Math;
const clamp = (x,lo=0,hi=1) => max(lo,min(hi,x));
function smooth(a,b,x) { const t=clamp((x-a)/(b-a)); return t*t*(3-2*t); }
let seed=2375;
function rand(){ seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296; }
const table=Float32Array.from({length:65536},()=>rand()*2-1);
function noise(x,z){
  const u=floor(x),v=floor(z),a=(v&255)*256,b=((v+1)&255)*256,i=u&255,j=(u+1)&255;
  x-=u;z-=v;x*=x*(3-2*x);z*=z*(3-2*z);
  return (table[a+i]*(1-x)+table[a+j]*x)*(1-z)+(table[b+i]*(1-x)+table[b+j]*x)*z;
}
const mouth=.265, edge=.865;
// Intersect folded ridges with a glacial basin. Keep small ledges on a shared bedding plane.
function terrain(x,z){
  const X=x+.063*noise(x*3+9,z*3)+.014*noise(x*10,z*10);
  const Z=z+.055*noise(x*4,z*4)+.011*noise(x*12+4,z*12);
  function ridge(a,b,u,v,h,shear){
    const dx=X-a,dz=Z-b+shear*dx;
    return h*(1-sqrt(dx*dx/(u*u)+dz*dz/(v*v)));
  }
  const crag=max(
    ridge(-.53,-.34,.66,.581,.91,.34),ridge(-.33,-.486,.54,.50,.787,-.29),
    ridge(-.76,-.132,.491,.514,.681,.57),ridge(-.25,-.28,.28,.56,.593,.65),
    ridge(.077,-.43,.57,.53,.555,.24),ridge(.335,-.498,.454,.43,.48,-.65),
    ridge(.55,-.436,.47,.42,.427,.29),ridge(.775,-.207,.53,.667,.345,-.72),
    ridge(.95,.155,.33,.46,.245,.35),ridge(-.85,.29,.45,.6,.277,.57),
    ridge(-.61,.564,.394,.364,.152,.39),ridge(.79,.48,.41,.42,.178,.69));
  let f=0,amp=.169,xx=5.1*X+Z,zz=3.63*Z-.77*X;
  for(let k=0;k<6;k++){
    const r=abs(noise(xx,zz));
    f+=amp*(.365-r);
    const n=xx*1.76+zz*1.28; zz=zz*1.76-xx*1.28;xx=n;amp*=.541;
  }
  const coast= (X-.045)**2/.691**2+(Z-.25)**2/.422**2;
  const shore=.066+.035*noise(4*x,4*z+8)+.026*noise(7*x,7*z);
  let y=max(shore+f*.42,crag+f*(.65+.82*max(0,crag)));
  const bed=y-.34*x+.29*z+.022*noise(x*10,z*10);
  y+=smooth(.07,.38,y)*(.026*noise(6*x,bed*13)+.012*noise(10*z,bed*31));
  y-=.17*smooth(1.38,.52,coast);
  const outlet=abs(x-mouth+.049*sin(9*(z-edge)));
  const channel=.15+.12*smooth(.84,.40,z)+.013*noise(20*x,17*z);
  y+=smooth(.64,.83,z)*(.037+.041*noise(x*9,z*3));
  return y-(y+.046)*smooth(channel+.052,channel-.025,outlet)*smooth(.33,.56,z);
}
function profile(u,v){
  const w=smooth(.52,1,max(abs(u),abs(v)));
  const keep=1-(1-smooth(.20,.45,abs(u*1.22-mouth)))*smooth(.66,1,v);
  const warp=.119*noise(3*u,3*v)+.042*noise(9*u,9*v)+.017*noise(24*u,24*v)+.007*noise(70*u,70*v);
  return [1.22*u*(1+w*keep*(warp-.295*v*v)), edge*v*(1+w*keep*(warp-.228*u*u))];
}
const stride=8;
const yieldPage=()=>window.scheduler?.yield ? window.scheduler.yield() : new Promise(resolve=>setTimeout(resolve,0));
async function mountain(){
  let start=performance.now();
  const n=224, row=n+1, verts=[],idx=[],rim=[],trees=[],shadows=[];
  for(let j=0;j<=n;j++){
    if(j%8===0&&performance.now()-start>9){await yieldPage();start=performance.now();}
    for(let i=0;i<=n;i++){
      const u=i*2/n-1,v=j*2/n-1;
      const [x,z]=profile(u,v);
      const y=terrain(x,z);
      verts.push(x,y,z,0,1,0,1,0);
      if(i*j){
        const m=j*row+i;
        idx.push(m-row-1,m-1,m,m,m-row,m-row-1);
      }
    }
  }
  // Horizon tests bake sun visibility and sky occlusion into the mesh once.
  for(let j=1;j<n;j++)for(let i=1;i<n;i++){
    if(i===1&&j%8===0&&performance.now()-start>9){await yieldPage();start=performance.now();}
    const m=(j*row+i)*stride;
    const x=verts[m],y=verts[m+1],z=verts[m+2];
    let shadow=0,ao=0;
    for(let d=2;i+d<n&&j-d>0;d+=max(1,d>>3)){
      const a=m+stride*(d-floor(.245*d)*row);
      shadow=max(shadow,(verts[a+1]-y-.015)/(d*.011));
    }
    for(const dir of [1,-1,row,-row]){
      let h=0;
      for(let d=2;d<=32;d*=2){
        if(dir===1&&i+d>n||dir===-1&&i<d||dir===row&&j+d>n||dir===-row&&j<d) break;
        h=max(h,(verts[m+stride*d*dir+1]-y)/(d*.011));
      }
      ao+=min(1.6,h);
    }
    const nx=(verts[m-stride+1]-verts[m+stride+1])/.0218;
    const nz=(verts[m-stride*row+1]-verts[m+stride*row+1])/.0155;
    const norm=1/sqrt(1+nx*nx+nz*nz);
    const light=clamp(1-.081*ao-.30*smooth(.68,1.12,shadow),.31,1);
    verts[m+3]=nx*norm;verts[m+4]=norm;verts[m+5]=nz*norm;verts[m+6]=light;
    // Tall spruce in sheltered gullies, low scrub at the tree line.
    if(y>.009&&y<.342&&norm>.545&&abs(x)<1.17){
      const cover=clamp(.56+noise(x*5,z*5)*.61+noise(x*19,z*17)*.43);
      const forest=cover*smooth(.328,.126,y)*smooth(.006,.04,y)*smooth(.557,.80,norm);
      if(rand()<forest*.75){
        const h=(.018+rand()**1.3*.055)*(.48+.62*forest);
        shadows.push(i,j);
        trees.push(x+(rand()-.5)*.008,y-h*.13,z+(rand()-.5)*.009,h,light*(.74+.44*rand()),rand(),rand(),0);
      }else if(rand()<.28*cover*smooth(.263,.085,y)){
        shadows.push(i,j);
        trees.push(x,y-.003,z,.013+rand()*.019,light,rand(),rand(),1);
      }
    }
  }
  for(let a=0;a<trees.length;a+=8){
    const h=trees[a+3];
    for(let d=0;d<6;d++){
      const i=shadows[a/4]-Math.round(h*d*.13*n/2.44);
      const j=shadows[a/4+1]-Math.round(h*d*.03*n/(2*edge));
      if(i<0||j<0)break;
      const v=(j*row+i)*stride;
      if(verts[v+6])verts[v+6]=max(.34,verts[v+6]*.76);
    }
  }
  for(let i=0;i<n;i++)rim.push(i);
  for(let i=0;i<n;i++)rim.push(i*row+n);
  for(let i=n;i>0;i--)rim.push(n*row+i);
  for(let i=n;i>0;i--)rim.push(i*row);
  // Extruded, broken sedimentary walls, narrowing below the waterline.
  const sides=rim.length;
  for(let k=0;k<=64;k++){
    if(k%8===0&&performance.now()-start>9){await yieldPage();start=performance.now();}
    const t=k/64;
    for(let i=0;i<sides;i++){
      const m=rim[i]*stride,x=verts[m],y=verts[m+1],z=verts[m+2];
      const p=i/sides*100;
      const apron=smooth(.294,.147,abs(x-mouth))*smooth(.69,.8,z);
      const Y=y*(1-t)-t*(.57+.127*noise(x*3,z*3)+.036*noise(p*.43,0)+.089*sin(5*x+z)+.044*noise(p,3));
      const layer=Y+.46*x+.21*z;
      const fault=p+1.4*Y+.07*noise(p,layer*4);
      const fracture=.078*noise(fault*.56,layer*4)+.059*noise(fault*1.9,layer*7)+
         .023*noise(fault*3.2,layer*19)+.015*noise(fault*7.1,layer*28);
      const taper=1-.056*t-.433*t*t+smooth(0,.1,t)*fracture*(1-apron);
      const l=1/hypot(x,z);
      const a=verts.length/stride;
      verts.push(x*taper,Y,z*taper,x*l,-.25,z*l,clamp(.97-.36*t+fracture*1.7,.34,1),1);
      if(k){
        const b=i===sides-1?a-sides+1:a+1;
        idx.push(a-sides,b-sides,b,b,a,a-sides);
      }
    }
  }
  const last=verts.length/stride-sides;
  verts.push(0,-.59,0,0,-1,0,.4,1);
  for(let i=0;i<sides;i++)idx.push(last+i,last+(i+1)%sides,last+sides);
  // Talus clusters and weathered rocks interrupt the waterline and split the stream.
  function stone(x,y,z,r,h,depth){
    const base=verts.length/stride,angle=rand()*6.28,tilt=(rand()-.5)*.49;
    for(let k=0;k<3;k++){
      for(let j=0;j<6;j++){
        const a=angle+j*1.0472+rand()*.28, c=cos(a),s=sin(a);
        const t=[.78,1,.65][k]*(.79+.31*rand());
        const height=[-.69,.28,.84][k]+tilt*c+.16*rand();
        const i=base+k*6+j,b=i+(j===5?-5:1);
        verts.push(x+c*t*r,y+h*height,z+s*t*depth,c*.65,k===2?.94:.14,s*.65,.52+.19*k,2);
        if(k)idx.push(i-6,b-6,b,b,i,i-6);
        if(k===2&&j>0&&j<5)idx.push(base+12,i,b);
      }
    }
  }
  for(let m=0;m<row*row*stride;m+=stride){
    const x=verts[m],y=verts[m+1],z=verts[m+2];
    if(verts[m+4]<.49||y<-.03||y>.22||abs(x-mouth)<.2&&z>.66)continue;
    const bank=smooth(.08,.001,abs(y));
    if(rand()>.041+.231*bank)continue;
    const r=.0045+rand()**3*(.013+.011*bank);
    stone(x,y-.003,z,r,r*(.5+rand()*.84),r*(.78+rand()*.5));
    verts[m+6]*=.66;
  }
  for(const [x,z,r,h] of [[-.163,-.03,.064,.053],[-.12,.012,.043,.039],[-.059,-.029,.025,.023],[.082,-.062,.037,.026],[.159,.006,.052,.043],[.196,-.066,.07,.07]]){
    stone(mouth+x,-.011,edge+z,r,h,r*.91);
  }
  return [mesh(verts,idx),mesh(trees)];
}

const uniforms = `
precision highp float;
uniform vec4 view; // yaw and inclination, cosine and sine
uniform vec2 size;
uniform float time, scale, mirror, samples;
uniform sampler2D grain, reflection;
float field(vec2 p) {return texture(grain,p/256.).r;}
float fbm(vec2 p){
  return field(p)*.49+field(p*2.08)*.264+field(p*4.302)*.155+field(p*9.31)*.091;
}
`;
const vertex = uniforms+`
layout(location=0) in vec3 position;
layout(location=1) in vec3 attr;
layout(location=2) in vec2 data;
out vec3 P, N;
out vec2 D;
vec4 project(vec3 p){
  float x=p.x*view.x+p.z*view.y;
  float z=p.z*view.x-p.x*view.y;
  float y=p.y*mirror;
  return vec4(x*size.y/size.x*scale, (y*view.z-z*view.w-.024)*scale,
    -(z*view.z+y*view.w)*.40,1.);
}
void main(){
 P=position;N=attr;D=data;
 #ifdef TREE
 P.y+=attr.x*.5;
 gl_PointSize=max(1.,attr.x*scale*size.y*.5);
 #endif
 #ifdef FALL
 // Strand separation changes slowly at the lip and grows as sheets break up.
 float t=attr.y;
 float pulse=sin(14.*attr.x+2.7*time-6.1*t+attr.z);
 P.x+=t*t*(.011*pulse+.008*sin(time*4.4-11.*t+40.*attr.x));
 P.z+=.009*t*pulse;
 #endif
 #ifdef DROP
 float t=fract(time*attr.x+attr.y);
 // Launch foam from the lip and secondary spray from the rocks.
 P.y+=t*data.y-(.85+data.y*.35)*t*t;
 P.z+=t*(.22+.134*position.y+.09*sin(attr.y*61.));
 P.x+=attr.z*t;
 gl_PointSize=max(1.,data.x*size.y*(1.-t*.31));
 D.y=t;
 #endif
 gl_Position=project(P);
 #if defined(RESTORE) || defined(FOG) || defined(VAPOR)
 gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);
 #endif
}`;
const frag= uniforms+`
in vec3 P,N;
in vec2 D;
out vec4 color;
uniform highp sampler2D backdrop, depthMap, veil;
uniform highp sampler3D vaporNoise;
float vapor(vec3 p){return textureLod(vaporNoise,p/64.,0.).r;}
void main(){
 #ifdef RESTORE
 ivec2 px=ivec2(gl_FragCoord.xy);
 gl_FragDepth=texelFetch(depthMap,px,0).r;
 color=texelFetch(backdrop,px,0);
 #endif
 vec3 sun=normalize(vec3(.94,.88,-.168));
 #ifdef ROCK
 if(mirror<0.){
   if(P.y<0.)discard;
   // Ripples blur the reflected hills, so use their broad light and color here.
   float snow=smoothstep(.38,.72,P.y+.07*N.y);
   vec3 tint=mix(vec3(.157,.234,.195),vec3(.454,.453,.436),smoothstep(.0,.32,P.y));
   color=vec4(mix(tint,vec3(.83,.889,.951),snow)*D.x*(.68+.54*max(0.,dot(N,sun))),1.);
   return;
 }
 vec3 face=normalize(cross(dFdx(P),dFdy(P)));
 vec3 norm=normalize(N);
 if(dot(norm,face)<0.) face=-face;
 bool wall=D.y>.5;
 vec3 n=normalize(mix(norm,face,wall?.823:.505));
 // Tilt the stone bedding through the entire outcrop and fracture it across the grain.
 vec3 strata=vec3(P.x,P.y-.34*P.x+.29*P.z,P.z);
 float warp=vapor(P*10.7)*.53+vapor(P*23.9)*.29+vapor(P*47.1)*.18;
 float breaks=.47*vapor(P*vec3(57.,26.,63.))+.34*vapor(P*vec3(133.,51.,135.))+.19*vapor(P*213.);
 float bands=.62*vapor(strata*vec3(19.,112.,23.)+warp*2.)+.38*vapor(strata*vec3(32.,220.,43.));
 float flank=.56*vapor(P*vec3(29.,16.,32.)+warp)+.44*vapor(P*vec3(68.,51.,78.));
 float grains=.51*vapor(P*226.)+.49*vapor(P*391.);
 float fissure=smoothstep(.57,.86,bands*.65+.35*breaks);
 float flake=breaks*.39+bands*.34+flank*.27;
 float detail=flake+.13*(grains-.5);
 vec3 grad=cross(dFdy(P),n)*dFdx(detail)+cross(n,dFdx(P))*dFdy(detail);
 n=normalize(n-.0032*grad/max(.000001,abs(dot(cross(dFdx(P),dFdy(P)),n))));
 float diffuse=max(0.,dot(n,sun));
 float rim=max(0.,dot(n,normalize(vec3(-.72,.34,-.6))));
 vec3 sky=vec3(.441,.515,.584)*(.73+.32*n.y);
 vec3 light=(sky+vec3(.92,.843,.704)*diffuse+.136*rim)*D.x;
 vec3 stone=mix(vec3(.29,.304,.317),vec3(.741,.695,.632),smoothstep(.19,.81,flank*.34+warp*.45+bands*.21));
 stone*=.612+.74*detail-.33*fissure;
 float snow=0.;
 if(!wall){
   float snowline=P.y+.48*(warp-.5)+.375*n.y-.113*diffuse+.11*(detail-.5);
   snow=smoothstep(.588,.751,snowline)*smoothstep(.02,.39,n.y+.40*(warp-.5));
   float moss=smoothstep(.29,.83,n.y+.62*(flank-.5))*(1.-smoothstep(.15,.472,P.y))*smoothstep(.0,.051,P.y);
   vec3 meadow=mix(vec3(.074,.155,.132),vec3(.59,.569,.305),smoothstep(.21,.88,warp*.68+.32*breaks));
   stone=mix(stone,meadow,moss);
   stone=mix(stone,vec3(.906,.94,.985),snow);
   light+=vec3(.23,.24,.273)*snow;
 }else{
   light+=vec3(.08,.094,.103);
 }
 float wet=1.-smoothstep(.018,.081,abs(P.y));
 stone*=1.-wet*.35;
 vec3 rgb=stone*light*(.75+.40*grains+.24*(detail-.45));
 rgb+=vec3(.026,.039,.049);
 float aerial=1.-smoothstep(-.87,.47,P.z*view.x-P.x*view.y);
 rgb=mix(rgb,vec3(.699,.785,.872),.148*aerial);
 rgb=mix(rgb,vec3(.816)+.157*(1.-exp(-max(rgb-.816,vec3(0.))*6.)),step(.816,rgb));
 float haze=1.-smoothstep(-.714,-.31,P.y);
 color=vec4(mix(rgb,vec3(.93,.956,.978),haze*.78),1.);
 #endif
 #ifdef TREE
 vec2 q=gl_PointCoord;
 if(mirror<0.)q.y=1.-q.y;
 q.x+=.10*(D.x-.5)*(1.-q.y);
 float x=(q.x-.5)*2.;
 float branch=field(q*vec2(3.2,17.)+N.z*239.);
 float leaf=field(q*vec2(11.,33.)+D.x*162.);
 float canopy=sqrt(max(0.,q.y))*(.117+.23*branch+.209*leaf);
 canopy*=1.-smoothstep(.69,.955,q.y);
 if(D.y>.5)canopy=sqrt(max(0.,1.-pow(abs(q.y-.56)*2.,2.)))*(.51+.47*leaf);
 if(abs(x)>canopy||q.y>.97)discard;
 float lit=clamp(.24+(.55+.35*view.x)*x+branch*.55+leaf*.44-q.y*.46,.0,1.);
 vec3 fir=mix(vec3(.052,.125,.11),vec3(.306,.348,.181),.62*N.z+.24*D.y);
 color=vec4((fir*(.53+.99*lit)+vec3(.103,.086,.029)*lit*lit)*N.y+vec3(.019,.03,.044),1.);
 #endif
 #ifdef LAKE
 if (N.x<-.001) discard;
 vec2 uv=P.xz;
 vec2 st=gl_FragCoord.xy/size;
 float flow=smoothstep(.22,.88,P.z)*(1.-smoothstep(.1,.39,abs(P.x-.24)));
 vec2 current=vec2(uv.x+.012*sin(13.*uv.y),uv.y);
 float f=fbm(uv*vec2(26.,95.)+vec2(time*.31,-time*.89));
 float g=fbm(uv*vec2(54.,186.)-vec2(time*.56,time*1.35));
 vec3 refl=texture(reflection,st+vec2(g-.5,f-.5)*vec2(.011,.072)).rgb;
 float shallow=smoothstep(-.097,-.002,-N.x+.026*(f-.5)+.01*(g-.5));
 vec3 water=mix(vec3(.016,.265,.279),vec3(.439,.792,.653),.15+.81*shallow);
 water=mix(water,refl,.33+.29*(1.-smoothstep(-.19,.635,P.z)));
 float riffle=fbm(current*vec2(69.,39.)-vec2(.0,4.87*time));
 float foam=flow*smoothstep(.42,.93,P.z)*smoothstep(.29,.782,riffle+.11*(g-.5));
 float glint=smoothstep(.659,.84,f)*(.34+.68*smoothstep(.41,.64,g));
 color=vec4(water+vec3(.74,.861,.896)*(glint+foam*.85+.18*(g-.48)),1.);
 #endif
 #ifdef FALL
 float t=N.y, u=N.x, seed=N.z;
 vec2 uv=vec2(u*D.x+seed*196.+.71*t*sin(11.*t+u*7.+seed),t-time*.73);
 float turbulence=fbm(uv*vec2(.47,9.));
 float filaments=field(uv*vec2(1.48,4.6));
 float body=field(vec2(uv.x*.22,t*1.46-time*.52));
 float bubbles=fbm(uv*vec2(1.19,29.));
 float stream=.34*body+.32*turbulence+.14*filaments+.2*bubbles;
 float fringe=1.-smoothstep( .354,.502,abs(u-.5)+(.52-stream)*(.12+t*.28));
 float alpha=fringe*D.y*(1.-smoothstep(.62,1.,t));
 alpha*=smoothstep(.144,.459,stream+.12-t*.389);
 vec3 milk=mix(vec3(.126,.34,.411),vec3(.986,.998,1.),smoothstep(.276,.768,stream+t*.125));
 vec3 rgb=mix(vec3(.078,.409,.426)+.671*bubbles,milk,smoothstep(.0,.22,t));
 color=vec4(rgb,alpha);
 #endif
 #ifdef DROP
 vec2 q=gl_PointCoord-.5;
 float disc=1.-smoothstep(.065,.25,dot(q,q));
 color=vec4(.932,.985,1.,(.29+.33*N.y)*disc*(1.-smoothstep(.37,.91,D.y)));
 #endif
 #ifdef VAPOR
 // Integrate light through a turbulent volume up to the nearest opaque surface.
 vec2 st=gl_FragCoord.xy/size;
 vec2 plane=(st*2.-1.)*vec2(size.x/size.y,1.)/scale+vec2(0.,.024);
 vec3 ray=vec3(-view.y*view.z,view.w,view.x*view.z);
 vec3 origin=vec3(plane.x*view.x+plane.y*view.w*view.y,plane.y*view.z,plane.x*view.y-plane.y*view.w*view.x);
 vec3 center=vec3(.231,-.459,.981);
 vec3 radius=vec3(.976,.414,.561);
 vec3 a=(origin-center)/radius, b=ray/radius;
 float mid=-dot(a,b)/dot(b,b);
 float span=(1.-dot(a+b*mid,a+b*mid))/dot(b,b);
 if(span<=0.)discard;
 float farZ=max(mid-sqrt(span),(.5-texture(depthMap,st).r)*5.);
 float nearZ=mid+sqrt(span);
 if(nearZ<=farZ)discard;
 float stepSize=(nearZ-farZ)/samples;
 float jitter=field(gl_FragCoord.xy)*.48+.26;
 vec4 vaporLayer=vec4(0.);
 for(int i=0;i<int(samples);i++){
   vec3 pos=origin+ray*(nearZ-(float(i)+jitter)*stepSize);
   vec3 d=pos-center;
   vec3 coord=pos*13.+vec3(-time*.78,-time*.63,time*.34);
   float billow=vapor(coord);
   vec3 swirl=coord*2.39+billow+vec3(time*.40,0.,0.);
   float cloud=.48*billow+.287*vapor(swirl)+.17*vapor(swirl*2.25+time*.41)+.063*vapor(swirl*4.68);
   float shape=length(d/radius);
   float plume=length((d-vec3(.0,.062,.105))/vec3(.51,.405,.372));
   float density=(1.-smoothstep(.19,1.,shape))*.56+(1.-smoothstep(.07,1.,plume))*.45;
   float mass=density*smoothstep(.15,.80,cloud+.285-.56*shape);
   float opacity=1.-exp(-stepSize*mass*10.4);
   float scatter=vapor(coord+sun*.86);
   float brightness=clamp(.694+1.09*(cloud-scatter)+1.32*d.y+.31*d.x,.0,1.);
   vec3 tint=mix(vec3(.598,.685,.752),vec3(.987,.993,1.),brightness);
   vaporLayer+=(1.-vaporLayer.a)*opacity*vec4(tint,1.);
 }
 color=vaporLayer;
 #endif
 #ifdef FOG
 vec2 st=gl_FragCoord.xy/size;
 float fade=smoothstep(.006,.20,st.y)*smoothstep(.0,.135,.5-abs(st.x-.5));
 color=texture(veil,st)*fade;
 #endif
}`;
function program(name){
  const prog=gl.createProgram();
  for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,frag]]){
    const sh=gl.createShader(type);
    gl.shaderSource(sh,'#version 300 es\n#define '+name+'\n'+src);
    gl.compileShader(sh);gl.attachShader(prog,sh);
  }
  gl.linkProgram(prog);
  return prog;
}
function mesh(values,indices){
  const vao=gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(values),gl.STATIC_DRAW);
  for(let i=0;i<3;i++){
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i,i===2?2:3,gl.FLOAT,false,stride*4,i*12);
  }
  if(indices){
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(indices),gl.STATIC_DRAW);
  }
  return {vao,points:!indices,count:indices?indices.length:values.length/stride};
}
function water(){
  const surface=[],sheet=[],drops=[],tri=[],quads=[];
  for(let j=0;j<=96;j++){
    for(let i=0;i<=136;i++){
      const x=-.90+1.79*i/136,z=-.36+1.225*j/96;
      surface.push(x,0,z,-terrain(x,z),0,0,0,0);
      if(i*j){
        const m=j*137+i;
        tri.push(m-138,m-1,m,m,m-137,m-138);
      }
    }
  }
  function stream(offset,width,velocity,drift,seed,opacity){
    const base=sheet.length/stride;
    for(let j=0;j<=44;j++)for(let i=0;i<=44;i++){
      const u=i/44,t=j/44,fray=noise(u*8,seed)+.47*noise(u*21,seed+7);
      const x=mouth+offset+(u-.5)*width*(1-.63*t+1.16*t*t)+t*drift+.024*t*fray;
      sheet.push(x,-.84*t*t,edge-.021+(.012+.014*fray)*seed+(velocity+.06*fray)*t,u,t,seed,width*183,opacity);
      const a=base+j*45+i;
      if(i*j)quads.push(a-46,a-1,a,a,a-45,a-46);
    }
  }
  stream(-.003,.329,.173,.01,.17,.81);
  stream(-.093,.082,.182,-.056,.6,.77);
  stream(.092,.079,.208,.058,.88,.89);
  stream(.023,.132,.264,-.027,.69,.97);
  stream(-.061,.046,.255,-.065,.97,.85);
  for(let i=0;i<3200;i++){
    const spray=i>1550;
    const x=spray?(rand()>.5?.113:-.115)+(rand()-.5)*.084:(rand()-.5)*.274;
    const z=edge+(spray?.039:.008)+rand()*.04;
    drops.push(mouth+x,spray?-.009:0,z,.71+rand()*.21,rand(),
      (rand()-.5)*(spray?.55:.21)+x*.19,.0012+rand()**3*.0042,spray?.07+rand()*.283:.053*rand());
  }
  return [mesh(surface,tri),mesh(sheet,quads),mesh(drops)];
}

function texture(){
  const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  return t;
}
async function build(){
  const programs=['ROCK','TREE','LAKE','FALL','DROP','FOG','RESTORE','VAPOR'].map(program);
  gl.activeTexture(gl.TEXTURE0);
  texture();
  gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,256,256,0,gl.RED,gl.UNSIGNED_BYTE,Uint8Array.from(table,x=>(x+1)*127));
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  const scene=[...await mountain(),...water()];
  await yieldPage();
  const loc=programs.map(p=>{
    if(!gl.getProgramParameter(p,gl.LINK_STATUS)) throw Error(gl.getAttachedShaders(p).map(s=>gl.getShaderInfoLog(s)).join(' ')+gl.getProgramInfoLog(p));
    gl.useProgram(p);
    const locations={};
    for(const name of ['view','size','time','scale','mirror','reflection','samples']) locations[name]=gl.getUniformLocation(p,name);
    gl.uniform1i(locations.reflection,1);
    gl.uniform1i(gl.getUniformLocation(p,'backdrop'),2);
    gl.uniform1i(gl.getUniformLocation(p,'depthMap'),3);
    gl.uniform1i(gl.getUniformLocation(p,'veil'),4);
    gl.uniform1i(gl.getUniformLocation(p,'vaporNoise'),5);
    return locations;
  });
  // Cache terrain color and depth together. At rest only the water and spray change.
  const background=gl.createFramebuffer(),empty=gl.createVertexArray();
  gl.bindFramebuffer(gl.FRAMEBUFFER,background);
  const attachments=[gl.COLOR_ATTACHMENT0,gl.DEPTH_ATTACHMENT];
  const layers=attachments.map((point,i)=>{
    gl.activeTexture(gl.TEXTURE2+i);
    const layer=texture();
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,point,gl.TEXTURE_2D,layer,0);
    return layer;
  });
  // Evaluate the soft mist on a smaller target, independently of pixel density.
  const fog=gl.createFramebuffer(),fw=352,fh=269;
  gl.bindFramebuffer(gl.FRAMEBUFFER,fog);
  gl.activeTexture(gl.TEXTURE4);
  const veil=texture();
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,fw,fh,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,veil,0);
  gl.activeTexture(gl.TEXTURE5);
  gl.bindTexture(gl.TEXTURE_3D,gl.createTexture());
  gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texImage3D(gl.TEXTURE_3D,0,gl.R8,64,64,64,0,gl.RED,gl.UNSIGNED_BYTE,Uint8Array.from({length:64**3},()=>rand()*255));
  let width=0,height=0;
  const fb=gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
  gl.activeTexture(gl.TEXTURE1);
  const reflection=texture();
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,384,294,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,reflection,0);
  const zbuffer=gl.createRenderbuffer();
  gl.bindRenderbuffer(gl.RENDERBUFFER,zbuffer);
  gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,384,294);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,zbuffer);
  gl.enable(gl.DEPTH_TEST);
  gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  function draw(i,mirror=1){
    const u=loc[i],model=scene[i];
    gl.useProgram(programs[i]);
    gl.uniform4f(u.view,cos(yaw),sin(yaw),cos(tilt),sin(tilt));
    if(i===7)gl.uniform2f(u.size,fw,fh);
    else gl.uniform2f(u.size,mirror===1?canvas.width:384,mirror===1?canvas.height:294);
    gl.uniform1f(u.scale,.785-.102*smooth(.51,.86,tilt));
    gl.uniform1f(u.time,elapsed);
    if(i===7)gl.uniform1f(u.samples,!reduced.matches&&drag?12:20);
    gl.uniform1f(u.mirror,mirror);
    if(!model){
      gl.bindVertexArray(empty);
      gl.drawArrays(gl.TRIANGLES,0,3);
      return;
    }
    gl.bindVertexArray(model.vao);
    if(model.points)gl.drawArrays(gl.POINTS,0,model.count);
    else gl.drawElements(gl.TRIANGLES,model.count,gl.UNSIGNED_INT,0);
  }
  return function render(changed){
    gl.disable(gl.BLEND);
    gl.depthMask(true);
    if(changed){
      gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
      gl.viewport(0,0,384,294);
      gl.clearColor(.83,.91,.98,1);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      draw(0,-1);draw(1,-1);
      gl.bindFramebuffer(gl.FRAMEBUFFER,background);
      if(width!==canvas.width||height!==canvas.height){
        width=canvas.width;height=canvas.height;
        layers.forEach((tex,i)=>{
          gl.activeTexture(gl.TEXTURE2+i);
          gl.bindTexture(gl.TEXTURE_2D,tex);
          gl.texImage2D(gl.TEXTURE_2D,0,i?gl.DEPTH_COMPONENT24:gl.RGBA8,width,height,0,
            i?gl.DEPTH_COMPONENT:gl.RGBA,i?gl.UNSIGNED_INT:gl.UNSIGNED_BYTE,null);
        });
      }
      gl.viewport(0,0,width,height);
      gl.clearColor(1,1,1,1);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      draw(0);draw(1);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,fog);
    gl.disable(gl.DEPTH_TEST);
    gl.viewport(0,0,fw,fh);
    gl.clearColor(0,0,0,0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    draw(7);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.viewport(0,0,width,height);
    gl.enable(gl.DEPTH_TEST);
    gl.useProgram(programs[6]);
    gl.bindVertexArray(empty);
    gl.depthFunc(gl.ALWAYS);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.depthFunc(gl.LESS);
    draw(2);
    gl.enable(gl.BLEND);gl.depthMask(false);
    draw(3);draw(4);
    gl.disable(gl.DEPTH_TEST);
    gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    draw(5);
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    gl.enable(gl.DEPTH_TEST);
  };
}
const initial=[-.436,.405];
let [yaw,tilt]=initial, target=yaw, pitch=tilt;
let elapsed=0,frame=0,last=0,visible=true,dirty=true,drag=null,render;
function wake(){
  if(!frame&&visible&&!document.hidden&&render)frame=requestAnimationFrame(loop);
}
function loop(now){
  frame=0;
  if(!visible||document.hidden||!render){last=0;return;}
  const dt=last?min((now-last)/1000,.065):0;
  const moving=target!==yaw||pitch!==tilt;
  if(!dirty&&!moving){
    if(reduced.matches)return;
    if(dt<.031){wake();return;}
  }
  last=now;
  const ease=reduced.matches?1:1-exp(-max(.012,dt)*(drag?32:17));
  yaw+=ease*(target-yaw);tilt+=ease*(pitch-tilt);
  if(abs(target-yaw)<.0004)yaw=target;
  if(abs(pitch-tilt)<.0004)tilt=pitch;
  if(!reduced.matches)elapsed+=dt;
  render(dirty||moving);
  if(dirty)figure.classList.add("ready");
  dirty=false;
  if(!reduced.matches||yaw!==target||tilt!==pitch)wake();
}
function resize(){
  const dpr=min(max(devicePixelRatio||1,1.66),2.25,1152/canvas.clientWidth);
  const w=Math.round(canvas.clientWidth*dpr),h=Math.round(canvas.clientHeight*dpr);
  if(w&&h&&(w!==canvas.width||h!==canvas.height)){
    canvas.width=w;canvas.height=h;dirty=true;wake();
  }
}
function turn(a,b){
  target=a;pitch=clamp(b,.14,.86);
  reset.hidden=abs(target-initial[0])+abs(pitch-initial[1])<.001;
  wake();
}
function home(){
  const tau=Math.PI*2;
  yaw-=Math.round((yaw-initial[0])/tau)*tau;
  turn(...initial);
}
function stop(){drag=null;canvas.classList.remove('dragging');}
canvas.addEventListener('pointerdown',e=>{
  if(!render||!e.isPrimary){stop();return;}
  if(e.button!==0)return;
  drag={x:e.clientX,y:e.clientY,a:yaw,b:tilt,id:e.pointerId,locked:e.pointerType!=='touch'};
  canvas.setPointerCapture(e.pointerId);
  canvas.classList.add('dragging');
});
canvas.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(!drag.locked){
    if(hypot(dx,dy)<7)return;
    if(abs(dy)>abs(dx))return stop();
    drag.locked=true;
  }
  turn(drag.a+dx*5.4/canvas.clientWidth,drag.b+dy*1.35/canvas.clientHeight);
});
for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,stop);
canvas.addEventListener('keydown',e=>{
  if(e.key==='Home')home();
  else if(e.key==='ArrowRight')turn(target+.25,pitch);
  else if(e.key==='ArrowLeft')turn(target-.25,pitch);
  else if(e.key==='ArrowUp')turn(target,pitch+.09);
  else if(e.key==='ArrowDown')turn(target,pitch-.09);
  else return;
  e.preventDefault();
});
reset.addEventListener('click',()=>{home();canvas.focus({preventScroll:true});});
async function init(){
  seed=2375;
  try {render=await build();} catch(err){console.error(err);fallback();return;}
  figure.classList.remove('still');
  resize();dirty=true;wake();
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();render=null;figure.classList.remove('ready');stop();});
canvas.addEventListener('webglcontextrestored',init);
new ResizeObserver(resize).observe(canvas);
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;last=0;dirty=true;wake();}).observe(canvas);
document.addEventListener('visibilitychange',()=>{last=0;dirty=true;wake();});
reduced.addEventListener('change',()=>{dirty=true;wake();});
init();
})();
