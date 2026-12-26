// 장면 메인 셰이더 (지형·풀·꽃·물·하늘·소품 공통)
// 하늘·노이즈·'구조물 안쪽' 판정: 장면 셰이더와 공간 셰이더(물·구름·구조물)가 같이 씀
const SKY_GLSL = `float hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float hash3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fb(vec2 v){return n(v)*.53+n(v*2.1)*.26+n(v*4.41)*.14+n(v*9.2)*.07;}
float fb3(vec2 v){return n(v)*.58+n(v*2.1)*.28+n(v*4.41)*.14;}
uniform vec4 sT;
vec3 sky(vec3 ray){
 float h=ray.y,hh=max(h,0.);
 vec3 col=mix(skyH,skyZ,pow(smoothstep(-.03,.55,h),.55));
 float sd=dot(ray,sunD),sp=max(sd,0.),up=smoothstep(-.12,.04,sunD.y);
 col+=sunC*(.1*pow(sp,3.)+.3*pow(sp,18.)+.9*pow(sp,260.))*up*(1.-.5*smoothstep(0.,.6,h));
 col+=sunC*.32*pow(sp,1.6)*exp(-hh*6.)*up*(1.-smoothstep(.35,.9,sunD.y));
 if(stars>.01&&h>0.){
  vec3 s=ray*170.,id=floor(s);float r=hash3(id);
  float tw=.55+.45*sin(time*(1.3+r*3.)+r*80.);
  col+=vec3(.86,.92,1.)*smoothstep(.994,1.,r)*smoothstep(.45,.05,length(fract(s)-.5))*tw*stars*4.*smoothstep(0.,.1,h);
  float band=exp(-pow(dot(ray,normalize(vec3(.62,.35,-.7))),2.)*14.);
  col+=vec3(.16,.15,.28)*stars*band*fb3(ray.xz*9.+ray.y*3.)*smoothstep(0.,.25,h);
  float md=dot(ray,moonD);
  col+=vec3(.95,.97,1.)*smoothstep(.99935,.99965,md)*(.82+.18*n(ray.xz*900.))*stars*1.6;
  col+=vec3(.55,.62,.85)*(.25*pow(max(md,0.),90.)+.08*pow(max(md,0.),8.))*stars;
 }
 float bigA=0.;
 if(moonOn>.01)for(int i=0;i<4;i++){vec2 mp=i==0?vec2(-.30,.40):i==1?vec2(.25,.115):i==2?vec2(.05,.27):vec2(.9,.55);float r=i==0?.052:i==1?.075:i==2?.02:.035;
  vec3 m=normalize(vec3(sin(mp.x),mp.y,-cos(mp.x))),x=normalize(cross(vec3(0,1,0),m)),y=cross(m,x);vec2 q=vec2(-dot(ray,x),dot(ray,y))/r;if(dot(ray,m)>0.&&dot(q,q)<1.){vec3 nn=vec3(q,sqrt(1.-dot(q,q)));float l=max(dot(nn,normalize(vec3(.86,.42,-.30))),0.);col+=vec3(.52,.55,.60)*smoothstep(0.,.45,l)*(.75+.4*n(q*3.+float(i)*7.))*(i==1?.62:1.)*smoothstep(1.,.95,length(q))*moonOn*mix(1.,.8,night);}}
 if(bigC>.004&&h>-.002){float el=asin(clamp(h,0.,1.))/1.5708,V=(-.35+sqrt(.1225+2.6*el))/1.3,U=atan(ray.x,-ray.z)/6.28318+.5+time*.00012;vec2 q=vec2(U,V),o=vec2(.6/2048.,.6/512.);
  vec4 k=(textureLod(cloudT,q+o*vec2(1,.4),0.)+textureLod(cloudT,q+o*vec2(-.4,1),0.)+textureLod(cloudT,q-o*vec2(1,.4),0.)+textureLod(cloudT,q-o*vec2(-.4,1),0.))*.25;
  float dusk=up*(1.-smoothstep(.06,.42,sunD.y));vec3 cl=mix(vec3(.95,.945,.935),sunC*1.10,.18+.62*dusk),cs=mix(mix(mix(skyH,skyZ,.30),vec3(.97),.42)*.84,mix(skyZ,sunC,.30)*.80,dusk);cl=mix(cl,vec3(.32,.37,.53),night*.92);cs=mix(cs,skyZ*1.25+ambC*.14,night*.88);
  float lt=min(k.r*1.12,k.a);vec3 cc=cl*lt+cs*max(k.a-lt,0.)*mix(.74,1.10,k.g/max(k.a,.01));cc+=sunC*k.a*pow(sp,9.)*.35*up*(1.-lt/max(k.a,.01));float hz=smoothstep(0.,.13,h);cc=mix(skyH*k.a,cc,.25+.75*hz);bigA=k.a*bigC;col=col*(1.-bigA)+cc*bigC;}
 col+=sunC*smoothstep(.99955,.99978,sd)*3.2*(1.-bigA)*up;
 vec2 az=normalize(ray.xz);
 if(ridge>.5)for(int i=0;i<2;i++){
  float L=float(i);
  vec2 co=az*(5.+L*2.6)+L*17.+cam.xz*.002;
  float ridge=.05+.17*fb3(co*.78)-.05*L;
  if(h<ridge+.004){
   float rock=n(co*7.+vec2(h*34.));
   vec3 base=mix(skyH,mtnC,.36+L*.24)*(.93+.12*rock);
   base=mix(base,skyH,.6*(1.-smoothstep(0.,.11,h)));
   col=mix(col,base,1.-smoothstep(ridge-.0025,ridge+.0025,h));
  }
 }
 return col;}
float roofed(vec3 w){float o=0.;for(int i=0;i<4;i++){if(i>=sN)break;vec2 q=w.xz-sB[i].xy,l=vec2(sB[i].z*q.x-sB[i].w*q.y,sB[i].w*q.x+sB[i].z*q.y);o=max(o,smoothstep(.5,-.2,abs(l.x)-sC[i].x)*smoothstep(.7,-.4,max(sC[i].y-l.y,l.y-sC[i].z))*step(w.y,sT[i]));}return o;}
vec3 inside(vec3 w){vec3 o=vec3(1.);for(int i=0;i<4;i++){if(i>=sN)break;vec2 q=w.xz-sB[i].xy,l=vec2(sB[i].z*q.x-sB[i].w*q.y,sB[i].w*q.x+sB[i].z*q.y);
 float m=smoothstep(.3,-.03,abs(l.x)-sC[i].x)*smoothstep(.5,-.5,max(sC[i].y-l.y,l.y-sC[i].z))*step(w.y,sT[i]);o=mix(o,sA[i],m);}return o;}
`;
const P = g.createProgram();
compile(
  P,
  g.VERTEX_SHADER,
  `
layout(location=0)in vec3 pos;layout(location=1)in vec3 col;layout(location=2)in vec3 attr;layout(location=3)in vec4 part;out vec3 Lp;out vec2 AW;flat out float Sd;
uniform vec4 view,cam,hero;uniform vec3 shift;uniform float foc,mir,shY;uniform vec2 shC;uniform float time,HEIGHT,aspect;uniform bool bake,cbake;uniform vec2 shOff;uniform vec3 csX,csY,csZ,csC,csS;
uniform vec4 hero2;uniform float snowK;uniform sampler2D trail;out vec3 C,W,G,E,NRM;flat out float k,kr;out float depth;uniform float grow,rotY,objS;uniform vec3 lampP;
void main(){
 Lp=pos;AW=vec2(1,0);Sd=0.;if(part.w>.5){float q=part.w-1.;Lp=part.xyz;Sd=floor(q/1024.);q-=Sd*1024.;AW.y=floor(q/64.)/15.;AW.x=(q-floor(q/64.)*64.)/63.;}
 vec3 p=pos*objS;float rc=cos(rotY),rsn=sin(rotY);if(rotY!=0.)p=vec3(rc*p.x+rsn*p.z,p.y,-rsn*p.x+rc*p.z);p+=shift;k=attr.x;kr=attr.y;C=col;G=vec3(0);NRM=vec3(0,1,0);
 if(attr.z>.5){float q=attr.z-1.;float gx=floor(q/4096.);G=vec3((gx-2048.)/256.,(q-gx*4096.-2048.)/256.,1.);}
 else if(attr.z<-.5){float q=-attr.z-1.;float ox=floor(q/4096.);vec2 o=vec2(ox,q-ox*4096.)/4095.*2.-1.;vec3 nn=vec3(o,1.-abs(o.x)-abs(o.y));if(nn.z<0.)nn.xy=(1.-abs(nn.yx))*(step(0.,nn.xy)*2.-1.);NRM=normalize(nn);if(rotY!=0.)NRM=vec3(rc*NRM.x+rsn*NRM.z,NRM.y,-rsn*NRM.x+rc*NRM.z);}
 vec2 r=p.xz-hero.xz;
 float breeze=.42+.35*sin(dot(p.xz,vec2(1.6,.67))-time*2.25)+.2*sin(p.x*2.8+p.z*2.4-time*3.4);
 if(k==1.||k==9.){
  vec2 tq=(p.xz-vec2(-28.,-40.))/56.;if(max(abs(tq.x-.5),abs(tq.y-.5))<.499){vec2 tv=textureLod(trail,tq,0.).rg;float tm=smoothstep(.12,.7,tv.r);if(k==1.)p.y-=attr.y*max(1.12*tm,1.16*tv.g);}
  float nearDepth=cam.w-dot(p.yzx-hero.yzx,vec3(view.z,view.w*view.x,view.w*view.y));
  p.y-=attr.y*(1.-smoothstep(.36,1.6,nearDepth))+attr.y*(1.-grow)*.95;
  vec2 bend=vec2(breeze,.24*sin(time+p.x))+r*4.8*exp(-dot(r,r)*5.);
  p.xz+=bend*attr.y*.42;p.y-=attr.y*.32*exp(-dot(r,r)*6.);if(hero2.w>.5){vec2 r2=p.xz-hero2.xz;p.xz+=r2*2.*exp(-dot(r2,r2)*5.)*attr.y;p.y-=attr.y*.62*exp(-dot(r2,r2)*5.);}p.y-=attr.y*snowK*(k==9.?.50:.34);
 }
 if(k==3.)p.x+=breeze*.055;
 if(k==4.){
  float ph=col.x*6.2832,sp=.35+col.y*.5;
  p+=vec3(sin(time*sp*.7+ph)*1.1+sin(time*sp*1.37+ph*2.3)*.45,sin(time*sp*.93+ph*3.1)*.3,cos(time*sp*.61+ph)*1.1+sin(time*sp*1.13+ph*1.7)*.45);
  vec2 rel=mod(p.xz-cam.xz+16.,32.)-16.;p.xz=cam.xz+rel;p.y+=hero.y-.3;
 }
 if(k==15.){float b=lampP.y-.035;float f=.9+.08*sin(time*13.)+.05*sin(time*31.+1.3);p.x+=(sin(time*8.3)*.006+sin(time*19.)*.002)*attr.y;p.z+=cos(time*6.9)*.005*attr.y;p.y=b+(p.y-b)*f;}
 W=p;if(mir>.5)p.y=-p.y;
 vec3 q=p-cam.xyz;
 vec2 rgt=vec2(view.x,-view.y),back=view.yx;
 float u=dot(q.xz,rgt),v=dot(q.xz,back);
 depth=cam.w-q.y*view.z-v*view.w;
 E=vec3(u,q.y*view.w-v*view.z,-depth);
 gl_Position=vec4(u*foc/aspect,(q.y*view.w-v*view.z)*foc,depth*1.000533-.16004,depth);
 if(cbake){vec3 d=E-csC;gl_Position=vec4(dot(d,csX)*csS.x,dot(d,csY)*csS.y,dot(d,csZ)*csS.z,1.);}
 if(k==12.)gl_Position=vec4(pos.xy,1.,1.);
 gl_PointSize=clamp(attr.y*(k==4.?7.:1.)*HEIGHT*1.335/max(.1,depth),1.,72.);
 if(bake)gl_Position=vec4((p.xz+shOff*(p.y-shY)+shC)/28.,-(p.y-shY)*.09,1.);
}`,
);
compile(
  P,
  g.FRAGMENT_SHADER,
  `
in vec3 C,W,G,E,NRM;flat in float k,kr;in float depth;in vec3 Lp;in vec2 AW;flat in float Sd;uniform vec4 crf;uniform vec3 gndC;out vec4 frag;uniform bool bake,cbake;uniform vec3 lampP,lampC;uniform float heroHL,selHL;uniform vec4 tvP[4];uniform vec4 tvD[4];uniform vec3 tvC[4];
uniform float time,HEIGHT,aspect,night,cloudAmt,mist,stars,csOn;uniform vec4 cam,hero,view,headC;
uniform highp sampler2DShadow sun,cshadow;uniform vec3 csX,csY,csZ,csC,csS;
uniform float snowK;uniform sampler2D picT;uniform vec3 sunL,litC,ambU,fogC,skyZ,skyH,sunC,sunD,moonD,mtnC,eye;uniform vec2 shOff,shC;vec3 ambC;uniform float foc,mir,ridge,bigC,moonOn,shY;uniform sampler2D cloudT;uniform vec4 sink;uniform int sN;uniform vec4 sB[4],sC[4];uniform vec3 sA[4];
${SKY_GLSL}
float charShadow(vec3 e){if(csOn<.5)return 1.;vec3 d=e-csC;vec3 q=vec3(dot(d,csX),dot(d,csY),dot(d,csZ))*csS;if(abs(q.x)>.98||abs(q.y)>.98)return 1.;
 vec2 uv=q.xy*.5+.5,o=vec2(.0011,.0005);float z=q.z*.5+.5-.003;
 return (texture(cshadow,vec3(uv+o,z))+texture(cshadow,vec3(uv-o,z))+texture(cshadow,vec3(uv+vec2(-o.y,o.x),z))+texture(cshadow,vec3(uv-vec2(-o.y,o.x),z)))*.25;}
vec3 lampLight(vec3 Wp,vec3 N){vec3 d=lampP-Wp;float r=length(d);float at=1./(1.+r*r*2.4)*(1.-smoothstep(4.5,9.,r));return lampC*at*max(dot(N,d/max(r,1e-3)),0.);}
vec3 tvLight(vec3 Wp,vec3 N){vec3 s=vec3(0);for(int i=0;i<4;i++){vec3 d=tvP[i].xyz-Wp;float r=length(d)+1e-3;float at=tvP[i].w/(1.+r*r*.55)*(1.-smoothstep(6.,13.,r));float cone=tvD[i].w>.5?smoothstep(-.35,.45,dot(-d/r,tvD[i].xyz)):1.;s+=tvC[i]*at*cone*max(dot(N,d/r),0.);}return s/(1.+.42*max(max(s.r,s.g),s.b));}
vec3 smpte(vec2 p){int i=int(clamp(floor(p.x*7.),0.,6.));
 if(p.y>.33){vec3 c[7]=vec3[7](vec3(.75),vec3(.75,.75,0),vec3(0,.75,.75),vec3(0,.75,0),vec3(.75,0,.75),vec3(.75,0,0),vec3(0,0,.75));return c[i];}
 if(p.y>.25){vec3 c[7]=vec3[7](vec3(0,0,.75),vec3(0),vec3(.75,0,.75),vec3(0),vec3(0,.75,.75),vec3(0),vec3(.75));return c[i];}
 if(p.x<.18)return vec3(0,.13,.3);if(p.x<.36)return vec3(1.);if(p.x<.54)return vec3(.2,0,.42);if(p.x<.71)return vec3(.03);if(p.x<.76)return vec3(0.);if(p.x<.81)return vec3(.07);return vec3(.03);}
uniform sampler2D trail;float trailAt(vec2 p){vec2 q=(p-vec2(-28.,-40.))/56.;return max(abs(q.x-.5),abs(q.y-.5))>.499?0.:textureLod(trail,q,0.).r;}
float pressAt(vec2 p){vec2 q=(p-vec2(-28.,-40.))/56.;return max(abs(q.x-.5),abs(q.y-.5))>.499?0.:textureLod(trail,q,0.).g;}
float n3(vec3 p){float i=floor(p.z),f=p.z-i;f=f*f*(3.-2.*f);return mix(n(p.xy+i*vec2(37.3,17.7)),n(p.xy+(i+1.)*vec2(37.3,17.7)),f);}
// 소재 (craft.js가 준 부품 좌표로 그림). 화면에서 한 점보다 촘촘해지는 무늬는 스스로 옅어져서 멀리서 지글거리지 않음
void craft(float mt,inout vec3 a,inout vec3 N,inout float rough){
 float ao=AW.x,wr=AW.y,sd=Sd*7.31,px=length(fwidth(Lp));
 #define FD(f) clamp(1.35-px*f*2.2,0.,1.)
 vec3 q=Lp;float big=n3(q*2.3+sd);
 if(mt>4.5&&mt<5.5||mt>8.5&&mt<9.5){ // 나무: 나이테를 길이로 켠 널빤지
  float raw=mt>8.5?1.:0.,h=hash(vec2(Sd,3.7));
  vec2 c=vec2(q.y+.05+.09*h,q.z-.05+.1*fract(h*7.3));
  float r=length(c)+.030*n(vec2(q.x*1.7+sd,sd))+.006*n(vec2(q.x*9.+sd,c.x*30.));
  float g1=fract(r*(74.+30.*h)),late=smoothstep(.15,.82,g1)*(1.-smoothstep(.86,1.,g1));
  float fib=n3(vec3(q.x*7.+sd,q.yz*430.)),por=smoothstep(.70,.86,n3(vec3(q.x*19.+sd,q.yz*270.)));
  float f1=FD(100.),f2=FD(330.);
  a*=mix(.80,1.16,hash(vec2(Sd,9.1)))*(.90+.18*big);
  a=mix(a,a*vec3(.66,.55,.47),late*(.62+.2*raw)*f1+.25*(1.-f1)*.62);
  a*=1.+(.26*(fib-.5)-.30*por)*f2;
  a=mix(a,a*1.28+vec3(.035,.028,.02),wr*(.35+.5*n3(q*38.+sd)));
  N=normalize(N+(fib-.5)*.20*f2*(dFdx(Lp)+dFdy(Lp))/max(px,1e-5));
  rough=.46+.18*late+.12*fib+.22*raw;
 }else if(mt>3.5&&mt<4.5){ // 도장한 철·플라스틱: 손때, 물 빠진 모서리
  float m2=n3(q*21.+sd),pe=n3(q*150.);
  a*=.93+.11*big+.05*m2;
  float ch=smoothstep(.50,.78,wr*.62+.42*n3(q*46.+sd)-.12+.1*big);
  a=mix(a,a*1.18+.055,wr*.55);a=mix(a,mix(vec3(dot(a,vec3(.33))),a,.35)*.62+.05,ch*wr*.55);
  N=normalize(N+(pe-.5)*.05*FD(150.));
  rough=.30+.20*m2*big+.10*pe+ch*.2;
 }else if(mt>3.2&&mt<3.4){ // 뭉친 눈: 광택 없이 우둘투둘하고, 눌린 자리는 푸르고, 알갱이가 드물게 반짝임
  vec3 q2=q*34.+sd,q3=q*105.;
  float c1=n3(q2),c2=n3(q3),pit=smoothstep(.60,.80,n3(q*52.+sd+4.))*FD(52.);
  a*=.985+.03*big+.04*(c1-.5)*FD(34.)-.035*pit;
  N=normalize(N+(vec3(c1,n3(q2+11.),n3(q2+23.))-.5)*.26*FD(34.)+(vec3(c2,n3(q3+7.),n3(q3+19.))-.5)*.16*FD(105.));
  rough=mix(.97,.25,step(.955,n3(q*430.+sd))*FD(300.));
  a=mix(a,a*vec3(.84,.91,1.02),clamp((1.-ao)*.8+pit*.12,0.,1.));return;
 }else if(mt>2.5&&mt<3.5){ // 회벽·종이·흙·고무
  float m2=n3(q*13.+sd),gr=n3(q*95.),g2=n3(q*240.);
  a*=.90+.09*big+.08*m2+.07*(gr-.5)*FD(95.);a=mix(a,a*1.10+.02,wr*.5);
  N=normalize(N+(vec3(gr,n3(q*95.+9.),g2)-.5)*.16*FD(120.));rough=.9;
 }else if(mt<1.5){ // 결이 난 쇠
  float br=n3(vec3(q.x*5.+sd,q.yz*520.)),m2=n3(q*17.+sd);
  a*=.86+.16*m2+.12*(br-.5)*FD(300.);rough=.25+.07*m2+.10*br*FD(300.)+.1*(1.-ao);
 }
 if(mt<5.5||mt>7.5)a=mix(a,a*vec3(.62,.55,.46),(1.-ao)*(1.-ao)*.7); // 구석에 앉은 먼지와 그을음
}
float hashI(int a,int b){uint h=uint(a)*374761393u+uint(b)*668265263u;h=(h^(h>>13u))*1274126177u;return float(h^(h>>16u))/4294967296.;}
float lakeSDF(vec2 q){float x=q.x,z=q.y+260.;
 float d=length(vec2(x*.8,z+195.))-164.+6.*sin(x*.05+z*.03)+3.5*sin(x*.11-z*.07+1.3)+1.6*sin(x*.27+z*.19);
 d=max(d,7.5-length(vec2(x-16.,(z+74.)*1.3))+.9*sin(x*.9+z*.7));
 return max(d,10.5-length(vec2(x+46.,z+128.))+1.2*sin(x*.6-z*.5));}
vec3 skyRay(){
 vec2 st=(gl_FragCoord.xy/HEIGHT*2.-vec2(aspect,1.))/foc;
 vec3 ray=normalize(vec3(st.x,st.y*view.w-view.z,-view.w-st.y*view.z));
 ray.xz=mat2(view.x,-view.y,view.y,view.x)*ray.xz;return ray;}
float shadow(vec3 p){
 p.y-=shY;vec2 uv=(p.xz+shOff*p.y+shC)/56.+.5;
 if(any(greaterThan(abs(uv-.5),vec2(.497))))return 1.;
 float d=.5-.045*p.y-.003;
 return (texture(sun,vec3(uv+vec2(.0007,.0003),d))+texture(sun,vec3(uv-vec2(.0007,.0003),d))+texture(sun,vec3(uv+vec2(-.0003,.0007),d))+texture(sun,vec3(uv-vec2(-.0003,.0007),d)))*.25;}
void main(){
 ambC=ambU;if(mir>.5&&W.y<0.)discard;
 if(k==12.){frag=vec4(sky(skyRay()),1.);return;}
 if(k!=5.)ambC*=pow(inside(W),vec3(.4545));vec2 p=W.xz;vec3 a=C;
 if(k==9.&&(trailAt(p)>.2||pressAt(p)>.3))discard;   // 길에 걸친 꽃잎은 늘이지 않고 잘라냄
 if(bake||cbake){frag=vec4(1.);return;}
 if(k==0.){float tm=trailAt(p);a*=1.-.42*pressAt(p);if(tm>.004){float e=smoothstep(.3,.72,tm+(n(p*4.6)-.5)*.34);
  a=mix(a,a*vec3(1.02,.93,.78),smoothstep(.02,.4,tm)*.8);
  a=mix(a,vec3(.70,.62,.455)*(.86+.13*n(p*8.)+.09*n(p*27.)),e);}}
 if(snowK>.01&&!bake&&!cbake){float snowK=snowK*(1.-roofed(W));vec3 SW=vec3(.90,.93,.985);
  if(k==0.){float q=smoothstep(.30,.72,n(p*.55)*.45+n(p*2.3)*.25+n(p*9.)*.1+snowK*.55-.12);a=mix(a,SW*(.86+.06*n(p*11.)),q*snowK*(1.-.7*smoothstep(.1,.6,trailAt(p)))*smoothstep(-.44,-.36,W.y));}
  else if(k==1.)a=mix(a,SW*.93,snowK*(.42+.5*smoothstep(.25,.75,n(p*1.7))));
  else if(k==9.)a=mix(a,SW,snowK*.35);
  else if(k==7.||k==3.){vec3 fN=normalize(cross(dFdx(W),dFdy(W)));a=mix(a,SW,snowK*smoothstep(.40,.72,abs(fN.y)+.25*(n(p*6.)-.5)));}}
 float dist=depth-cam.w;
 float fog=smoothstep(10.,88.,dist);fog=pow(fog,1.5);
 if(k==9.||k==1.){
  vec3 delta=W-hero.xyz;
  float dz=dot(delta.xz,view.yx);
  if(delta.y*view.z+dz*view.w>.27){
   vec3 q=hero.xyz+vec3(0.,.64,0.)-cam.xyz;
   float z=dot(q.xz,view.yx),dep=cam.w-q.y*view.z-z*view.w;
   vec2 center=vec2(dot(q.xz,vec2(view.x,-view.y)),q.y*view.w-z*view.z);
   vec2 projected=(gl_FragCoord.xy/HEIGHT*2.-vec2(aspect,1.))*dep/foc;
   if(length((projected-center)*vec2(1.28,1.))<.75)discard;
  }
 }
 if(k==4.){
  vec2 q=gl_PointCoord*2.-1.;float r2=dot(q,q);if(r2>1.)discard;
  float blink=smoothstep(.25,1.,sin(time*(.9+C.y*.7)+C.x*41.))*smoothstep(-.6,.2,sin(time*.21+C.z*19.));
  float core=exp(-r2*55.),halo=exp(-r2*5.5)*(1.-r2);
  vec3 bug=vec3(.78,1.,.38)*(core*2.6+halo*.42)*blink*night*step(.35,C.z);
  vec3 pollen=vec3(1.,.97,.86)*exp(-r2*30.)*.32*(1.-night)*step(C.z,.3)*(.6+.4*sin(time*2.+C.x*30.));
  frag=vec4((bug+pollen)*(1.-fog),0.);return;
 }
 if(k==15.){frag=vec4(C*(2.4+.5*sin(time*17.+1.)+.3*sin(time*29.)),1.);return;}
 float grain=n(p*14.);
 float sunlit=shadow(k==13.?W+normalize(NRM)*.06*sign(dot(NRM,sunL)):W);
 float cl=n(p*.126+vec2(time*.026,0.))+.19*n(p*.41)+.064*n(p*2.)+.026*grain;
 float light=mix(1.,smoothstep(.42,.762,cl+.08*sin(p.x*.76-p.y*.34)),cloudAmt);
 float cs=charShadow(E);
 float m=mist*exp(-max(W.y+.3,0.)*.85)*smoothstep(3.,24.,dist);
 float fg=clamp(fog*fog*(3.-2.*fog)*.95+m*.75,0.,1.);
 vec3 Vd=normalize(eye-W);
 if(k==5.){
  vec2 uv=p*.9;
  float r1=n(uv*1.3+vec2(time*.25,time*.1)),r2=n(uv*2.9-vec2(time*.18,-time*.3)),r3=n(uv*7.3+vec2(time*.6,time*.45));
  vec3 N=normalize(vec3((r1-.5)*.13+(r2-.5)*.08+(r3-.5)*.05,1.,(r2-r1)*.11+(r3-.5)*.05));
  vec3 Rf=reflect(-Vd,N);
  float fres=.02+.98*pow(1.-max(dot(N,Vd),0.),5.);
  float al=min(fres*.62,.55)+.035;
  vec3 refl=mix(skyH,skyZ,smoothstep(0.,.55,Rf.y))*mix(1.,.7,night);
  float sp=pow(max(dot(Rf,sunL),0.),400.)*2.2+pow(max(dot(Rf,sunL),0.),60.)*.035;
  vec3 col=refl*al+litC*sunC*sp*(1.-night*.55)*sunlit*cs;
  vec3 ld=lampP-W;float lr=length(ld);col+=lampC*pow(max(dot(Rf,ld/lr),0.),160.)*3./(1.+lr*lr*.15);
  frag=vec4(col*(1.-fg)+fogC*fg,1.-(1.-al)*(1.-fg));return;
 }
 if(k==16.){
  vec2 q=C.xy*2.-1.;float dsg=floor(C.z/10.+.001),sd=C.z-dsg*10.,tm=time+sd*50.;
  vec2 cq=q*(1.+.07*dot(q,q));
  float mask=dsg>.5&&dsg<1.5?1.-smoothstep(.93,.99,max(abs(q.x),abs(q.y))):1.-smoothstep(-.015,.015,length(max(abs(cq)-vec2(.76,.72)+(dsg>1.5?.1:0.),0.))-(dsg>1.5?.23:.13));
  if(dsg>.5&&dsg<1.5)cq=q;
  vec2 iu=cq/vec2(.9,.86)*.5+.5;
  vec3 img=smpte(clamp(iu,0.,1.));
  float roll=fract(tm*.07);img*=1.-.12*exp(-pow((iu.y-roll)*10.,2.));
  img*=(.88+.12*sin(iu.y*420.))*(.96+.04*sin(tm*57.));
  vec3 N=normalize(NRM);if(dot(N,Vd)<0.)N=-N;
  float fr=.04+.96*pow(1.-max(dot(N,Vd),0.),5.);
  vec3 col=img*2.15*(1.-.16*dot(q,q))*mask+vec3(.015,.02,.024)+mix(skyH,skyZ,.5)*.2*(fr+.04)+litC*pow(max(dot(reflect(-Vd,N),sunL),0.),140.)*.9*sunlit*cs;
  frag=vec4(mix(col,fogC,fg*.45),1.);return;
 }
 if(k==14.){
  vec3 N=normalize(NRM);float nv=abs(dot(N,Vd));if(dot(N,Vd)<0.)N=-N;
  float fr=.04+.96*pow(1.-nv,5.);vec3 Rf=reflect(-Vd,N);
  vec3 refl=mix(mix(skyH,fogC,.3),skyZ,smoothstep(-.1,.6,Rf.y));
  float sp=pow(max(dot(Rf,sunL),0.),220.)*2.4*cs*sunlit;
  float al=.07+fr*.55;
  vec3 col=refl*fr*.85+litC*sp+lampC*.035+C*.015;
  frag=vec4(col*(1.-fg)+fogC*fg*al,al);return;
 }
 if(k==13.){
  vec3 N=normalize(NRM);if(dot(N,Vd)<0.)N=-N;
  float mt=kr,rough=mt<.5?.5:mt<1.5?.3:mt<2.5?.75:mt<3.5?.9:mt<4.5?.42:mt>8.5?.5:mt>7.5?.86:.7,metal=mt<1.5?1.:0.;
  if(mt>9.5&&mt<10.5)a=texture(picT,C.xy).rgb;
  if(mt>12.5&&mt<13.5&&crf.y>.5&&Sd>.5){vec3 q=Lp;float fw=clamp(1.3-length(fwidth(q))*900.,0.,1.);a*=1.+.16*(.5+.5*sin(q.x*2600.)*sin(q.z*2600.)-.5)*fw;a*=.94+.12*n3(q*11.);}
  float ao=mix(1.,AW.x,crf.x);bool fine=crf.z>.5&&(mt<5.5||mt>7.5&&mt<10.5);
  if(crf.y>.5&&fine&&(mt<7.5||mt>8.5&&mt<9.5))craft(mt,a,N,rough);
  else if(mt>7.5&&mt<9.5){float e1=n(W.xz*2.1+W.y*1.7),e2=n(vec2(W.x+W.z,W.y)*13.),e3=n(vec2(W.x-W.z,W.y*(mt>8.5?.35:1.))*47.);a*=mt>8.5?.90+.10*e1+.10*e3:.80+.17*e1+.12*e2+.13*e3;
   if(mt<8.5&&!bake&&!cbake){float st=smoothstep(.55,.9,n(vec2((W.x+W.z)*5.,W.y*.7)))*.16;a*=1.-st;N=normalize(N+.16*vec3(n(W.yz*31.)-.5,n(W.xz*31.)-.5,n(W.xy*31.)-.5));}}
  if(snowK>.01&&mt<9.5&&(mt<5.5||mt>6.5)&&!bake&&!cbake){float up=smoothstep(.52,.80,N.y+.22*(n(W.xz*7.)-.5))*snowK*(1.-roofed(W));a=mix(a,vec3(.90,.93,.985),up);metal*=1.-up;rough=mix(rough,.9,up);}
  float ndl=max(dot(N,sunL),0.),nv=max(dot(N,Vd),0.),sh=cs*sunlit*light;
  vec3 H=normalize(sunL+Vd);float spec=pow(max(dot(N,H),0.),mix(140.,10.,rough))*(1.2-rough);
  vec3 F0=mix(vec3(.04),a,metal);float fr=pow(1.-nv,5.);
  vec3 env=mix(ambC*.7+fogC*.1,mix(skyH,skyZ,.5)*.8,N.y*.5+.5);
  if(mt>7.5&&mt<8.5)env=mix(env,vec3(dot(env,vec3(.3,.59,.11))),.72)*1.22+litC*vec3(.075,.07,.055)*(1.2-N.y*.6);
  vec3 lc=lampLight(W,N)+tvLight(W,N);
  vec3 col=a*(1.-metal)*(env*.9+litC*ndl*sh+lc*1.2)+(F0+(1.-F0)*fr)*(env*(.35+.5*(1.-rough))+litC*spec*sh*1.6+lc*.9)+a*metal*(env*.18+lc*.5);
  if(fine){
   lc/=1.+.55*max(max(lc.r,lc.g),lc.b); // 전구 여럿이 겹쳐도 하얀 벽이 타지 않게
   // 하늘·해 쪽·땅에서 튀는 빛을 나눔. 그늘에서도 면마다 밝기와 빛깔이 갈림
   vec3 hz=mix(skyH,fogC,.4),gb=gndC*(ambC*.5+litC*(.28+.30*max(sunL.y,0.)));
   if(mt>3.2&&mt<3.4)gb=mix(vec3(dot(gb,vec3(.33))),gb,.22)*1.35+ambC*.16; // 풀빛이 하얀 눈에 때처럼 묻지 않게
   vec3 top=mix(hz,mix(skyH,skyZ,.55),smoothstep(.1,.9,N.y));top=mix(top,vec3(dot(top,vec3(.3,.59,.11))),.42)*1.06;
   vec3 en=mix(gb,top,smoothstep(-1.,.25,N.y));
   float sd1=dot(normalize(N+vec3(0,1e-3,0)),normalize(vec3(sunL.x,.25,sunL.z)));
   en=en*(.80+.22*sd1)+litC*.13*max(sd1,0.)*(1.-.5*sh)+gb*.35*exp(-max(W.y-hero.y,0.)*2.2)*(1.-max(N.y,0.));
   vec3 aoC=mix(vec3(ao),vec3(1.),a*(1.-ao)*.55);aoC*=mix(.86,1.,ao);if(mt>3.2&&mt<3.4)aoC=mix(aoC,vec3(1.),.38);
   vec3 dN=fwidth(N);rough=min(1.,sqrt(rough*rough+min(dot(dN,dN)*.5,.45))); // 가는 모서리의 반짝임이 지글거리지 않게
   float r2=rough*rough,nh=max(dot(N,H),0.),lh=max(dot(sunL,H),0.),dn=nh*nh*(r2*r2-1.)+1.0001;
   float sp=min(r2*r2/(dn*dn*max(.1,lh*lh)*(r2*4.+2.)),7.)*ndl;
   vec3 Rf=reflect(-Vd,N),F=F0+(max(vec3(1.-rough),F0)-F0)*fr;
   float bl=.03+rough*.75;
   vec3 rf=mix(mix(gb,vec3(dot(gb,vec3(.33))),.45)*.95,mix(hz*1.12,mix(skyH,skyZ,.8),smoothstep(0.,.75,Rf.y)),smoothstep(-bl,bl,Rf.y));
   rf+=litC*pow(max(dot(Rf,sunL),0.),mix(48.,4.,rough))*.22*(.35+.65*sh);
   float so=clamp(pow(nv+ao,2.)-1.+ao,0.,1.);
   col=a*(1.-metal)*(en*aoC+litC*ndl*sh*mix(.72,1.,ao)+lc*1.2*mix(.6,1.,ao))+rf*F*so*mix(1.,.62,rough)+(litC*sp*sh+lc*.35)*F+a*metal*(en*.22*aoC+lc*.5);
  }
  if(fine&&mt>3.2&&mt<3.4){ // 눈은 그림처럼: 그늘을 검게 두지 않고 맑은 푸른색으로, 경계는 붓이 지나간 결로 번지게
   vec3 bq=vec3(Lp.x*.94+Lp.y*.34,Lp.y*.94-Lp.x*.34,Lp.z)*vec3(9.,30.,9.);
   float bs=n3(bq),b2=n3(bq*vec3(2.3,2.6,2.3)+5.),st=(bs*.68+b2*.32)-.5;
   float wr=clamp((dot(N,sunL)+.42)/1.42,0.,1.)*mix(.66,1.,sh)*mix(.85,1.,ao)+st*.30+.12*N.y;
   float s1=smoothstep(.10,.30,wr),s2=smoothstep(.30,.52,wr);
   vec3 am=mix(vec3(dot(ambC,vec3(.3,.59,.11))),ambC,.5);
   float lv=dot(litC,vec3(.3,.59,.11));
   vec3 g6=mix(vec3(dot(am,vec3(.33))),am*1.05,night),lit=mix(am,g6,.6)*.62+litC*.74,mid=(mix(am,g6,.7)*.66+lv*.58)*vec3(.93,.98,1.05),shd=(mix(am,g6,.7)*.62+lv*.46)*vec3(.80,.91,1.10);
   shd=mix(shd,shd*vec3(.88,.92,1.),smoothstep(.1,-.8,N.y));
   col=a*(mix(mix(shd*.90,mid*.84,s1),lit*.80,s2)*(1.+st*.14)+ambC*.45*night+lc*1.1)*mix(vec3(.84,.91,1.),vec3(1.),smoothstep(.2,.75,ao))*mix(vec3(1.),vec3(.86,.96,1.18),night);
  }
  if(mt>5.5&&mt<6.5)col=a*1.6;
  if(mt>6.5&&mt<7.5){ // 하얀 대리석: 무늬 없이 매끈, 반사는 아주 옅게
   if(!bake&&!cbake){ // 캐릭터를 가리는 앞쪽 벽은 그 둘레만 비움
    vec3 q=hero.xyz+vec3(0.,.5,0.)-cam.xyz;float hv=dot(q.xz,view.yx),hd=cam.w-q.y*view.z-hv*view.w;vec2 hs=vec2(dot(q.xz,vec2(view.x,-view.y)),q.y*view.w-hv*view.z)/hd;
    if(depth<hd-.45){float r=length((E.xy/depth-hs)*hd);if(smoothstep(.95,2.,r)<fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))&&r<2.)discard;}}
   vec3 Rf=reflect(-Vd,N);float gt=min(max(W.y-hero.y,.02)/max(-Rf.y,.02),40.);vec2 hp=W.xz+Rf.xz*gt;
   vec3 gc=mix(vec3(.27,.44,.15),vec3(.74,.47,.25),trailAt(hp))*(.8+.4*n(hp*1.7));
   gc=mix(gc*(ambC*.8+litC*.75),mix(skyH,fogC,.5),smoothstep(5.,36.,gt));
   vec3 rf=mix(gc,mix(skyH,skyZ,smoothstep(0.,.55,Rf.y)),smoothstep(-.05,.04,Rf.y));
   vec3 hc=hero.xyz+vec3(0.,.5,0.)-W;float ht=dot(hc,Rf);if(ht>0.)rf=mix(rf,vec3(.5,.42,.4)*(ambC+litC*.5),.75*smoothstep(.46,.18,length(hc-Rf*ht)));
   float bounce=max(-N.y*.5+.5,0.)*exp(-max(W.y-hero.y,0.)*1.1);
   vec3 am=mix(ambC,skyH,.3);am=mix(vec3(dot(am,vec3(.3,.59,.11))),am,.22)*mix(1.18,1.,night);
   vec3 dif=a*(am+litC*ndl*sh*.36+vec3(.11,.13,.08)*litC*bounce*.5+lc*1.2);
   col=mix(dif,rf,.12+.5*pow(1.-nv,4.))+litC*pow(max(dot(N,H),0.),220.)*sh*.55;
  }
  if(mt>10.5&&mt<11.5)col=mix(a*vec3(1.12,.92,.66),mix(a,vec3(1.,.93,.78),.55)*1.55,pow(nv,2.4)); // 켜진 전구: 테두리는 유리 빛깔, 가운데는 하얗게
  if(mt>13.5)col=a*a*1.28*(.72+.42*nv)+a*(env*.25+litC*ndl*sh*.35);else if(mt>12.5)col=a*(mix(ambC,vec3(dot(ambC,vec3(.33))),.35)*.92+litC*mix(.34,1.,sh)*(.42+.4*ndl+.22*max(dot(-Vd,sunL),0.))+lc*1.3)*mix(vec3(ao),vec3(1.),.35+.3*a); // 꽃잎: 그늘에서도 빛이 비쳐 들어 탁해지지 않음
  if(mt>11.5&&mt<12.5){ // 잔잔한 검은 물. 솟는 자리에서 둥근 물결이 퍼지고 하늘과 가까운 불빛이 비침
   vec2 q=C.xy*16.-8.,gr=(vec2(n(q*3.1+time*.31),n(q*3.7-time*.27))-.5)*.05;
   for(int i=-1;i<2;i++){vec2 d=q-vec2(float(i)*1.8,0.);float r=length(d)+1e-3;gr+=d/r*cos(r*30.-time*5.)*exp(-r*2.1)*.17;}
   vec3 Nw=normalize(vec3(gr.x,1.,gr.y)),Rf=reflect(-Vd,Nw);Rf.y=abs(Rf.y);
   float fw=.07+.93*pow(1.-max(dot(Nw,Vd),0.),3.2);
   col=vec3(.012,.015,.018)*(ambC+litC*sh)+sky(Rf)*fw*.95+litC*pow(max(dot(Rf,sunL),0.),300.)*sh;
   for(int i=0;i<4;i++){vec3 d=tvP[i].xyz-W;float r=length(d)+1e-3;col+=tvC[i]*tvP[i].w*pow(max(dot(Rf,d/r),0.),70.)*1.5/(1.+r*.2);}
  }
  col+=selHL*(vec3(1.,.96,.88)*.6*pow(1.-nv,2.)+.04);
  a=col;
 }
 float shade=1.,lam=1.;
 if(G.z>.5){vec3 N=normalize(vec3(-G.x,1.,-G.y));lam=dot(N,sunL);shade=.4+.6*clamp(lam,0.,1.);}
 if(k==0.)a*=.88+.09*grain+.11*n(p*3.)+.042*n(p*43.);
 float wd=-.46-W.y;
 vec2 wp=p+.05*vec2(sin(p.y*3.1+time*1.7),cos(p.x*2.7+time*1.4));
 if(wd>0.&&k==0.){
  float band=sin(dot(wp,vec2(.8,1.5))*7.+n(wp*1.1)*7.);
  a*=.9+.08*band;
  a*=mix(1.,.72,step(.88,hash(floor(wp*24.))));
  a*=mix(1.,1.12,step(.93,hash(floor(wp*31.)+7.)));
 }
 if(k==13.){}else if(k==6.){
  vec3 alb6=a;
  vec3 N=normalize(NRM);if(dot(N,Vd)<0.)N=-N;
  float wool=0.,dent=0.;
  if(kr>15.){ // 털실 목도리: C는 색이 아니라 (코, 단, 끝에서 몇 단째)
   float q6=kr-16.;vec3 yarn=vec3(floor(q6/4096.),floor(mod(q6,4096.)/64.),mod(q6,64.))/63.;
   wool=1.;
   // 끝자락 줄무늬. 밝은 목도리면 어두운 줄로
   float lum=dot(yarn,vec3(.3,.59,.11)),row=C.z;
   vec3 alt=mix(vec3(.93,.87,.74),yarn*.62,smoothstep(.62,.78,lum));
   float band=step(1.,row)*(1.-step(4.,row))+step(6.,row)*(1.-step(8.,row));
   a=mix(yarn,alt,band);
   // 메리야스뜨기: 코마다 V자로 기운 실 두 가닥
   float x6=fract(C.x)-.5,ax=abs(x6),px=max(length(fwidth(C.xy)),1e-4),near=clamp(1.25-px*1.9,0.,1.);
   float str=1.-pow(abs(ax*4.-1.),2.2),sl=fract(C.y-ax*1.5),lp=1.-pow(abs(sl*2.-1.),2.6);
   float h6=row<-.5?.6+.4*sin((C.x+C.y*2.)*6.2832):str*(.45+.55*lp);
   float ply=.5+.5*sin((sl*2.+ax*9.*sign(x6))*6.2832); // 실이 꼬인 결
   dent=(1.-h6)*near;
   a*=mix(.95,.74+.30*h6,near)*(1.-.07*ply*clamp(1.25-px*6.,0.,1.));
   a*=.94+.12*n(C.xy*.31+7.);
   vec3 X1=dFdx(W),Y1=dFdy(W),r1=cross(Y1,N),r2=cross(N,X1);float dt=dot(X1,r1);
   N=normalize(abs(dt)*N-sign(dt)*(dFdx(h6)*r1+dFdy(h6)*r2)*.0036*near);
   alb6=a;
  }
  float ndl=dot(N,sunL),nv=max(dot(N,Vd),0.);
  float sh=cs*sunlit*light;
  float wrap=clamp((ndl+.5)/1.5,0.,1.);wrap*=wrap;
  float term=smoothstep(-.42,.12,ndl)*(1.-smoothstep(.12,.72,ndl));
  vec3 skyc=mix(skyH,skyZ,.5);
  vec3 hemi=mix(ambC*.5+litC*vec3(.32,.3,.18)*.55,ambC*.55+skyc*.3,N.y*.5+.5)*1.12;
  float ao=mix(.55,1.,smoothstep(0.,.24,W.y-hero.y));
  vec3 hd=W-headC.xyz;
  ao*=1.-.5*exp(-max(length(hd)-headC.w,0.)/.07)*smoothstep(.05,-.2,hd.y);
  vec3 H=normalize(sunL+Vd);float nh=max(dot(N,H),0.);
  float spec=(pow(nh,60.)*.3+pow(nh,9.)*.035)*sh;
  float back=pow(clamp(dot(-Vd,sunL),0.,1.),3.)*pow(1.-nv,1.5);
  float fr=pow(1.-nv,4.);
  vec3 sss=a*a*vec3(1.,.5,.42);
  vec3 lc=lampLight(W,N)+tvLight(W,N);
  a+=vec3(1.,.95,.82)*pow(1.-nv,2.4)*heroHL*.55;
  a=a*(hemi*ao+litC*wrap*sh*1.02+lc*1.1)+sss*(litC*term*.55*mix(.35,1.,sh)+lc*.35)+a*litC*back*.55+litC*spec+skyc*fr*.2*ao;
  if(wool>.5){ // 털실: 광택 없이 폭신하고 가장자리에 보풀이 빛을 머금음
   float w6=clamp((ndl+.35)/1.35,0.,1.);
   vec3 lift=mix(alb6,vec3(dot(alb6,vec3(.33)))+.12,.3);
   a=alb6*(hemi*ao*(1.-.22*dent)+litC*w6*sh*1.0+lc*1.05)+alb6*alb6*litC*term*.25*sh;
   a+=lift*pow(1.-nv,2.6)*(ambC*.55+litC*(.10+.32*sh))*ao;
  }else if(kr>.5){
   vec3 Tg=kr<1.5?normalize(cross(N,vec3(0,1,0))+vec3(1e-4)):normalize(vec3(0,1,0)-N*N.y+vec3(1e-4));
   float th1=dot(Tg,H),aniso=pow(sqrt(max(1.-th1*th1,0.)),70.),aniso2=pow(sqrt(max(1.-pow(dot(Tg,normalize(H+N*.25)),2.),0.)),18.);
   float wv=.5+.5*sin(dot(W,vec3(37.,51.,29.))*1.3);
   vec3 silk=alb6*(hemi*ao*.9+litC*wrap*sh*.95+lc)+alb6*alb6*litC*term*.4*sh;
   silk+=(litC*aniso*.5+mix(alb6,vec3(1.),.4)*litC*aniso2*.22)*sh*(.85+.15*wv);
   silk+=mix(alb6,vec3(1.,.9,.85),.5)*pow(1.-nv,2.5)*.3*ao*mix(ambC*1.4,litC,.5);
   a=silk;
  }
 }else{
  float l=light*sunlit*smoothstep(-.1,.28,lam)*cs;
  if(k==3.)l=light*(.46+.54*sunlit)*cs;
  if(k==9.)l=.09+.91*l;
  vec3 alb=a;
  a*=shade;
  a=mix(a*ambC+ambC*.07,a*litC+sunC*.05,l);
  vec3 Nt=G.z>.5?normalize(vec3(-G.x,1.,-G.y)):vec3(0,1,0);
  if(k==1.||k==9.)Nt=normalize(Nt+normalize(lampP-W)*.8);
  a+=alb*(lampLight(W,Nt)+tvLight(W,Nt))*(k==7.?.8:1.);
  if(heroHL>.01){vec2 hd=W.xz-hero.xz;float hr=length(hd);a+=vec3(1.,.93,.78)*heroHL*(.16*exp(-hr*hr*2.4)+.3*exp(-pow((hr-.62)*10.,2.)));}
  vec2 h=p-hero.xz;
  if(W.y<hero.y+.49)a*=1.-.42*exp(-dot(h,h)*14.)*(1.-night*.5);
 }
 if(wd>0.){
  float pathL=wd/max(Vd.y,.12)+wd;
  float c1=n(wp*1.6+vec2(time*.35,time*.2)),c2=n(wp*2.26-vec2(time*.28,-time*.31));
  float caus=pow(1.-abs(c1-c2),16.)*exp(-wd*.75)*sunlit*light*cs*smoothstep(-.05,.3,sunL.y);
  a+=litC*caus*.38*smoothstep(0.,.12,wd);
  vec3 deep=vec3(.035,.22,.27)*mix(ambC,litC,.55)*1.3;
  a=a*exp(-vec3(.5,.15,.1)*pathL)+deep*(1.-exp(-pathL*.36));
 }else if(k==0.||k==7.){
  float ab=W.y+.46;
  a*=1.-.28*smoothstep(.22,0.,ab);
 }
 float wl=1.-smoothstep(0.,.04,abs(W.y+.46-.018*sin(time*1.3+p.x*.8+p.y*.6)));
 if(k==0.||k==7.)a=mix(a,mix(ambC,litC,.7)*.95,wl*.6);
 {vec3 fz=fogC;if(fg>.5)fz=mix(fogC,sky(-Vd),smoothstep(.5,.92,fg));a=mix(a,fz,fg);}if(sink.w>.5&&k==6.)a=mix(a,sink.rgb,smoothstep(.30,-.06,W.y-hero.y+.05*sin(W.x*19.+W.z*23.)));
 frag=vec4(a,1.);
}`,
);
link(P);
g.useProgram(P);
g.enable(g.DEPTH_TEST);
