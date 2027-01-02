// 배치된 소품 상태 (등록·변경·삭제·저장)
//   저장 형식(서버/로컬 공통, 기획서 기준):
//     {id, x, y, z?, r, s, m?}
//       id = 소품 종류, x·y = 지면 좌표, z = 지면 위 높이(있을 때만)
//       r = 방향(라디안), s = 크기 배율, m = 기본값과 다른 메타데이터만
//   런타임 인스턴스(엔진 좌표: x·z가 지면, y가 위):
//     {uid, type, x, z, h, yaw, s, meta, wild, y, _seed}
//   변경 → 재렌더 규칙
//     · meta가 variant를 바꾸면 메시 캐시에서 새 메시를 받음 (없으면 그때 빌드)
//     · 위치·방향·배율은 메시 재빌드 없이 유니폼(shift/rotY/objS)만 바뀜
//     · 그림자 영역 안의 변화는 태양 그림자맵을 다시 구움
//     · 바뀔 때마다 'change' 이벤트 → 저장 예약 (편집 UI·서버 동기화가 여기 붙음)
// 꾸미는 구역: 태양 그림자맵이 덮는 범위 안쪽. 바깥은 시드로 생성되는 자연(저장 안 함)
const ZONE = { x: 0, z: -12, r: 26 };
const APP_TITLE = document.title,
  WORLD = { official: location.pathname === '/world/main', wild: location.pathname !== '/world/main', saveKey: 'meadow-world-v3' };
