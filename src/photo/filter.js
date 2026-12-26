// 사진 필터. 장면과 따로 도는 작은 화면 하나로 사진·미리보기·공유 카드를 모두 처리
//   새 필터: FILTERS에 한 줄. ex 밝기 co 대비 te 따뜻함 ti 분홍(+)·초록(-) sa 색 fa 바램 vi 가장자리 gr 입자 gl 번짐, sh·hi 어두운 곳·밝은 곳 색, st 그 세기
const FILTERS = [
  ['원본', {}],
  ['새벽', { ex: 0.05, te: -0.5, sa: -0.16, fa: 0.34, sh: [0.4, 0.49, 0.64], hi: [0.49, 0.52, 0.57], st: 0.55, gl: 0.25 }],
  ['오후', { te: 0.42, ex: 0.05, sa: 0.05, co: 0.05, fa: 0.14, hi: [0.63, 0.53, 0.38], st: 0.45, gl: 0.22 }],
  ['필름', { co: 0.2, sa: -0.1, te: 0.1, fa: 0.3, sh: [0.41, 0.55, 0.51], hi: [0.61, 0.53, 0.41], st: 0.55, gr: 0.34, vi: 0.22 }],
  ['꿈', { gl: 0.85, ex: 0.02, sa: 0.06, ti: 0.26, te: 0.05, fa: 0.28, co: -0.08 }],
  ['빛바램', { co: -0.22, sa: -0.42, fa: 0.75, te: 0.16, ex: 0.06, gr: 0.2 }],
  ['형광등', { te: 0.22, ti: -0.42, sa: -0.18, co: 0.1, fa: 0.24, gr: 0.24, vi: 0.12 }],
  ['깊은 밤', { ex: -0.36, te: -0.36, co: 0.14, sa: -0.2, sh: [0.35, 0.5, 0.64], st: 0.6, vi: 0.45 }],
  ['흑백', { sa: -1, co: 0.2, gr: 0.3, fa: 0.14 }],
];
const ADJ = [
    ['ex', '밝기', 'weather_sunny'],
    ['co', '대비', 'circle_half'],
    ['te', '따뜻함', 'temperature'],
    ['sa', '색', 'drop'],
    ['fa', '바램', 'cloud'],
    ['gl', '번짐', 'sparkle'],
    ['vi', '가장자리', 'scan'],
    ['gr', '입자', 'grid_dots'],
  ],
  ADJ_POS = { fa: 1, gl: 1, vi: 1, gr: 1 };
