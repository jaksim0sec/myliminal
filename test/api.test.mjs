// 서버 시험:  npm test
//   빈 DB로 서버를 띄우고 모든 주소를 실제로 불러 봄 (serve.mjs)
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { ADMIN, serve, until } from './serve.mjs';

const KEY = 'ABCD-2345-WXYZ';
let S, B, asked;
const call = async (m, p, body, key, headers = {}) => {
  const r = await fetch(B + p, {
    method: m,
    redirect: 'manual',
    body: body === undefined ? undefined : JSON.stringify(body),
    headers: {
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
      ...(key ? { authorization: 'Bearer ' + key } : {}),
      ...headers,
    },
  });
  const t = await r.text();
  let j = null;
  try {
    j = JSON.parse(t);
  } catch {}
  return { code: r.status, j, t, h: r.headers };
};
before(async () => {
  S = await serve(8790);
  B = S.url;
  asked = S.asked;
});
after(() => S?.stop());

test('주소 만들기: 알파벳만, 겹치면 거절', async () => {
  assert.equal((await call('POST', '/api/w', { name: '달빛', key: KEY, agree: true })).code, 400);
  assert.equal((await call('POST', '/api/w', { name: 'api', key: KEY, agree: true })).code, 400);
  assert.equal((await call('POST', '/api/w', { name: 'dalbit', key: 'SHORT', agree: true })).code, 400);
  assert.equal((await call('POST', '/api/w', { name: 'dalbit', key: KEY, agree: true })).code, 200);
  assert.equal((await call('POST', '/api/w', { name: 'dalbit', key: KEY, agree: true })).code, 409);
  assert.equal((await call('POST', '/api/w', { name: 'other', key: KEY, agree: true }, null, { origin: 'https://evil.example' })).code, 403);
});

test('저장과 읽기: 열쇠가 있어야 고침', async () => {
  const world = {
    props: [{ id: 'door', x: 1, y: 2, m: { to: '/other' } }],
    env: { rt: 1 },
    tz: 'Asia/Seoul',
    spot: { x: 1, y: 0, z: 2, a: 0 },
    look: { mat: '5' },
    title: '달빛 <b>',
    desc: '조용한 곳',
    index: true,
  };
  assert.equal((await call('PUT', '/api/w/dalbit', world)).code, 401);
  assert.equal((await call('PUT', '/api/w/dalbit', world, 'QQQQ-QQQQ-QQQQ')).code, 401);
  assert.equal((await call('PUT', '/api/w/dalbit', { props: 'x' }, KEY)).code, 400);
  assert.equal((await call('PUT', '/api/w/dalbit', world, KEY)).code, 200);
  const r = await call('GET', '/api/w/dalbit?v=1');
  assert.equal(r.j.title, '달빛 <b>');
  assert.equal(r.j.props[0].m.to, '/other');
  assert.ok(!r.t.includes('keyhash'));
  await until(async () => (await call('GET', '/api/w/dalbit?v=1')).j.visits === 1);
  assert.equal((await call('POST', '/api/w/dalbit/auth', {}, KEY)).code, 200);
  assert.equal((await call('GET', '/api/w/nobody')).code, 404);
});

test('그림: 주인만, 그림 파일만', async () => {
  const png =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  assert.equal((await call('PUT', '/api/w/dalbit/p/pic01', { url: png })).code, 401);
  assert.equal((await call('PUT', '/api/w/dalbit/p/pic01', { url: 'data:image/svg+xml;base64,PHN2Zz4=' }, KEY)).code, 400);
  assert.equal((await call('PUT', '/api/w/dalbit/p/pic01', { url: png }, KEY)).code, 200);
  const r = await fetch(B + '/api/w/dalbit/p/pic01');
  assert.equal(r.headers.get('content-type'), 'image/png');
});

