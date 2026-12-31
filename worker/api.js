// 주인 요청은 이 기기의 로그인 쿠키(session.js) 또는 Authorization: Bearer 열쇠
//   GET    me                       이 기기로 주인인 공간들
//   GET    push-key                 알림 공개 키
//   GET    music/chart · music/search?q=
//   GET    tube/:id                 유튜브 영상 제목 (볼 수 없는 영상이면 404)
//   POST   w                        {name,key,agree:true} 새 공간 (만 14세 이상, 처리방침 동의)
//   GET    w/:name                  공간 읽기 (?v=1 방문으로 셈)
//   PUT    w/:name                  저장 (주인)
//   DELETE w/:name                  공간 지우기 (주인 또는 관리자)
//   POST   w/:name/auth             열쇠나 {pass}가 맞으면 이 기기를 로그인
//   POST   w/:name/pass             다른 브라우저로 넘길 한 번짜리 표 (주인)
//   POST   w/:name/key              {key} 열쇠 바꾸기. 다른 기기의 로그인은 모두 풀림 (주인)
//   POST   w/:name/out              이 기기에서 로그아웃
//   POST   w/:name/here             {id} 지금 보고 있어요 → {now}
//   POST   w/:name/stone            돌탑에 돌 하나 (한 사람 하루 하나) → {stones}
//   POST   w/:name/report           {why} 신고
//   GET·PUT w/:name/p/:id           그림
//   POST   w/:name/letters          편지 넣기 / GET 읽기(주인) / POST :id/read · :id/unveil / DELETE :id
//   POST   w/:name/push             알림 받을 기기 (주인)
//   GET    admin/reports            신고 목록 (관리자)
import { wishAPI, discoverAPI } from './wishes.js';
import { letters } from './letters.js';
import { music } from './music.js';
import { picture } from './page.js';
import { check, login, logout, mine, mint, PASS, stale, tokens } from './session.js';
import { cut, fail, json, limit, line, okId, okName, readBody, same, sha, tries } from './util.js';

const MAX_BODY = 900_000, // 얼굴 그림까지 넣은 저장 한 번
  MAX_KEEP = 200_000, // 물건 목록만
  MAX_PIC = 400_000,
  PICS = 16, // 이젤 그림과 링크 미리보기 사진
  HERE = 200_000;

