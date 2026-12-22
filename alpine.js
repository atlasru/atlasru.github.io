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
function terrain(x,z){
  const X=x+.097*noise(x*3+9,z*3)+.033*noise(x*10,z*10);
  const Z=z+.065*noise(x*4,z*4)+.027*noise(x*12+4,z*12);
  function peak(a,b,s,t,h){
    const u=(X-a)/s,v=(Z-b)/t;
    return h*(1-sqrt(u*u+v*v));
  }
  const ridge=max(peak(-.29,-.439,.78,.56,1.00),peak(-.67,-.278,.57,.61,.74),
    peak(.13,-.54,.48,.52,.71),peak(.51,-.42,.61,.45,.60),
    peak(.89,-.21,.47,.59,.45),peak(-.84,.17,.41,.59,.39),
    peak(-.62,.49,.48,.34,.21),peak(.855,.345,.36,.48,.23));
  let f=0,amp=.147,xx=5.1*X,zz=4.4*Z;
  for(let k=0;k<6;k++){
    f+=amp*(.38-abs(noise(xx,zz)));
    const n=xx*1.72+zz*1.12; zz=zz*1.72-xx*1.12;xx=n; amp*=.535;
  }
  const coast= (X-.06)**2/.72**2+(Z-.25)**2/.46**2;
  const shore=.058+.063*noise(4*x,4*z+8)+.055*noise(7*x,7*z);
  let y=max(shore+f*.42,ridge+f*(.65+max(0,ridge)));
  y-=.17*smooth(1.29,.49,coast);
  const outlet=abs(x-mouth+.032*sin(9*(z-edge)));
  const channel=.118+.145*smooth(.84,.40,z)+.014*noise(20*x,17*z);
  y+=smooth(.6,.81,z)*.055;
  return y-(y+.046)*smooth(channel+.058,channel-.025,outlet)*smooth(.31,.56,z);
}
function profile(u,v){
  const w=smooth(.52,1,max(abs(u),abs(v)));
  const keep=1-(1-smooth(.16,.42,abs(u*1.22-mouth)))*smooth(.66,1,v);
  const warp=.087*noise(4*u,4*v)+.043*noise(10*u,10*v)+.021*noise(27*u,27*v)+.009*noise(70*u,70*v);
  return [1.22*u*(1+w*keep*(warp-.22*v*v)), edge*v*(1+w*keep*(warp-.19*u*u))];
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
      const a=m+stride*(d-floor(.35*d)*row);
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
    const light=clamp(1-.075*ao-.25*smooth(.74,1.15,shadow),.36,1);
    verts[m+3]=nx*norm;verts[m+4]=norm;verts[m+5]=nz*norm;verts[m+6]=light;
    if(y>.027&&y<.225&&norm>.65&&abs(x)<1.17){
      const cover=.47+noise(x*6,z*6)*.56+noise(x*24,z*24)*.27;
      if(rand()<.59*cover*smooth(.22,.115,y)*smooth(.02,.065,y)){
        const height=(.03+rand()**2*.049)*(.72+.59*cover);
        shadows.push(i,j);
        trees.push(x,y-.013,z,height,light*(.67+.55*rand()),rand(),0,0);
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
      const fractured=.068*noise(p,t*3)+.043*noise(p*2.7,t*6)+.025*noise(p*6,t*10);
      const taper=1-.075*t-.273*t*t+smooth(0,.15,t)*fractured*(1-smooth(.26,.12,abs(x-mouth))*smooth(.69,.8,z));
      const Y=y*(1-t)-t*(.572+.15*noise(x*3,z*3)+.048*noise(p*.43,0)+.07*sin(5*x+z));
      const l=1/hypot(x,z);
      const a=verts.length/stride;
      verts.push(x*taper,Y,z*taper,x*l,-.25,z*l,.94-.36*t,1);
      if(k){
        const b=i===sides-1?a-sides+1:a+1;
        idx.push(a-sides,b-sides,b,b,a,a-sides);
      }
    }
  }
  const last=verts.length/stride-sides;
  verts.push(0,-.65,0,0,-1,0,.4,1);
  for(let i=0;i<sides;i++)idx.push(last+i,last+(i+1)%sides,last+sides);
  return [mesh(verts,idx),mesh(trees)];
}

