// 공간(바닥·하늘)과 구조물 렌더. 소품·정령은 기존 셰이더(P)가 같은 깊이 버퍼에 이어서 그림
//   바닥: meadow 초원 / water 물 / cloud 구름.  하늘: 뭉게구름·초승달 켜고 끔
//   저장: {id:'space', x:0, y:0, m:{g, c, n}} — 소품 목록 맨 앞에 같이 들어가서 되돌리기도 됨
const TU = { N: 16, C: 17, SEA: 18, RF: 19, CL: 20, VO: 21, N3: 22, CL2: 23, DP: 24 };
g.getExtension('EXT_color_buffer_float') || g.getExtension('EXT_color_buffer_half_float');
let NORM_READY = false;
function stex(unit, w, h, ifmt, fmt, ty, data, rep = true, mip = false) {
  const t = g.createTexture();
  g.activeTexture(g.TEXTURE0 + unit);
  g.bindTexture(g.TEXTURE_2D, t);
  g.pixelStorei(g.UNPACK_ALIGNMENT, 1);
  g.texImage2D(g.TEXTURE_2D, 0, ifmt, w, h, 0, fmt, ty, data);
  g.pixelStorei(g.UNPACK_ALIGNMENT, 4);
  const q = rep ? g.REPEAT : g.CLAMP_TO_EDGE;
  for (const [a, b] of [
    [g.TEXTURE_WRAP_S, q],
    [g.TEXTURE_WRAP_T, q],
    [g.TEXTURE_MAG_FILTER, g.LINEAR],
    [g.TEXTURE_MIN_FILTER, mip ? g.LINEAR_MIPMAP_LINEAR : g.LINEAR],
  ])
    g.texParameteri(g.TEXTURE_2D, a, b);
  if (mip && data) g.generateMipmap(g.TEXTURE_2D);
  g.activeTexture(g.TEXTURE7);
  return t;
}
// 공용 무늬: 물결 기울기(rg)+얼룩(b), 물결 빛
function noiseTextures() {
  if (NORM_READY) return;
  NORM_READY = true;
  const n = 256,
    R = SRNG(77),
    wv = [];
  for (let i = 0; i < 26; i++) {
    const a = R() * 6.283,
      k = 1 + Math.pow(R(), 1.6) * 11,
      x = Math.round(cos(a) * k),
      y = Math.round(sin(a) * k);
    if (x || y) wv.push([(x * T) / n, (y * T) / n, R() * 6.28, 1 / Math.pow(hypot(x, y), 1.15)]);
  }
  const F = new Float32Array(n * n);
  for (const [a, b, c0, d] of wv)
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) F[y * n + x] += sin(a * x + b * y + c0) * d;
  const lat = k => {
      const a = new Float32Array(k * k);
      for (let i = 0; i < k * k; i++) a[i] = R();
      return (x, y) => {
        x = (x / n) * k;
        y = (y / n) * k;
        const i = Math.floor(x),
          j = Math.floor(y);
        let u = x - i,
          w = y - j;
        u = u * u * (3 - 2 * u);
        w = w * w * (3 - 2 * w);
        const q = (p, r) => a[(r % k) * k + (p % k)];
        return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - w) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * w;
      };
    },
    L = [6, 13, 29, 61, 120].map(lat);
  const d = new Uint8Array(n * n * 4),
    S = (x, y) => F[((y + n) % n) * n + ((x + n) % n)];
  let mx = 0;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) mx = Math.max(mx, abs(S(x + 1, y) - S(x - 1, y)));
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = (y * n + x) * 4;
      d[i] = 127.5 + 127.5 * clamp(((S(x + 1, y) - S(x - 1, y)) / mx) * 1.2, -1, 1);
      d[i + 1] = 127.5 + 127.5 * clamp(((S(x, y + 1) - S(x, y - 1)) / mx) * 1.2, -1, 1);
      d[i + 2] = 255 * (L[0](x, y) * 0.34 + L[1](x, y) * 0.26 + L[2](x, y) * 0.18 + L[3](x, y) * 0.13 + L[4](x, y) * 0.09);
      d[i + 3] = 255;
    }
  stex(TU.N, n, n, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, d, true, true);
  const C = new Float32Array(n * n),
    KK = 15;
  for (let y = 0; y < n * 3; y++)
    for (let x = 0; x < n * 3; x++) {
      const a = x / 3,
        b = y / 3,
        i = Math.floor(a),
        j = Math.floor(b),
        p = ((Math.floor(a + (S(i + 1, j) - S(i - 1, j)) * KK) % n) + n) % n,
        q = ((Math.floor(b + (S(i, j + 1) - S(i, j - 1)) * KK) % n) + n) % n;
      C[q * n + p]++;
    }
  const o = new Uint8Array(n * n);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      let s = 0;
      for (let j = -1; j < 2; j++)
        for (let i = -1; i < 2; i++) s += C[((y + j + n) % n) * n + ((x + i + n) % n)] * (i || j ? (i && j ? 1 : 2) : 4);
      o[y * n + x] = Math.min(255, Math.pow(s / 16 / 9, 1.25) * 46);
    }
  stex(TU.C, n, n, g.R8, g.RED, g.UNSIGNED_BYTE, o, true, true);
}