export async function api(req, env, ctx, url) {
  const m = req.method,
    db = env.DB,
    ip = req.headers.get('cf-connecting-ip') || 'local';
  const seg = url.pathname
    .slice(5)
    .split('/')
    .map(s => {
      try {
        return decodeURIComponent(s);
      } catch {
        return '';
      }
    });
  if (m !== 'GET') {
    const o = req.headers.get('origin');
    if (o && o !== url.origin) return fail('origin', 403);
  }
  const bearer = (req.headers.get('authorization') || '').replace(/^Bearer /, '');
  const admin = async () => !!env.ADMIN_KEY && bearer.length > 15 && same(await sha(bearer), await sha(env.ADMIN_KEY));

  if (seg[0] === 'wishes') return wishAPI(req,env,url,seg,ip);
  if (seg[0] === 'discover') return discoverAPI(req,env);
  if (seg[0] === 'push-key') return json({ key: env.VAPID_PUBLIC || '' });
  if (seg[0] === 'music') return music(req, env, ctx, url, seg[1], ip);
  if (seg[0] === 'tube' && m === 'GET') return tube(env, seg[1] || '', ip);
  if(seg[0]==='admin'&&seg[1]==='wish-reports'&&m==='GET'){
    if(!(await admin()))return fail('key',401);
    const r=await db.prepare('SELECT l.id,l.world,l.fixture,l.engraving,l.wish,l.visible,COUNT(*) n FROM wish_reports r JOIN wish_locks l ON l.id=r.lock_id GROUP BY l.id,l.world,l.fixture,l.engraving,l.wish,l.visible ORDER BY n DESC LIMIT 200').all();
    return json({reports:r.results});
  }
  if (seg[0] === 'admin' && seg[1] === 'reports' && m === 'GET') {
    if (!(await admin())) return fail('key', 401);
    const r = await db
      .prepare(
        'SELECT world, COUNT(*) n, MAX(at) at, GROUP_CONCAT(why, " / ") why FROM reports GROUP BY world ORDER BY n DESC LIMIT 200',
      )
      .all();
    return json({ reports: r.results });
  }
  if (seg[0] === 'me' && m === 'GET') return json({ homes: await mine(req, env) });
  if (seg[0] !== 'w') return fail('not found', 404);

  if (m === 'POST' && seg.length === 1) {
    const b = await readBody(req),
      n = b && String(b.name || ''),
      key = b && String(b.key || '').replace(/[^0-9A-Z]/g, '');
    if (!b || !okName(n) || key.length !== 12) return fail('bad', 400);
    if (b.agree !== true) return fail('agree', 400);
    if (!(await limit(env, 'new', ip, 86400, 10))) return fail('limit', 429);
    // 동의한 때 = 만든 때(made)
    const keyhash = await sha(n + ':' + key);
    const r = await db
      .prepare("INSERT INTO worlds(name,keyhash,body,made) VALUES(?,?,'{}',?) ON CONFLICT(name) DO NOTHING")
      .bind(n, keyhash, Date.now())
      .run();
    return r.meta.changes ? login(json({ ok: true }), env, req, url, { name: n, keyhash }) : fail('taken', 409);
  }

  const name = seg[1] || '',
    what = seg[2] || '';
  if (!okName(name)) return fail('bad', 400);
  const w = await db
    .prepare(what || m === 'PUT' ? 'SELECT name,keyhash,stones FROM worlds WHERE name=?' : 'SELECT * FROM worlds WHERE name=?')
    .bind(name)
    .first();
  if (!w) return fail('not found', 404);
  // 열쇠가 맞으면 null, 아니면 돌려줄 답. 한 사람이 15분에 10번까지만 틀릴 수 있음
  let session = null;
  const owner = async () => {
    const k = bearer.replace(/[^0-9A-Z]/g, '');
    if (!k) {
      const t = tokens(req)[name];
      if (!t) return fail('key', 401);
      // 쿠키는 남의 사이트가 보낸 요청에도 붙을 수 있으므로, 바꾸는 요청은 우리 화면에서 온 것만
      if (m !== 'GET' && req.headers.get('origin') !== url.origin) return fail('origin', 403);
      session = await check(env, t, 's', w);
      return session ? null : fail('key', 401);
    }
    if (k.length !== 12) return fail('key', 401);
    if ((await tries(env, 'key', ip + name, 900)) >= 10) return fail('limit', 429);
    if (same(await sha(name + ':' + k), w.keyhash)) return null;
    await limit(env, 'key', ip + name, 900, 10);
    return fail('key', 401);
  };

  if (!what) return world(req, env, ctx, url, { name, w, ip, owner, admin, session: () => session });
  if (what === 'auth' && m === 'POST') {
    const b = await readBody(req, 400);
    if (b && b.pass) {
      const s = await check(env, b.pass, 'p', w);
      // 한 번 쓴 표는 다시 못 씀
      const used =
        s &&
        (await db
          .prepare('INSERT INTO hits(k,n,until) VALUES(?,1,?) ON CONFLICT(k) DO UPDATE SET n=n+1 RETURNING n')
          .bind((await sha('pass|' + s.id)).slice(0, 32), s.exp + 60)
          .first());
      if (!used || used.n > 1) return fail('key', 401);
    } else {
      const no = await owner();
      if (no) return no;
    }
    return login(json({ ok: true, session: !!env.SALT }), env, req, url, w);
  }
  if (what === 'pass' && m === 'POST') return (await owner()) || json({ pass: await mint(env, 'p', w, PASS) });
  if (what === 'out' && m === 'POST') return logout(json({ ok: true }), url, name);
  if (what === 'key' && m === 'POST') {
    const no = await owner();
    if (no) return no;
    const b = await readBody(req, 200),
      key = String((b && b.key) || '').replace(/[^0-9A-Z]/g, '');
    if (key.length !== 12) return fail('bad', 400);
    if (!(await limit(env, 'rekey', name, 86400, 10))) return fail('limit', 429);
    const keyhash = await sha(name + ':' + key);
    const r = await db.prepare('UPDATE worlds SET keyhash=? WHERE name=? AND keyhash=?').bind(keyhash, name, w.keyhash).run();
    if (!r.meta.changes) return fail('key', 401);
    return login(json({ ok: true, session: !!env.SALT }), env, req, url, { name, keyhash });
  }
  if (what === 'letters') return letters(req, env, ctx, { name, ip, id: seg[3], act: seg[4], owner });
  if (what === 'here' && m === 'POST') {
    const b = await readBody(req, 200),
      id = b && String(b.id || ''),
      now = Date.now();
    if (!okId(id)) return fail('bad', 400);
    if (!(await limit(env, 'here', ip, 60, 40))) return fail('limit', 429);
    const [, r] = await db.batch([
      b.bye
        ? db.prepare('DELETE FROM here WHERE world=? AND id=?').bind(name, id)
        : db
            .prepare('INSERT INTO here(world,id,until) VALUES(?,?,?) ON CONFLICT(world,id) DO UPDATE SET until=excluded.until')
            .bind(name, id, now + HERE),
      db.prepare('SELECT COUNT(*) n FROM here WHERE world=? AND until>? AND id<>?').bind(name, now, id),
    ]);
    return json({ now: r.results[0].n, stones: w.stones });
  }
  if (what === 'stone' && m === 'POST') {
    const data = await readBody(req, 200);
    if (!data) return fail('bad', 400);
    const device = typeof data.device === 'string' && /^[a-f0-9]{24}$/.test(data.device) ? data.device : null;
    if (data.device !== undefined && !device) return fail('bad', 400);
    const day = Math.floor((Date.now() + 32400000) / 86400000);
    if (!(await limit(env, 'stone-abuse', ip + '|' + name, 3600, 80))) return fail('limit', 429);
    const k = await sha([env.SALT || '', 'stone', name, day, device || ip].join('|'));
    const hit = await db
      .prepare('INSERT INTO hits(k,n,until) VALUES(?,1,?) ON CONFLICT(k) DO UPDATE SET n=n+1 RETURNING n')
      .bind(k, (day + 1) * 86400 - 32400)
      .first();
    if (hit.n > 1) return fail('already', 429);

    const r = await db.prepare('UPDATE worlds SET stones=stones+1 WHERE name=? RETURNING stones').bind(name).first();
    return json({ stones: r.stones });
  }
  if (what === 'report' && m === 'POST') {
    const b = await readBody(req);
    if (!(await limit(env, 'report', ip, 86400, 10))) return fail('limit', 429);
    await db
      .prepare('INSERT OR REPLACE INTO reports(world,who,why,at) VALUES(?,?,?,?)')
      .bind(name, (await sha(ip + (env.SALT || ''))).slice(0, 24), line(b && b.why, 100), Date.now())
      .run();
    return json({ ok: true });
  }
  if (what === 'p' && okId(seg[3] || '')) return pics(req, env, name, seg[3], owner);
  if (what === 'push' && (m === 'POST' || m === 'DELETE')) {
    const no = await owner();
    if (no) return no;
    let u;
    try {
      u = new URL((await readBody(req)).endpoint);
    } catch {
      return fail('bad', 400);
    }
    if (u.protocol !== 'https:' || !/(^|\.)(googleapis\.com|mozilla\.com|windows\.com|push\.apple\.com)$/.test(u.hostname))
      return fail('bad', 400);
    if (m === 'DELETE') {
      await db.prepare('DELETE FROM pushes WHERE endpoint=? AND world=?').bind(u.href, name).run();
      return json({ ok: true });
    }
    await db.prepare('INSERT OR REPLACE INTO pushes(endpoint,world,at) VALUES(?,?,?)').bind(u.href, name, Date.now()).run();
    return json({ ok: true });
  }
  return fail('not found', 404);
}

