// 후처리: 몽환 그레이딩, 블룸, 설정 패널 글라스
// post: dream grading, bloom haze and refractive glass (설정 패널 + data-glass 붙은 UI 요소, 최대 11개)
// 유리 질감: lens=가장자리 굴절 세기, blur=비치는 배경 흐림(밉 레벨), tint=하얀 끼, rim=테두리 빛, shadow=아래 그림자
const GLASS_STYLES = {
  liquid: { lens: 0.38, blur: 3, tint: 0.04, rim: 1, shadow: 0.1 },
  clear: { lens: 0.12, blur: 1.2, tint: 0.015, rim: 0.45, shadow: 0 },
  frost: { lens: 0.06, blur: 4.6, tint: 0.1, rim: 0.35, shadow: 0.03 },
  whisper: { lens: 0.2, blur: 2.2, tint: 0.03, rim: 0.3, shadow: 0 },
};
let GLASS = GLASS_STYLES.liquid; // 확정: A 액체 굴절
const Q = g.createProgram();
compile(Q, g.VERTEX_SHADER, `void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0.,1.);}`);
compile(
  Q,
  g.FRAGMENT_SHADER,
  `
uniform sampler2D scene;uniform vec2 outRes,uvS;uniform float time,dream,bloomAmt,sat,expo;uniform vec3 lift,haze;
uniform vec4 glassA[12];uniform float glassRA[12];uniform vec2 glassX[12];uniform vec4 gP;uniform float gShadow;out vec4 frag;
vec2 SU(vec2 uv){return clamp(uv,vec2(0.),vec2(1.))*uvS;}
vec3 tap(vec2 uv,float lod){return textureLod(scene,SU(uv),lod).rgb;}
vec3 soft(vec2 uv,float lod){vec2 px=exp2(lod)/vec2(textureSize(scene,0))/uvS;
 return (tap(uv+px*vec2(.75,.3),lod)+tap(uv+px*vec2(-.3,.75),lod)+tap(uv-px*vec2(.75,.3),lod)+tap(uv-px*vec2(-.3,.75),lod))*.25;}
float box(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 grade(vec3 c){c*=expo;float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,sat);return c+lift*(1.-c);}
void main(){
 vec2 fc=gl_FragCoord.xy,uv=fc/outRes,d=uv-.5;
 float r2=dot(d*vec2(outRes.x/outRes.y,1.),d*vec2(outRes.x/outRes.y,1.));
 float ca=.0022*dream*(.25+r2*2.6);
 vec3 col;
 if(dream>.01){col=vec3(texture(scene,SU(uv-d*ca)).r,texture(scene,SU(uv)).g,texture(scene,SU(uv+d*ca)).b);
  float eb=dream*clamp(smoothstep(.28,.52,abs(d.y))*.9+smoothstep(.2,.55,r2)*.6,0.,1.);
  if(eb>.02)col=mix(col,tap(uv,1.7),eb*.75);
 }else col=texture(scene,SU(uv)).rgb;
 vec2 p4=exp2(4.)/vec2(textureSize(scene,0))/uvS,p6=p4*3.5;
 vec3 b=(tap(uv+p4*vec2(.5,.5),4.)+tap(uv-p4*vec2(.5,.5),4.))*.25+(tap(uv+p6*vec2(.5,-.5),5.8)+tap(uv-p6*vec2(.5,-.5),5.8))*.25;
 col+=max(b-.5,0.)*2.4*bloomAmt*(.35+.65*dream);
 col=mix(col,1.-(1.-col)*(1.-b*.6),dream*.22);
 col=grade(col);
 float vig=smoothstep(.2,1.05,r2*1.5);
 col=mix(col,col*.8,vig*.5);
 col=mix(col,haze,vig*.22*dream);
 col+=(hash(fc+fract(time*7.3)*917.)-.5)*.04*dream;
 for(int gi=0;gi<12;gi++){vec4 glass=glassA[gi];float glassR=glassRA[gi];if(glass.z<2.)break;
  vec2 hb=glass.zw*.5,pp=fc-glass.xy-hb;
  if(abs(pp.x)>hb.x+44.||abs(pp.y)>hb.y+44.)continue;
  float sd=box(pp,hb,glassR);
  col*=1.-gShadow*exp(-max(box(pp+vec2(0.,3.),hb,glassR),0.)/9.);
  if(sd<1.){
   float e=max(-sd,0.),bev=min(min(hb.x,hb.y)*.95,24.),t=clamp(e/bev,0.,1.);
   vec2 gN=vec2(box(pp+vec2(1,0),hb,glassR)-box(pp-vec2(1,0),hb,glassR),box(pp+vec2(0,1),hb,glassR)-box(pp-vec2(0,1),hb,glassR));
   gN/=max(length(gN),1e-4);
   float lens=pow(1.-t,3.);
   float disp=lens*bev*gP.x+1.;
   vec2 base=fc+gN*disp;
   float bl=gP.y+glassX[gi].x;vec3 g3=vec3(soft((base+gN*lens*1.5)/outRes,bl).r,soft(base/outRes,bl).g,soft((base-gN*lens*1.5)/outRes,bl).b);
   g3=grade(g3);
   float lum=dot(g3,vec3(.3,.59,.11));
   float lw=max(lum,dot(grade(tap(uv,6.2)),vec3(.3,.59,.11)));
   g3*=mix(1.,.56/max(lw,.56),smoothstep(.44,.66,lw));g3=mix(vec3(dot(g3,vec3(.3,.59,.11))),g3,1.+.25*smoothstep(.5,.9,lw));
   g3=mix(g3*1.02+.012,vec3(1.),(gP.z+max(glassX[gi].y,0.))*(1.-.8*smoothstep(.44,.66,lw)));if(glassX[gi].y<0.)g3=mix(mix(vec3(dot(g3,vec3(.3,.59,.11))),g3,.72),vec3(.085,.095,.11),-glassX[gi].y);
   vec2 Ld=normalize(vec2(-.55,.85));
   float rim=exp(-e*e/3.2),key=pow(max(dot(gN,Ld),0.),1.6),back=pow(max(-dot(gN,Ld),0.),2.5);
   g3+=gP.w*(rim*(.06+.38*key+.14*back)+lens*(.02+.04*key));
   col=mix(col,g3,clamp(.5-sd,0.,1.));
  }
 }
 frag=vec4(col,1.);
}`,
);
link(Q);
const qu = Object.fromEntries(
  [
    'scene',
    'outRes',
    'uvS',
    'time',
    'dream',
    'bloomAmt',
    'sat',
    'expo',
    'lift',
    'haze',
    'glassA',
    'glassRA',
    'glassX',
    'gP',
    'gShadow',
  ].map(k => [k, g.getUniformLocation(Q, k)]),
);
g.useProgram(Q);
g.uniform1i(qu.scene, 7);
g.useProgram(P);
