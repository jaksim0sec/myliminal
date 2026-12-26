// 화면 시험:  npm run test:ui      (처음 한 번 npx playwright install chromium, 또는 CHROME=크롬 경로)
//   주인과 손님, 기기 두 대를 실제로 띄워서 손가락으로 눌러 봄. 그림은 test/shots/ 에 남음
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { chromium } from 'playwright';
import { serve, until } from './serve.mjs';

const S = await serve(8794),
  bad = [];
fs.mkdirSync('test/shots', { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROME || undefined,
  args: [
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist',
    '--no-sandbox',
    '--no-proxy-server',
  ],
});
async function device(tag, path) {
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 780 },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 1,
  });
  const p = await ctx.newPage();
  // 그래픽 카드가 없는 컴퓨터에서도 돌도록 그리는 간격을 늘림
  await p.addInitScript(() => {
    window.requestAnimationFrame = f =>
      setTimeout(function g() {
        window.__pause ? setTimeout(g, 300) : f(performance.now());
      }, 260);
  });
  p.on('pageerror', e => bad.push(`${tag}: ${e.stack || e}`));
  p.on(
    'console',
    m => m.type() === 'error' && !/40[14]|429/.test(m.text()) && bad.push(`${tag}: ${m.text()} ${m.location().url}`),
  );
  const d = {
    p,
    run: (f, a) => p.evaluate(f, a),
    wait: ms => p.waitForTimeout(ms),
    shot: n => p.screenshot({ path: `test/shots/${n}.png` }),
    // 보안 머리말이 eval을 막으므로 waitForFunction 대신 직접 물어봄 (페이지가 넘어가는 중이면 다시)
    until: (f, ms = 40000) => until(() => p.evaluate(f).catch(() => false), ms),
    ready: () => d.until('typeof WORLD!=="undefined"&&!!WORLD.booted', 90000),
    // 카메라를 따라 움직이는 버튼이 멈출 때까지
    async calm(sel) {
      let a = '';
      for (let i = 0; i < 40; i++) {
        const b = await p.evaluate(s => document.querySelector(s).style.transform.replace(/\.\d+/g, ''), sel);
        if (a === b) return;
        a = b;
        await p.waitForTimeout(700);
      }
    },
    // 손가락 하나로 끌기. until이 참이 될 때까지 누르고 있음
    async drag(from, to, until, ms = 500) {
      const cdp = (d.cdp ??= await p.context().newCDPSession(p)),
        send = (type, pt) =>
          cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pt ? [{ x: pt[0], y: pt[1], id: 1 }] : [] });
      await send('touchStart', from);
      for (let i = 1; i <= 8; i++) {
        await send('touchMove', [from[0] + ((to[0] - from[0]) * i) / 8, from[1] + ((to[1] - from[1]) * i) / 8]);
        await p.waitForTimeout(60);
      }
      if (until) await d.until(until);
      await send('touchEnd');
      await p.waitForTimeout(ms);
    },
    // 그 물건이 가장 가까운 빈자리에 세움
    stand: (type, extra = 'true') =>
      p.evaluate(`(()=>{const t=Props.list.find(p=>p.type==="${type}"&&${extra});let best=null,m=-9;
        for(let i=0;i<24;i++){const a=i*T/24,x=t.x+sin(a)*1.2,z=t.z+cos(a)*1.2,o=Math.min(...Props.list.filter(q=>q!==t).map(q=>hypot(q.x-x,q.z-z)-PropTypes.get(q.type).radius));if(o>m){m=o;best=[x,z]}}
        [X,Z]=best;return m})()`),
    async tap(sel, ms = 1400) {
      const [x, y, ok] = await p.evaluate(s => {
        const r = document.querySelector(s).getBoundingClientRect(),
          x = r.x + r.width / 2,
          y = r.y + r.height / 2;
        return [x, y, !!document.elementFromPoint(x, y)?.closest(s)];
      }, sel);
      assert.ok(ok, `${tag} ${sel} 이 가려져 있음`);
      await p.touchscreen.tap(x, y);
      await p.waitForTimeout(ms);
    },
  };
  await p.goto(S.url + path);
  await d.ready();
  return d;
}
const step = async (name, f) => {
  const t = Date.now();
  await f();
  console.log(`✓ ${name} (${((Date.now() - t) / 1000).toFixed(0)}초)`);
};

