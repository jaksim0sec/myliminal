// 지형 높이·바이옴 마스크·호수·길 (지형 브러시가 붙을 자리)
let seed = 77,
  R = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296,
  { sin, cos, abs, hypot, PI } = Math,
  T = 2 * PI;

const TerrainTheme = {id:'meadow',seed:77};
// Terrain: biome masks decide plains, rolling hills, ridged slopes and mesas; lakes carve basins.
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  lerp = (a, b, t) => a + (b - a) * t;
function smooth(a, b, x) {
  let u = clamp((x - a) / (b - a));
  return u * u * (3 - 2 * u);
}
function hashI(a, b) {
  let h = Math.imul(a, 374761393) + Math.imul(b, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, z) {
  let i = Math.floor(x),
    j = Math.floor(z),
    u = x - i,
    v = z - j;
  u = u * u * (3 - 2 * u);
  v = v * v * (3 - 2 * v);
  return lerp(lerp(hashI(i, j), hashI(i + 1, j), u), lerp(hashI(i, j + 1), hashI(i + 1, j + 1), u), v);
}
function fbm(x, z) {
  return noise(x, z) * 0.5 + noise(x * 2.07 + 17.3, z * 2.07 + 5.1) * 0.3 + noise(x * 4.3 + 3.7, z * 4.3 + 11.9) * 0.2;
}
const shore = x => -31 + 0.72 * sin(x * 0.52);
const LAKE_FAR = 260; // 호수는 시작 지점에서 북쪽으로 약 290m. 셰이더 lakeSDF의 260.과 같은 값
function lake(x, z) {
  if (TerrainTheme.id === "lake") return hypot(x*.84,z+36)-23 + 1.1*sin(x*.3+z*.11);
  z += LAKE_FAR;
  let d =
    hypot(x * 0.8, z + 195) -
    164 +
    6 * sin(x * 0.05 + z * 0.03) +
    3.5 * sin(x * 0.11 - z * 0.07 + 1.3) +
    1.6 * sin(x * 0.27 + z * 0.19);
  d = Math.max(d, 7.5 - hypot(x - 16, (z + 74) * 1.3) + 0.9 * sin(x * 0.9 + z * 0.7));
  return Math.max(d, 10.5 - hypot(x + 46, z + 128) + 1.2 * sin(x * 0.6 - z * 0.5));
}
function rugged(x, z) {
  return smooth(0.3, 0.62, noise(x * 0.0135 + 4.3, z * 0.0135 + 9.1) * 0.7 + noise(x * 0.04 + 1.7, z * 0.04 + 6.2) * 0.3);
}
function Hraw(x, z, bank) {
  let rug = rugged(x, z) * smooth(-2, 18, bank) * smooth(48, 120, hypot(x, z + 12)); // 시작 지점 둘레는 탁 트인 평원
  let plain = 0.3 + 0.5 * noise(x * 0.045 + 7.1, z * 0.045 + 2.3) + 0.08 * noise(x * 0.27, z * 0.27);
  if (rug < 0.001) return plain;
  let roll = 0.15 + 3 * fbm(x * 0.032, z * 0.032);
  let rn = fbm(x * 0.024 + 40.2, z * 0.024 + 13.7),
    e = 2 * rn - 1,
    rid = 1.2 - Math.sqrt(e * e + 0.09);
  rid = Math.max(rid, 0) / 0.9;
  rid = rid * rid * (3 - 2 * rid);
  let steep = 0.4 + 6.2 * rid + 0.9 * fbm(x * 0.06, z * 0.06);
  let m = fbm(x * 0.02 + 70.4, z * 0.02 + 31.6) * 7,
    f = Math.floor(m / 1.25),
    fr = m / 1.25 - f;
  let terr = (f + smooth(0.22, 0.78, fr)) * 1.25 + 0.12 * noise(x * 0.3, z * 0.3) - 1;
  let high = lerp(steep, terr, smooth(0.47, 0.6, noise(x * 0.017 + 21.4, z * 0.017 + 3.3)));
  let wp = 1 - smooth(0.05, 0.4, rug),
    ws = smooth(0.45, 0.9, rug),
    wr = Math.max(0, 1 - wp - ws);
  return plain * wp + roll * wr + high * ws;
}
// 공간 상태 (space 모듈이 바꿈). FLATS: 구조물 밑 고른 땅
const COV0 = 0.5; // 처음 구름 양
const Space = { ground: 'meadow', cov: COV0, moon: 0, inK: 0, inE: 1.5, cut: 50, W: -0.09, dirty: false, inP: null };
let FLATS = [];
function Hland(x, z) {
  const bank = lake(x, z);
  let y = Hraw(x, z, bank);
  const near = 1-smooth(30,75,hypot(x,z+12));
  if(TerrainTheme.id==='plaza') {
    const hill0=.25 + 2.6*smooth(5,-21,z)+.12*cos(x*.13);
    const terrace=(1-smooth(13.5,19,abs(x)))*smooth(-18.5,-20.5,z)*smooth(-32,-30,z);
    const hill=lerp(hill0,2.85,terrace);
    y=lerp(y,hill,near);
  } else if(TerrainTheme.id==='garden') y=lerp(y,.35+.24*sin(x*.16)*sin(z*.12),near);
  else if(TerrainTheme.id==='winter') y=lerp(y,.55+.8*fbm(x*.07+12,z*.07-4),near);
  else if(TerrainTheme.id==='lake') y=lerp(y,.32+.25*fbm(x*.08,z*.08),near);
  y = lerp(y, -0.25, smooth(6, 0.5, bank) * 0.7);
  if (bank < 1.5) {
    let under = -0.46 - (0.2 + 3.3 * smooth(-1, 34, -bank) + 0.45 * noise(x * 0.18, z * 0.18) * smooth(0, 10, -bank));
    y = lerp(y, under, smooth(1.5, -2.5, bank));
  }
  return y;
}
// 지금 바닥에 맞는 높이. 물은 정령 발이 살짝 잠기는 높이, 구름은 부드러운 뭉치, 초원은 구조물 밑을 고른 땅
function H(x, z) {
  if (Space.ground === 'water') return Space.W;
  if (Space.ground === 'cloud') return cloudH(x, z);
  return flatH(x, z, Hland(x, z));
}
function edge() {
  return 9;
} // 정해진 길은 없음. 길은 사용자가 world/trail 브러시로 그림
