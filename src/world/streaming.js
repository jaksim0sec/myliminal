// 타일 스트리밍, 풀·꽃 생성
// Streaming tiles: near tiles at 25cm, far tiles at 1m with skirts; each keeps its height grid.
const tiles = new Map();
function landscape(i, j, lod) {
  const hi = lod === 2,
    x0 = i * 8,
    z0 = j * 8,
    key = i + ',' + j,
    n = lod === 2 ? 32 : lod === 1 ? 8 : 4,
    st = 8 / n,
    W = n + 3,
    L = [];
  seed = Math.imul(i, 31847) ^ Math.imul(j, 7937) ^ 93743;
  const hg = new Float32Array(W * W);
  for (let b = 0; b < W; b++) for (let a = 0; a < W; a++) hg[b * W + a] = H(x0 + (a - 1) * st, z0 + (b - 1) * st);
  const grid = [];
  for (let b = 0; b <= n; b++) {
    const line = (grid[b] = []);
    for (let a = 0; a <= n; a++) {
      const x = x0 + a * st,
        z = z0 + b * st,
        o = (b + 1) * W + a + 1,
        y = hg[o];
      const gx = (hg[o + 1] - hg[o - 1]) / (2 * st),
        gz = (hg[o + W] - hg[o - W]) / (2 * st);
      const q = (line[a] = [[x, y, z], groundColor(x, z, y, gx, gz), gpack(gx, gz)]);
      if (a && b) {
        const row = grid[b - 1];
        for (const [p, col, gp] of [row[a - 1], row[a], q, row[a - 1], q, line[a - 1]]) v(p, col, 0, 0, L, gp);
      }
    }
  }
  if (!hi) {
    const down = ([p, col, gp]) => [[p[0], p[1] - 0.9, p[2]], col, gp];
    const quad = (s, e) => {
      const s2 = down(s),
        e2 = down(e);
      for (const [p, col, gp] of [s, e, e2, s, e2, s2]) v(p, col, 0, 0, L, gp);
    };
    for (let a = 1; a <= n; a++) {
      quad(grid[0][a - 1], grid[0][a]);
      quad(grid[n][a - 1], grid[n][a]);
      quad(grid[a - 1][0], grid[a][0]);
      quad(grid[a - 1][n], grid[a][n]);
    }
  }
  const tv = tvSpot(i, j);
  const tile = { i, j, key, land: mesh(L), plants: null, hi, lod, hg, W, st, born: 0, tv };
  tiles.set(key, tile);
  return tile;
}
function tileCell(t, x, z) {
  let u = (x - t.i * 8) / t.st + 1,
    w = (z - t.j * 8) / t.st + 1,
    a = Math.floor(u),
    b = Math.floor(w);
  return [b * t.W + a, u - a, w - b];
}
function tileH(t, x, z) {
  const [o, u, w] = tileCell(t, x, z),
    h = t.hg,
    W = t.W;
  return lerp(lerp(h[o], h[o + 1], u), lerp(h[o + W], h[o + W + 1], u), w);
}
function landAt(x, z) {
  if (Space.ground !== 'meadow') return H(x, z);
  const t = tiles.get(Math.floor(x / 8) + ',' + Math.floor(z / 8));
  return t && !t.stale ? tileH(t, x, z) : H(x, z);
}
// 발 디딜 높이: 땅과 구조물 윗면 중 지금 발에서 올라설 수 있는 가장 높은 곳
function floorAt(x, z, feet=HY) {
  return structTop(x, z, feet, landAt(x, z));
}
function* plantJob(tile) {
  seed = Math.imul(tile.i, 35671) ^ Math.imul(tile.j, 104729) ^ 61 ^ (TerrainTheme.id==="meadow" ? 0 : TerrainTheme.seed);
  const hgr = tile.hg,
    W = tile.W,
    st = tile.st,
    L = [],
    q = Perf.q.grass, // 성글게 심을 때는 잎을 넓혀서 빈 데가 덜 보이게
    fat = 1 + (1 - q) * 0.9;
  tile.q = q;
  for (let i = 0; i < 3980 * q; i++) {
    if ((i & 255) === 255) {
      let sv = seed;
      yield;
      seed = sv;
    }
    let x = tile.i * 8 + R() * 8,
      z = tile.j * 8 + R() * 8,
      rr = R(),
      rf = R();
    const [o, u, w] = tileCell(tile, x, z);
    const h00 = hgr[o],
      h10 = hgr[o + 1],
      h01 = hgr[o + W],
      h11 = hgr[o + W + 1];
    let y = lerp(lerp(h00, h10, u), lerp(h01, h11, u), w);
    if (y < -0.38) {
      if (y < -3.3) continue;
      if (rr < 0.04) {
        const sa = A,
          sk = K,
          sm = MATR;
        A = L;
        K = 13;
        MATR = 3;
        let r = 0.016 + R() ** 2 * 0.065,
          col = [0x9a9586, 0x7d7566, 0xb8ab8c, 0x6c6f62, 0xa08c6c][Math.floor(R() * 5)];
        if (R() < 0.07) r *= 3.4;
        ball(x, y + r * 0.22, z, r * 1.25, r * 0.62, r * (0.8 + R() * 0.4), col, 8);
        A = sa;
        K = sk;
        MATR = sm;
      } else if (rr < 0.12 && y > -1.6) {
        let gp0 = gpack(0, 0),
          hh = 0.14 + 0.38 * R(),
          base = rgb(0x2c5229),
          tip = rgb(R() < 0.5 ? 0x6f9c3f : 0x8fae52, 0.8 + R() * 0.3);
        for (let j = 0; j < 2; j++) {
          let ww = 0.012 + 0.012 * R(),
            o = (j - 0.5) * 0.05;
          v([x + o - ww, y - 0.02, z], base, 1, 0, L, gp0);
          v([x + o + ww, y - 0.02, z + 0.01], base, 1, 0, L, gp0);
          v([x + o + 0.1 * (R() - 0.5), y + hh * (0.7 + 0.5 * R()), z + 0.06 * R()], tip, 1, hh, L, gp0);
        }
      }
      continue;
    }
    let gx = lerp(h10 - h00, h11 - h01, w) / st,
      gz = lerp(h01 - h00, h11 - h10, u) / st,
      s = hypot(gx, gz);
    if (s > 1.05 && rr < smooth(1.05, 1.75, s)) continue;
    if (y < -0.08 && rr < 0.75) continue;
    let d = edge(x, z);
    if (d < -0.36 + rf * 0.45) continue;
    let gp = gpack(gx, gz),
      f = soil(x, z),
      h = (0.14 + 0.27 * R()) * smooth(-0.39, 0.54, d) * (0.7 + 0.53 * f) * (1 - 0.4 * smooth(0.8, 1.5, s));
    let tint = f > 0.63 ? 0xd5e974 : f > 0.43 ? 0xb7e570 : 0x85de70;
    if(TerrainTheme.id==="winter") tint=0xc7d1c8;
    let base = rgb(TerrainTheme.id==="winter"?0x879b8e:0x508d3c, 0.94),
      lean = 0.12 * sin(x * 2 + z) + 0.06;
    for (let j = 0; j < 3; j++) {
      let uu = x + (j - 1) * 0.047,
        ww = (0.014 + 0.026 * R()) * fat,
        sh = h * (0.53 + R() * 0.58);
      let tip = rgb(tint, 0.82 + R() * 0.29);
      v([uu - ww, y - 0.035, z], base, 1, 0, L, gp);
      v([uu + ww, y - 0.035, z + 0.015], base, 1, 0, L, gp);
      v([uu + sh * (lean + 0.48 * (j - 1)), y + sh, z + 0.11 * R()], tip, 1, sh, L, gp);
    }
    let patch = noise(0.64 * x, 0.64 * z) + 0.31 * noise(x * 2.3, z * 2.3);
    if (d > 0.01 && patch > 0.43 && s < 1 && R() < 0.23 * smooth(0.41, 0.84, patch)) {
      let m = noise(0.29 * x + 31, 0.31 * z) + 0.087 * R();
      let col = m > 0.68 ? 0xffca23 : m < 0.39 ? 0x8590ff : 0xfff9d7;
      if ((z < -8 && z > -20 && m < 0.68) || noise(x * 0.064, z * 0.064) > 0.765) col = 0xff5032;
      if (R() < 0.13 || (z > -7 && z < 6 && x < 0 && x > -4 && m > 0.28)) col = 0xfffee3;
      let r = 0.099 + 0.132 * R(),
        sh = h + 0.07 + 0.12 * R(),
        uu = x + 0.08 * R();
      v([x - 0.011, y, z], base, 1, 0, L, gp);
      v([x + 0.011, y, z], base, 1, 0, L, gp);
      v([uu, y + sh, z], rgb(0x83ad49), 1, sh, L, gp);
      let turn = R() * T,
        petals = 5 + (i % 2),
        radius = r * 0.47,
        tilt = (R() - 0.5) * 0.74;
      let center = [uu, y + sh + 0.013, z],
        gold = rgb(0xffac18),
        bright = rgb(col, 1.1),
        dark = rgb(col, 0.9);
      const ring = (a, f, lift) => [
        uu + radius * f * cos(a),
        y + sh + radius * f * (lift + tilt * sin(a)),
        z + radius * f * sin(a),
      ];
      for (let p = 0; p < petals; p++) {
        let a = turn + (p * T) / petals,
          b = a + T / petals;
        let l = ring(a, 0.33, 0.14),
          mm = ring(b, 0.33, 0.14),
          e = ring(a + 0.12, 1, 0.28),
          q = ring(b - 0.12, 1, 0.28);
        v(center, gold, 9, sh, L, gp);
        v(l, gold, 9, sh, L, gp);
        v(mm, gold, 9, sh, L, gp);
        for (let point of [l, e, q, q, mm, l]) v(point, point == l || point == mm ? dark : bright, 9, sh, L, gp);
      }
    }
  }
  if (tiles.get(tile.key) === tile) {
    tile.plants = mesh(L);
    tile.born = performance.now();
  }
}
let job = null;
function freeTile(t) {
  if (t.land) g.deleteBuffer(t.land[0]);
  if (t.plants) g.deleteBuffer(t.plants[0]);
  if (job && job.t === t) job = null;
}
const RT = 10;
function stream(initial) {
  let a = Math.floor(X / 8),
    b = Math.floor(Z / 8),
    build = [],
    todo = [];
  if (Space.ground !== 'meadow') {
    for (let t of tiles.values())
      if (abs(t.i - a) > RT || abs(t.j - b) > RT) {
        freeTile(t);
        tiles.delete(t.key);
      }
    for (let j = b - RT; j <= b + RT; j++)
      for (let i = a - RT; i <= a + RT; i++) {
        const key = i + ',' + j;
        if (!tiles.has(key)) tiles.set(key, { i, j, key, land: null, plants: null, lod: 2, hi: false, tv: tvSpot(i, j) });
      }
    return;
  }
  for (let j = b - RT; j <= b + RT; j++)
    for (let i = a - RT; i <= a + RT; i++) {
      let t = tiles.get(i + ',' + j),
        d = hypot(i * 8 + 4 - X, j * 8 + 4 - Z),
        want = d < 26 ? 2 : d < 54 ? 1 : 0;
      if (!t) {
        build.push([d, i, j, want]);
        continue;
      }
      if (t.stale) build.push([d - 90, i, j, want]);
      else if (want > t.lod) build.push([d - 60, i, j, want]);
      else if (want < t.lod && (t.lod === 2 ? d > 31 : d > 60)) build.push([d + 30, i, j, want]);
      else if (t.hi) {
        if (!t.plants && d < Perf.q.far && !(job && job.t === t)) todo.push([d, t]);
        if (t.plants && d > Perf.q.far + 3) {
          g.deleteBuffer(t.plants[0]);
          t.plants = null;
        }
      }
    }
  for (let t of tiles.values())
    if (abs(t.i - a) > RT || abs(t.j - b) > RT) {
      freeTile(t);
      tiles.delete(t.key);
    }
  build.sort((p, q) => p[0] - q[0]);
  const start = performance.now(),
    budget = Perf.lv > 1 ? 1.8 : 3;
  let built = 0;
  for (let [d, i, j, lod] of build) {
    // Keep the first frame continuous: a 7×7 coarse ring, high detail beside spawn.
    // Remaining tiles stream with the existing time budget, including distant upgrades.
    if (initial && d > 36) break;
    if (!initial && built && (built >= 4 || performance.now() - start > budget)) break;
    let old = tiles.get(i + ',' + j);
    if (old) freeTile(old);
    landscape(i, j, initial && d>16 ? 0 : lod);
    built++;
  }
  todo.sort((p, q) => p[0] - q[0]);
  if(initial) return;
  if (job && job.t.plants) job = null;
  if (!job && todo.length) job = { t: todo[0][1], it: plantJob(todo[0][1]) };
  while (job && performance.now() - start < budget * 1.5) if (job.it.next().done) job = null;
}
