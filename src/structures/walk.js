// Bounded swept motion. Even an already-intersecting character may only
// reduce existing penetration, never deepen it or enter another solid.
let walkSurface = null;
function sweepStructureWalk(x, z, tx, tz, feet, air) {
  if (hypot(tx - x, tz - z) < 1e-7) return { x, z, y: feet };
  const n = Math.max(1, Math.ceil(hypot(tx - x, tz - z) / 0.12)),
    dx = (tx - x) / n,
    dz = (tz - z) / n;
  for (let i = 0; i < n; i++) {
    const before = structPenetrations(x, z, feet);
    const test = (a, b) => {
      const ground = floorAt(a, b, feet);
      if (ground < -0.3 || (!air && ground < feet - 0.8)) return null;
      const after = structPenetrations(a, b, air ? feet : Math.min(feet, ground));
      for (const [key, depth] of after) if (depth > (before.get(key) || 0) + 1e-6) return null;
      // A step can be climbed only if the head still fits after the rise.
      if (!air && ground > feet + 0.01 && structCeiling(a, b, feet, ground) < ground - 0.001) return null;
      return { x: a, z: b, y: air ? feet : ground };
    };
    let next = test(x + dx, z + dz);
    if (!next) {
      let best = 0;
      for (const a of [
        0,
        ...structs()
          .filter(p => p.meta.inf || hypot(x - p.x, z - p.z) < p._R + 2)
          .map(p => p.yaw),
      ]) {
        const cs = cos(a),
          sn = sin(a),
          u = cs * dx - sn * dz,
          v = sn * dx + cs * dz;
        for (const [ox, oz] of [
          [cs * u, -sn * u],
          [sn * v, cs * v],
        ]) {
          const d = hypot(ox, oz);
          if (d <= best + 1e-8) continue;
          const q = test(x + ox, z + oz);
          if (q) {
            next = q;
            best = d;
          }
        }
      }
    }
    if (next) {
      x = next.x;
      z = next.z;
      feet = next.y;
    }
  }
  return { x, z, y: feet };
}
