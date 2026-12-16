(function(){'use strict';

let W=1200,H=750,SS=1.5;const SM=2048;
const M4={persp:(fov,a,n,f)=>{const t=1/Math.tan(fov/2),r=1/(n-f);return[t/a,0,0,0,0,t,0,0,0,0,(n+f)*r,-1,0,0,2*n*f*r,0]},
ortho:(l,r,b,t,n,f)=>[2/(r-l),0,0,0,0,2/(t-b),0,0,0,0,-2/(f-n),0,-(r+l)/(r-l),-(t+b)/(t-b),-(f+n)/(f-n),1],
blick(e,c,u){let z=[e[0]-c[0],e[1]-c[1],e[2]-c[2]],l=Math.hypot(...z);z=z.map(v=>v/l);let x=[u[1]*z[2]-u[2]*z[1],u[2]*z[0]-u[0]*z[2],u[0]*z[1]-u[1]*z[0]];l=Math.hypot(...x);x=x.map(v=>v/l);const y=[z[1]*x[2]-z[2]*x[1],z[2]*x[0]-z[0]*x[2],z[0]*x[1]-z[1]*x[0]];
return[x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-(x[0]*e[0]+x[1]*e[1]+x[2]*e[2]),-(y[0]*e[0]+y[1]*e[1]+y[2]*e[2]),-(z[0]*e[0]+z[1]*e[1]+z[2]*e[2]),1]},
mal(a,b){const o=new Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o}};
const netzCache=new WeakMap();
const hex=c=>{const n=parseInt(c.slice(1),16);return[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255]};
class Mesh{constructor(){this.d=[]}
 v(p,n,c,t){this.d.push(p[0],p[1],p[2],n[0],n[1],n[2],c[0],c[1],c[2],t)}
 quad(a,b,c,d,n,col,t){col=hex(col);[a,b,c,a,c,d].forEach(p=>this.v(p,n,col,t))}
 box(cx,cy,cz,sx,sy,sz,col,t){const x0=cx-sx/2,x1=cx+sx/2,y0=cy-sy/2,y1=cy+sy/2,z0=cz-sz/2,z1=cz+sz/2;
  this.quad([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],[0,0,1],col,t);this.quad([x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],[0,0,-1],col,t);
  this.quad([x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[1,0,0],col,t);this.quad([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],[-1,0,0],col,t);
  this.quad([x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0],[0,1,0],col,t);this.quad([x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],[0,-1,0],col,t)}
 cyl(cx,y0,cz,r0,r1,h,col,t,seg=40){const c=hex(col);for(let i=0;i<seg;i++){const a0=i/seg*6.2832,a1=(i+1)/seg*6.2832,c0=Math.cos(a0),s0=Math.sin(a0),c1=Math.cos(a1),s1=Math.sin(a1);
  const k=(r0-r1)/h,n0=[c0,k,s0],n1=[c1,k,s1];const p00=[cx+r0*c0,y0,cz+r0*s0],p10=[cx+r0*c1,y0,cz+r0*s1],p01=[cx+r1*c0,y0+h,cz+r1*s0],p11=[cx+r1*c1,y0+h,cz+r1*s1];
  this.v(p00,n0,c,t);this.v(p10,n1,c,t);this.v(p11,n1,c,t);this.v(p00,n0,c,t);this.v(p11,n1,c,t);this.v(p01,n0,c,t);
  this.v([cx,y0+h,cz],[0,1,0],c,t);this.v(p11,[0,1,0],c,t);this.v(p01,[0,1,0],c,t)}}
 sph(cx,cy,cz,r,col,t,a=24,b=16){const c=hex(col),P=(i,j)=>{const u=i/a*6.2832,v=j/b*Math.PI;return[Math.cos(u)*Math.sin(v),Math.cos(v),Math.sin(u)*Math.sin(v)]};
  for(let i=0;i<a;i++)for(let j=0;j<b;j++){const A=P(i,j),B=P(i+1,j),C=P(i+1,j+1),D=P(i,j+1),f=q=>[cx+q[0]*r,cy+q[1]*r,cz+q[2]*r];
   [A,B,C,A,C,D].forEach(q=>this.v(f(q),q,c,t))}}
 async letters(z){const fnt=z.fnt,sk=z.h/100,sz=z.d/10,f100=100/fnt.cap;let breite=0;for(const ch of z.text){breite+=(fnt.g[ch]||fnt.g[' '])[0]}
  let x=0;const L=[...z.text];for(let i=0;i<L.length;i++){const ch=L[i],g=fnt.g[ch]||fnt.g[' '];
   if(g[1]){const m=netz(fnt,ch),col=hex(z.farben[i%z.farben.length]),bx=(x-breite/2)*f100*sk;
    for(let k=0;k<m.n;k++){const o=k*6;this.v([m.daten[o]*sk+z.x+bx,m.daten[o+1]*sk+z.y-z.h/2,m.daten[o+2]*sz+z.z],[m.daten[o+3],m.daten[o+4],m.daten[o+5]],col,4)}}
   x+=g[0]}}}
function netz(fnt,ch){let cc=netzCache.get(fnt);if(!cc){cc={};netzCache.set(fnt,cc)}return cc[ch]||(cc[ch]=netz0(fnt,ch))}
function netz0(fnt,ch){const r=window.SZ_STL.erzeugeNetz(fnt,ch,100,10),d=r.dreiecke,n=d.length/9,fn=new Float32Array(n*3),karte={};
 const key=i=>Math.round(d[i]*400)+','+Math.round(d[i+1]*400)+','+Math.round(d[i+2]*400),keys=[];
 for(let f=0;f<n;f++){const b=f*9,ux=d[b+3]-d[b],uy=d[b+4]-d[b+1],uz=d[b+5]-d[b+2],vx=d[b+6]-d[b],vy=d[b+7]-d[b+1],vz=d[b+8]-d[b+2];
  const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,l=Math.hypot(nx,ny,nz)||1;fn[f*3]=nx/l;fn[f*3+1]=ny/l;fn[f*3+2]=nz/l;
  for(let k=0;k<3;k++){const kk=key(b+k*3);keys[f*3+k]=kk;(karte[kk]=karte[kk]||[]).push(f)}}
 const out=new Float32Array(n*18);
 for(let f=0;f<n;f++)for(let k=0;k<3;k++){const lst=karte[keys[f*3+k]];let sx=0,sy=0,sz=0;
  for(const g of lst){if(fn[g*3]*fn[f*3]+fn[g*3+1]*fn[f*3+1]+fn[g*3+2]*fn[f*3+2]>0.77){sx+=fn[g*3];sy+=fn[g*3+1];sz+=fn[g*3+2]}}
  const l=Math.hypot(sx,sy,sz)||1,o=(f*3+k)*6;out[o]=d[f*9+k*3];out[o+1]=d[f*9+k*3+1];out[o+2]=d[f*9+k*3+2];out[o+3]=sx/l;out[o+4]=sy/l;out[o+5]=sz/l}
 return{daten:out,n:n*3}}
const VS='attribute vec3 aP;attribute vec3 aN;attribute vec3 aC;attribute float aT;uniform mat4 uVP;uniform mat4 uLVP;varying vec3 vW;varying vec3 vN;varying vec3 vC;varying float vT;varying vec4 vL;'+
'void main(){vW=aP;vN=aN;vC=aC;vT=aT;vL=uLVP*vec4(aP,1.);gl_Position=uVP*vec4(aP,1.);}';
const FS_D='precision highp float;vec4 pk(float d){vec4 e=fract(d*vec4(1.,255.,65025.,16581375.));e-=e.yzww*vec4(1./255.,1./255.,1./255.,0.);return e;}void main(){gl_FragColor=pk(gl_FragCoord.z);}';
const FS=`precision highp float;
varying vec3 vW;varying vec3 vN;varying vec3 vC;varying float vT;varying vec4 vL;
uniform sampler2D uSM;uniform vec3 uEye;uniform vec3 uLd;uniform float uExt;uniform float uRz;uniform float uSMs;uniform vec3 uKey;
float up(vec4 c){return dot(c,vec4(1.,1./255.,1./65025.,1./16581375.));}
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn(p);p*=2.03;a*=.5;}return s;}
float shadow(float nl){
 vec3 sc=vL.xyz/vL.w*.5+.5;if(sc.x<0.||sc.x>1.||sc.y<0.||sc.y>1.)return 1.;
 float dr=sc.z,tx=1./uSMs,bias=(0.8+2.0*(1.-nl))/uRz,rot=hash(gl_FragCoord.xy)*6.2832,bs=0.,bn=0.;
 for(int i=0;i<16;i++){float a=float(i)*2.39996+rot,r=sqrt((float(i)+.5)/16.)*14.*tx;float d=up(texture2D(uSM,sc.xy+vec2(cos(a),sin(a))*r));if(d<dr-bias){bs+=d;bn+=1.;}}
 if(bn<.5)return 1.;
 float db=bs/bn,distMm=(dr-db)*uRz,rad=clamp((distMm*0.32+0.7)/uExt,1.2*tx,18.*tx),vis=0.;
 for(int i=0;i<24;i++){float a=float(i)*2.39996+rot,r=sqrt((float(i)+.5)/24.)*rad;float d=up(texture2D(uSM,sc.xy+vec2(cos(a),sin(a))*r));vis+=(d<dr-bias)?0.:1.;}
 return vis/24.;}
void main(){
 vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;vec3 V=normalize(uEye-vW);
 vec3 alb=pow(vC,vec3(2.2));float spec=0.,shin=20.;float t=vT;
 if(t<.5){alb*=.97+.05*vn(vW.xy*.4+vW.z);}
 else if(t<1.5){float n=fbm(vW.xy*.010+vW.z*.01);alb*=.93+.14*n;alb*=1.+.07*(vn(vW.xy*.9)-.5);alb*=1.+.05*(vn(vW.xy*3.1)-.5);}
 else if(t<2.5){float u=vW.x,v=vW.z,pl=floor(v/140.),off=hash(vec2(pl,3.))*900.,sg=floor((u+off)/1800.),id=hash(vec2(pl,sg));
  float gr=fbm(vec2((u+off)*.004,v*.3+id*10.));alb*=(.78+.42*id)*(.82+.34*gr);
  float ge=min(fract(v/140.),1.-fract(v/140.))*140.,ej=min(fract((u+off)/1800.),1.-fract((u+off)/1800.))*1800.;alb*=.55+.45*smoothstep(0.,3.,ge);alb*=.6+.4*smoothstep(0.,3.,ej);spec=.18;shin=45.;}
 else if(t<3.5){spec=.8;shin=70.;alb*=.9+.2*vn(vW.xy*.5);}
 else if(t<4.5){spec=.2;shin=32.;alb*=.97+.05*vn(vW.xy*2.);}
 else if(t<6.5){float gr=fbm(vec2(vW.x*.006+vW.z*.006,vW.y*.35));alb*=.8+.4*gr;spec=.16;shin=40.;}
 else{vec2 q=vW.xz/300.;float ge=min(min(fract(q.x),1.-fract(q.x)),min(fract(q.y),1.-fract(q.y)))*300.;alb*=(.88+.2*hash(floor(q)))*(.9+.2*fbm(vW.xz*.02));alb*=.45+.55*smoothstep(0.,5.,ge);spec=.1;shin=30.;}
 vec3 L=-uLd;float nl=max(dot(N,L),0.);float sh=nl>0.?shadow(nl):0.;
 float win=1.+.22*clamp(-vW.x/2600.,-1.,1.);
 vec3 sky=vec3(.52,.58,.68)*.58,gnd=vec3(.50,.42,.34)*.34;vec3 amb=mix(gnd,sky,N.y*.5+.5);
 float ao=1.;if(N.y>.5){ao=.62+.38*smoothstep(0.,650.,vW.z);}else{ao=.72+.28*smoothstep(0.,450.,vW.y);}
 vec3 key=uKey*nl*sh*win;vec3 fill=vec3(.9,.92,1.)*max(dot(N,normalize(vec3(.25,.25,1.))),0.)*.16;
 vec3 col=alb*(amb*ao+key+fill);
 vec3 H=normalize(L+V);col+=uKey*pow(max(dot(N,H),0.),shin)*spec*nl*sh;
 col=1.-exp(-col*1.25);col=pow(col,vec3(1./2.2));
 gl_FragColor=vec4(col,1.);}`;
async function rendern(sz){W=sz.w||1200;H=Math.round(W*.625);SS=sz.ss||1.5;
 const cv=document.createElement('canvas');cv.width=W*SS;cv.height=H*SS;
 const gl=cv.getContext('webgl',{antialias:true,alpha:false,preserveDrawingBuffer:true});if(!gl)throw new Error('webgl');
 const M=new Mesh();await sz.bauen(M);
 const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw gl.getShaderInfoLog(o);return o};
 const prog=(v,f)=>{const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,v));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,f));gl.linkProgram(p);return p};
 const pd=prog(VS,FS_D),pm=prog(VS,FS);
 const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(M.d),gl.STATIC_DRAW);const n=M.d.length/10;
 const attr=p=>{const S=40;[['aP',3,0],['aN',3,12],['aC',3,24],['aT',1,36]].forEach(([nm,sz,o])=>{const l=gl.getAttribLocation(p,nm);if(l>=0){gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,sz,gl.FLOAT,false,S,o)}})};
 const ld=sz.licht,L=ld.map(v=>v/Math.hypot(...ld)),C=sz.mitte,E=sz.ausdehnung,DIST=6000;
 const lvp=M4.mal(M4.ortho(-E,E,-E,E,100,DIST*2),M4.blick([C[0]-L[0]*DIST,C[1]-L[1]*DIST,C[2]-L[2]*DIST],C,[0,1,0]));
 // Schattenkarte
 const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,SM,SM,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
 [[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]].forEach(([a,b])=>gl.texParameteri(gl.TEXTURE_2D,a,b));
 const fb=gl.createFramebuffer(),rb=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,rb);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,SM,SM);
 gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,rb);
 gl.useProgram(pd);attr(pd);gl.uniformMatrix4fv(gl.getUniformLocation(pd,'uVP'),false,new Float32Array(lvp));gl.uniformMatrix4fv(gl.getUniformLocation(pd,'uLVP'),false,new Float32Array(lvp));
 gl.viewport(0,0,SM,SM);gl.clearColor(1,1,1,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.drawArrays(gl.TRIANGLES,0,n);
 // Hauptbild
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W*SS,H*SS);gl.clearColor(.8,.8,.8,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 gl.useProgram(pm);attr(pm);const U=k=>gl.getUniformLocation(pm,k);
 const vp=M4.mal(M4.persp(sz.fov*Math.PI/180,W/H,100,30000),M4.blick(sz.auge,sz.ziel,[0,1,0]));
 gl.uniformMatrix4fv(U('uVP'),false,new Float32Array(vp));gl.uniformMatrix4fv(U('uLVP'),false,new Float32Array(lvp));
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.uniform1i(U('uSM'),0);
 gl.uniform3f(U('uEye'),...sz.auge);gl.uniform3f(U('uLd'),...L);gl.uniform1f(U('uExt'),2*E);gl.uniform1f(U('uRz'),DIST*2-100);gl.uniform1f(U('uSMs'),SM);gl.uniform3f(U('uKey'),...(sz.keyFarbe||[1.9,1.72,1.5]));
 gl.drawArrays(gl.TRIANGLES,0,n);
 // Nachbearbeitung
 const out=document.createElement('canvas');out.width=W;out.height=H;const c=out.getContext('2d');c.imageSmoothingQuality='high';c.drawImage(cv,0,0,W,H);
 const v=c.createRadialGradient(W/2,H/2,H*.35,W/2,H/2,W*.72);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.28)');c.fillStyle=v;c.fillRect(0,0,W,H);
 const g=document.createElement('canvas');g.width=g.height=256;const gx=g.getContext('2d'),gd=gx.createImageData(256,256);for(let i=0;i<gd.data.length;i+=4){const q=Math.random()*255;gd.data[i]=gd.data[i+1]=gd.data[i+2]=q;gd.data[i+3]=255}gx.putImageData(gd,0,0);
 c.globalCompositeOperation='overlay';c.globalAlpha=.07;c.fillStyle=c.createPattern(g,'repeat');c.fillRect(0,0,W,H);c.globalAlpha=1;c.globalCompositeOperation='source-over';
 const url=out.toDataURL('image/jpeg',.86);const lc=gl.getExtension('WEBGL_lose_context');if(lc)lc.loseContext();return url}