const r3 = v => Math.round(v * 1000) / 1000;
function inZone(x, z) {
  return Math.max(abs(x - ZONE.x), abs(z - ZONE.z)) <= ZONE.r;
}
function clampZone(x, z) {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return [ZONE.x, ZONE.z];
  return [clamp(x,ZONE.x-ZONE.r,ZONE.x+ZONE.r),clamp(z,ZONE.z-ZONE.r,ZONE.z+ZONE.r)];
}
const envDump = () => ({
  rt: 1,
  flow: flow.value,
  dream: dreamRange.value,
  ...(Fx.on ? { fx: Fx.on } : {}),
  ...(WORLD.timeSet ? { hour: r3(todTarget ?? hour) } : {}),
});
const Props = {
  list: [],
  wild: [],
  rev: 0,
  _uid: 0,
  _ev: new Set(),
  _saveT: 0,
  on(fn) {
    this._ev.add(fn);
    return () => this._ev.delete(fn);
  },
  _emit(kind, p) {
    this.rev++;
    for (const f of this._ev)
      try {
        f(kind, p);
      } catch (e) {
        console.error(e);
      }
    if (p && !p.wild) this._saveT = 0.6;
  },
  get(uid) {
    return this.list.find(p => p.uid === uid) || null;
  },
  // 새 소품. o = {h, yaw, s, meta}
  add(type, x, z, o = {}) {
    const def = PropTypes.get(type);
    if (!def) throw Error('알 수 없는 소품: ' + type);
    [x, z] = clampZone(x, z);
    const p = {
      uid: ++this._uid,
      type,
      x,
      z,
      h: Number.isFinite(o.h)?o.h:(def.h0??0),
      yaw: Number.isFinite(o.yaw)?o.yaw:0,
      s: 1,
      meta: Object.assign({}, def.meta, o.meta),
      wild: false,
      _seed: hashI(this._uid * 7 + 3, 991),
    };
    p.s = clamp(Number.isFinite(o.s)?o.s:1, def.scale[0], def.scale[1]);
    if(isStruct(p)){
      normalizeStructMeta(p);
      if(!/^[a-f0-9]{24}$/.test(p.meta.sid||'')||this.list.some(q=>q!==p&&q.meta.sid===p.meta.sid)){
        p.meta.sid=assemblyId();delete p.meta.joint;
      }
    }
    if (def.init) def.init(p);
    propDerive(p);
    this.list.push(p);
    if(isStruct(p)&&!this._loading)assemblyResolve();
    propTouchShadow(p);
    this._emit('add', p);
    return p;
  },
  // 변경. patch = {type?, x?, z?, h?, yaw?, s?, meta?(병합)}
  update(uid, patch) {
    const p = typeof uid === 'object' ? uid : this.get(uid);
    if (!p || p.wild) return null;
    propTouchShadow(p);
    if (patch.type && patch.type !== p.type) {
      const def = PropTypes.get(patch.type);
      if (!def) throw Error('알 수 없는 소품: ' + patch.type);
      p.type = patch.type;
      p.meta = Object.assign({}, def.meta);
      if(def.init) def.init(p);
    }
    const def = PropTypes.get(p.type),
      on = def.top ? ridersOf(p) : null;
    if (Number.isFinite(patch.x) || Number.isFinite(patch.z)) [p.x, p.z] = clampZone(Number.isFinite(patch.x)?patch.x:p.x, Number.isFinite(patch.z)?patch.z:p.z);
    if (Number.isFinite(patch.h)) p.h = Math.max(0, patch.h);
    if (Number.isFinite(patch.yaw)) p.yaw = wrapA(patch.yaw);
    if (Number.isFinite(patch.s)) p.s = clamp(patch.s, def.scale[0], def.scale[1]);
    if (patch.meta) {
      const m = isStruct(p) ? Object.fromEntries(Object.entries(patch.meta).filter(([k,v])=>!(k in sMeta[p.type])||typeof sMeta[p.type][k]!=='number'||Number.isFinite(v))) : patch.meta;
      Object.assign(p.meta,m);
    }
    if(isStruct(p)) normalizeStructMeta(p);
    propDerive(p);
    if(isStruct(p)&&!this._loading)assemblyResolve();
    if (on && on.length) ride(p, on);
    propTouchShadow(p);
    this._emit('update', p);
    return p;
  },
  remove(uid) {
    const i = this.list.findIndex(p => p.uid === (typeof uid === 'object' ? uid.uid : uid));
    if (i < 0) return false;
    const p = this.list[i],
      on = PropTypes.get(p.type).top ? ridersOf(p) : [];
    this.list.splice(i, 1);
    if(isStruct(p))assemblyResolve();
    for (const { q } of on) this.update(q, { h: 0 });
    wallFree(p);
    propTouchShadow(p);
    this._emit('remove', p);
    return true;
  },
  clear() {
    for (const p of this.list) {
      wallFree(p);
      propTouchShadow(p);
    }
    this.list = [];
    Trail.list = [];
    this._emit('load', null);
  },
  // 저장 형식으로 내보내기 / 불러오기
  dump() {
    return spaceDump().concat(
      trailDump(),
      this.list.map(p => {
        const def = PropTypes.get(p.type),
          d = { id: p.type, x: r3(p.x), y: r3(p.z), r: r3(p.yaw), s: r3(p.s) };
        if (p.h) d.z = r3(p.h);
        const m = {};
        for (const k in p.meta) if (p.meta[k] !== def.meta[k] && k !== 'letter') m[k] = p.meta[k];
        if (Object.keys(m).length) d.m = m;
        return d;
      }),
    );
  },
  load(data) {
    this.clear();
    const sp = (data || []).find(d => d.id === 'space');
    {
      const m = (sp && sp.m) || {};
      themeTerrain(m.th || 'meadow');
      setSpace({ g: m.g || 'meadow', c: m.v === 2 ? m.c : COV0, n: m.n || 0 }, true);
    }
    this._loading=true;
    for (const d of data || []) {
      if (d.id === 'space') continue;
      if (d.id === 'path') {
        trailLoad(d);
        continue;
      }
      if (!PropTypes.has(d.id)) {
        console.warn('건너뜀: 알 수 없는 소품', d.id);
        continue;
      }
      const p = this.add(d.id, d.x, d.y, { h: d.z || 0, yaw: d.r || 0, s: d.s ?? 1, meta: d.m });
      p._fresh = false;
    }
    this._loading=false;assemblyResolve();
    trailRedraw();
  },
  save() {
    if (WORLD.guest || WORLD.themePending) return;
    try {
      localStorage.setItem(WORLD.saveKey, JSON.stringify({ v: 1, at: Date.now(), props: this.dump(), env: envDump() }));
    } catch (_) {}
    netDirty();
  },
  boot() {
    let saved = null;
    try {
      saved = JSON.parse(localStorage.getItem(WORLD.saveKey) || 'null');
    } catch (_) {}
    if (WORLD.guest) saved = null;
    WORLD.themePending = !WORLD.guest && !homeMine() && !saved;
    if (Net.world) saved = { v: 1, props: Net.world.props || [], env: Net.world.env };
    if (WORLD.official) { saved={v:1,props:plazaLayout(),env:{rt:1,flow:"0",hour:17.25}}; WORLD.themePending=false; }
    if (saved && saved.v === 1) this.load(saved.props);
    else {
      this.load(starterLayout());
      this.save();
    }
    const env = saved && saved.env;
    if (env) {
      const pick = (id, v) => {
        const el = document.getElementById(id);
        if ([...el.options].some(o => o.value === v)) {
          el.value = v;
          el.onchange({ target: el });
        }
      };
      if (env.rt) pick('flow', env.flow);
      if (env.dream !== undefined && isFinite(+env.dream)) {
        dreamRange.value = env.dream;
        dreamT = dream = +dreamRange.value;
      }
      if (env.rt && flow.value !== 'real' && env.hour >= 0 && env.hour <= 24) {
        hour = env.hour % 24;
        timeRange.value = hour;
        WORLD.timeSet = true;
      }
    }
    Fx.on = env && typeof env.fx === 'string' ? env.fx : '';
    if (flow.value === 'real') {
      hour = worldHour();
      timeRange.value = hour;
    }
    this._saveT = 0;
    WORLD.booted = true;
    Hist.reset();
    syncWildProps();
    timeUI();
  },
};
// 파생값: 실제 높이, 광원 월드 위치
function propDerive(p) {
  const def = PropTypes.get(p.type);
  p.y = H(p.x, p.z) + p.h;
  if (def.derive) def.derive(p);
  const L0 = typeof def.light === 'function' ? def.light(p.meta) : def.light;
  p._L = L0;
  if (L0) {
    const a = L0.at,
      cs = cos(p.yaw),
      sn = sin(p.yaw);
    p._lp = [p.x + (cs * a[0] + sn * a[2]) * p.s, p.y + a[1] * p.s, p.z + (-sn * a[0] + cs * a[2]) * p.s];
    p._ld = L0.dir ? [sn, 0, cs, 1] : [0, 0, 0, 0];
  } else p._lp = null;
}
// 그림자 구역 안에서 바뀌면 다음 프레임에 그림자맵 재굽기
let lastBakeT = 0;
function propTouchShadow(p) {
  if (!isStruct(p) && hypot(p.x - shadowC[0], p.z - shadowC[1]) > 40) return;
  if (p._drag) {
    const t = performance.now();
    if (t - lastBakeT < 120) return;
    lastBakeT = t;
  }
  bakedOff = [99, 99];
}