async function world(req, env, ctx, url, { name, w, ip, owner, admin, session }) {
  const m = req.method,
    db = env.DB;
  if (m === 'GET') {
    if (url.searchParams.get('v') && (await limit(env, 'visit', ip + name, 1800, 1)))
      ctx.waitUntil(db.prepare('UPDATE worlds SET visits=visits+1 WHERE name=?').bind(name).run());
    return json({
      ...JSON.parse(w.body),
      face: w.face,
      title: w.title,
      desc: w.descr,
      cover: w.cover,
      index: !!w.listed,
      discover: !!w.discover,
      at: w.at,
      visits: w.visits,
      stones: w.stones,
      veil: !!env.GEMINI_API_KEY,
    });
  }
  if (m === 'PUT') {
    const no = await owner();
    if (no) return no;
    const b = await readBody(req, MAX_BODY);
    if (!b || !Array.isArray(b.props) || b.props.length > 600) return fail('bad', 400);
    const keep = cleanWorld(b);
    if (JSON.stringify(keep).length > MAX_KEEP) return fail('big', 413);
    // 얼굴 그림은 새로 보냈을 때만 고쳐 씀 (안 그러면 저장할 때마다 수십 KB를 다시 쓰게 됨)
    const face =
      b.face === undefined
        ? null
        : /^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]*$/.test(b.face) && b.face.length < 600_000
          ? b.face
          : '';
    const cover = okId(String(b.cover || '')) ? b.cover : '';
    await db
      .prepare(`UPDATE worlds SET body=?,title=?,descr=?,cover=?,listed=?,discover=COALESCE(?,discover),at=?${face === null ? '' : ',face=?'} WHERE name=?`)
      .bind(JSON.stringify(keep), line(b.title, 30), line(b.desc, 70), cover, b.index ? 1 : 0, typeof b.discover === "boolean" ? Number(b.discover) : null, Date.now(), ...(face === null ? [] : [face]), name)
      .run();
    const use = [cover, ...b.props.flatMap(p => (p && p.m ? [p.m.img, ...(Array.isArray(p.m.ims) ? p.m.ims : [])] : []))].filter(x => x && okId(String(x))).slice(0, 90);
    ctx.waitUntil(
      db
        .prepare(`DELETE FROM pics WHERE world=? AND at<? AND id NOT IN (${use.map(() => '?').join() || "''"})`)
        .bind(name, Date.now() - 6e5, ...use)
        .run(),
    );
    const done = json({ ok: true });
    return stale(session()) ? login(done, env, req, url, w) : done; // 쓰는 동안에는 로그인이 끊기지 않게
  }
  if (m === 'DELETE') {
    if (!(await admin())) {
      const no = await owner();
      if (no) return no;
    }
    await db.batch(
      [db.prepare('DELETE FROM wish_reports WHERE lock_id IN (SELECT id FROM wish_locks WHERE world=?)').bind(name), ...['worlds:name', 'pics:world', 'letters:world', 'pushes:world', 'here:world', 'reports:world', 'wish_locks:world'].map(q => {
        const [t, c] = q.split(':');
        return db.prepare(`DELETE FROM ${t} WHERE ${c}=?`).bind(name);
      })],
    );
    return logout(json({ ok: true }), url, name);
  }
  return fail('not found', 404);
}