// ---------- 셰이더 ----------
const SP_COM = `uniform mat4 VP;uniform vec4 cam,view;uniform float time,mir;`;
const SP_F =
  SP_COM +
  `
out vec4 frag;uniform float HEIGHT,aspect,foc,night,cloudAmt,mist,stars,csOn,ridge,bigC,moonOn,cutY,wet;uniform vec4 hero,headC;
uniform highp sampler2DShadow sun,cshadow;uniform vec3 csX,csY,csZ,csC,csS;uniform sampler2D ntex,ctex,cloudT;
uniform float snowK;uniform vec3 sunL,litC,ambU,fogC,skyZ,skyH,sunC,sunD,moonD,mtnC,eye;uniform vec2 shOff,shC;uniform float shY;vec3 ambC;
uniform int sN;uniform vec4 sB[4],sC[4];uniform vec3 sA[4];
${SKY_GLSL}
float charShadow(vec3 w){if(csOn<.5)return 1.;vec3 q0=w-cam.xyz;float v0=dot(q0.xz,view.yx);vec3 e=vec3(dot(q0.xz,vec2(view.x,-view.y)),q0.y*view.w-v0*view.z,-(cam.w-q0.y*view.z-v0*view.w));vec3 d=e-csC,q=vec3(dot(d,csX),dot(d,csY),dot(d,csZ))*csS;if(abs(q.x)>.98||abs(q.y)>.98)return 1.;
 vec2 uv=q.xy*.5+.5,o=vec2(.0011,.0005);float z=q.z*.5+.5-.003;return (texture(cshadow,vec3(uv+o,z))+texture(cshadow,vec3(uv-o,z))+texture(cshadow,vec3(uv+vec2(-o.y,o.x),z))+texture(cshadow,vec3(uv-vec2(-o.y,o.x),z)))*.25;}
float sunAt(vec3 p,float far){p.y-=shY;vec2 uv=(p.xz+shOff*p.y+shC)/56.+.5;float m=max(abs(uv.x-.5),abs(uv.y-.5));if(m>.494)return far;float d=.5-.045*p.y-.0014;
 float s=(texture(sun,vec3(uv+vec2(.0006,.00025),d))+texture(sun,vec3(uv-vec2(.0006,.00025),d))+texture(sun,vec3(uv+vec2(-.00025,.0006),d))+texture(sun,vec3(uv-vec2(-.00025,.0006),d)))*.25;return mix(s,far,smoothstep(.44,.494,m));}
vec3 lin(vec3 c){return pow(max(c,0.),vec3(2.2));}
vec3 sunLin(){return lin(litC)*1.75*smoothstep(-.02,.16,sunL.y);}
vec3 skyLin(){return mix(lin(skyH)*.60,lin(skyZ)*.95,.38)+vec3(.012,.016,.03);}
uniform float expK;vec3 disp(vec3 c){c*=mix(1.12,4.2,night)*expK;c=max(mix(vec3(dot(c,vec3(.25,.65,.10))),c,1.16),0.);c=(c*(2.51*c*.62+.03))/(c*(2.43*c*.62+.59)+.14);c=pow(clamp(c,0.,1.),vec3(.4545));return c*(1.-.07*smoothstep(.75,1.,c));}
float fogAt(float dist,float y){float f=smoothstep(10.,88.,dist);f=pow(f,1.5);float m=mist*exp(-max(y+.3,0.)*.85)*smoothstep(3.,24.,dist);return clamp(f*f*(3.-2.*f)*.95+m*.75,0.,1.);}
float caus(vec2 p,float t){vec2 w=(texture(ntex,p*.13+t*.01).rg-.5)*.35;float a=texture(ctex,p*.43+w+vec2(t*.031,t*.019)).r,b=texture(ctex,p*.39-w+vec2(-t*.024,t*.028)+.37).r;return min(a,b);}
float grid(vec2 p,float w){vec2 f=fwidth(p)*1.1+1e-5,q=abs(fract(p-.5)-.5);vec2 l=1.-smoothstep(vec2(w)-f*.5,vec2(w)+f,q);l*=min(vec2(1.),w*2.6/f+.12);return max(l.x,l.y);}
`;
const V_BOX = `${SP_COM}
layout(location=0)in vec3 pos;layout(location=1)in vec4 nm;layout(location=2)in vec3 isky;layout(location=3)in vec4 isun;uniform vec4 xf;uniform vec3 off;uniform float depthBias;out vec3 W,Lp,Is,Iu;out float Vi;flat out vec3 N,Nl;flat out float M;
void main(){Lp=pos+off;Nl=nm.xyz/127.;M=nm.w;Is=isky;Iu=isun.xyz;Vi=isun.w;float c=xf.z,s=xf.w;W=vec3(xf.x+c*Lp.x+s*Lp.z,Lp.y,xf.y-s*Lp.x+c*Lp.z);N=vec3(c*Nl.x+s*Nl.z,Nl.y,-s*Nl.x+c*Nl.z);vec3 p=W;if(mir>.5)p.y=-p.y;gl_Position=VP*vec4(p,1.);gl_Position.z+=depthBias*gl_Position.w;}`;
const F_BOX = `${SP_F}
in vec3 W,Lp,Is,Iu;in float Vi;flat in vec3 N,Nl;flat in float M;uniform float baseY,selHL;uniform vec4 xf;
void main(){ambC=ambU;if(mir>.5&&W.y<0.)discard;if(Lp.y>cutY)discard;
 vec3 V=normalize(eye-W);float dist=length(eye-W);
 if(cutY<40.&&dot(N,V)<0.){frag=vec4(mix(disp(vec3(.62)*(skyLin()*.8+sunLin()*.35)),fogC,0.),1.);return;} // 꾸밀 때 잘린 단면
 vec3 n=Nl;vec2 uv=abs(Nl.x)>.5?Lp.zy:abs(Nl.y)>.5?Lp.xz:Lp.xy;vec3 al=vec3(.86);float spec=0.,gl=20.;
 #define BUMP(b) (abs(Nl.x)>.5?vec3(0,b.y,b.x):abs(Nl.y)>.5?vec3(b.x,0,b.y):vec3(b.x,b.y,0))
 if(M<.5){float a=abs(Nl.y)>.5?.5:texture(ntex,uv*vec2(.9,.16)).b,b=texture(ntex,uv*.23+.3).b,c=texture(ntex,uv*vec2(2.7,.9)).b;al=vec3(.88,.875,.86)*(.925+.06*a+.07*b)*(.97+.05*c);vec2 bp=((texture(ntex,uv*vec2(1.7,.8)).rg-.5)*.5+(texture(ntex,uv*3.1).rg-.5)*.28)*exp(-dist*.12);n=normalize(Nl+BUMP(bp)*.24);spec=.03;}
 else if(M<1.5){vec2 q=uv/.205;float l=grid(q,.028),h=fract(sin(dot(floor(q),vec2(12.9,78.2)))*43758.5);al=mix(vec3(.87,.90,.88)*(.95+.07*h),vec3(.30,.40,.40),l*.82);vec2 bp=(vec2(h,fract(h*7.3))-.5)*.05*exp(-dist*.1);n=normalize(Nl+BUMP(bp));spec=.5*(1.-l);gl=90.;}
 else if(M<2.5){float b=texture(ntex,uv*.11).b,c=texture(ntex,uv*vec2(.5,.06)).b;al=vec3(.90,.90,.905)*(.93+.07*b+.05*c);}
 else{vec2 q=uv/vec2(.62,.34);q.x+=.5*mod(floor(q.y),2.);float l=grid(q,.02),h=fract(sin(dot(floor(q),vec2(12.9,78.2)))*43758.5);al=mix(vec3(.80,.81,.84)*(.90+.12*h),vec3(.5,.53,.58),l*.7);}
 if(snowK>.01&&Nl.y>.5)al=mix(al,vec3(.92,.94,.97),snowK*smoothstep(.34,.72,Is.g+.25*(texture(ntex,uv*.35).b-.5)));
 float dn=dot(n,Nl)-1.,up=n.y-Nl.y;n=vec3(xf.z*n.x+xf.w*n.z,n.y,-xf.w*n.x+xf.z*n.z);
 vec3 S=sunLin(),K0=skyLin();float g0=dot(N,sunL),nl=max(dot(n,sunL),0.)*step(0.,g0);
 float sh=g0>0.?sunAt(W+N*.035,Vi):0.;sh*=charShadow(W+N*.03);
 float light=mix(1.,smoothstep(.36,.70,fb3(W.xz*.126+vec2(time*.026,0.))),cloudAmt*.55);
 vec3 I=max(Is,0.)*K0+max(Iu,0.)*S*light;
 vec3 hq=hero.xyz+vec3(0.,.4,0.)-W;float hr=length(hq);float hao=1.-.45*max(dot(N,hq/hr),0.)*smoothstep(1.1,.25,hr);
 vec3 c=al*(I*(1.+.28*dn+.35*up)*hao+S*nl*sh*light);
 if(wet>.5&&W.y>0.){ // 물에 튕긴 햇빛이 벽과 천장에서 일렁임
  float sy=max(sunL.y,.12);vec3 D=vec3(sunL.x,-sy,sunL.z);float nd=max(dot(N,D),0.);vec2 Q=W.xz+D.xz*(W.y/sy)*.42;
  if(nd>0.){vec2 lq=vec2(xf.z*Q.x-xf.w*Q.y,xf.w*Q.x+xf.z*Q.y);float s=sunAt(vec3(Q.x,.03,Q.y),0.),k=caus(vec2(lq.x*1.25,lq.y*.62),time*1.3);c+=al*S*nd*s*.55*(.05+4.2*k*k+1.1*k)*exp(-W.y*.10);}
  c*=mix(vec3(.72,.84,.82),vec3(1.),smoothstep(.0,.16,W.y+.03*sin((Lp.x+Lp.z)*3.+time)));}
 if(spec>0.){vec3 R=reflect(-V,n);float f=pow(1.-max(dot(n,V),0.),5.);vec3 e=R.y>0.?mix(lin(skyH)*.6,lin(skyZ)*.95,sqrt(R.y)):I*.5;c+=spec*(.05+.6*f)*mix(I,e,.55)+spec*S*sh*pow(max(dot(R,sunL),0.),gl*3.)*2.;}
 vec3 o=disp(c);o+=selHL*(vec3(1.,.96,.88)*.35*pow(1.-max(dot(n,V),0.),2.)+.05);
 float dz=dot(W-cam.xyz,vec3(0.)-vec3(view.y*view.w,view.z,view.x*view.w));frag=vec4(mix(o,fogC,fogAt(dz,W.y)),1.);}`;
