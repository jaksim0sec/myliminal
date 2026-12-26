// 눈 위의 발자국. 내가 걸은 자리에 남았다가 눈에 덮이듯 천천히 사라짐
//   손님에게는 주인이 앉은 자리까지 걸어온 발자국도 보임 (앉은 자리와 방향으로 그림)
const Steps = { l: [], at: [0, 0], foot: 1, own: null, buf: null },
  STEP_LIFE = 90;
const SF = g.createProgram();
compile(
  SF,
  g.VERTEX_SHADER,
  `layout(location=0)in vec3 pos;layout(location=1)in vec4 uvk;uniform vec4 view,cam;uniform float foc,aspect;out vec3 U;out float D;flat out vec2 sun;uniform vec3 sunL;
void main(){vec3 q=pos-cam.xyz;float u=dot(q.xz,vec2(view.x,-view.y)),v=dot(q.xz,view.yx),d=cam.w-q.y*view.z-v*view.w;U=uvk.xyz;D=d;vec2 l=sunL.xz/max(length(sunL.xz),.01);sun=vec2(l.x*cos(uvk.w)-l.y*sin(uvk.w),l.x*sin(uvk.w)+l.y*cos(uvk.w));
 gl_Position=vec4(u*foc/aspect,(q.y*view.w-v*view.z)*foc,(d-.05)*1.000533-.16004,d);}`,
);
compile(
  SF,
  g.FRAGMENT_SHADER,
  // 덧칠하지 않고 바닥색에 곱함(1 = 그대로, 밝게도 어둡게도 됨): 볕에서도 그늘에서도 밤에도 눌린 눈의 옅은 푸른색
  `in vec3 U;in float D;flat in vec2 sun;uniform float deep;out vec4 frag;
float foot(vec2 q){vec2 a=(q-vec2(0.,.30))/vec2(.60,.58),b=(q-vec2(0.,-.52))/vec2(.46,.36);float d=min(length(a),length(b)*1.02),m=length(q/vec2(.40,.72));return min(d,m);}
void main(){vec2 q=U.xy;float k=U.z*(1.-smoothstep(24.,44.,D));float r=foot(q);if(r>1.35||k<.01)discard;
 float in1=1.-smoothstep(.80,1.02,r);
 vec2 n=normalize(vec2(foot(q+vec2(.05,0.))-foot(q-vec2(.05,0.)),foot(q+vec2(0.,.05))-foot(q-vec2(0.,.05)))+1e-4);
 float wall=smoothstep(.45,.95,r)*in1,s=dot(n,sun);
 vec3 m=mix(vec3(1.),vec3(.80,.885,.985),in1);
 m*=mix(vec3(1.),mix(vec3(1.07),vec3(.80,.88,1.),s*.5+.5),wall);
 m+=.07*smoothstep(.98,1.08,r)*(1.-smoothstep(1.08,1.33,r));
 m=pow(m,vec3(deep));
 frag=vec4(mix(vec3(1.),m,k)*.5,1.);}`,
);
link(SF);
const sfU = Object.fromEntries(['view', 'cam', 'foc', 'aspect', 'sunL', 'deep'].map(k => [k, g.getUniformLocation(SF, k)]));
function stepAdd(list, x, z, a, side, t) {
  list.push([x + cos(a) * side * 0.105, z - sin(a) * side * 0.105, a, t]);
}
function stepsFrame() {
  if (Fx.snow < 0.25 || Space.ground !== 'meadow') {
    Steps.l.length = 0;
    Steps.own = null;
    return;
  }
  const d = hypot(X - Steps.at[0], Z - Steps.at[1]);
  if (d > 2) Steps.at = [X, Z];
  else if (d > 0.34) {
    if (!Jump.air && !insideOf(X, Z)) stepAdd(Steps.l, X, Z, angle, (Steps.foot = -Steps.foot), performance.now());
    Steps.at = [X, Z];
    if (Steps.l.length > 260) Steps.l.splice(0, Steps.l.length - 260);
  }
  if (WORLD.guest && Mk.on && !Steps.own) {
    // 앉은 곳 뒤쪽에서 살짝 휘어 들어온 걸음
    Steps.own = [];
    const bend = (hashI(Math.round(Mk.x * 7), Math.round(Mk.z * 7)) - 0.5) * 0.09;
    let a = Mk.a,
      x = Mk.x - sin(a) * 0.35,
      z = Mk.z - cos(a) * 0.35;
    for (let i = 0; i < 34; i++) {
      stepAdd(Steps.own, x, z, a, i % 2 ? 1 : -1, 1 - i / 34);
      a += bend;
      x -= sin(a) * 0.34;
      z -= cos(a) * 0.34;
      if (structHit(x, z, landAt(x, z))) break;
    }
  }
}
function stepsDraw(asp) {
  const l = Steps.l.map(q => [q, Math.min(1, (STEP_LIFE - (performance.now() - q[3]) / 1000) / 30)]);
  for (const q of Steps.own || []) l.push([q, 0.9 * q[3]]);
  const V = [];
  for (const [[x, z, a], k0] of l) {
    const k = k0 * Fx.snow;
    if (k < 0.02) continue;
    const cs = cos(a),
      sn = sin(a),
      P0 = (i, j) => {
        const px = x + cs * i * 0.1 + sn * j * 0.15,
          pz = z - sn * i * 0.1 + cs * j * 0.15;
        V.push(px, landAt(px, pz) + 0.02, pz, i, j, k, a);
      };
    for (const [i, j] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, -1],
      [1, 1],
      [-1, 1],
    ])
      P0(i, j);
  }
  if (!V.length) return;
  g.useProgram(SF);
  g.uniform4f(sfU.view, cos(yaw), sin(yaw), sin(look), cos(look));
  g.uniform4f(sfU.cam, cx, cameraY, cz, range);
  g.uniform1f(sfU.foc, FOC);
  g.uniform1f(sfU.aspect, asp);
  const s = sky(hour);
  g.uniform3f(sfU.sunL, ...s.L);
  g.uniform1f(sfU.deep, lerp(2.3, 1.25, s.day)); // 어두울 때는 대비가 눌려 보여서 조금 더 깊게
  Steps.buf = Steps.buf || g.createBuffer();
  g.bindBuffer(g.ARRAY_BUFFER, Steps.buf);
  g.bufferData(g.ARRAY_BUFFER, new Float32Array(V), g.STREAM_DRAW);
  g.disableVertexAttribArray(2);
  for (let i = 0; i < 2; i++) {
    g.enableVertexAttribArray(i);
    g.vertexAttribPointer(i, 3 + i, g.FLOAT, false, 28, i * 12);
  }
  g.enable(g.BLEND);
  g.blendFuncSeparate(g.DST_COLOR, g.SRC_COLOR, g.ZERO, g.ONE);
  g.depthMask(false);
  g.drawArrays(g.TRIANGLES, 0, V.length / 7);
  g.depthMask(true);
  g.disable(g.BLEND);
  g.useProgram(P);
}