// 처음 열었을 때의 배치. 한 가지 취향으로 쏠리지 않게 쓰임이 있는 것과 풍경이 되는 것만
function starterLayout() {
  const out = [];
  // 시작 지점 근처 기본 소품: 이젤 · 카세트 라디오 · 우편통 (모두 시작 지점을 바라봄)
  const face = (x, z) => r3(Math.atan2(-0.54 - x, 2 - z));
  for (const [id, dz, dx, m] of [
    ['easel', -3.4, 0.08, {}],
    ['radio', -2.4, -3.24, {}],
    ['mailbox', -4.6, 1.05, {}],
    ['cairn', -4.3, -1.55, {}],
    ['door', -10.5, 0.9, {}],
    ['blossom', -9.2, -5.6, {}],
    ['bulbs', -5.4, 5.2, {}],
  ]) {
    const z = dz,
      x = dx;
    out.push({ id, x: r3(x), y: z, r: face(x, z), s: id === 'cairn' ? 1.35 : 1, m });
  }
  return out;
}

// 들판 자연 TV: 꾸미는 구역 바깥, 타일 시드로 생성. 저장·편집 대상 아님
const wildSpawned = new Set();
function syncWildProps() {
  if (WORLD.wild)
    for (const t of tiles.values()) {
      if (!t.tv || wildSpawned.has(t.key)) continue;
      wildSpawned.add(t.key);
      if (inZone(t.tv.x, t.tv.z)) continue;
      const T3 = ['crt', 'crt-sphere', 'crt-console'],
        base = H(t.tv.list[0].x, t.tv.list[0].z),
        step = PropTypes.get('crt').height;
      t.tv.list.forEach((o, k) => {
        const type = T3[o.design],
          def = PropTypes.get(type),
          meta = Object.assign({}, def.meta, { tone: Math.floor((o.seed % 1) * 6) });
        if (o.design === 0) {
          meta.wood = o.wood;
          if (k < t.tv.list.length - 1) meta.antenna = false;
          if (k > 0) meta.cable = false;
        }
        const p = {
          uid: 0,
          type,
          x: o.x,
          z: o.z,
          h: k ? Math.max(0, base + k * step - H(o.x, o.z)) : 0,
          yaw: o.yaw,
          s: 1,
          meta,
          wild: true,
          spot: t.key,
          _seed: o.seed % 1,
        };
        propDerive(p);
        Props.wild.push(p);
      });
    }
  for (let i = Props.wild.length - 1; i >= 0; i--) {
    const p = Props.wild[i];
    if (!tiles.has(p.spot)) {
      Props.wild.splice(i, 1);
      wildSpawned.delete(p.spot);
    }
  }
}
