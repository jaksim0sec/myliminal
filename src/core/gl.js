// WebGL2 컨텍스트, 셰이더 컴파일 유틸
const g = c.getContext('webgl2', {
  antialias: false,
  alpha: false,
  depth: false,
  stencil: false,
  powerPreference: 'high-performance',
});
if (!g) {
  coverBad('이 브라우저에서는 열 수 없어요. 크롬이나 사파리로 열어 주세요');
  throw Error('WebGL 2 unavailable');
}
function compile(prog, type, s) {
  let a = g.createShader(type);
  g.shaderSource(a, '#version 300 es\nprecision highp float;precision highp int;\n' + s);
  g.compileShader(a);
  if (!g.getShaderParameter(a, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(a));
  g.attachShader(prog, a);
}
function link(prog) {
  g.linkProgram(prog);
  if (!g.getProgramParameter(prog, g.LINK_STATUS)) throw Error(g.getProgramInfoLog(prog));
}