function brSumme(fnt,t){let b=0;for(const ch of t)b+=(fnt.g[ch]||fnt.g[' ']||[fnt.upm*.3])[0];return b*100/fnt.cap}
function groesse(o,zielB,maxH,minH){const h=zielB/brSumme(o.fnt,o.text)*100;return Math.max(minH,Math.min(maxH,h))}
function busch(M,x,y,z,r,seed){let a=seed;const R=()=>{a=(a*16807)%2147483647;return a/2147483647};const g=['#2f6b3a','#3b7d42','#4a8f52','#2a5f34','#5aa05a'];
 for(let i=0;i<90;i++){const u=R()*6.283,v=Math.acos(2*R()-1),d=r*(.35+.65*Math.cbrt(R()));M.sph(x+Math.sin(v)*Math.cos(u)*d,y+Math.cos(v)*d*.9,z+Math.sin(v)*Math.sin(u)*d,r*(.16+.12*R()),g[Math.floor(R()*5)],0,10,8)}}
const SZ={
haustuer:o=>({fov:40,auge:[-450,1150,3700],ziel:[0,1080,0],licht:[.55,-.5,-.67],mitte:[0,1100,300],ausdehnung:2600,
 async bauen(M){const wand='#d8d2c6',tuer=o.hell?'#2e3b3f':'#e4e2dc',fuell=o.hell?'#34464b':'#d4d2cb',rahmen=o.hell?'#e9e7e2':'#8d9296';
  M.box(0,-50,1500,9000,100,4800,'#8f8c86',7);
  M.box(-1780,1500,-200,2440,3000,400,wand,1);M.box(1780,1500,-200,2440,3000,400,wand,1);M.box(0,2560,-200,1120,880,400,wand,1);
  M.box(0,1050,-135,1040,2100,50,tuer,0);
  M.box(-540,1060,-135,40,2120,70,rahmen,0);M.box(540,1060,-135,40,2120,70,rahmen,0);M.box(0,2120,-135,1120,40,70,rahmen,0);
  M.box(0,1850,-104,800,430,12,fuell,0);M.box(0,1190,-104,800,560,12,fuell,0);M.box(0,520,-104,800,560,12,fuell,0);
  M.box(380,1030,-72,26,720,26,'#c9ced3',3);M.box(380,700,-90,18,18,40,'#c9ced3',3);M.box(380,1360,-90,18,18,40,'#c9ced3',3);
  M.box(-120,1500,-97,260,34,6,'#b8bcc2',3);
  M.box(0,10,330,900,20,520,'#5b5750',0);
  M.cyl(-900,0,330,150,115,360,'#b5653f',0,32);busch(M,-900,640,330,230,7);
  const aufTuer=brSumme(o.fnt,o.text)*o.h/100<=740;
  await M.letters({text:o.text,fnt:o.fnt,h:o.h,d:o.d,x:aufTuer?0:1150,y:aufTuer?1850:1500,z:aufTuer?-98:0,farben:o.farben||[o.farbe]});
  if(aufTuer)await M.letters({text:'14',fnt:o.fnt,h:100,d:8,x:860,y:1500,z:0,farben:['#2b2e35']});}}),
kinderzimmer:o=>({fov:40,auge:[-350,1150,3400],ziel:[0,1130,0],licht:[.55,-.45,-.7],mitte:[0,1100,300],ausdehnung:2400,
 async bauen(M){M.box(0,1500,-100,9000,3000,200,o.hell?'#46606a':'#cfe6dc',1);M.box(0,-50,1500,9000,100,4400,'#b08a5e',2);M.box(0,45,10,9000,90,20,'#f4f2ee',0);
  M.box(1150,350,220,900,700,440,'#c9a46e',6);M.box(1150,360,445,860,20,6,'#8b6a3f',6);
  M.box(900,780,220,150,150,150,'#e0589a',0);M.box(1100,745,200,120,120,120,'#5fb4e0',0);M.box(1320,730,230,200,90,160,'#f2c431',0);
  M.sph(1270,880,240,60,'#a47148',0);M.sph(1270,960,240,42,'#a47148',0);
  M.cyl(-1350,0,250,16,16,1500,'#444a52',3,24);M.cyl(-1350,0,250,120,120,24,'#444a52',3,32);M.cyl(-1350,1450,250,170,115,260,'#f2e6c8',0,40);
  await M.letters({text:o.text,fnt:o.fnt,h:o.h,d:o.d,x:-100,y:1450,z:0,farben:o.farben||[o.farbe]});}}),
wohnzimmer:o=>({fov:40,auge:[-500,1100,3700],ziel:[0,1000,0],licht:[.55,-.45,-.7],mitte:[0,1000,300],ausdehnung:2400,
 async bauen(M){M.box(0,1500,-100,9000,3000,200,o.hell?'#4a4e56':'#ddd7cd',1);M.box(0,-50,1500,9000,100,4400,'#a67c52',2);M.box(0,45,10,9000,90,20,'#f4f2ee',0);
  M.box(0,430,215,2000,540,430,'#a9794c',6);[-950,950].forEach(x=>{M.box(x,80,60,40,160,40,'#2b2b2b',0);M.box(x,80,370,40,160,40,'#2b2b2b',0)});
  [-333,333].forEach(x=>M.box(x,430,432,6,500,4,'#6e4a2a',0));[-170,170,500].forEach(x=>M.box(x,640,438,60,10,10,'#d8d4cc',3));
  M.cyl(650,700,220,95,50,330,'#e9e5dc',0,40);M.cyl(650,1030,220,50,36,60,'#e9e5dc',0,40);
  M.cyl(-720,700,200,70,70,20,'#2b2b2b',0,32);M.cyl(-720,720,200,16,16,210,'#2b2b2b',0,16);M.cyl(-720,900,200,150,115,230,'#f1ece1',0,40);
  await M.letters({text:o.text,fnt:o.fnt,h:o.h,d:o.d,x:0,y:1500,z:0,farben:o.farben||[o.farbe]});}}),
buero:o=>({fov:40,auge:[600,1150,3700],ziel:[0,1050,0],licht:[.55,-.45,-.7],mitte:[0,1050,300],ausdehnung:2500,
 async bauen(M){M.box(0,1500,-100,9000,3000,200,o.hell?'#3a3f46':'#dcdcd8',1);M.box(0,-50,1500,9000,100,4400,'#6c6f74',7);M.box(0,45,10,9000,90,20,o.hell?'#2c3036':'#bdbdb8',0);
  M.box(0,500,500,2200,1000,500,'#ecebe7',0);M.box(0,1020,500,2340,40,580,'#c9a46e',6);M.box(0,60,760,2100,40,6,'#bfc3c8',3);
  M.cyl(1600,0,300,170,140,420,'#2b2e35',0,40);busch(M,1600,760,300,260,11);
  await M.letters({text:o.text,fnt:o.fnt,h:o.h,d:o.d,x:0,y:1700,z:0,farben:o.farben||[o.farbe]});}})
};
window.SZ_SZENEN={teile:function(fnt,text){const f100=100/fnt.cap;let x=0;const r=[];[...text].forEach((ch,i)=>{const g=fnt.g[ch]||fnt.g[' ']||[fnt.upm*.3,''];if(g[1])r.push({i:i,x:x*f100,m:netz(fnt,ch)});x+=g[0]});return{teile:r,breite:x*f100}},rendern:function(name,o,w,ss){const s=SZ[name](o);s.w=w;s.ss=ss;return rendern(s)}};
})();
