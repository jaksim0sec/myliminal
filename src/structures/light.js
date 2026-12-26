// 번지는 빛 계산. 하늘빛과 햇빛을 따로 담아 시간이 흘러도 색만 바꿔 씀
//   점마다 [하늘빛 rgb, 튕긴 햇빛 rgb, 해가 보이는 정도]. 별도 스레드에서 돌고, 막힌 환경이면 화면 그리는 틈에 나눠 돎
function bakeMain() {
  let C,
    bx,
    N,
    T = 0,
    AX = 0;
  const hal = (i, b) => {
    let f = 1,
      r = 0;
    while (i > 0) {
      f /= b;
      r += f * (i % b);
      i = Math.floor(i / b);
    }
    return r;
  };
  function trace(ox, oy, oz, dx, dy, dz, any) {
    let best = any || 1e9,
      hit = -1,
      ax = 0;
    const ix = 1 / dx,
      iy = 1 / dy,
      iz = 1 / dz;
    for (let i = 0, j = 0; i < N; i++, j += 7) {
      let a = (bx[j] - ox) * ix,
        b = (bx[j + 3] - ox) * ix,
        t0,
        t1,
        x = 0;
      if (a < b) {
        t0 = a;
        t1 = b;
      } else {
        t0 = b;
        t1 = a;
      }
      a = (bx[j + 1] - oy) * iy;
      b = (bx[j + 4] - oy) * iy;
      if (a > b) {
        const q = a;
        a = b;
        b = q;
      }
      if (a > t0) {
        t0 = a;
        x = 1;
      }
      if (b < t1) t1 = b;
      if (t0 > t1) continue;
      a = (bx[j + 2] - oz) * iz;
      b = (bx[j + 5] - oz) * iz;
      if (a > b) {
        const q = a;
        a = b;
        b = q;
      }
      if (a > t0) {
        t0 = a;
        x = 2;
      }
      if (b < t1) t1 = b;
      if (t0 <= t1 && t0 > 1e-4 && t0 < best) {
        best = t0;
        hit = i;
        ax = x;
        if (any) return true;
      }
    }
    if (any) return false;
    T = best;
    AX = ax;
    return hit;
  }
  function gather(p, n, i0, cnt, acc) {
    let tx, ty, tz;
    if (Math.abs(n[1]) > 0.5) {
      tx = 1;
      ty = 0;
      tz = 0;
    } else {
      tx = n[2];
      ty = 0;
      tz = -n[0];
    }
    const ux = n[1] * tz - n[2] * ty,
      uy = n[2] * tx - n[0] * tz,
      uz = n[0] * ty - n[1] * tx,
      L = C.sun;
    for (let s = i0; s < i0 + cnt; s++) {
      let ox = p[0] + n[0] * 0.012,
        oy = p[1] + n[1] * 0.012,
        oz = p[2] + n[2] * 0.012,
        nx = n[0],
        ny = n[1],
        nz = n[2],
        ax = tx,
        ay = ty,
        az = tz,
        bx0 = ux,
        by = uy,
        bz = uz,
        wr = 1,
        wg = 1,
        wb = 1;
      for (let k = 0; k < 3; k++) {
        const u = hal(s + 1, [2, 5, 11][k]),
          v = hal(s + 1, [3, 7, 13][k]) * 6.2831853,
          r = Math.sqrt(u),
          cz = Math.sqrt(1 - u),
          cx = r * Math.cos(v),
          cy = r * Math.sin(v);
        const dx = ax * cx + bx0 * cy + nx * cz + 1e-7,
          dy = ay * cx + by * cy + ny * cz + 1e-7,
          dz = az * cx + bz * cy + nz * cz + 1e-7;
        let h = trace(ox, oy, oz, dx, dy, dz),
          t = T,
          al,
          nnx = 0,
          nny = 0,
          nnz = 0;
        if (C.fa && dy < 0) {
          const tf = -oy / dy;
          if (tf > 1e-4 && tf < t) {
            t = tf;
            h = -2;
            al = C.fa;
            nny = 1;
          }
        }
        if (h === -1) {
          const g = dy >= 0 ? 1 : 0.45;
          acc[0] += wr * g;
          acc[1] += wg * g;
          acc[2] += wb * g;
          break;
        }
        if (h >= 0) {
          al = C.alb[bx[h * 7 + 6]];
          if (AX === 0) nnx = dx > 0 ? -1 : 1;
          else if (AX === 1) nny = dy > 0 ? -1 : 1;
          else nnz = dz > 0 ? -1 : 1;
        }
        ox += dx * t + nnx * 0.004;
        oy += dy * t + nny * 0.004;
        oz += dz * t + nnz * 0.004;
        wr *= al[0];
        wg *= al[1];
        wb *= al[2];
        const nl = nnx * L[0] + nny * L[1] + nnz * L[2];
        if (nl > 0 && !trace(ox, oy, oz, L[0] + 1e-7, L[1], L[2] + 1e-7, 1e4)) {
          acc[3] += wr * nl;
          acc[4] += wg * nl;
          acc[5] += wb * nl;
        }
        nx = nnx;
        ny = nny;
        nz = nnz;
        if (nny) {
          ax = 1;
          ay = 0;
          az = 0;
        } else {
          ax = nz;
          ay = 0;
          az = -nx;
        }
        bx0 = ny * az - nz * ay;
        by = nz * ax - nx * az;
        bz = nx * ay - ny * ax;
      }
    }
  }
  return function* (job) {
    C = job;
    bx = C.bx;
    N = bx.length / 7;
    const Q = C.pts,
      M = Q.length / 6,
      acc = new Float64Array(M * 6),
      bad = new Uint8Array(M),
      vis = new Float32Array(M),
      L = C.sun;
    for (let i = 0; i < M; i++) {
      const x = Q[i * 6] + Q[i * 6 + 3] * 0.012,
        y = Q[i * 6 + 1] + Q[i * 6 + 4] * 0.012,
        z = Q[i * 6 + 2] + Q[i * 6 + 5] * 0.012;
      for (let j = 0; j < N * 7; j += 7)
        if (
          x > bx[j] - 0.003 &&
          x < bx[j + 3] + 0.003 &&
          y > bx[j + 1] - 0.003 &&
          y < bx[j + 4] + 0.003 &&
          z > bx[j + 2] - 0.003 &&
          z < bx[j + 5] + 0.003
        ) {
          bad[i] = 1;
          break;
        }
      if (!bad[i] && Q[i * 6 + 3] * L[0] + Q[i * 6 + 4] * L[1] + Q[i * 6 + 5] * L[2] > 0)
        vis[i] = trace(x, y, z, L[0] + 1e-7, L[1], L[2] + 1e-7, 1e4) ? 0 : 1;
      if (i % 300 === 0) yield;
    }
    let done = 0;
    const a = new Float64Array(6);
    for (const c of [40, 56, 96]) {
      for (let i = 0; i < M; i++) {
        if (bad[i]) continue;
        a.fill(0);
        gather([Q[i * 6], Q[i * 6 + 1], Q[i * 6 + 2]], [Q[i * 6 + 3], Q[i * 6 + 4], Q[i * 6 + 5]], done, c, a);
        for (let k = 0; k < 6; k++) acc[i * 6 + k] += a[k];
        if (i % 6 === 0) yield;
      }
      done += c;
      const o = new Float32Array(M * 7);
      for (let i = 0; i < M; i++) {
        for (let k = 0; k < 6; k++) o[i * 7 + k] = bad[i] ? -1 : acc[i * 6 + k] / done;
        o[i * 7 + 6] = vis[i];
      }
      yield { id: C.id, o, done };
    }
    yield { id: C.id, end: true };
  };
}
function bakeWorker() {
  const q = [],
    run = bakeMain();
  let it = null,
    on = 0;
  const tick = () => {
    const t = performance.now();
    while (performance.now() - t < 40) {
      if (!it) {
        if (!q.length) break;
        it = run(q.shift());
      }
      const r = it.next();
      if (r.done) it = null;
      else if (r.value) postMessage(r.value, r.value.o ? [r.value.o.buffer] : []);
    }
    if (it || q.length) setTimeout(tick, 0);
    else on = 0;
  };
  onmessage = e => {
    q.push(e.data);
    if (!on) {
      on = 1;
      tick();
    }
  };
}
const Bake = {
  id: 0,
  wait: new Map(),
  q: [],
  it: null,
  run: null,
  wk: null,
  heard: false,
  init() {
    try {
      this.wk = new Worker(URL.createObjectURL(new Blob([bakeMain + ';(' + bakeWorker + ')()'], { type: 'text/javascript' })));
      this.wk.onerror = e => {
        e.preventDefault && e.preventDefault();
        this.local();
      };
      this.wk.onmessage = e => {
        this.heard = true;
        this.got(e.data);
      };
    } catch (_) {
      this.wk = null;
    }
  },
  local() {
    this.wk = null;
    this.q = [...this.wait.values()].map(w => w.job);
  },
  ask(job, fn) {
    job.id = ++this.id;
    this.wait.set(job.id, { job, fn, t: performance.now() });
    if (this.wk) this.wk.postMessage(job);
    else this.q.push(job);
  },
  got(m) {
    const w = this.wait.get(m.id);
    if (!w) return;
    if (m.end) {
      this.wait.delete(m.id);
      return;
    }
    w.fn(m.o, m.done);
  },
  step(ms) {
    if (this.wk) {
      if (!this.heard)
        for (const w of this.wait.values())
          if (performance.now() - w.t > 4000) {
            this.local();
            break;
          }
      if (this.wk) return;
    }
    const t = performance.now();
    while (performance.now() - t < ms) {
      if (!this.it) {
        if (!this.q.length) return;
        this.run = this.run || bakeMain();
        this.it = this.run(this.q.shift());
      }
      const r = this.it.next();
      if (r.done) this.it = null;
      else if (r.value) this.got(r.value);
    }
  },
  get busy() {
    return this.wait.size > 0;
  },
};
Bake.init();
