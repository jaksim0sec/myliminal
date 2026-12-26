// 지평선, 수면, 바위·자갈 등 고정 장식
for (let p of [
  [-1, -1, 0],
  [3, -1, 0],
  [-1, 3, 0],
])
  v(p, [1, 1, 1], 12);
const horizon = mesh(A);
A = [];
tri([-160, -0.46, -160], [160, -0.46, -160], [160, -0.46, 160], [1, 1, 1], 5);
tri([-160, -0.46, -160], [-160, -0.46, 160], [160, -0.46, 160], [1, 1, 1], 5);
const water = mesh(A);
A = [];
for (let [x, z] of rocks) {
  ball(x, H(x, z), z, 0.7, 0.48, 0.53, 0x999982);
  ball(x + 0.58, H(x, z), z + 0.34, 0.38, 0.27, 0.32, 0xbbaf85);
}
for (let i = 0; i < 150; i++) v([R() * 32 - 16, R() * 1.4 + 0.25, R() * 32 - 16], [R(), R(), R()], 4, 0.018 + R() * 0.016, B);
let field = mesh(A),
  motes = mesh(B);
A = [];
B = [];
const LX = 1e4,
  LZ = 1e4;
let lampPos = [0, -1e3, 0];
function R2inv(p, f) {
  const a = (-f * PI) / 2,
    c = cos(a),
    sn = sin(a);
  return [p[0] * c + p[2] * sn, p[1], -p[0] * sn + p[2] * c];
}
function mirror(p) {
  return [-p[0], p[1], p[2]];
}