const PF = { cv: null, g: null };
function pfInit() {
  if (PF.g) return;
  const k = (PF.cv = document.createElement('canvas')),
    G = (PF.g = k.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: true })),
    p = (PF.p = G.createProgram());
  const V = `#version 300 es
uniform vec4 crop;out vec2 U,Q;void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);Q=q;U=crop.xy+vec2(q.x,1.-q.y)*crop.zw;gl_Position=vec4(q*2.-1.,0.,1.);}`,
    F = `#version 300 es
precision highp float;in vec2 U,Q;out vec4 O;uniform sampler2D T;uniform float ex,co,te,ti,sa,fa,vi,gr,gl,st,lod;uniform vec3 sh,hi;uniform vec2 sz;
float H(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){vec3 c=texture(T,U).rgb;
 if(gl>.001){vec3 b=textureLod(T,U,lod-5.).rgb*.45+textureLod(T,U,lod-4.).rgb*.35+textureLod(T,U,lod-3.).rgb*.2;c=mix(c,1.-(1.-c)*(1.-max(b-.12,0.)*.85),gl*.8);c=mix(c,b,gl*.10);}
 c*=exp2(ex*1.25)*vec3(1.+.16*te+.07*ti,1.-.10*ti,1.-.19*te+.07*ti);float mx=max(c.r,max(c.g,c.b));c=max(mix(min(c,1.),c/max(mx,1.),.55),0.);
 c=co>0.?mix(c,c*c*(3.-2.*c),co*1.3):mix(c,vec3(.5),-co*.75);
 float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,1.+sa);
 c+=((sh-.5)*(1.-l)*(1.-l)+(hi-.5)*l*l)*st*.9;c=mix(c,c*.80+.115,fa);
 vec2 q=Q-.5;c*=1.-vi*smoothstep(.12,.62,dot(q,q)*1.5);
 float n=H(floor(Q*sz/max(1.,sz.x/900.)))+H(floor(Q*sz/max(1.,sz.x/900.)+71.))-1.;c+=n*gr*.17*(1.-.55*l);O=vec4(clamp(c,0.,1.),1.);}`;
  for (const [t, s] of [
    [G.VERTEX_SHADER, V],
    [G.FRAGMENT_SHADER, F],
  ]) {
    const q = G.createShader(t);
    G.shaderSource(q, s);
    G.compileShader(q);
    if (!G.getShaderParameter(q, G.COMPILE_STATUS)) throw Error(G.getShaderInfoLog(q));
    G.attachShader(p, q);
  }
  G.linkProgram(p);
  G.useProgram(p);
  PF.u = {};
  for (let i = 0; i < G.getProgramParameter(p, G.ACTIVE_UNIFORMS); i++) {
    const n = G.getActiveUniform(p, i).name;
    PF.u[n] = G.getUniformLocation(p, n);
  }
  PF.t = G.createTexture();
  G.bindTexture(G.TEXTURE_2D, PF.t);
  for (const [a, b] of [
    [G.TEXTURE_MIN_FILTER, G.LINEAR_MIPMAP_LINEAR],
    [G.TEXTURE_MAG_FILTER, G.LINEAR],
    [G.TEXTURE_WRAP_S, G.CLAMP_TO_EDGE],
    [G.TEXTURE_WRAP_T, G.CLAMP_TO_EDGE],
  ])
    G.texParameteri(G.TEXTURE_2D, a, b);
  k.addEventListener('webglcontextlost', e => {
    e.preventDefault();
    PF.g = PF.src = null;
  });
}
// 고른 필터 × 세기 + 조정값
function pfMix(e) {
  const f = FILTERS[e.f][1],
    k = e.k,
    o = { sh: [0.5, 0.5, 0.5], hi: [0.5, 0.5, 0.5], st: (f.st || 0) * k };
  for (const n of ['ex', 'co', 'te', 'ti', 'sa', 'fa', 'vi', 'gr', 'gl'])
    o[n] = (f[n] || 0) * k + (e.adj[n] || 0) * (n === 'ex' || n === 'co' ? 0.6 : n === 'gr' || n === 'fa' ? 0.8 : 1);
  o.sa = Math.max(-1, o.sa);
  if (f.sh) o.sh = f.sh;
  if (f.hi) o.hi = f.hi;
  return o;
}
// src(캔버스)를 w×h로. 비율이 다르면 가운데를 잘라 맞춤. at: 세로로 자를 때 보는 높이(0 위 ~ 1 아래)
function pfDraw(src, o, w, h, at = 0.5) {
  pfInit();
  const G = PF.g,
    u2 = PF.u,
    k = PF.cv;
  w = Math.round(w);
  h = Math.round(h);
  if (k.width !== w || k.height !== h) {
    k.width = w;
    k.height = h;
  }
  if (PF.src !== src) {
    PF.src = src;
    G.bindTexture(G.TEXTURE_2D, PF.t);
    G.texImage2D(G.TEXTURE_2D, 0, G.RGBA8, G.RGBA, G.UNSIGNED_BYTE, src);
    G.generateMipmap(G.TEXTURE_2D);
  }
  const sa = src.width / src.height,
    da = w / h;
  let cw = 1,
    ch = 1;
  if (sa > da) cw = da / sa;
  else ch = sa / da;
  G.viewport(0, 0, w, h);
  G.uniform4f(u2.crop, (1 - cw) / 2, (1 - ch) * at, cw, ch);
  G.uniform1f(u2.lod, Math.log2(Math.max(src.width, src.height)));
  G.uniform2f(u2.sz, w, h);
  for (const n of ['ex', 'co', 'te', 'ti', 'sa', 'fa', 'vi', 'gr', 'gl', 'st']) G.uniform1f(u2[n], o[n]);
  G.uniform3fv(u2.sh, o.sh);
  G.uniform3fv(u2.hi, o.hi);
  G.drawArrays(G.TRIANGLE_STRIP, 0, 4);
  return k;
}
const PF0 = () => ({ f: 0, k: 1, adj: {} });