test('편지: 꾸밈은 아는 것만, 하루 세 통, 거친 말은 가림', async () => {
  const deco = {
    f: 'hand',
    c: 3,
    a: 'c',
    s: [
      { k: 'moon', x: 0.5, y: 99, r: 0.2, z: 1 },
      { k: '<script>', x: 0, y: 0 },
    ],
    m: { t: 'dusk', l: { mat: '3', hat: 'beanie', hd: 0xff0000, hc: 'red' } },
    evil: 1,
  };
  assert.equal((await call('POST', '/api/w/dalbit/letters', { text: '   ' })).code, 400);
  assert.equal(
    (
      await call('POST', '/api/w/dalbit/letters', {
        text: '안녕 <b>',
        from: '긴이름긴이름긴이름긴이름긴이름',
        paper: 'dusk',
        deco,
      })
    ).code,
    200,
  );
  assert.equal((await call('POST', '/api/w/dalbit/letters', { text: '이 바보야' })).code, 200);
  assert.equal((await call('POST', '/api/w/dalbit/letters', { text: '고장 나도 도착함', paper: 'nope' })).code, 200);
  assert.equal((await call('POST', '/api/w/dalbit/letters', { text: '네 번째' })).code, 429);
  assert.equal((await call('GET', '/api/w/dalbit/letters')).code, 401);
  const all = await until(async () => {
    const l = (await call('GET', '/api/w/dalbit/letters', undefined, KEY)).j.letters;
    return l.some(q => q.veil) && l;
  });
  const [c, b, a] = all;
  assert.deepEqual([a.veil, b.veil, c.veil], [false, true, false]);
  assert.equal([...a.from].length, 12);
  assert.equal(c.paper, 'cream');
  assert.deepEqual(a.deco, {
    f: 'hand',
    c: 3,
    a: 'c',
    s: [{ k: 'moon', x: 0.5, y: 1.05, r: 0.2, z: 1 }],
    m: { t: 'dusk', l: { mat: '3', hat: 'beanie', hd: 0xff0000, hc: null } },
  });
  assert.equal((await call('POST', `/api/w/dalbit/letters/${b.id}/unveil`, {}, KEY)).code, 200);
  assert.equal((await call('POST', `/api/w/dalbit/letters/${a.id}/read`, {}, KEY)).code, 200);
  assert.equal((await call('DELETE', `/api/w/dalbit/letters/${c.id}`)).code, 401);
  assert.equal((await call('DELETE', `/api/w/dalbit/letters/${c.id}`, undefined, KEY)).code, 200);
  const l = (await call('GET', '/api/w/dalbit/letters', undefined, KEY)).j.letters;
  assert.deepEqual(
    l.map(q => [q.veil, q.read]),
    [
      [false, false],
      [false, true],
    ],
  );
});

test('돌탑: 한 사람이 하루에 하나, 개수만 남음', async () => {
  assert.deepEqual((await call('POST', '/api/w/dalbit/stone', {})).j, { stones: 1 });
  assert.equal((await call('POST', '/api/w/dalbit/stone', {})).code, 429);
  const w = (await call('GET', '/api/w/dalbit')).j;
  assert.deepEqual([w.stones, w.veil], [1, true]);
  const device = 'abcdef0123456789abcdef01';
  assert.equal((await call('POST', '/api/w/dalbit/stone', { device })).j.stones, 2);
  assert.equal((await call('POST', '/api/w/dalbit/stone', { device })).code, 429);
  assert.equal((await call('POST', '/api/w/dalbit/stone', { device: 'bad' })).code, 400);
  assert.equal((await call('POST', '/api/w/dalbit/here', { id: 'test9', bye: true })).j.stones, 2);
});

test('같이 보는 사람 수', async () => {
  const at = (id, bye) => call('POST', '/api/w/dalbit/here', { id, bye }).then(r => r.j.now);
  assert.equal(await at('aaaa1'), 0);
  assert.equal(await at('bbbb2'), 1);
  assert.equal(await at('aaaa1'), 1);
  await at('bbbb2', 1);
  assert.equal(await at('aaaa1'), 0);
  assert.equal((await call('POST', '/api/w/dalbit/here', { id: '!' })).code, 400);
});

test('노래·영상: 서버가 대신 묻고 기억함', async () => {
  assert.deepEqual((await call('GET', '/api/music/chart')).j.songs[0], {
    id: '1',
    t: '노래',
    a: '가수',
    art: 'https://a/b.jpg',
    p: '',
  });
  const n = asked.filter(u => u.startsWith('/chart')).length;
  await call('GET', '/api/music/chart');
  assert.equal(asked.filter(u => u.startsWith('/chart')).length, n);
  const s = (await call('GET', '/api/music/search?q=' + encodeURIComponent('찾기'))).j.songs;
  assert.equal(s.length, 1);
  assert.equal(s[0].t, '찾은 노래');
  assert.equal((await call('GET', '/api/tube/abcdefghijk')).j.title, '바다 소리');
  assert.equal((await call('GET', '/api/tube/gonegonegon')).code, 404);
  assert.equal((await call('GET', '/api/tube/x')).code, 400);
});