// 물: 안쪽이면 바닥 타일·돌판이 굴절돼 보이고, 바깥은 깊은 바다
const V_WAT = `${SP_COM}
layout(location=0)in vec3 pos;out vec3 W;void main(){W=vec3(pos.x+cam.x,0.,pos.z+cam.z);gl_Position=VP*vec4(W,1.);}`;
const F_WAT = `${SP_F}
in vec3 W;uniform sampler2D refl;uniform vec4 sD[4];uniform vec2 rsz;
float ln(vec2 p){vec2 f=fwidth(p)+1e-5,q=abs(fract(p-.5)-.5);vec2 l=1.-smoothstep(vec2(.016),vec2(.026)+f*1.2,q);return max(l.x,l.y)*min(1.,.09/max(f.x,f.y)+.1);}
void main(){ambC=ambU;vec3 V=eye-W;float d=length(V);V/=d;vec2 p=W.xz;int id=-1;vec2 lp=p;vec4 B=vec4(0.,0.,1.,0.);
 for(int i=0;i<4;i++){if(i>=sN)break;vec2 q=p-sB[i].xy;vec2 l=vec2(sB[i].z*q.x-sB[i].w*q.y,sB[i].w*q.x+sB[i].z*q.y);if(abs(l.x)<sC[i].x&&l.y>sC[i].y&&l.y<sC[i].z){id=i;lp=l;B=sB[i];break;}}
 bool ins=id>=0;float iw=0.;if(ins)iw=smoothstep(0.,1.1,min(lp.y-sC[id].y,sC[id].z-lp.y))*smoothstep(0.,.10,sC[id].x-abs(lp.x));vec2 g=(texture(ntex,p*vec2(.21,.13)+time*vec2(.012,.02)).rg-.5)*1.1+(texture(ntex,p*vec2(.55,.37)-time*vec2(.021,.013)).rg-.5)*.62+(texture(ntex,p*vec2(1.3,.9)+time*vec2(-.03,.04)).rg-.5)*.22;
 g*=ins?.62:.80*mix(1.,.45,smoothstep(8.,120.,d));
 vec2 hd=p-hero.xz;float hr=length(hd)+1e-3;g+=hd/hr*sin(hr*13.-time*6.5)*exp(-hr*1.5)*(.10+1.1*hero.w)*smoothstep(.05,.3,hr); // 정령 둘레의 잔물결
 vec3 n=normalize(vec3(g.x*.34,1.,g.y*.34));float nv=max(dot(n,V),0.),F=.02+.98*pow(1.-nv,5.);F=min(F,.88);
 vec3 Rf=reflect(-V,n);Rf.y=abs(Rf.y);vec3 rf=sky(normalize(Rf));
 vec2 uv=gl_FragCoord.xy/rsz,di=vec2(dot(n.xz,vec2(view.x,-view.y)),-dot(n.xz,view.yx)*1.6)*vec2(1./aspect,1.)*.34/(1.+d*.05);vec4 r4=texture(refl,clamp(uv+di,.002,.998));rf=rf*(1.-r4.a)+r4.rgb;
 vec3 hc=headC.xyz-W;float ht=dot(hc,Rf);float hk=ht>0.?smoothstep(headC.w*1.06,headC.w*.86,length(hc-Rf*ht)):0.;rf=mix(rf,vec3(.80,.76,.70)*(ambC*.8+litC*.35),hk*.85);
 vec3 rd=refract(-V,n,.752);vec3 S=sunLin(),K0=skyLin(),c;float sh=sunAt(W+vec3(0,.02,0),1.)*charShadow(W+vec3(0,.01,0));
 float light=mix(1.,smoothstep(.36,.70,fb3(p*.126+vec2(time*.026,0.))),cloudAmt*.45);
 if(ins){vec4 D=sD[id];float fl=-sC[id].w;vec3 l=vec3(B.z*rd.x-B.w*rd.z,rd.y,B.w*rd.x+B.z*rd.z),L0=vec3(lp.x,0.,lp.y);
  float s=fl/l.y;vec3 h=L0+l*s,N=vec3(0,1,0);float hw=sC[id].x,sx=((l.x>0.?hw:-hw)-L0.x)/l.x;if(sx<s){s=sx;h=L0+l*s;N=vec3(l.x>0.?-1.:1.,0,0);}
  float ze=l.z>0.?sC[id].z:sC[id].y,sz=(ze-L0.z)/l.z;if(D.w<.5&&sz<s&&sz>0.){s=sz;h=L0+l*s;N=vec3(0,0,l.z>0.?-1.:1.);}
  vec3 a;if(D.w>.5){vec2 q=N.y>.5?h.xz:h.zy;a=mix(vec3(.80,.88,.84),vec3(.10,.24,.22),ln(q/.30)*.9);}
  else{vec2 q=h.xz*.62,i0=floor(q),f=q-i0;float m1=9.,m2=9.,sd=0.;for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 o=vec2(i,j),r=fract(sin(vec2(dot(i0+o,vec2(127.1,311.7)),dot(i0+o,vec2(269.5,183.3))))*43758.5);float e=length(o+r-f);if(e<m1){m2=m1;m1=e;sd=r.x;}else m2=min(m2,e);}
   a=vec3(.62,.72,.74)*(.55+.55*sd)*(.6+.5*texture(ntex,h.xz*.35).b);a=mix(vec3(.05,.12,.16),a,smoothstep(.015,.07,m2-m1));if(N.y<.5)a=vec3(.55,.62,.68);}
  vec3 hw3=vec3(B.x+B.z*h.x+B.w*h.z,h.y,B.y-B.w*h.x+B.z*h.z),ls=refract(-sunL,vec3(0,1,0),.752);vec2 Q=hw3.xz-ls.xz*(h.y/ls.y);float s2=sunAt(vec3(Q.x,.02,Q.y),0.)*light;
  vec3 ir=K0*sA[id]*.62;c=a*(ir+S*s2*max(N.y,.35)*(.28+3.6*caus(h.xz,time)));vec3 ab=exp(-.6*s*(1.-D.rgb)*2.2);c=c*ab+D.rgb*(ir*.95+S*sh*.22)*(1.-exp(-.75*s));
 }else c=vec3(0.);
 if(iw<.999){vec3 deep=mix(vec3(.05,.27,.52),vec3(.05,.36,.46),smoothstep(60.,4.,d));vec3 co=deep*(K0*.62+S*.08*sh*light)+deep*S*.10*texture(ntex,p*.05).b*smoothstep(50.,3.,d);co*=1.-.35*smoothstep(.55,.15,hr);c=mix(co,c,iw);}
 vec3 col=mix(disp(c),rf,F);col+=litC*sunC*pow(max(dot(reflect(-V,n),sunL),0.),260.)*sh*1.6*step(0.,sunL.y);
 float dz=dot(W-cam.xyz,-vec3(view.y*view.w,view.z,view.x*view.w));frag=vec4(mix(col,skyH,smoothstep(60.,420.,dz)*.92),1.);}`;
const V_FS = `out vec2 U;void main(){vec2 q=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);U=q*.5+.5;gl_Position=vec4(q,0.,1.);}`;
const SPG = {};
function spProg(k, v0, f) {
  const p = g.createProgram();
  compile(p, g.VERTEX_SHADER, v0);
  compile(p, g.FRAGMENT_SHADER, f);
  link(p);
  const loc = {},
    n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) {
    const a = g.getActiveUniform(p, i).name.replace('[0]', '');
    loc[a] = g.getUniformLocation(p, a);
  }
  return (SPG[k] = { p, u: loc });
}
spProg('box', V_BOX, F_BOX);
spProg('wat', V_WAT, F_WAT);
g.useProgram(P);
for (const [k, v0] of [
  ['ntex', TU.N],
  ['cloudT', TU.CL],
  ['picT', 15],
])
  g.uniform1i(u(k), v0);

