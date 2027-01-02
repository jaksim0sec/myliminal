// Persistent, directed port joints. Every member has one parent at most;
// its pose is derived from the two ports, never from rounded saved transforms.
function assemblyId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(12)), v => v.toString(16).padStart(2, '0')).join('');
}
function assemblyPorts(p) {
  const G = structGeo(p),
    L = p._hl;
  if (p.meta.inf) return [];
  if (p.type === 'room') return G.doors.map(d => [...d, 0]);
  return [
    [0, L, 0, 1, G.hw, 0],
    [0, -L, 0, -1, G.hw, G.rise * (p.meta.n || 1)],
  ];
}
function assemblyParent(p, list = structs()) {
  return list.find(q => q !== p && q.meta.sid === p.meta.joint?.[0]) || null;
}
function assemblyRoot(p, list = structs()) {
  const seen = new Set();
  while (p && !seen.has(p)) {
    seen.add(p);
    const q = assemblyParent(p, list);
    if (!q || seen.has(q)) return p;
    p = q;
  }
  return p;
}
function assemblyPose(p, i, q, j) {
  const a = assemblyPorts(p)[i],
    b = assemblyPorts(q)[j];
  if (!a || !b || Math.min(a[4], b[4]) < 0.45) return null;
  const angle = d => Math.atan2(d[2], d[3]),
    yaw = wrapA(q.yaw + angle(b) + PI - angle(a));
  const [x, z] = toWorld(q, b[0], b[1]);
  return { x: x - cos(yaw) * a[0] - sin(yaw) * a[1], z: z + sin(yaw) * a[0] - cos(yaw) * a[1], yaw, y: q.y + b[5] - a[5] };
}
function assemblyResolve() {
  const list = structs(),
    done = new Set(),
    active = new Set(),
    used = new Set();
  for (const p of [...list].sort((a, b) => String(a.meta.sid).localeCompare(String(b.meta.sid)))) {
    const j = p.meta.joint;
    if (!Array.isArray(j) || j.length !== 3 || !Number.isInteger(j[1]) || !Number.isInteger(j[2])) {
      delete p.meta.joint;
      continue;
    }
    const q = assemblyParent(p, list),
      seen = new Set([p]);
    let r = q;
    while (r && !seen.has(r)) {
      seen.add(r);
      r = assemblyParent(r, list);
    }
    const key = j[0] + ':' + j[2],
      own = p.meta.sid + ':' + j[1];
    if (!q || r || used.has(key) || used.has(own) || !assemblyPorts(p)[j[1]] || !assemblyPorts(q)[j[2]]) delete p.meta.joint;
    else {
      used.add(key);
      used.add(own);
    }
  }
  function visit(p) {
    if (done.has(p)) return;
    if (active.has(p)) {
      delete p.meta.joint;
      return;
    }
    active.add(p);
    const q = assemblyParent(p, list),
      j = p.meta.joint;
    if (q) visit(q);
    const pose = q && p.meta.joint === j && assemblyPose(p, j[1], q, j[2]);
    if (pose) {
      p.x = pose.x;
      p.z = pose.z;
      p.yaw = pose.yaw;
      p._assemblyY = pose.y;
    } else {
      delete p.meta.joint;
      p._assemblyY = p._snap?.pose.y;
    }
    structDerive(p);
    active.delete(p);
    done.add(p);
  }
  for (const p of list) visit(p);
}
function assemblyOccupied(p, i, ignore) {
  if (p !== ignore && p.meta.joint?.[1] === i) return true;
  return structs().some(q => q !== ignore && q.meta.joint?.[0] === p.meta.sid && q.meta.joint[2] === i);
}
function assemblyDetach(p) {
  p._snap = null;
  Props.update(p, { meta: { joint: null } });
  buildChips();
}
function assemblyCommit(p) {
  const s = p._snap;
  p._snap = null;
  p._align = null;
  if (s && Props.list.includes(s.target) && assemblyRoot(s.target) !== p && !assemblyOccupied(s.target, s.j, p)) {
    Props.update(p, { meta: { joint: [s.target.meta.sid, s.i, s.j] } });
  } else assemblyResolve();
  Space.dirty = true;
  if (Edit.sel === p) buildChips();
}
function assemblyCandidate(p, x, z, yaw = p.yaw) {
  let best = null,
    score = Infinity;
  const list = structs(),
    root = assemblyRoot(p, list),
    tmp = { ...p, x, z, yaw };
  for (const [i, a] of assemblyPorts(p).entries()) {
    if (assemblyOccupied(p, i, p)) continue;
    const [ax, az] = toWorld(tmp, a[0], a[1]);
    for (const q of list) {
      if (assemblyRoot(q, list) === root) continue;
      for (const [j, b] of assemblyPorts(q).entries()) {
        if (assemblyOccupied(q, j, p)) continue;
        const [bx, bz] = toWorld(q, b[0], b[1]);
        const pose = assemblyPose(p, i, q, j);
        if (!pose || !inZone(pose.x, pose.z)) continue;
        const dist = Math.min(hypot(ax - bx, az - bz), hypot(pose.x - x, pose.z - z));
        if (dist > 3.1) continue;
        const turn = abs(wrapA(pose.yaw - yaw));
        const cost = dist + turn * 0.55;
        if (cost < score && !assemblyClash(p, pose, root, list)) {
          score = cost;
          best = { target: q, i, j, pose, from: [ax, p.y + a[5] + 0.08, az], to: [bx, q.y + b[5] + 0.08, bz] };
        }
      }
    }
  }
  return best;
}