let A, G, name, key;
try {
  await step('첫 입장: 정령 꾸미고 들어감', async () => {
    A = await device('주인', '/');
    await A.wait(3000);
    assert.equal(await A.run('First.on'), true);
    await A.tap('#meGo', 2500);
    assert.equal(await A.run('First.on'), false);
  });
  await step('튜토리얼: 걷기 → 둘러보기 → 꾸미기 → 놓기 → 완료 → 공유', async () => {
    const at = k => A.until(`Coach.steps&&Coach.steps[Coach.i].k==="${k}"&&coachEl.classList.contains("on")`);
    await at('walk');
    await A.shot('0-coach');
    await A.drag([80, 540], [80, 470], 'Coach.steps[Coach.i].k!=="walk"');
    await at('look');
    await A.drag([330, 260], [180, 260], 'Coach.steps[Coach.i].k!=="look"');
    await at('edit');
    await A.tap('#tbEdit', 1800);
    await at('put');
    await A.tap('#sheetTabs [data-t=obj]', 1800);
    const [x, y] = await A.run(
        '(r=>[r.x+r.width/2,r.y+r.height/2])(document.querySelector(".cell[aria-label^=돌탑],.cell[aria-label^=이젤]").getBoundingClientRect())',
      ),
      n = await A.run('Props.list.length');
    await A.drag([x, y], [195, 330], null, 1500);
    assert.equal(await A.run('Props.list.length'), n + 1);
    await at('finish');
    await A.tap('#tbDone', 1500);
    await at('share');
    await A.until('!Coach.steps', 120000);
    assert.equal(await A.run('localStorage.getItem("coach-mine")'), '1');
  });
  await step('공유에서 주소 만들기', async () => {
    await A.tap('#tbShare', 6000);
    await A.tap('#shrGo', 2000);
    name = 'night-' + (Date.now() % 99999);
    await A.p.fill('#mNick', '밤의 들판');
    await A.p.fill('#mN', name);
    await A.tap('#mGo', 5000);
    assert.equal(await A.run('location.pathname'), '/' + name);
    key = await A.run('Home.key');
    assert.match(key, /^[0-9A-Z]{4}-[0-9A-Z]{4}-[0-9A-Z]{4}$/);
    await A.tap('#mOk', 2500);
    assert.equal(await A.run('Shr.on'), true);
    await A.shot('1-share');
    await A.tap('#shrX', 2500);
  });
  await step('문과 텔레비전 잇기', async () => {
    await A.run('linkOpen(Props.list.find(p=>p.type==="door"))');
    await A.wait(900);
    await A.p.fill('#lkI', '/no-such-place');
    await A.tap('#lkGo');
    assert.match(await A.run('lkE.textContent'), /없는 공간/);
    await A.p.fill('#lkI', 'javascript:alert(1)');
    await A.tap('#lkGo');
    assert.notEqual(await A.run('lkE.textContent'), '');
    await A.p.fill('#lkI', S.url + '/' + name);
    await A.tap('#lkGo', 2500);
    assert.deepEqual(await A.run('(({to,tn})=>[to,tn])(Props.list.find(p=>p.type==="door").meta)'), ['/' + name, '밤의 들판']);
    await A.run('window.tvP=Props.add("crt",X+1.4,Z-1);linkOpen(tvP)');
    await A.wait(900);
    await A.p.fill('#lkI', 'https://www.youtube.com/watch?v=abcdefghijk&t=3');
    await A.tap('#lkGo', 2500);
    assert.deepEqual(await A.run('[tvP.meta.v,tvP.meta.vt]'), ['abcdefghijk', '바다 소리']);
  });
  await step('이젤 그림에 이름과 링크', async () => {
    await A.run(
      'const e=Props.list.find(p=>p.type==="easel"),k=document.createElement("canvas");k.width=300;k.height=380;k.getContext("2d").fillRect(0,0,300,380);picPut("ptest1",k.toDataURL("image/jpeg"));Props.update(e,{meta:{img:"ptest1"}});linkOpen(e)',
    );
    await A.wait(900);
    await A.p.fill('#lkN', '해가 지는 쪽');
    await A.p.fill('#lkI', 'example.com/work');
    await A.tap('#lkGo', 2500);
  });
  await step('저장이 서버까지 올라감', async () => {
    await A.wait(3000);
    await A.until('Net.dirty===0&&!Net.busy');
    const w = await (await fetch(`${S.url}/api/w/${name}`)).json();
    assert.ok(w.props.length > 3 && w.title === '밤의 들판');
    assert.ok(!JSON.stringify(w).includes(key));
  });
  await step('손님: 주인이 앉아 있고, 고치는 버튼은 없음', async () => {
    await A.run('window.__pause=1');
    G = await device('손님', '/' + name);
    await G.wait(2500);
    assert.equal(await G.run('First.on'), false); // 손님은 묻지 않고 바로 들어옴
    await G.until('!coverOn()');
    await G.until('!coverOn()&&getComputedStyle(cover).opacity<.05');
    assert.equal(await G.run('Visit.on&&arrN.textContent'), '밤의 들판');
    await G.shot('2-arrive');
    await G.until('!Visit.on&&gstA.classList.contains("pic")');
    assert.deepEqual(await G.run('[WORLD.guest,Mk.on,getComputedStyle(tbEdit).display,document.title.includes("밤의 들판")]'), [
      true,
      true,
      'none',
      true,
    ]);
    await G.shot('2-guest');
    const shown = q => G.run(`[...document.querySelectorAll('${q}')].filter(e=>e.offsetWidth).map(e=>e.id).join()`);
    assert.equal(await shown('#navL,#tbShare,#tbEdit'), '');
    assert.equal(await shown('#gstL,#gstR,#gstS,#camBtn'), 'gstL,gstR,gstS,camBtn');
    assert.deepEqual(await G.run('[gstN.textContent,gstT.textContent,Coach.steps.map(s=>s.k).join()]'), [
      '밤의 들판',
      '나도 만들기',
      'walk,leave',
    ]);
  });
  await step('손님 튜토리얼: 걷기 → 남기고 갈 곳', async () => {
    const at = k => G.until(`Coach.steps&&Coach.steps[Coach.i].k==="${k}"&&coachEl.classList.contains("on")`);
    await at('walk');
    await G.drag([80, 540], [80, 470], 'Coach.steps[Coach.i].k!=="walk"');
    await at('leave');
    await G.shot('2-leave');
    await G.stand('mailbox');
    await G.until('!Coach.steps');
    assert.equal(await G.run('localStorage.getItem("coach-guest")+localStorage.getItem("coach-walked")'), '11');
  });
  await step('손님: 주인이 언제까지 있었는지, 그림 크게 보기, 돌 얹기', async () => {
    assert.match(await G.run('nearWhat(MkP).text'), /까지/);
    await G.stand('easel', 'p.meta.img');
    await G.until('Near.p&&Near.p.type==="easel"&&near.style.opacity==="1"');
    await G.calm('#near');
    await G.tap('#near', 900);
    assert.deepEqual(await G.run('[Pv.on,pvN.textContent,pvGo.textContent]'), [true, '해가 지는 쪽', 'example.com']);
    await G.until('document.querySelector("#pvS img").naturalWidth===300');
    await G.tap('#pvX', 700);
    await G.stand('cairn');
    await G.until('Near.p&&Near.p.type==="cairn"&&near.style.opacity==="1"');
    await G.calm('#near');
    await G.tap('#near', 0);
    await G.until('Cairn.n===1&&!Cairn.drop');
    assert.equal(await G.run('near.textContent'), '손님이 얹은 돌 1개');
    await G.shot('2-stone');
    assert.equal((await fetch(`${S.url}/api/w/${name}/stone`, { method: 'POST' })).status, 429);
  });
  await step('편지: 우편통 앞에서 꾸미고 보냄', async () => {
    await G.stand('mailbox');
    await G.until('Near.p&&Near.p.type==="mailbox"&&near.style.opacity==="1"');
    await G.calm('#near');
    await G.tap('#near', 1800);
    assert.equal(await G.run('Sheets.id'), 'pen');
    await G.p.fill('#penT', 'hello '.repeat(40));
    assert.ok((await G.run('penT.value.length')) <= 160);
    await G.p.fill('#penT', '눈 밟는 소리 들으러 왔어요');
    await G.p.fill('#penF', '새벽손님');
    await G.run('document.activeElement.blur()');
    await G.wait(900);
    await G.tap('#penS .pchip:nth-child(4)', 500);
    await G.tap('#penTabs [data-t=sticker]', 600);
    await G.tap('#penS .schip:nth-child(2)', 700);
    await G.tap('#penTabs [data-t=stamp]', 900);
    await G.tap('#penS .mchip:nth-child(3)', 900);
    await G.shot('3-letter');
    await G.tap('#penGo', 300);
    await G.until('okEl.classList.contains("on")', 25000);
    await G.shot('4-sent');
    await G.until('!okEl.classList.contains("on")');
  });
  await step('주인: 새 편지 말풍선 → 읽기', async () => {
    await G.run('window.__pause=1');
    await A.run(
      'window.__pause=0;Mail.t=0;closeSheet();home();const m=Props.list.find(p=>p.type==="mailbox");X=m.x-1.3;Z=m.z+1.9',
    );
    await A.until('unread()===1');
    await A.until('ltb.style.display==="block"');
    await A.calm('#ltb');
    await A.shot('5-new-letter');
    await A.tap('#ltb', 2000);
    if (await A.run('!!document.querySelector("#box .env")?.offsetWidth')) await A.tap('.env', 1500);
    await A.shot('6-read');
    assert.deepEqual(
      await A.run(
        '[unread(),Mail.list[0].text,Mail.list[0].from,Mail.list[0].paper,Mail.list[0].deco.s.length,Mail.list[0].deco.m.t]',
      ),
      [0, '눈 밟는 소리 들으러 왔어요', '새벽손님', 'night', 1, 'dusk'],
    );
    await A.run('closeSheet()');
  });
  await step('주인이 다시 열면 그동안 일을 한 줄로', async () => {
    await A.p.reload();
    await A.ready();
    await A.until('/1명이 다녀갔어요. 돌이 1개 늘었어요/.test(toastEl.textContent)');
    assert.equal(await A.run('!!Coach.steps'), false);
    await A.until('!coverOn()');
  });
  await step('같이 보는 사람 수', async () => {
    await G.run('window.__pause=0;Here.t=0');
    await G.wait(1500);
    await A.run('Here.t=0');
    await A.until('Here.n===1&&eyes.classList.contains("on")');
  });
  await step('손님이 문으로 들어가고, 텔레비전을 켬', async () => {
    await A.run('window.__pause=1');
    await G.run('window.__pause=0;const t=Props.list.find(p=>isTV(p)&&tvOf(p));tvOpen(t)');
    assert.match(
      await G.run('document.querySelector("#tvS iframe").src'),
      /^https:\/\/www\.youtube-nocookie\.com\/embed\/abcdefghijk/,
    );
    await G.wait(600);
    await G.tap('#tvX', 900);
    assert.equal(await G.run('!!document.querySelector("#tvS iframe")'), false);
    await G.run('window.old=1;doorGo(Props.list.find(p=>p.type==="door"))');
    await G.until('window.old===undefined');
    await G.ready();
  });
  await step('손님 기기에서 열쇠로 들어오기', async () => {
    await G.wait(3000);
    await G.until('!Visit.on');
    await G.tap('#gstL', 1800);
    await G.p.fill('#kIn', 'AAAA-AAAA-AAAA');
    await G.tap('#kGo', 1500);
    assert.notEqual(await G.run('document.getElementById("kErr").textContent'), '');
    await G.p.fill('#kIn', key.toLowerCase());
    await G.tap('#kGo', 4000);
    await G.ready();
    await G.wait(3000);
    assert.deepEqual(await G.run('[!!WORLD.guest,Home.name,First.on]'), [false, name, false]);
  });
  await step('스페이스 지우기', async () => {
    await G.run('openHome()');
    await G.wait(1200);
    await G.shot('7-settings');
    await G.run('document.getElementById("hBye").click()');
    await G.wait(900);
    await G.p.fill('#byeI', 'wrong');
    await G.tap('#byeGo', 700);
    assert.equal((await fetch(`${S.url}/api/w/${name}`)).status, 200);
    await G.p.fill('#byeI', name);
    await G.tap('#byeGo', 4000);
    await G.ready();
    assert.equal(await G.run('location.pathname+Home.name'), '/');
    assert.equal((await fetch(`${S.url}/api/w/${name}`)).status, 404);
  });
  // 유튜브에 닿지 못하는 곳에서 돌릴 때 나는 말은 뺌
  assert.deepEqual(
    bad.filter(e => !/youtube|ERR_(FAILED|TUNNEL|NAME|CONNECTION|INTERNET|PROXY)/i.test(e)),
    [],
  );
  console.log('다 됨');
} catch (e) {
  console.error(e);
  console.error('화면 오류:', bad);
  await A?.shot('fail-owner').catch(() => {});
  await G?.shot('fail-guest').catch(() => {});
  process.exitCode = 1;
} finally {
  await browser.close();
  S.stop();
}