// ---------- 구조물 메시와 빛 ----------
const ALB = [
    [0.8, 0.79, 0.77],
    [0.8, 0.82, 0.81],
    [0.84, 0.84, 0.85],
    [0.68, 0.69, 0.72],
  ],
  FLOOR_ALB = { meadow: [0.24, 0.29, 0.14], water: [0.22, 0.36, 0.42], cloud: [0.82, 0.83, 0.86] };
const sgbuf = (d, t = g.ARRAY_BUFFER, use = g.STATIC_DRAW) => {
  const b = g.createBuffer();
  g.bindBuffer(t, b);
  g.bufferData(t, d, use);
  return b;
};
function svao(at, ib) {
  const q = g.createVertexArray();
  g.bindVertexArray(q);
  for (const [l, b, n, ty, st, of] of at) {
    g.bindBuffer(g.ARRAY_BUFFER, b);
    g.enableVertexAttribArray(l);
    g.vertexAttribPointer(l, n, ty, false, st, of);
  }
  if (ib) g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, ib);
  g.bindVertexArray(null);
  return q;
}
const isStruct = p => !!STRUCT[p.type];
const GEO = new Map(),
  LIT = new Map();
const ruleKey = p => {
  const m = p.meta;
  return [p.type, r3(m.w), r3(m.h), r3(m.l || 0), m.m, m.sd, p._assemblyY!==undefined?1:0].join();
};
function structCollisionGeometry(p){
  const G = STRUCT[p.type](p.meta);
  // Connected pieces are real elevated volumes: replace ground-deep foundations
  // with their own slab and keep all collision boxes on the same geometry.
  if(p._assemblyY!==undefined)G.boxes=G.boxes.map(b=>({...b,a:[b.a[0],Math.max(-.22,b.a[1]),b.a[2]]}));
  if(G.roof){
    const z0=G.per?-G.per:G.z0,z1=G.per?0:G.z1;
    G.boxes.push(SB(-G.hw,G.hw,-.22,0,z0,z1,p.meta.m));
    if(G.doors)for(const [x,z,dx,dz,w] of G.doors){
      G.boxes.push(dx?SB(x-.38,x,-.22,0,z-w,z+w,p.meta.m):SB(x-w,x+w,-.22,0,z-.38,z,p.meta.m));
    }
  }
  if (G.per) {
    G.z0 = -G.per;
    G.z1 = 0;
  }
  return G;
}
function structGeo(p) {
  const key = ruleKey(p);
  let G = GEO.get(key);
  if (G) return G;
  G=structCollisionGeometry(p);
  G.key=key;
  const Pp = [],
    nn = [],
    idx = [],
    pts = [],
    faces = [],
    bs = G.boxes,
    step = p.type === 'stair' ? 0.55 : 0.36;
  for (const b of bs)
    for (let ax = 0; ax < 3; ax++)
      for (const s of [0, 1]) {
        const w = s ? b.b[ax] : b.a[ax];
        if (ax === 1 && !s && w <= 0) continue;
        const U1 = (ax + 1) % 3,
          V1 = (ax + 2) % 3;
        const lines = k => {
          const a = b.a[k],
            e = b.b[k],
            len = e - a,
            st = Math.max(step, len / 40),
            o = [a, e],
            o2 = k === U1 ? V1 : U1;
          for (let i = 1, n = Math.max(1, Math.round(len / st)); i < n; i++) o.push(a + (len * i) / n);
          if (k === 1 && a < 0 && e > 0) o.push(0, 0.12);
          let cc = 0;
          for (const q of bs) {
            if (q === b || q.a[ax] > w + 0.02 || q.b[ax] < w - 0.02 || q.b[o2] < b.a[o2] || q.a[o2] > b.b[o2]) continue;
            for (const z of [q.a[k], q.b[k]])
              if (z > a + 0.01 && z < e - 0.01) {
                o.push(z);
                if (cc++ < 6) for (const d of [-0.2, -0.06, 0.06, 0.2]) if (z + d > a && z + d < e) o.push(z + d);
              }
          }
          o.sort((x, y) => x - y);
          return o.filter((x, i) => !i || x - o[i - 1] > 0.028 || x === e);
        };
        const lu = lines(U1),
          lv = lines(V1),
          i0 = Pp.length / 3,
          n = [0, 0, 0];
        n[ax] = s ? 1 : -1;
        for (const y of lv)
          for (const x of lu) {
            const q = [0, 0, 0];
            q[ax] = w;
            q[U1] = x;
            q[V1] = y;
            Pp.push(...q);
            nn.push(n[0] * 127, n[1] * 127, n[2] * 127, b.m);
            const e = q.slice(),
              nu = Math.min(0.02, (b.b[U1] - b.a[U1]) * 0.3),
              nv = Math.min(0.02, (b.b[V1] - b.a[V1]) * 0.3);
            e[U1] = clamp(x, b.a[U1] + nu, b.b[U1] - nu);
            e[V1] = clamp(y, b.a[V1] + nv, b.b[V1] - nv);
            pts.push(...e, ...n);
          }
        const m = lu.length;
        for (let j = 0; j < lv.length - 1; j++)
          for (let i = 0; i < m - 1; i++) {
            const center=[0,0,0];center[ax]=w;center[U1]=(lu[i]+lu[i+1])*.5;center[V1]=(lv[j]+lv[j+1])*.5;
            const outer=w+(s?1:-1)*.0001;
            if(bs.some(q=>q!==b&&center[U1]>q.a[U1]+1e-6&&center[U1]<q.b[U1]-1e-6&&center[V1]>q.a[V1]+1e-6&&center[V1]<q.b[V1]-1e-6&&(
              (outer>q.a[ax]&&outer<q.b[ax])||
              (abs((s?q.b[ax]:q.a[ax])-w)<1e-7&&bs.indexOf(q)<bs.indexOf(b))
            )))continue;
            const a = i0 + j * m + i;
            (i + j) % 2 ? idx.push(a, a + 1, a + m, a + 1, a + m + 1, a + m) : idx.push(a, a + 1, a + m + 1, a, a + m + 1, a + m);
          }
        faces.push([i0, m, lv.length]);
      }
  G.n = Pp.length / 3;
  G.faces = faces;
  // 바닥에 닿는 빛의 평균 (풀·물·정령이 안에 들어갔을 때 쓸 값)
  if (G.roof) {
    G.fl0 = pts.length / 6;
    for (let b = 0; b < 10; b++)
      for (let a = 0; a < 5; a++)
        pts.push(((a + 0.5 - 2.5) / 5) * 2 * G.hw * 0.92, 0.1, lerp(G.z0, G.z1, (b + 0.5) / 10), 0, 1, 0);
  }
  G.pts = new Float32Array(pts);
  G.pb = sgbuf(new Float32Array(Pp));
  G.nb = sgbuf(new Int8Array(nn));
  g.bindVertexArray(null);
  G.el = null;
  G.idx = new Uint32Array(idx);
  G.ni = idx.length;
  const e = g.createBuffer();
  const bv = g.createVertexArray();
  g.bindVertexArray(bv);
  g.bindBuffer(g.ARRAY_BUFFER, G.pb);
  g.enableVertexAttribArray(0);
  g.vertexAttribPointer(0, 3, g.FLOAT, false, 0, 0);
  g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, e);
  g.bufferData(g.ELEMENT_ARRAY_BUFFER, G.idx, g.STATIC_DRAW);
  g.bindVertexArray(null);
  G.el = e;
  G.bv = bv;
  GEO.set(key, G);
  return G;
}
// 같은 모양·바닥·해 방향이면 빛도 같이 씀
function structLight(p, G, Ls) {
  const cs = cos(p.yaw),
    sn = sin(p.yaw),
    L = [cs * Ls[0] - sn * Ls[2], Ls[1], sn * Ls[0] + cs * Ls[2]],
    k0 = G.key + '|' + Space.ground;
  let q = p._lit;
  if (!q || q.k0 !== k0) {
    // 방향이 비슷한 기존 계산이 있으면 재사용
    q = [...(LIT.get(k0) || [])].find(e => !e.owner || e.owner === p || !Props.list.includes(e.owner)) || newLit(k0, G);
    q.owner = p;
    p._lit = q;
  }
  if (!q.asked || q.asked[0] * L[0] + q.asked[1] * L[1] + q.asked[2] * L[2] < 0.9975) {
    if (!q.pend && !p._drag && !p._turn) {
      q.asked = L;
      q.L = L;
      q.pend = true;
      const bl = [];
      for (let k = G.per ? -2 : 0; k <= (G.per ? 2 : 0); k++)
        for (const b of G.boxes)
          bl.push(b.a[0], b.a[1] - k * G.rise, b.a[2] + k * G.per, b.b[0], b.b[1] - k * G.rise, b.b[2] + k * G.per, b.m);
      Bake.ask(
        {
          bx: new Float32Array(bl),
          pts: G.pts,
          sun: L[1] > 0.02 ? L : [0, -1, 0],
          alb: ALB,
          fa: G.rise ? null : FLOOR_ALB[Space.ground],
        },
        (o, done) => litGot(q, G, o),
      );
    }
  }
  return q;
}
function newLit(k0, G) {
  const n = G.n,
    D = new Float32Array(n * 7);
  for (let i = 0; i < n; i++)
    D.set(G.roof ? [0.34, 0.36, 0.38, 0.05, 0.05, 0.05, 1] : [0.7, 0.7, 0.72, 0.04, 0.04, 0.04, 1], i * 7);
  const b = sgbuf(D, g.ARRAY_BUFFER, g.DYNAMIC_DRAW),
    q = { k0, L: [0, 1, 0], D, to: null, t: 1, b, avg: G.roof ? [0.4, 0.42, 0.42] : [1, 1, 1], avgS: [0.05, 0.05, 0.05] };
  q.vao = svao(
    [
      [0, G.pb, 3, g.FLOAT, 0, 0],
      [1, G.nb, 4, g.BYTE, 0, 0],
      [2, b, 3, g.FLOAT, 28, 0],
      [3, b, 4, g.FLOAT, 28, 12],
    ],
    G.el,
  );
  if (!LIT.has(k0)) LIT.set(k0, new Set());
  LIT.get(k0).add(q);
  return q;
}
function litGot(q, G, o) {
  const n = G.n,
    S = 7;
  for (const [i0, w, h] of G.faces)
    for (let it = 0; it < 6; it++) {
      let any = 0;
      const set = [];
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const k = (i0 + y * w + x) * S;
          if (o[k] >= 0) continue;
          any = 1;
          let c0 = 0;
          const a = [0, 0, 0, 0, 0, 0, 0];
          for (const [dx0, dy0] of [
            [-1, 0],
            [1, 0],
            [0, -1],
            [0, 1],
          ]) {
            const X1 = x + dx0,
              Y1 = y + dy0;
            if (X1 < 0 || Y1 < 0 || X1 >= w || Y1 >= h) continue;
            const e = (i0 + Y1 * w + X1) * S;
            if (o[e] >= 0) {
              c0++;
              for (let j = 0; j < 7; j++) a[j] += o[e + j];
            }
          }
          if (c0) set.push([k, a.map(v0 => v0 / c0)]);
        }
      for (const [k, a] of set) o.set(a, k);
      if (!any) break;
    }
  for (let i = 0; i < n; i++)
    if (o[i * S] < 0) o.set(G.roof ? [0.42, 0.42, 0.43, 0.05, 0.05, 0.05, 1] : [0.62, 0.62, 0.63, 0.05, 0.05, 0.05, 1], i * S);
  if (G.roof) {
    const a = [0, 0, 0, 0, 0, 0];
    let c0 = 0;
    for (let i = G.fl0; i < G.pts.length / 6; i++)
      if (o[i * S] >= 0) {
        c0++;
        for (let j = 0; j < 6; j++) a[j] += o[i * S + j];
      }
    if (c0) {
      q.avg = a.slice(0, 3).map(v0 => v0 / c0);
      q.avgS = a.slice(3).map(v0 => v0 / c0);
    }
  }
  q.from = q.D.slice();
  q.to = o.subarray(0, n * S);
  q.t = 0;
  q.pend = false;
}
function litStep(dt) {
  for (const s of LIT.values())
    for (const q of s) {
      if (!q.to) continue;
      q.t = Math.min(1, q.t + dt * 1.8);
      const D = q.D,
        a = q.from,
        b = q.to,
        e = q.t * q.t * (3 - 2 * q.t);
      for (let i = 0; i < D.length; i++) D[i] = a[i] + (b[i] - a[i]) * e;
      g.bindBuffer(g.ARRAY_BUFFER, q.b);
      g.bufferSubData(g.ARRAY_BUFFER, 0, D);
      if (q.t >= 1) q.to = q.from = null;
    }
}