test('페이지: 링크 미리보기 정보와 보안 머리말', async () => {
  const r = await call('GET', '/dalbit');
  assert.equal(r.code, 200);
  assert.match(r.t, /<meta property="og:title" content="달빛 &lt;b&gt;">/);
  assert.match(r.t, /<meta name="w" content="dalbit">/);
  assert.match(r.t, /<div id="load">[^]*?<b data-h="(day|dusk|night)">달빛 &lt;b&gt;<\/b><\/div>/);
  assert.match(r.t, /<meta name="robots" content="index/);
  assert.match(r.h.get('content-security-policy'), /object-src 'none'/);
  assert.equal((await call('GET', '/nobody-here')).code, 404);
  assert.match((await call('GET', '/nobody-here')).t, /noindex/);
  const js = /src="?(\/a\/app\.[0-9a-f]{10}\.js)/.exec(r.t)[1],
    f = await fetch(B + js);
  assert.match(f.headers.get('cache-control'), /immutable/);
  assert.match((await call('GET', '/sitemap.xml')).t, /\/dalbit</);
  assert.equal((await fetch(B + '/og/dalbit.jpg')).headers.get('content-type'), 'image/jpeg');
  assert.equal((await call('GET', '/app.html')).t.includes('<!--META-->'), false);
});

test('신고와 관리자, 열쇠 찍기 막기, 지우기', async () => {
  assert.equal((await call('POST', '/api/w/dalbit/report', { why: '이상해요' })).code, 200);
  assert.equal((await call('GET', '/api/admin/reports')).code, 401);
  assert.equal((await call('GET', '/api/admin/reports', undefined, ADMIN)).j.reports[0].world, 'dalbit');
  await call('POST', '/api/w', { name: 'bye-me', key: KEY, agree: true });
  assert.equal((await call('DELETE', '/api/w/bye-me')).code, 401);
  assert.equal((await call('DELETE', '/api/w/bye-me', undefined, KEY)).code, 200);
  assert.equal((await call('GET', '/api/w/bye-me')).code, 404);
  const codes = [];
  for (let i = 0; i < 12; i++) codes.push((await call('POST', '/api/w/dalbit/auth', {}, 'WWWW-2345-' + (2222 + i))).code);
  assert.equal(codes.at(-1), 429);
  assert.equal((await call('POST', '/api/w/dalbit/auth', {}, KEY)).code, 429); // 막힌 동안에는 맞는 열쇠도
  assert.equal((await call('DELETE', '/api/w/dalbit', undefined, ADMIN)).code, 200);
  assert.equal((await call('GET', '/dalbit')).code, 404);
});

test('검색과 공개 범위 안내', async () => {
  const home = await call('GET', '/');
  assert.match(home.t, /WebApplication/);
  assert.match(home.t, /href="\/help"/);
  assert.match((await call('GET', '/help')).t, /공개 범위/);
  assert.match((await call('GET', '/sitemap.xml')).t, /\/help</);
  assert.equal((await call('POST', '/api/w', { name: 'help', key: KEY, agree: true })).code, 400);
});

test('저장: 아는 모양만 남기고 너무 크면 거절', async () => {
  assert.equal((await call('POST', '/api/w', { name: 'clean-me', key: KEY, agree: true })).code, 200);
  const put = b => call('PUT', '/api/w/clean-me', b, KEY);
  const r = await put({
    title: 'x',
    props: [
      { id: 'radio', x: 1, y: 1e9, r: 0, s: 1, m: { song: { t: 'a'.repeat(900), a: 'b' }, constructor_: 1, 'on"x': 1 } },
      { id: '<img>', x: 0, y: 0 },
      null,
    ],
    look: { mat: '1' },
    evil: 'x',
  });
  assert.equal(r.code, 200);
  const w = (await call('GET', '/api/w/clean-me')).j;
  assert.equal(w.props.length, 1);
  assert.equal(w.props[0].y, 300);
  assert.equal(w.props[0].m.song.t.length, 500);
  assert.deepEqual(Object.keys(w.props[0].m), ['song', 'constructor_']);
  assert.equal(w.evil, undefined);
  const big = Array.from({ length: 599 }, () => ({ id: 'radio', x: 0, y: 0, m: { memo: 'a'.repeat(500) } }));
  assert.equal((await put({ props: big })).code, 413);
});

test('동의 없이는 만들 수 없음', async () => {
  const r = await call('POST', '/api/w', { name: 'no-agree', key: KEY });
  assert.deepEqual([r.code, r.j.error], [400, 'agree']);
  assert.match((await call('GET', '/privacy')).t, /개인정보 처리방침/);
});

test('로그인 쿠키: 열쇠 없이 고치고, 위조·남의 사이트는 막고, 열쇠를 바꾸면 풀림', async () => {
  const jar = r => r.h.getSetCookie().map(c => c.split(';')[0]).filter(c => c.startsWith('ml_')).join('; '),
    O = c => ({ cookie: c, origin: B }),
    W = '/api/w/cookie-me';
  const made = await call('POST', '/api/w', { name: 'cookie-me', key: KEY, agree: true });
  const c = jar(made);
  assert.match(made.h.getSetCookie()[0], /^ml_cookie-me=s\.cookie-me\..+; HttpOnly; Path=\/; Max-Age=31536000; SameSite=Lax/);
  assert.equal(c.includes(KEY.replace(/-/g, '')), false);
  // 고치기
  assert.equal((await call('PUT', W, { props: [] }, null, O(c))).code, 200);
  assert.equal((await call('PUT', W, { props: [] })).code, 401);
  assert.equal((await call('PUT', W, { props: [] }, null, { cookie: c })).code, 403); // 어디서 왔는지 모르는 요청
  assert.equal((await call('PUT', W, { props: [] }, null, { cookie: c, origin: 'https://evil.example' })).code, 403);
  assert.equal((await call('GET', W + '/letters', undefined, null, { cookie: c })).code, 200);
  // 내 공간 찾기
  assert.deepEqual((await call('GET', '/api/me', undefined, null, { cookie: c })).j.homes.map(h => h.name), ['cookie-me']);
  assert.deepEqual((await call('GET', '/api/me')).j.homes, []);
  // 위조: 기한이나 공간 이름, 서명을 바꾼 것
  const q = c.split('=')[1].split('.');
  const bad = [
    `ml_cookie-me=${[q[0], q[1], +q[2] + 99, q[3], q[4]].join('.')}`,
    `ml_cookie-me=${[...q.slice(0, 4), '0'.repeat(64)].join('.')}`,
    `ml_clean-me=${[q[0], 'clean-me', q[2], q[3], q[4]].join('.')}`,
    `ml_clean-me=${q.join('.')}`,
  ];
  for (const k of bad) {
    assert.deepEqual((await call('GET', '/api/me', undefined, null, { cookie: k })).j.homes, []);
    for (const n of ['cookie-me', 'clean-me']) assert.equal((await call('PUT', '/api/w/' + n, { props: [] }, null, O(k))).code, 401);
  }
  // 다른 브라우저로 넘기는 표는 한 번만. 로그인 쿠키로는 못 씀
  const { pass } = (await call('POST', W + '/pass', {}, null, O(c))).j;
  assert.match(pass, /^p\.cookie-me\./);
  assert.equal((await call('PUT', W, { props: [] }, null, O('ml_cookie-me=' + pass))).code, 401);
  const got = await call('POST', W + '/auth', { pass });
  assert.equal(got.code, 200);
  assert.equal((await call('PUT', W, { props: [] }, null, O(jar(got)))).code, 200);
  assert.equal((await call('POST', W + '/auth', { pass })).code, 401);
  assert.equal((await call('POST', W + '/pass', {})).code, 401);
  // 열쇠를 바꾸면 예전 열쇠와 쿠키는 모두 안 됨
  const NEW = 'ZZZZ-2345-WXYZ',
    re = await call('POST', W + '/key', { key: NEW }, null, O(c));
  assert.equal(re.code, 200);
  assert.equal((await call('PUT', W, { props: [] }, null, O(c))).code, 401);
  assert.equal((await call('PUT', W, { props: [] }, KEY)).code, 401);
  assert.equal((await call('PUT', W, { props: [] }, NEW)).code, 200);
  assert.equal((await call('PUT', W, { props: [] }, null, O(jar(re)))).code, 200);
  // 로그아웃과 지우기는 쿠키도 치움
  assert.match((await call('POST', W + '/out', {}, null, O(jar(re)))).h.getSetCookie()[0], /^ml_cookie-me=;.*Max-Age=0/);
  assert.match((await call('DELETE', W, undefined, null, O(jar(re)))).h.getSetCookie()[0], /^ml_cookie-me=;.*Max-Age=0/);
});