// 주인이 보낸 것이라도 아는 모양만 저장함: 숫자는 범위 안으로, 글은 짧게, 모르는 칸은 버림
const num = (v, lo, hi, d = 0) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);
function cleanMeta(v, deep = 0) {
  if (v === null || typeof v === 'boolean') return v;
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
  if (typeof v === 'string') return v.slice(0, 500);
  if (deep > 3 || typeof v !== 'object') return null;
  if (Array.isArray(v)) return v.slice(0, 4000).map(q => cleanMeta(q, deep + 1));
  return Object.fromEntries(
    Object.entries(v)
      .filter(([k]) => /^[A-Za-z][A-Za-z0-9_]{0,15}$/.test(k))
      .slice(0, 24)
      .map(([k, q]) => [k, cleanMeta(q, deep + 1)]),
  );
}
function cleanWorld(b) {
  const small = o => (o && typeof o === 'object' && !Array.isArray(o) ? cleanMeta(o, 2) : null);
  const fixtureIds = new Set();
  return {
    props: b.props
      .filter(p => p && typeof p === 'object' && /^[a-z][a-z0-9-]{1,19}$/.test(p.id))
      .map(p => {
        const o = { id: p.id, x: num(p.x, -300, 300), y: num(p.y, -300, 300) };
        if (p.r !== undefined) o.r = num(p.r, -7, 7);
        if (p.s !== undefined) o.s = num(p.s, 0.05, 20, 1);
        if (p.z !== undefined) o.z = num(p.z, -20, 80);
        if (p.m && typeof p.m === 'object' && !Array.isArray(p.m)) o.m = cleanMeta(p.m);
        if (o.id === "wish-rail") {
          const fid = o.m?.fid;
          if (!/^[a-f0-9]{24}$/.test(fid || "") || fixtureIds.has(fid)) return null;
          fixtureIds.add(fid);
        }
        return o;
      }).filter(Boolean),
    env: small(b.env) || {},
    tz: cut(b.tz, 60),
    spot: small(b.spot),
    look: small(b.look),
  };
}