// ---------- 자리 계산 (규칙 좌표 ↔ 세계) ----------
const INF_N = 26;
function structSpan(p) {
  const G = structGeo(p),
    n = G.per ? p.meta.n || 1 : 1;
  return { G, n, z: G.per ? (n * G.per) / 2 : 0 };
} // z: 첫 마디의 앞쪽 끝
function toLocal(p, x, z) {
  const cs = cos(p.yaw),
    sn = sin(p.yaw),
    dx0 = x - p.x,
    dz0 = z - p.z;
  return [cs * dx0 - sn * dz0, sn * dx0 + cs * dz0];
}
function cellRange(p, sp, lz) {
  if (!sp.G.per) return [0, 0];
  if (p.meta.inf) {
    const k = Math.floor((sp.z - lz) / sp.G.per);
    return p.type === 'stair' ? [Math.max(0, k - INF_N), Math.max(sp.n - 1, k + INF_N)] : [k - INF_N, k + INF_N];
  }
  return [0, sp.n - 1];
}
const cellOff = (p, sp, k) => [0, p.y + k * sp.G.rise, sp.G.per ? sp.z - k * sp.G.per : 0];
function structDerive(p) {
  const sp = structSpan(p),
    G = sp.G,
    L = G.per ? sp.n * G.per : G.z1 - G.z0;
  p._R = hypot(G.boxes.reduce((m,b)=>Math.max(m,abs(b.a[0]),abs(b.b[0])),0), p.meta.inf ? 300 : L / 2+.4) + 0.6;
  p._hl = L / 2;
  let y = 0;
  if (Space.ground === 'meadow') {
    const q = G.rise ? [p.x + (sin(p.yaw) * L) / 2, p.z + (cos(p.yaw) * L) / 2] : [p.x, p.z];
    y = Hland(...q);
  } else if (Space.ground === 'cloud') y = cloudH(p.x, p.z) - 0.25;
  p._groundY=y;
  p.y = Number.isFinite(p._assemblyY)?p._assemblyY:y;
}
const structs = () => Props.list.filter(isStruct);
// 닿는 상자마다 부름: fn(상자, 마디 높이, 로컬x, 로컬z)
function nearBoxes(x, z, r, fn) {
  for (const p of Props.list) {
    if (!isStruct(p) || p._sink < -0.3) continue;
    if (!p.meta.inf && hypot(x - p.x, z - p.z) > p._R + r) continue;
    const sp = structSpan(p),
      [a, b] = toLocal(p, x, z),
      k0 = sp.G.per ? Math.floor((sp.z - b) / sp.G.per) : 0,
      [c0, c1] = cellRange(p, sp, b);
    for (let k = k0 - 1; k <= k0 + 1; k++) {
      if (k < c0 || k > c1) continue;
      const o = cellOff(p, sp, k),
        lz = b - o[2];
      for (const q of sp.G.boxes)
        if (a > q.a[0] - r && a < q.b[0] + r && lz > q.a[2] - r && lz < q.b[2] + r) if (fn(q, o[1], a, lz, p, k)) return true;
      if (!sp.G.per) break;
    }
  }
  return false;
}
function structPenetrations(x,z,f){
  const out=new Map(),r=.25;
  nearBoxes(x,z,r,(q,y,a,b,p,k)=>{
    if(q.b[1]+y<=f+.45||q.a[1]+y>=f+1.25)return;
    const d=Math.min(a-q.a[0]+r,q.b[0]+r-a,b-q.a[2]+r,q.b[2]+r-b);
    if(d>1e-7)out.set(p.uid+':'+k+':'+structGeo(p).boxes.indexOf(q),d);
  });
  return out;
}
function structHit(x,z,f){return structPenetrations(x,z,f).size>0;}
function structCeiling(x,z,from,to){
  let h=to;
  nearBoxes(x,z,.25,(q,y)=>{
    const bottom=q.a[1]+y-1.25;
    if(bottom>=from-.001&&bottom<h&&q.b[1]+y>from+1.25)h=bottom;
  });
  return h;
}
function structTop(x, z, f, base) {
  let t = base;
  nearBoxes(x, z, 0.001, (q, y) => {
    const h = q.b[1] + y;
    if (h <= f + 0.45 && h > t) t = h;
  });
  return t;
}
// 지붕 아래인지: 0~1
function insideOf(x, z, feet=HY) {
  const matches=[];
  for (const p of Props.list) {
    if (!isStruct(p)) continue;
    const sp = structSpan(p),
      G = sp.G;
    if (!G.roof || feet<p.y-.3 || feet>=p.y+G.h) continue;
    const [a, b] = toLocal(p, x, z);
    if (abs(a) < G.hw && (p.meta.inf || (G.per ? abs(b) < p._hl : b > G.z0 && b < G.z1))) matches.push(p);
  }
  return matches.sort((a,b)=>b.y-a.y||String(a.meta.sid).localeCompare(String(b.meta.sid)))[0]||null;
}
// 카메라가 벽을 뚫지 않게: 정령 쪽에서 카메라 쪽으로 쏴서 처음 막히는 거리
function structRay(o, d, max) {
  let best = max;
  for (const p of Props.list) {
    if (!isStruct(p) || p._sink) continue;
    const m = max + p._R;
    if (!p.meta.inf && hypot(o[0] - p.x, o[2] - p.z) > m) continue;
    const sp = structSpan(p),
      [a, b] = toLocal(p, o[0], o[2]),
      cs = cos(p.yaw),
      sn = sin(p.yaw),
      D = [cs * d[0] - sn * d[2], d[1], sn * d[0] + cs * d[2]],
      [c0, c1] = cellRange(p, sp, b),
      pr = sp.G.per || 1,
      ka = sp.G.per ? Math.max(c0, Math.floor((sp.z - Math.max(b, b + D[2] * max)) / pr) - 1) : 0,
      kb = sp.G.per ? Math.min(c1, Math.floor((sp.z - Math.min(b, b + D[2] * max)) / pr) + 1) : 0;
    for (let k = ka; k <= kb; k++) {
      const of = cellOff(p, sp, k),
        O = [a, o[1] - of[1], b - of[2]];
      for (const q of sp.G.boxes) {
        let t0 = 0,
          t1 = best;
        for (let i = 0; i < 3 && t0 <= t1; i++) {
          const iv = 1 / (D[i] || 1e-9);
          let u0 = (q.a[i] - 0.12 - O[i]) * iv,
            u1 = (q.b[i] + 0.12 - O[i]) * iv;
          if (u0 > u1) [u0, u1] = [u1, u0];
          t0 = Math.max(t0, u0);
          t1 = Math.min(t1, u1);
        }
        if (t0 <= t1 && t0 > 0.05) best = Math.min(best, t0);
      }
    }
  }
  return best;
}
function sunSeen(o, L) {
  return L[1] > 0 && structRay(o, L, 40) >= 40 ? 1 : 0;
}

