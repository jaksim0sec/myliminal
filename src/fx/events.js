// 철마다 열리는 이벤트 효과. 주인이 켜고 끔. 기간이 지나면 켜 뒀어도 저절로 쉼
//   새 이벤트: EVENTS에 한 줄 + F_FLK의 kind 모양 하나
const EVENTS = [
  { id: 'snow', kind: 0, name: '눈 내리기', from: 1201, to: 229 },
  { id: 'petal', kind: 1, name: '벚꽃 날리기', from: 320, to: 430 },
  { id: 'leaf', kind: 2, name: '낙엽 날리기', from: 1001, to: 1130 },
];
const Fx = { on: '', k: 0, snow: 0, first: true, test: null };
const eventNow = () => {
  if (Fx.test) return EVENTS.find(e => e.id === Fx.test);
  const d = new Date(),
    m = (d.getMonth() + 1) * 100 + d.getDate();
  return EVENTS.find(e => (e.from <= e.to ? m >= e.from && m <= e.to : m >= e.from || m <= e.to)) || null;
};
const fxLive = () => {
  const e = eventNow();
  return e && Fx.on === e.id ? e : null;
};
function fxFrame(dt) {
  const e = fxLive();
  if (e) Fx.kind = e.kind;
  const s = e && e.id === 'snow' ? 1 : 0;
  if (Fx.first) {
    Fx.first = false;
    Fx.k = e ? 1 : 0;
    Fx.snow = s;
    return;
  }
  Fx.k = lerp(Fx.k, e ? 1 : 0, 1 - Math.exp(-dt * 1.3));
  Fx.snow = clamp(Fx.snow + (s ? dt / 14 : -dt / 5));
}
const fxRow = document.getElementById('fxRow'),
  moonPill = document.getElementById('moonPill');
function fxUI() {
  moonPill.classList.toggle('on', !!Space.moon);
  const e = eventNow();
  fxRow.style.display = e ? '' : 'none';
  if (!e) return;
  document.getElementById('fxIc').innerHTML = ICON[e.id];
  document.getElementById('fxName').textContent = e.name;
  document.getElementById('fxWhen').textContent = `이벤트 이펙트 · ${Math.floor(e.to / 100)}월까지`;
  fxRow.classList.toggle('on', Fx.on === e.id);
  fxRow.setAttribute('aria-checked', Fx.on === e.id);
}
fxRow.onclick = () => {
  const e = eventNow();
  if (!e) return;
  Fx.on = Fx.on === e.id ? '' : e.id;
  Props._saveT = 0.3;
  fxUI();
};
moonPill.onclick = () => {
  Drawer.cells.find(q => q.id === 'sp-moon').el.onclick();
  fxUI();
};
function fxPalette(pal) {
  const k = Fx.snow;
  if (k < 0.01) return;
  const g0 = c => {
    const l = c[0] * 0.3 + c[1] * 0.55 + c[2] * 0.15;
    return [l, l, l * 1.05];
  };
  pal.mtn = mix3(pal.mtn, mix3(pal.hor, [1, 1, 1], 0.35), 0.55 * k);
  pal.hor = mix3(pal.hor, g0(pal.hor), 0.38 * k);
  pal.zen = mix3(
    pal.zen,
    g0(pal.zen).map(x => x * 1.12),
    0.34 * k,
  );
  pal.fog = mix3(pal.fog, g0(pal.fog), 0.3 * k);
  pal.lit = pal.lit.map(x => x * (1 - 0.23 * k));
  pal.amb = mix3(
    pal.amb,
    g0(pal.amb).map((x, i) => x * [1.17, 1.19, 1.24][i]),
    0.8 * k,
  );
  pal.bloom *= 1 - 0.45 * k;
}
const V_FLK = `${SP_COM}uniform vec3 ctr;uniform float amt,HEIGHT,foc;uniform int kind;uniform int sN;uniform vec4 sB[4],sC[4],sT;out float al,sd,ro;
float h(float n){return fract(sin(n*12.9898+4.1)*43758.5453);}
void main(){float i=float(gl_VertexID);sd=h(i*.731+9.);vec3 s=vec3(h(i+1.),h(i*1.37+3.),h(i*2.11+7.)),B=vec3(24.,11.,24.);
 float fall=kind==0?mix(.55,1.25,sd):mix(.45,.85,sd),sw=kind==0?.35:.9;vec3 p=s*B;
 p.y-=time*fall;p.x+=time*(kind==0?.32:.75)+sw*sin(time*(.5+sd)+i);p.z+=sw*.7*cos(time*(.4+sd*.7)+i*1.7);
 p=ctr+mod(p-ctr,B)-B*vec3(.5,.36,.5);vec3 e=abs(p-ctr)/(B*.5);al=amt*(1.-smoothstep(.75,1.,max(e.x,e.z)));
 for(int j=0;j<4;j++){if(j>=sN)break;vec2 q=p.xz-sB[j].xy,l=vec2(sB[j].z*q.x-sB[j].w*q.y,sB[j].w*q.x+sB[j].z*q.y);if(abs(l.x)<sC[j].x+.25&&l.y>sC[j].y-.25&&l.y<sC[j].z+.25&&p.y<sT[j]+.15)al=0.;}
 gl_Position=VP*vec4(p,1.);float w=gl_Position.w,sz=kind==0?mix(.018,.050,sd*sd*sd):mix(.055,.10,sd);al*=smoothstep(.7,2.2,w);ro=time*(1.+sd*2.)+i;gl_PointSize=clamp(sz*HEIGHT*foc*.5/max(w,.1),1.3,34.);if(al<.01)gl_Position=vec4(9.,9.,9.,1.);}`;
const F_FLK = `in float al,sd,ro;out vec4 frag;uniform int kind;uniform vec3 litC,ambU;
void main(){vec2 q=gl_PointCoord*2.-1.;float a;vec3 c;if(kind==0){float r=dot(q,q);a=smoothstep(1.,.25,r);c=vec3(1.);}
 else{float s=sin(ro),o=cos(ro);q=vec2(o*q.x-s*q.y,s*q.x+o*q.y);q.y/=.35+.6*abs(sin(ro*1.3));float r=dot(q*vec2(kind==1?1.:.72,1.25),q*vec2(kind==1?1.:.72,1.25));a=smoothstep(1.,.8,r);c=kind==1?mix(vec3(1.,.80,.86),vec3(1.,.92,.95),sd):mix(vec3(.80,.36,.12),vec3(.93,.66,.18),sd);}
 a*=al*(kind==0?.9:1.);if(a<.01)discard;frag=vec4(c*(ambU*.75+litC*.55),1.)*a;}`;
let flkV = null;
function fxDraw(w, h) {
  if (Fx.k < 0.02) return;
  if (!SPG.flk) {
    spProg('flk', V_FLK, F_FLK);
    flkV = g.createVertexArray();
  }
  const l = spUse('flk', false),
    E = SP_PAL.eye;
  g.uniform3f(l.ctr, lerp(E[0], X, 0.35), lerp(E[1], HY, 0.4) + 2.4, lerp(E[2], Z, 0.35));
  g.uniform1f(l.amt, Fx.k * (1 - Morn.k));
  g.uniform1i(l.kind, Fx.kind || 0);
  g.bindVertexArray(flkV);
  g.enable(g.BLEND);
  g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
  g.depthMask(false);
  g.drawArrays(g.POINTS, 0, Math.round((Fx.kind ? 380 : 6000) * Fx.k * lerp(0.35, 1, Perf.q.grass)));
  g.depthMask(true);
  g.disable(g.BLEND);
  g.bindVertexArray(null);
  g.useProgram(P);
}