async function pics(req, env, name, id, owner) {
  const db = env.DB;
  if (req.method === 'GET') {
    const d = await db.prepare('SELECT type,data FROM pics WHERE world=? AND id=?').bind(name, id).first();
    return d ? picture(d, 31536000) : fail('not found', 404);
  }
  if (req.method !== 'PUT') return fail('not found', 404);
  const no = await owner();
  if (no) return no;
  const b = await readBody(req, MAX_PIC * 1.4),
    g = b && /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(b.url || '');
  if (!g) return fail('bad', 400);
  if (!(await limit(env, 'pic', req.headers.get('cf-connecting-ip') || 'local', 86400, 60))) return fail('limit', 429);
  const n = await db.prepare('SELECT COUNT(*) n FROM pics WHERE world=? AND id<>?').bind(name, id).first();
  if (n.n >= PICS) return fail('full', 413);
  const raw = Uint8Array.from(atob(g[2]), c => c.charCodeAt(0));
  if (raw.length > MAX_PIC) return fail('big', 413);
  await db
    .prepare('INSERT OR REPLACE INTO pics(world,id,type,data,at) VALUES(?,?,?,?,?)')
    .bind(name, id, 'image/' + g[1], raw, Date.now())
    .run();
  return json({ ok: true });
}

async function tube(env, id, ip) {
  if (!/^[\w-]{11}$/.test(id)) return fail('bad', 400);
  if (!(await limit(env, 'tube', ip, 600, 60))) return fail('limit', 429);
  try {
    const base = env.TUBE_BASE || 'https://www.youtube.com';
    const r = await fetch(`${base}/oembed?format=json&url=${encodeURIComponent('https://www.youtube.com/watch?v=' + id)}`, {
      signal: AbortSignal.timeout(5000),
    });
    if (r.status >= 400 && r.status < 500) return fail('not found', 404);
    return json({ title: line((await r.json()).title, 60) });
  } catch {
    return json({ title: '' }); // 유튜브가 대답이 없으면 제목 없이 이어 줌
  }
}
