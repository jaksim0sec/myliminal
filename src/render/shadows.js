// 유니폼 캐시, 태양·캐릭터 그림자맵
let uniforms = new Map(),
  u = s => (uniforms.has(s) ? uniforms.get(s) : uniforms.set(s, g.getUniformLocation(P, s)).get(s)),
  dyn = g.createBuffer();

// Sun shadow map for props; rebaked when the light direction moves.
const shadowTex = g.createTexture(),
  shadowFB = g.createFramebuffer();
g.activeTexture(g.TEXTURE5);
g.bindTexture(g.TEXTURE_2D, shadowTex);
g.texStorage2D(g.TEXTURE_2D, 1, g.DEPTH_COMPONENT24, 2048, 2048);
for (let [key, val] of [
  [g.TEXTURE_MIN_FILTER, g.LINEAR],
  [g.TEXTURE_MAG_FILTER, g.LINEAR],
  [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE],
  [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE],
  [g.TEXTURE_COMPARE_MODE, g.COMPARE_REF_TO_TEXTURE],
  [g.TEXTURE_COMPARE_FUNC, g.LEQUAL],
])
  g.texParameteri(g.TEXTURE_2D, key, val);
g.bindFramebuffer(g.FRAMEBUFFER, shadowFB);
g.framebufferTexture2D(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.TEXTURE_2D, shadowTex, 0);
g.drawBuffers([g.NONE]);
g.readBuffer(g.NONE);
g.bindFramebuffer(g.FRAMEBUFFER, null);
const csTex = g.createTexture(),
  csFB = g.createFramebuffer();
g.activeTexture(g.TEXTURE10);
g.bindTexture(g.TEXTURE_2D, csTex);
g.texStorage2D(g.TEXTURE_2D, 1, g.DEPTH_COMPONENT24, 1024, 1024);
for (let [key, val] of [
  [g.TEXTURE_MIN_FILTER, g.LINEAR],
  [g.TEXTURE_MAG_FILTER, g.LINEAR],
  [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE],
  [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE],
  [g.TEXTURE_COMPARE_MODE, g.COMPARE_REF_TO_TEXTURE],
  [g.TEXTURE_COMPARE_FUNC, g.LEQUAL],
])
  g.texParameteri(g.TEXTURE_2D, key, val);
g.bindFramebuffer(g.FRAMEBUFFER, csFB);
g.framebufferTexture2D(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.TEXTURE_2D, csTex, 0);
g.drawBuffers([g.NONE]);
g.readBuffer(g.NONE);
g.bindFramebuffer(g.FRAMEBUFFER, null);
g.useProgram(P);
g.uniform1i(u('cshadow'), 10);
g.uniform1i(u('sun'), 5);
g.uniform1f(u('objS'), 1);
function camDir(v) {
  const cy = cos(yaw),
    sy = sin(yaw),
    cl = cos(look),
    sl = sin(look),
    uu = v[0] * cy - v[2] * sy,
    vv = v[0] * sy + v[2] * cy;
  return [uu, v[1] * cl - vv * sl, v[1] * sl + vv * cl];
}
function camPos(p) {
  const d = camDir([p[0] - cx, p[1] - cameraY, p[2] - cz]);
  d[2] -= range;
  return d;
}
let bakedOff = [99, 99],
  shadowC = [0, -12],
  shadowY = 0;
function shadowFollow() {
  const far = hypot(X, Z + 12) > 19,
    q = far ? [Math.round(X / 8) * 8, Math.round(Z / 8) * 8] : [0, -12],
    y = HY > 5 || HY < -3 ? Math.round(HY / 4) * 4 : 0;
  if (q[0] !== shadowC[0] || q[1] !== shadowC[1] || y !== shadowY) {
    shadowC = q;
    shadowY = y;
    bakedOff = [99, 99];
  }
}
function bakeSun(off) {
  bakedOff = off.slice();
  g.useProgram(P);
  g.uniform1i(u('sun'), 6);
  g.uniform2f(u('shOff'), off[0], off[1]);
  g.uniform2f(u('shC'), -shadowC[0], -shadowC[1]);
  g.uniform1f(u('shY'), shadowY);
  g.bindFramebuffer(g.FRAMEBUFFER, shadowFB);
  g.uniform1i(u('bake'), 1);
  g.viewport(0, 0, 2048, 2048);
  g.clear(g.DEPTH_BUFFER_BIT);
  if (Space.ground === 'meadow') draw(field);
  drawProps(true);
  makerBake();
  bakeStructs();
  g.uniform1i(u('bake'), 0);
  g.uniform1i(u('sun'), 5);
}