// ---------- 고르기·그림자·서랍 미리보기용 단순 메시 ----------
function structPick(p) {
  const sp = structSpan(p),
    key = ruleKey(p) + '|' + (p.meta.n || 1) + (p.meta.inf ? 'i' : '');
  if (p._pk === key) return p._pm;
  const o = [],
    [a0, a1] = [0, Math.min(sp.n, 30) - 1];
  for (let k = a0; k <= a1; k++) {
    const of = [0, k * sp.G.rise, sp.G.per ? sp.z - k * sp.G.per : 0];
    for (const b of sp.G.boxes) {
      const y1 = sp.G.roof ? Math.min(b.b[1], 1.35) : b.b[1];
      if (y1 <= Math.max(0, b.a[1])) continue;
      const c0 = i => [i & 1 ? b.b[0] : b.a[0], (i & 2 ? y1 : Math.max(b.a[1], -0.4)) + of[1], (i & 4 ? b.b[2] : b.a[2]) + of[2]];
      for (const [q, r, s, t] of [
        [0, 1, 5, 4],
        [2, 3, 7, 6],
        [0, 2, 6, 4],
        [1, 3, 7, 5],
        [4, 5, 7, 6],
        [0, 1, 3, 2],
      ])
        o.push(...c0(q), ...c0(r), ...c0(s), ...c0(q), ...c0(s), ...c0(t));
    }
  }
  const m = [null, 0];
  m.pos = new Float32Array(o);
  m.cy = 0;
  m.R = 0;
  for (let i = 0; i < o.length; i += 3) m.R = Math.max(m.R, hypot(o[i], o[i + 1], o[i + 2]));
  p._pk = key;
  return (p._pm = m);
}
function structThumb(p) {
  if (p._mesh) return p._mesh;
  const G = STRUCT[p.type](p.meta),
    n = p.meta.n || 1,
    L = [],
    pr = G.per || 0,
    cc = p.meta.m === 1 ? [0.7, 0.87, 0.82] : [0.93, 0.925, 0.91],
    zc = pr ? (n * pr) / 2 : 0,
    k1 = p.type === 'stair' ? 0.105 : p.type === 'hall' ? 0.16 : 0.17;
  for (let k = 0; k < n; k++)
    for (const b of G.boxes) {
      const z = zc - k * pr,
        y = k * G.rise,
        q = i => [
          (i & 1 ? b.b[0] : b.a[0]) * k1,
          (Math.max(0, i & 2 ? b.b[1] : b.a[1]) + y) * k1,
          ((i & 4 ? b.b[2] : b.a[2]) + z) * k1,
        ];
      if (b.b[1] <= 0.05 && !G.rise) continue;
      for (const [a, e, f, h, nr] of [
        [2, 3, 7, 6, [0, 1, 0]],
        [0, 2, 6, 4, [-1, 0, 0]],
        [1, 3, 7, 5, [1, 0, 0]],
        [4, 5, 7, 6, [0, 0, 1]],
        [0, 1, 3, 2, [0, 0, -1]],
      ])
        for (const i of [a, e, f, a, f, h]) v(q(i), cc, 13, 3, L, npack(nr));
    }
  let y1 = 0;
  for (let i = 1; i < L.length; i += 9) y1 = Math.max(y1, L[i]);
  return (p._mesh = finishMesh(L, y1 / 2, true));
}

// ---------- 매 프레임 준비 ----------
let SP_PAL = null,
  SP_VP = new Float32Array(16),
  bigK = 0,
  moonK = 0,
  heroSun = 1;