const uniforms = `
precision highp float;
uniform vec4 view; // yaw and inclination, cosine and sine
uniform vec2 size;
uniform float time, scale, mirror;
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
 #ifdef DROP
 float t=fract(time*attr.x+attr.y);
 P.y-=.81*t*t;
 P.z+=.25*t+.065*t*t*attr.z;
 P.x+=attr.z*.085*t;
 gl_PointSize=max(1.,data.x*size.y);
 D.y=t;
 #endif
 #ifdef FOG
 float t=fract(time*attr.x+attr.y);
 P.x+=t*attr.z; P.y+=t*t*.19;
 gl_PointSize=data.x*(.72+t*.7)*size.y;
 D.y*=sin(3.14159*t);
 #endif
 gl_Position=project(P);
 #ifdef RESTORE
 gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);
 #endif
}`;
const frag= uniforms+`
in vec3 P,N;
in vec2 D;
out vec4 color;
uniform highp sampler2D backdrop, depthMap;
void main(){
 #ifdef RESTORE
 ivec2 px=ivec2(gl_FragCoord.xy);
 gl_FragDepth=texelFetch(depthMap,px,0).r;
 color=texelFetch(backdrop,px,0);
 #endif
 vec3 sun=normalize(vec3(1.,.97,.075));
 #ifdef ROCK
 if(mirror<0. && P.y<0.)discard;
 vec3 face=normalize(cross(dFdx(P),dFdy(P)));
 vec3 norm=normalize(N);
 if(dot(norm,face)<0.) face=-face;
 bool wall=D.y>.5;
 vec3 n=normalize(mix(norm,face,wall?.73:.45));
 vec2 uv=vec2(P.x+.54*P.z, P.z-.76*P.x+P.y*1.25);
 float rockNoise=fbm(uv*13.);
 float band=fbm(vec2(P.x-P.z*.6,P.y+.54*P.x+P.z*.21+rockNoise*.025)*vec2(23.,123.));
 float dust=field(uv*313.);
 float sunlit=clamp(dot(n,sun)*.87+.13,0.,1.);
 vec3 sky=vec3(.426,.504,.59)*(.6+.4*n.y);
 vec3 light=(sky+vec3(.8,.697,.55)*sunlit)*D.x;
 vec3 stone=vec3(.46,.456,.443);
 float snow=0.;
 if(wall){
   vec2 s=vec2(P.x*.92+P.z*.65,P.y+.24*P.x-.15*P.z+.014*rockNoise);
   float layer=fbm(s*vec2(18.,163.));
   float split=fbm(vec2(P.x-P.z*.78,P.y)*vec2(100.,10.));
   stone=mix(vec3(.245,.268,.286),vec3(.64,.61,.555),.61*layer+.39*split);
   stone*=.65+.67*layer+.48*(split-.5);
   light+=vec3(.055,.067,.088);
 }else{
   float snowline=P.y+.21*(rockNoise-.5)+.22*n.y-.053*sunlit+.07*(dust-.5);
   snow=smoothstep(.502,.642,snowline);
   stone=mix(vec3(.282,.296,.309),vec3(.77,.74,.675),rockNoise);
   float moss=smoothstep(.31,.76,n.y+.62*(rockNoise-.5))*(1.-smoothstep(.16,.48,P.y))*smoothstep(.006,.045,P.y);
   vec3 meadow=mix(vec3(.115,.19,.155),vec3(.71,.727,.385),smoothstep(.18,.86,rockNoise));
   stone=mix(stone,meadow,moss);
   stone=mix(stone,vec3(.89,.926,.953),snow);
   light+=vec3(.194,.20,.205)*snow;
   if(P.y<.024) stone*=1.32-.32*smoothstep(-.003,.024,P.y);
 }
 vec3 rgb=stone*light*(.75+.33*dust+.14*(rockNoise-.5)+.37*(band-.32));
 rgb+=vec3(.033,.043,.052);
 rgb=mix(rgb,vec3(.81)+.165*(1.-exp(-max(rgb-.81,vec3(0.))*6.)),step(.81,rgb));
 float haze=1.-smoothstep(-.81,-.37,P.y);
 color=vec4(mix(rgb,vec3(.96,.977,1.),haze*.77),1.);
 #endif
 #ifdef TREE
 vec2 q=gl_PointCoord;
 if(mirror<0.) q.y=1.-q.y;
 float r=abs(q.x-.5);
 float branch=field(q*vec2(4.,15.)+N.z*31.);
 if(r>.012+q.y*(.084+.19*branch)*(.74+.35*field(q*34.))||q.y>.95)discard;
 float lit=.63+.42*(.5+(q.x-.5)*view.x)+.33*(1.-q.y)+.26*branch;
 color=vec4(mix(vec3(.042,.084,.085),vec3(.268,.345,.19),N.z)*N.y*lit,1.);
 #endif
 #ifdef LAKE
 if (N.x<-.001) discard;
 vec2 uv=P.xz;
 vec2 st=gl_FragCoord.xy/size;
 float flow=smoothstep(.35,.91,P.z);
 float f=fbm(uv*vec2(19.,76.)+vec2(time*.31,-time*(.79+flow*3.)));
 float g=fbm(uv*vec2(45.,147.)-vec2(time*.53,time*1.3));
 vec3 refl=texture(reflection,st+vec2(g-.5,f-.5)*vec2(.014,.064)).rgb;
 float shallow=smoothstep(-.062,-.002,-N.x+.024*(f-.5));
 vec3 water=mix(vec3(.012,.32,.351),vec3(.423,.828,.728),.205+.735*shallow);
 water=mix(water,refl, .27+.21*(1.-smoothstep(-.23,.62,P.z)));
 float foam=flow*smoothstep(.57,.875,P.z)*smoothstep(.35,.69,g);
 float glint=smoothstep(.68,.81,f)*(.34+.68*smoothstep(.41,.64,g));
 color=vec4(water+vec3(.66,.83,.88)*(glint+foam*.78+.32*(g-.48)),1.);
 #endif
 #ifdef FALL
 float t=N.y;
 vec2 uv=vec2(N.x*53.+sin(t*12.+N.x*6.)*.56*t,t*6.-time*5.6);
 float spray=fbm(uv);
 float strand=field(uv*vec2(2.1,.24));
 float water=field(vec2(N.x*34.,t*.98-time*.66));
 float alpha=(.91+.09*spray)*(1.-smoothstep(.52,.91,t))*(1.-smoothstep(.422,.505,abs(N.x-.5)+.18*t*(spray-.46)));
 alpha*=smoothstep(.03,.31,strand*.51+spray*.4+water*.32-t*.33);
 vec3 rgb=mix(vec3(.055,.28,.355),vec3(.98,1.,1.),clamp(spray*.56+strand*.32+water*.26+.22*t,0.,1.));
 rgb=mix(vec3(.29,.635,.645)+.44*spray,rgb,smoothstep(.0,.21,t));
 color=vec4(rgb,alpha);
 #endif
 #ifdef DROP
 color=vec4(.91,.982,1.,.41*(1.-smoothstep(.48,1.,D.y)));
 #endif
 #ifdef FOG
 vec2 q=gl_PointCoord-.5;
 float cloud=fbm(q*4.1+vec2(N.y*168.+time*.22,N.z*68.));
 float density=1.-smoothstep(.03,.48,length(q)+.67*(cloud-.5));
 float fade=smoothstep(0.,.20,gl_FragCoord.y/size.y)*smoothstep(.0,.13,.5-abs(gl_FragCoord.x/size.x-.5));
 color=vec4(.91,.94,.968,density*D.y*fade);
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
  const surface=[],sheet=[],drops=[],mist=[],tri=[],quads=[];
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
  for(let j=0;j<=40;j++)for(let i=0;i<=48;i++){
    const u=i/48,t=j/40,r=noise(u*15,2);
    sheet.push(mouth+(u-.5)*(.275-.12*t+.24*t*t)+.013*t*r,
      -.90*t*t,edge-.025+(.244+.044*r)*t,u,t,0,0,0);
    if(i*j){
      const m=j*49+i;
      quads.push(m-50,m-1,m,m,m-49,m-50);
    }
  }
  for(let i=0;i<1300;i++)drops.push(mouth+(rand()-.5)*.242,0,edge+.004,1.22+rand()*.41,rand(),rand()*2-1,.00094+rand()*.0025,0);
  for(let i=0;i<102;i++){
    const base=i<48;
    mist.push(base?(rand()-.5)*1.8:mouth+(rand()-.5)*.41,base?-.58+rand()*.20:-.84+rand()*.29,
       base?.33+rand()*.39:1.04+rand()*.21,.095+rand()*.098,rand(),(rand()-.55)*.69,
       .19+rand()*.30,base?.095:.15);
  }
  return [mesh(surface,tri),mesh(sheet,quads),mesh(drops),mesh(mist)];
}

function texture(){
  const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  return t;
}
async function build(){
  const programs=['ROCK','TREE','LAKE','FALL','DROP','FOG','RESTORE'].map(program);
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
    for(const name of ['view','size','time','scale','mirror','reflection']) locations[name]=gl.getUniformLocation(p,name);
    gl.uniform1i(locations.reflection,1);
    gl.uniform1i(gl.getUniformLocation(p,'backdrop'),2);
    gl.uniform1i(gl.getUniformLocation(p,'depthMap'),3);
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
  let width=0,height=0;
  const fb=gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
  gl.activeTexture(gl.TEXTURE1);
  const reflection=texture();
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,384,294,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,reflection,0);
  gl.bindRenderbuffer(gl.RENDERBUFFER,gl.createRenderbuffer());
  gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,384,294);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,gl.getParameter(gl.RENDERBUFFER_BINDING));
  gl.enable(gl.DEPTH_TEST);
  gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  function draw(i,mirror=1){
    const u=loc[i],model=scene[i];
    gl.useProgram(programs[i]);
    gl.uniform4f(u.view,cos(yaw),sin(yaw),cos(tilt),sin(tilt));
    gl.uniform2f(u.size,mirror===1?canvas.width:384,mirror===1?canvas.height:294);
    gl.uniform1f(u.scale,.785-.102*smooth(.51,.86,tilt));
    gl.uniform1f(u.time,elapsed);
    gl.uniform1f(u.mirror,mirror);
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
    gl.useProgram(programs[6]);
    gl.bindVertexArray(empty);
    gl.depthFunc(gl.ALWAYS);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.depthFunc(gl.LESS);
    draw(2);
    gl.enable(gl.BLEND);gl.depthMask(false);
    draw(3);draw(4);draw(5);
  };
}
const initial=[-.47,.455];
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
