// 눈 위의 발자국. 내가 걸은 자리에 남았다가 눈에 덮이듯 천천히 사라짐
//   손님에게는 주인이 앉은 자리까지 걸어온 발자국도 보임 (앉은 자리와 방향으로 그림)
const Steps = { l: [], at: [0, 0], foot: 1, own: null, buf: null },
  STEP_LIFE = 90;
const SF = g.createProgram();
compile(
  SF,
  g.VERTEX_SHADER,
  `layout(location=0)in vec3 pos;layout(location=1)in vec3 uvk;uniform vec4 view,cam;uniform float foc,aspect;out vec3 U;out float D;
void main(){vec3 q=pos-cam.xyz;float u=dot(q.xz,vec2(view.x,-view.y)),v=dot(q.xz,view.yx),d=cam.w-q.y*view.z-v*view.w;U=uvk;D=d;
 gl_Position=vec4(u*foc/aspect,(q.y*view.w-v*view.z)*foc,(d-.05)*1.000533-.16004,d);}`,
);
compile(
  SF,
  g.FRAGMENT_SHADER,
  `in vec3 U;in float D;uniform vec3 col;out vec4 frag;
void main(){vec2 q=U.xy;float w=.62+.16*q.y;float r=length(vec2(q.x/w,q.y));float a=(1.-smoothstep(.62,1.,r))*U.z*(1.-smoothstep(24.,44.,D));if(a<.01)discard;
 float lip=smoothstep(.5,.95,r)*.35;a*=1.-lip;frag=vec4(col*a,a);}`,
);
link(SF);
const sfU = Object.fromEntries(['view', 'cam', 'foc', 'aspect', 'col'].map(k => [k, g.getUniformLocation(SF, k)]));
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
  const l = Steps.l.map(q => [q, 0.62 * Math.min(1, (STEP_LIFE - (performance.now() - q[3]) / 1000) / 30)]);
  for (const q of Steps.own || []) l.push([q, 0.55 * q[3]]);
  const V = [];
  for (const [[x, z, a], k0] of l) {
    const k = k0 * Fx.snow;
    if (k < 0.02) continue;
    const cs = cos(a),
      sn = sin(a),
      P0 = (i, j) => {
        const px = x + cs * i * 0.088 + sn * j * 0.135,
          pz = z - sn * i * 0.088 + cs * j * 0.135;
        V.push(px, landAt(px, pz) + 0.02, pz, i, j, k);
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
  const s = sky(hour).day;
  g.uniform3f(sfU.col, lerp(0.01, 0.1, s), lerp(0.02, 0.17, s), lerp(0.05, 0.3, s)); // 바닥색을 눌러 어둡게: 볕에서도 그늘에서도 보임
  Steps.buf = Steps.buf || g.createBuffer();
  g.bindBuffer(g.ARRAY_BUFFER, Steps.buf);
  g.bufferData(g.ARRAY_BUFFER, new Float32Array(V), g.STREAM_DRAW);
  g.disableVertexAttribArray(2);
  for (let i = 0; i < 2; i++) {
    g.enableVertexAttribArray(i);
    g.vertexAttribPointer(i, 3, g.FLOAT, false, 24, i * 12);
  }
  g.enable(g.BLEND);
  g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
  g.depthMask(false);
  g.drawArrays(g.TRIANGLES, 0, V.length / 6);
  g.depthMask(true);
  g.disable(g.BLEND);
  g.useProgram(P);
}