// Contact at a shared port plane is allowed, positive-volume intersection is not.
function assemblySolids(p, pose = p) {
  const G = structGeo(p),
    n = G.per ? p.meta.n || 1 : 1,
    cs = cos(pose.yaw),
    sn = sin(pose.yaw),
    out = [];
  for (let k = 0; k < n; k++)
    for (const b of G.boxes) {
      const z = (b.a[2] + b.b[2]) / 2 + (G.per ? (n * G.per) / 2 - k * G.per : 0),
        x = (b.a[0] + b.b[0]) / 2;
      out.push({
        x: pose.x + cs * x + sn * z,
        z: pose.z - sn * x + cs * z,
        lo: pose.y + k * G.rise + Math.max(-0.22, b.a[1]),
        hi: pose.y + k * G.rise + b.b[1],
        u: [cs, -sn],
        v: [sn, cs],
        w: (b.b[0] - b.a[0]) / 2,
        l: (b.b[2] - b.a[2]) / 2,
      });
    }
  return out;
}
function assemblySolidOverlap(a, b) {
  if (Math.min(a.hi, b.hi) - Math.max(a.lo, b.lo) < 0.015) return false;
  const dx = b.x - a.x,
    dz = b.z - a.z,
    dot = (a, b) => a[0] * b[0] + a[1] * b[1];
  for (const ax of [a.u, a.v, b.u, b.v]) {
    if (
      abs(dx * ax[0] + dz * ax[1]) >=
      a.w * abs(dot(a.u, ax)) + a.l * abs(dot(a.v, ax)) + b.w * abs(dot(b.u, ax)) + b.l * abs(dot(b.v, ax)) - 0.015
    )
      return false;
  }
  return true;
}
function assemblyClash(p, pose, root, list) {
  const group = [],
    seen = new Set();
  function add(member, transform) {
    if (seen.has(member)) return;
    seen.add(member);
    const placed = { ...member, ...transform };
    group.push([placed, assemblySolids(member, transform)]);
    for (const child of list)
      if (child.meta.joint?.[0] === member.meta.sid) {
        const j = child.meta.joint,
          cp = assemblyPose(child, j[1], placed, j[2]);
        if (cp) add(child, cp);
      }
  }
  add(p, pose);
  for (const q of list) {
    if (assemblyRoot(q, list) === root) continue;
    let b = null;
    for (const [member, a] of group) {
      if (hypot(q.x - member.x, q.z - member.z) > member._R + q._R + 1) continue;
      b ??= assemblySolids(q);
      if (a.some(x => b.some(y => assemblySolidOverlap(x, y)))) return true;
    }
  }
  return false;
}
function assemblyGroundPose(p, x, z, yaw) {
  let y = 0;
  if (Space.ground === 'meadow') {
    const G = structGeo(p),
      d = G.rise ? p._hl : 0;
    y = Hland(x + sin(yaw) * d, z + cos(yaw) * d);
  } else if (Space.ground === 'cloud') y = cloudH(x, z) - 0.25;
  return { x, z, yaw, y };
}
function assemblyMoveRoot(p, x, z) {
  const root = assemblyRoot(p),
    [a, b] = clampZone(root.x + x - p.x, root.z + z - p.z),
    pose = assemblyGroundPose(root, a, b, root.yaw),
    list = structs();
  if (assemblyClash(root, pose, root, list) && !assemblyClash(root, root, root, list)) {
    p._align = { blocked: true, from: [p.x, p.y + 0.1, p.z], to: [x, p.y + 0.1, z] };
    return p;
  }
  p._align = null;
  Props.update(root, { x: a, z: b });
  return p;
}
function assemblyTurnRoot(p, yaw) {
  const root = assemblyRoot(p),
    pose = assemblyGroundPose(root, root.x, root.z, wrapA(yaw)),
    list = structs();
  if (assemblyClash(root, pose, root, list) && !assemblyClash(root, root, root, list)) return false;
  Props.update(root, { yaw: pose.yaw });
  return true;
}
