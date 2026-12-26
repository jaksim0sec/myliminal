// MSAA 렌더 타깃
// Render targets: MSAA scene at adaptive resolution, resolved into a mip-mapped texture for post and glass.
let sceneW = 0,
  sceneH = 0,
  msFB,
  msColor,
  msDepth,
  resFB,
  sceneTex,
  bgFB,
  bgTex,
  glassR = null;
const maxSamples = Math.min(4, g.getParameter(g.MAX_SAMPLES));
let samples = 0;
function targets(w, h, aa) {
  aa = Math.min(maxSamples, aa);
  if (w === sceneW && h === sceneH && aa === samples) return;
  samples = aa;
  if (msFB) {
    g.deleteFramebuffer(msFB);
    g.deleteRenderbuffer(msColor);
    g.deleteRenderbuffer(msDepth);
    g.deleteFramebuffer(resFB);
    g.deleteTexture(sceneTex);
    g.deleteFramebuffer(bgFB);
    g.deleteTexture(bgTex);
  }
  sceneW = w;
  sceneH = h;
  msFB = g.createFramebuffer();
  g.bindFramebuffer(g.FRAMEBUFFER, msFB);
  msColor = g.createRenderbuffer();
  g.bindRenderbuffer(g.RENDERBUFFER, msColor);
  g.renderbufferStorageMultisample(g.RENDERBUFFER, samples, g.RGBA8, w, h);
  g.framebufferRenderbuffer(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.RENDERBUFFER, msColor);
  msDepth = g.createRenderbuffer();
  g.bindRenderbuffer(g.RENDERBUFFER, msDepth);
  g.renderbufferStorageMultisample(g.RENDERBUFFER, samples, g.DEPTH_COMPONENT24, w, h);
  g.framebufferRenderbuffer(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.RENDERBUFFER, msDepth);
  sceneTex = g.createTexture();
  g.activeTexture(g.TEXTURE7);
  g.bindTexture(g.TEXTURE_2D, sceneTex);
  g.texStorage2D(g.TEXTURE_2D, Math.floor(Math.log2(Math.max(w, h))) + 1, g.RGBA8, w, h);
  for (let [key, val] of [
    [g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR],
    [g.TEXTURE_MAG_FILTER, g.LINEAR],
    [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE],
    [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE],
  ])
    g.texParameteri(g.TEXTURE_2D, key, val);
  resFB = g.createFramebuffer();
  g.bindFramebuffer(g.FRAMEBUFFER, resFB);
  g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, sceneTex, 0);
  bgTex = g.createTexture();
  g.activeTexture(g.TEXTURE9);
  g.bindTexture(g.TEXTURE_2D, bgTex);
  g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA8, w, h);
  for (let [key, val] of [
    [g.TEXTURE_MIN_FILTER, g.LINEAR],
    [g.TEXTURE_MAG_FILTER, g.LINEAR],
    [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE],
    [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE],
  ])
    g.texParameteri(g.TEXTURE_2D, key, val);
  bgFB = g.createFramebuffer();
  g.bindFramebuffer(g.FRAMEBUFFER, bgFB);
  g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, bgTex, 0);
  g.bindFramebuffer(g.FRAMEBUFFER, null);
}