function viewMatrix(asp) {
  const c0 = cos(yaw),
    s0 = sin(yaw),
    cl = cos(look),
    sl = sin(look),
    F = FOC,
    X0 = [(c0 * F) / asp, 0, (-s0 * F) / asp],
    Y0 = [-s0 * sl * F, cl * F, -c0 * sl * F],
    D = [-s0 * cl, -sl, -c0 * cl],
    o = [cx, cameraY, cz],
    d = a => -(a[0] * o[0] + a[1] * o[1] + a[2] * o[2]);
  const wd = d(D) + range;
  SP_VP.set([
    X0[0],
    Y0[0],
    D[0] * 1.000533,
    D[0],
    X0[1],
    Y0[1],
    D[1] * 1.000533,
    D[1],
    X0[2],
    Y0[2],
    D[2] * 1.000533,
    D[2],
    d(X0),
    d(Y0),
    wd * 1.000533 - 0.16004,
    wd,
  ]);
}
function spUse(k, mir) {
  const q = SPG[k],
    l = q.u,
    S = SP_PAL;
  g.useProgram(q.p);
  const f = (n, x) => {
      if (l[n]) g.uniform1f(l[n], x);
    },
    v3 = (n, x) => {
      if (l[n]) g.uniform3fv(l[n], x);
    },
    i1 = (n, x) => {
      if (l[n]) g.uniform1i(l[n], x);
    };
  if (l.VP) g.uniformMatrix4fv(l.VP, false, SP_VP);
  if (l.cam) g.uniform4f(l.cam, cx, cameraY, cz, range);
  if (l.view) g.uniform4f(l.view, cos(yaw), sin(yaw), sin(look), cos(look));
  f('time', S.t);
  f('mir', mir ? 1 : 0);
  f('snowK', Fx.snow);
  f('HEIGHT', S.h);
  f('aspect', S.asp);
  f('foc', FOC);
  f('night', S.night);
  f('cloudAmt', S.pal.cloud);
  f('mist', S.mist);
  f('stars', S.pal.stars);
  f('csOn', 1);
  f('ridge', Space.ground === 'meadow' ? 1 : 0);
  f('bigC', bigK);
  f('moonOn', moonK);
  f('cutY', Space.cut);
  f('wet', Space.ground === 'water' ? 1 : 0);
  if (l.hero) g.uniform4f(l.hero, X, HY, Z, motion);
  if (l.headC) g.uniform4f(l.headC, headW[0], headW[1], headW[2], 0.307);
  v3('sunL', S.L);
  v3('sunD', S.sunD);
  v3('moonD', S.moonD);
  v3('litC', S.pal.lit);
  v3('ambU', S.pal.amb);
  v3('fogC', S.fog);
  v3('skyZ', S.pal.zen);
  v3('skyH', S.pal.hor);
  v3('sunC', S.pal.sun);
  v3('mtnC', S.pal.mtn);
  v3('eye', S.eye);
  for (const n in S.CS) v3(n, S.CS[n]);
  if (l.shOff) g.uniform2f(l.shOff, S.off[0], S.off[1]);
  if (l.shC) g.uniform2f(l.shC, -shadowC[0], -shadowC[1]);
  f('shY', shadowY);
  f('expK', lerp(0.66, Space.inE, Space.inK) * (1 - 0.34 * B3.k));
  i1('sun', 5);
  i1('cshadow', 10);
  i1('ntex', TU.N);
  i1('ctex', TU.C);
  i1('cloudT', TU.CL);
  i1('seaT', TU.SEA);
  i1('refl', TU.RF);
  structUniforms(l);
  return l;
}
// 가까운 구조물 4개의 안쪽 정보를 셰이더로
const SU4 = { n: 0, top: [], B: new Float32Array(16), C: new Float32Array(16), D: new Float32Array(16), A: new Float32Array(12) };
const lin1 = x => Math.pow(Math.max(x, 0), 2.2);
function structGather() {
  const S = SP_PAL,
    a = structs()
      .filter(p => structGeo(p).roof && !p._sink)
      .sort((p, q) => hypot(p.x - cx, p.z - cz) - hypot(q.x - cx, q.z - cz))
      .slice(0, 4);
  SU4.n = a.length;
  const sk = [0, 1, 2].map(i => lerp(lin1(S.pal.hor[i]) * 0.6, lin1(S.pal.zen[i]) * 0.95, 0.38) + 0.016),
    su = [0, 1, 2].map(i => lin1(S.pal.lit[i]) * 1.75 * smooth(-0.02, 0.16, S.L[1]));
  a.forEach((p, i) => {
    const sp = structSpan(p),
      G = sp.G,
      q = p._lit,
      z0 = G.per ? (p.meta.inf ? -1e4 : -p._hl) : G.z0,
      z1 = G.per ? (p.meta.inf ? 1e4 : p._hl) : G.z1;
    SU4.B.set([p.x, p.z, cos(p.yaw), sin(p.yaw)], i * 4);
    SU4.C.set([G.hw, z0, z1, p.meta.m === 1 ? 1 : 0.55], i * 4);
    SU4.D.set(p.meta.m === 1 ? [0.1, 0.46, 0.36, 1] : [0.06, 0.26, 0.58, G.per ? 2 : 0], i * 4);
    p._in = [0, 1, 2].map(j => (q ? clamp(q.avg[j] + (q.avgS[j] * su[j]) / sk[j], 0.12, 1.2) : 0.45));
    SU4.A.set(p._in, i * 3);
  });
  SU4.top = a.map(p => p.y + p.meta.h);
}
const cloudTint = () => {
  const S = SP_PAL,
    ex = lerp(1.12, 4.2, S.night) * lerp(0.66, Space.inE, Space.inK);
  return [0, 1, 2].map(i => {
    let c0 =
      ((lerp(lin1(S.pal.hor[i]) * 0.6, lin1(S.pal.zen[i]) * 0.95, 0.38) + 0.016) * 0.85 +
        lin1(S.pal.lit[i]) * 1.75 * smooth(-0.02, 0.16, S.L[1]) * 0.5 * heroSun) *
      ex;
    c0 = (c0 * (2.51 * c0 * 0.62 + 0.03)) / (c0 * (2.43 * c0 * 0.62 + 0.59) + 0.14);
    return Math.pow(clamp(c0), 0.4545);
  });
};
function structUniforms(l) {
  if (l.sN) g.uniform1i(l.sN, SU4.n);
  if (l.sB) g.uniform4fv(l.sB, SU4.B);
  if (l.sC) g.uniform4fv(l.sC, SU4.C);
  if (l.sD) g.uniform4fv(l.sD, SU4.D);
  if (l.sA) g.uniform3fv(l.sA, SU4.A);
  if (l.sT) g.uniform4f(l.sT, ...[0, 1, 2, 3].map(i => SU4.top[i] ?? -99));
}
function eachCell(p, fn, cull) {
  const sp = structSpan(p),
    G = sp.G,
    [, b] = toLocal(p, X, Z),
    [c0, c1] = cellRange(p, sp, b),
    cs = cos(p.yaw),
    sn = sin(p.yaw),
    fx = -sin(yaw),
    fz = -cos(yaw),
    mid = sp.G.per ? Math.floor((sp.z - b) / G.per) : 0;
  const see = k => {
    if (!cull || !G.per) return true;
    const z1 = sp.z - k * G.per,
      z0 = z1 - G.per,
      w = G.hw + 2.8;
    for (const a of [-w, w])
      for (const e of [z0, z1]) {
        const x = p.x + cs * a + sn * e - cx,
          z = p.z - sn * a + cs * e - cz;
        if ((x * fx + z * fz) * cos(look) + range > -1.5) return true;
      }
    return false;
  };
  const lim = cull ? cull : 3;
  for (let k = Math.max(c0, mid - lim); k <= Math.min(c1, mid + lim); k++) if (see(k)) fn(sp, cellOff(p, sp, k), k);
}
function drawStructs(mir) {
  const a = structs().sort((a,b)=>String(a.meta.sid).localeCompare(String(b.meta.sid)));
  if (!a.length) return;
  const l = spUse('box', mir);
  for (const [i,p] of a.entries()) {
    if(l.depthBias)g.uniform1f(l.depthBias,i*0.00000035);
    const G = structGeo(p),
      q = structLight(p, G, SP_PAL.BL);
    g.bindVertexArray(q.vao);
    g.uniform4f(l.xf, p.x, p.z, cos(p.yaw), sin(p.yaw));
    if (l.selHL) g.uniform1f(l.selHL, UI.editMode && Edit.sel === p ? 1 : 0);
    if (l.cutY) g.uniform1f(l.cutY, G.roof ? p.y + Space.cut : 99);
    eachCell(
      p,
      (sp, o) => {
        g.uniform3f(l.off, o[0], o[1] + (p._sink || 0), o[2]);
        g.drawElements(g.TRIANGLES, G.ni, g.UNSIGNED_INT, 0);
      },
      mir ? 6 : p.type === 'stair' ? 9 : INF_N,
    );
  }
  g.bindVertexArray(null);
}
// 태양 그림자맵에 구조물 (기존 셰이더의 bake 경로로)
function bakeStructs() {
  const a = structs();
  if (!a.length) return;
  for (const p of a) {
    const G = structGeo(p);
    if (!p.meta.inf && hypot(p.x - shadowC[0], p.z - shadowC[1]) > p._R + 42) continue;
    g.bindVertexArray(G.bv);
    g.vertexAttrib3f(1, 1, 1, 1);
    g.vertexAttrib3f(2, 13, 3, 0);
    g.uniform1f(u('rotY'), p.yaw || 0);
    eachCell(
      p,
      (sp, o) => {
        const sn = sin(p.yaw),
          cs = cos(p.yaw);
        g.uniform3f(u('shift'), p.x + sn * o[2], o[1] + (p._sink || 0), p.z + cs * o[2]);
        g.drawElements(g.TRIANGLES, G.ni, g.UNSIGNED_INT, 0);
      },
      5,
    );
  }
  g.bindVertexArray(null);
  g.uniform1f(u('rotY'), 0);
  g.uniform3f(u('shift'), 0, 0, 0);
}

