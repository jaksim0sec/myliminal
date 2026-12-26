// 켜진 불 둘레의 빛 번짐. 불마다 둥근 점 하나를 더하기로 얹음 (깊이는 비교만 하고 쓰지 않음)
//   소품 종류의 def.glow = meta → [[x, y, z, 반지름, 세기], ...] (배율 1 기준)
const GP = g.createProgram();
compile(
  GP,
  g.VERTEX_SHADER,
  `layout(location=0)in vec3 pos;layout(location=1)in vec2 rs;
uniform vec4 view,cam,xf;uniform vec3 at;uniform float foc,aspect,HEIGHT,time;out float I;
void main(){vec3 l=pos*xf.z;vec3 p=vec3(xf.x*l.x+xf.y*l.z,l.y,-xf.y*l.x+xf.x*l.z)+at,q=p-cam.xyz;
 float u=dot(q.xz,vec2(view.x,-view.y)),v=dot(q.xz,view.yx),d=cam.w-q.y*view.z-v*view.w-rs.x*xf.z*.4;
 gl_Position=vec4(u*foc/aspect,(q.y*view.w-v*view.z)*foc,d*1.000533-.16004,d);
 float s=rs.x*xf.z*HEIGHT*foc/max(d,.2);gl_PointSize=clamp(s,2.,260.);
 I=rs.y*min(1.,s/3.)*smoothstep(.25,1.2,d)*(1.-smoothstep(38.,60.,d))*(.96+.04*sin(time*1.7+pos.x*9.+pos.y*5.));}`,
);
compile(
  GP,
  g.FRAGMENT_SHADER,
  `in float I;uniform vec3 col;out vec4 frag;
void main(){float r=length(gl_PointCoord*2.-1.);if(r>1.)discard;float k=1.-r;frag=vec4(col*I*(k*k*.55+exp(-r*r*16.)*.5),0.);}`,
);
link(GP);
const gpU = Object.fromEntries(
  ['view', 'cam', 'xf', 'at', 'foc', 'aspect', 'HEIGHT', 'time', 'col'].map(k => [k, g.getUniformLocation(GP, k)]),
);
const glowBufs = new Map();
function glowBuf(p) {
  const def = PropTypes.get(p.type),
    key = p.type + '|' + def.variant(p.meta);
  let b = glowBufs.get(key);
  if (!b) {
    const l = def.glow(p.meta);
    b = [g.createBuffer(), l.length];
    g.bindBuffer(g.ARRAY_BUFFER, b[0]);
    g.bufferData(g.ARRAY_BUFFER, new Float32Array(l.flat()), g.STATIC_DRAW);
    glowBufs.set(key, b);
  }
  return b;
}
function glowDraw(asp, h, night, t) {
  let on = false;
  for (const p of Props.list) {
    if (!PropTypes.get(p.type).glow || !p._L || hypot(p.x - cx, p.z - cz) > 60) continue;
    if (!on) {
      on = true;
      g.useProgram(GP);
      g.uniform4f(gpU.view, cos(yaw), sin(yaw), sin(look), cos(look));
      g.uniform4f(gpU.cam, cx, cameraY, cz, range);
      g.uniform1f(gpU.foc, FOC);
      g.uniform1f(gpU.aspect, asp);
      g.uniform1f(gpU.HEIGHT, h);
      g.uniform1f(gpU.time, t);
      g.enable(g.BLEND);
      g.blendFunc(g.ONE, g.ONE);
      g.depthMask(false);
      g.disableVertexAttribArray(2);
      g.enableVertexAttribArray(0);
      g.enableVertexAttribArray(1);
    }
    const [b, n] = glowBuf(p),
      k = lerp(0.3, 1, night) * (p._L.flicker ? 0.93 + 0.07 * sin(t * 9 + p._seed * 30) * sin(t * 5.3) : 1);
    g.bindBuffer(g.ARRAY_BUFFER, b);
    g.vertexAttribPointer(0, 3, g.FLOAT, false, 20, 0);
    g.vertexAttribPointer(1, 2, g.FLOAT, false, 20, 12);
    g.uniform4f(gpU.xf, cos(p.yaw), sin(p.yaw), p.s, 0);
    g.uniform3f(gpU.at, p.x, p.y + (p._sink || 0), p.z);
    g.uniform3fv(
      gpU.col,
      p._L.color.map(x => x * k),
    );
    g.drawArrays(g.POINTS, 0, n);
  }
  if (!on) return;
  g.depthMask(true);
  g.disable(g.BLEND);
  g.useProgram(P);
}