// ---------- 물 ----------
let watV = null,
  rfW = 0,
  rfH = 0,
  rfF = null,
  rfT = null,
  rfD = null;
function reflTarget(w, h) {
  if (w === rfW && h === rfH) return;
  if (rfF) {
    g.deleteFramebuffer(rfF);
    g.deleteTexture(rfT);
    g.deleteRenderbuffer(rfD);
  }
  rfW = w;
  rfH = h;
  rfT = stex(TU.RF, w, h, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, null, false);
  rfF = g.createFramebuffer();
  rfD = g.createRenderbuffer();
  g.bindFramebuffer(g.FRAMEBUFFER, rfF);
  g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, rfT, 0);
  g.bindRenderbuffer(g.RENDERBUFFER, rfD);
  g.renderbufferStorage(g.RENDERBUFFER, g.DEPTH_COMPONENT16, w, h);
  g.framebufferRenderbuffer(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.RENDERBUFFER, rfD);
}
// 물에 비칠 것들을 뒤집어 그림 (구조물·소품·정령 몸)
function reflectPass(w, h, bodyN) {
  if (Space.ground !== 'water') return;
  const rw = Math.max(8, w >> 1),
    rh = Math.max(8, h >> 1);
  reflTarget(rw, rh);
  g.activeTexture(g.TEXTURE0 + TU.RF);
  g.bindTexture(g.TEXTURE_2D, null);
  g.bindFramebuffer(g.FRAMEBUFFER, rfF);
  g.viewport(0, 0, rw, rh);
  g.enable(g.DEPTH_TEST);
  g.depthFunc(g.LEQUAL);
  g.clearColor(0, 0, 0, 0);
  g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
  drawStructs(true);
  g.useProgram(P);
  g.uniform1f(u('mir'), 1);
  reflecting = true;
  drawProps(false);
  reflecting = false;
  draw([dyn, bodyN]);
  if (Mk.on && Mk.n) draw([Mk.buf, Mk.n]);
  g.uniform1f(u('mir'), 0);
  g.activeTexture(g.TEXTURE0 + TU.RF);
  g.bindTexture(g.TEXTURE_2D, rfT);
  g.activeTexture(g.TEXTURE7);
}
function drawGround(w, h) {
  if (Space.ground === 'water') {
    watV =
      watV ||
      svao([[0, sgbuf(new Float32Array([-1500, 0, -1500, 1500, 0, -1500, -1500, 0, 1500, 1500, 0, 1500])), 3, g.FLOAT, 0, 0]]);
    const l = spUse('wat', false);
    g.uniform2f(l.rsz, w, h);
    g.bindVertexArray(watV);
    g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
  }
  g.bindVertexArray(null);
  g.useProgram(P);
}
// ---------- 구름 바다 높이판 ----------
let seaD = null;
function seaHeights() {
  if (seaD) return;
  const n = 512,
    Zs = 62,
    px = n / Zs,
    R = SRNG(21),
    F = new Float32Array(n * n);
  for (const [c0, r0, r1, sq] of [
    [70, 5, 9, 0.24],
    [300, 2.1, 4, 0.4],
    [1700, 0.85, 1.7, 0.62],
    [7000, 0.32, 0.72, 0.75],
  ])
    for (let i = 0; i < c0; i++) {
      const x = R() * n,
        y = R() * n,
        r = r0 + Math.pow(R(), 1.7) * (r1 - r0),
        q0 = (y | 0) * n + (x | 0),
        b = r0 > 4 ? 0 : r0 > 2 ? F[q0] * 0.55 : F[q0] - r * 0.2,
        e = Math.ceil(r * px),
        r2 = r * r;
      for (let j = -e; j <= e; j++)
        for (let k = -e; k <= e; k++) {
          const q = r2 - (j * j + k * k) / px / px;
          if (q <= 0) continue;
          const m = ((((y + j) | 0) + n) % n) * n + ((((x + k) | 0) + n) % n),
            h = b + (q / r) * sq;
          if (h > F[m]) F[m] = h;
        }
    }
  let mean = 0;
  for (const h of F) mean += h;
  mean /= n * n;
  for (let i = 0; i < n * n; i++) {
    const h = F[i] - mean;
    F[i] = h > 0 ? 1.9 * (1 - Math.exp(-h / 1.9)) : -1.2 * (1 - Math.exp(h / 1.2));
  }
  const bl = (src, r) => {
      let a = src;
      for (const dx0 of [1, 0]) {
        const o = new Float32Array(n * n);
        for (let y = 0; y < n; y++) {
          let t = 0;
          const at = k => {
            k = ((k % n) + n) % n;
            return dx0 ? a[y * n + k] : a[k * n + y];
          };
          for (let k = -r; k <= r; k++) t += at(k);
          for (let k = 0; k < n; k++) {
            o[dx0 ? y * n + k : k * n + y] = t / (2 * r + 1);
            t += at(k + r + 1) - at(k - r);
          }
        }
        a = o;
      }
      return a;
    },
    b1 = bl(F, 5),
    b2 = bl(F, 20),
    b3 = bl(bl(F, 17), 17),
    D = new Float32Array(n * n * 4),
    sx = -0.75,
    sz = 0.5,
    sl = 0.62 / px;
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = y * n + x,
        h = F[i];
      let sh = 1;
      for (let k = 1; k < 42; k += k < 8 ? 1 : 3) {
        const q = F[((((y + sz * k) | 0) + n) % n) * n + ((((x + sx * k) | 0) + n) % n)] - h - k * sl;
        if (q > 0) sh = Math.min(sh, 1 - q * 1.6);
      }
      D[i * 4] = h;
      D[i * 4 + 1] = clamp(0.62 + (h - b1[i]) * 0.42 + (h - b2[i]) * 0.13);
      D[i * 4 + 2] = Math.max(0, sh);
      D[i * 4 + 3] = b3[i];
    }
  seaD = D;
}
function cloudH(x, z) {
  seaHeights();
  const n = 512,
    at = (a, b) => {
      a = (a - Math.floor(a)) * n - 0.5;
      b = (b - Math.floor(b)) * n - 0.5;
      const i = Math.floor(a),
        j = Math.floor(b),
        fa = a - i,
        fb = b - j,
        q = (p, r) => seaD[(((r + n) % n) * n + ((p + n) % n)) * 4 + 3];
      return lerp(lerp(q(i, j), q(i + 1, j), fa), lerp(q(i, j + 1), q(i + 1, j + 1), fa), fb);
    },
    Xq = 0.8 * x - 0.6 * z,
    Yq = 0.6 * x + 0.8 * z;
  return at(x / 62, z / 62) * 1.05 + at(Xq / 171 + 0.31, Yq / 171 + 0.31) * 1.6 + 2.2;
}
