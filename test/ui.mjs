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
    async drag(from, to, until, ms = 500, hold = 0) {
      const cdp = (d.cdp ??= await p.context().newCDPSession(p)),
        send = (type, pt) =>
          cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pt ? [{ x: pt[0], y: pt[1], id: 1 }] : [] });
      await send('touchStart', from);
      if (hold) await p.waitForTimeout(hold);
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
    await A.shot('0-first');
    await A.tap('#meLog', 1200); // 이미 공간이 있는 사람은 첫 화면에서 바로 로그인
    assert.equal(await A.run('Sheets.id'), 'log');
    assert.equal(await A.run('getComputedStyle(me).visibility'), 'hidden'); // 정령 패널과 겹치지 않음
    assert.ok(await A.run('logG.getBoundingClientRect().right<=log.getBoundingClientRect().right-8'));
    await A.shot('0-login');
    await A.run('closeSheet()');
    await A.wait(900);
    await A.tap('#meGo', 2500);
    assert.equal(await A.run('First.on'), false);
    await A.until('ThemeUI.on');
    await A.tap('#themeConfirm', 1300);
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
    await A.drag([x, y], [195, 330], null, 1500, 600); // 꾹 눌러서 꺼냄
    assert.equal(await A.run('Props.list.length'), n + 1);
    await at('finish');
    await A.tap('#tbDone', 1500);
    await at('share');
    await A.until('!Coach.steps', 120000);
    assert.equal(await A.run('localStorage.getItem("coach-mine")'), '1');
  });
  await step('공유에서 주소 만들기', async () => {
    await A.tap('#tbShare', 6000);
    assert.equal(await A.run('Sheets.id+shr.className.includes("new")'), 'shrtrue');
    await A.shot('1-share-new');
    name = 'night-' + (Date.now() % 99999);
    await A.p.fill('#shrTi', '밤의 들판');
    await A.p.fill('#shrN', name);
    await A.tap('#shrMk', 900);
    assert.match(await A.run('shrE.textContent'), /동의/); // 동의 전에는 안 만들어짐
    await A.tap('#shrNew .agr', 500);
    await A.tap('#shrMk', 5000);
    assert.equal(await A.run('location.pathname'), '/' + name);
    key = await A.run('Home.key');
    assert.match(key, /^[0-9A-Z]{4}-[0-9A-Z]{4}-[0-9A-Z]{4}$/);
    assert.equal(await A.run('Sheets.id+getComputedStyle(shrT).display'), 'shrflex');
    await A.shot('1-share');
    await A.tap('#shrX', 2500);
  });
  await step('로그인: 기기에 열쇠를 남기지 않고, 저장소가 비워져도 내 공간을 찾음', async () => {
    await A.until('Net.dirty===0&&!Net.busy');
    const k = key.replace(/-/g, '').slice(0, 4);
    const left = () => A.run('JSON.stringify(localStorage)');
    assert.equal((await left()).includes(k), false);
    assert.equal((await A.run('document.cookie')).includes('ml_'), false); // 스크립트로는 못 읽음
    // 사파리가 저장소를 비운 것처럼
    await A.run('WORLD.gone=true;localStorage.clear();localStorage.setItem("coach-mine","1");localStorage.setItem("coach-walked","1")');
    await A.p.goto(S.url + '/');
    await A.p.waitForURL('**/' + name);
    await A.ready();
    assert.deepEqual(await A.run('[!!WORLD.guest,Home.name,Home.key,Home.own,Home.title]'), [false, name, '', 1, '밤의 들판']);
    // 예전 방식(열쇠를 적어 둔 기기)은 한 번에 옮겨짐
    await A.p.context().clearCookies();
    await A.run(`WORLD.gone=true;jset(HOME_KEY,{name:'${name}',key:'${key}',title:'x'});localStorage.removeItem(HOMES_KEY)`);
    await A.p.goto(S.url + '/' + name);
    await A.ready();
    assert.deepEqual(await A.run('[!!WORLD.guest,Home.key,Home.own]'), [false, '', 1]);
    assert.equal((await left()).includes(k), false);
    // 설정: 열쇠는 다시 볼 수 없고 새로 받기만 있음
    await A.run('openHome()');
    await A.wait(1200);
    await A.shot('1-settings');
    await A.run('hKrow.click()');
    await A.wait(1200);
    await A.shot('1-rekey');
    await A.tap('#mKn', 2500);
    const next = await A.run('Home.key');
    assert.notEqual(next, key);
    assert.equal(await A.run('mKey.textContent'), next);
    key = next;
    await A.shot('1-newkey');
    await A.run('closeSheet()');
    await A.wait(900);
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
  await step('걷기만 하면 서버에 저장하지 않고, 창을 숨길 때 한 번만', async () => {
    const put = [];
    A.p.on('request', r => r.method() === 'PUT' && put.push(r.postData()?.length || 0));
    await A.run('X+=2;Z+=1');
    await A.wait(9000);
    await A.run('X-=1;Z+=2');
    await A.wait(9000);
    assert.deepEqual(put, []);
    await A.run('Object.defineProperty(document,"hidden",{value:true,configurable:true});document.dispatchEvent(new Event("visibilitychange"))');
    await A.wait(1500);
    assert.equal(put.length, 1);
    assert.ok(put[0] < 6000, '저장 한 번 ' + put[0]);
    await A.run('delete document.hidden;document.dispatchEvent(new Event("visibilitychange"))');
    const w = await (await fetch(`${S.url}/api/w/${name}`)).json();
    assert.equal(w.spot.x, await A.run('spotNow().x'));
    // 얼굴은 그렸을 때 한 번만 올라가고, 그 뒤 저장에는 안 실림
    put.length = 0;
    await A.run('fx.fillStyle="#c33";fx.fillRect(200,300,90,90);Face.used=Face.dirty=true;faceSave()');
    await A.until('Net.dirty===0&&!Net.busy');
    const f = (await (await fetch(`${S.url}/api/w/${name}`)).json()).face;
    assert.ok(f.startsWith('data:image/webp') && f.length < 40000);
    await A.run('Props.update(Props.list[0],{yaw:1.234})');
    await A.wait(9000);
    await A.until('Net.dirty===0&&!Net.busy');
    assert.equal(put.length, 2);
    assert.ok(put[1] < 6000);
    assert.equal((await (await fetch(`${S.url}/api/w/${name}`)).json()).face, f);
    console.log('   저장 크기', put.join(', '), '바이트');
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
    assert.deepEqual(await G.run('[gstN.textContent,Coach.steps.map(s=>s.k).join()]'), [
      '밤의 들판',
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
    // 같은 기기는 하루 하나 (서버는 기기 번호로 가림)
    const once = () =>
      fetch(`${S.url}/api/w/${name}/stone`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ device: 'ab'.repeat(12) }),
      }).then(r => r.status);
    assert.equal(await once(), 200);
    assert.equal(await once(), 429);
  });
  await step('손님: 공간이 없어도 프로필에서 정령을 꾸미고, 주소로 다른 데 감', async () => {
    await G.tap('#gstR', 1500);
    assert.equal(await G.run('Sheets.id'), 'home');
    await G.shot('2-profile');
    await G.tap('#hDress', 2500);
    assert.deepEqual(await G.run('[panelOpen,WORLD.guest,Home.name]'), [true, true, '']);
    await G.run('setLook({mat:"4",hat:"beanie"})');
    await G.shot('2-dress');
    await G.tap('#meDone', 2500);
    assert.equal(await G.run('JSON.parse(localStorage.getItem("meadow-spirit-v1")).mat'), '4');
    await G.tap('#gstR', 1200);
    await G.tap('#pfMove', 600);
    await G.p.fill('#pfA', 'no-such-place');
    await G.tap('#pfGoB', 1500);
    assert.match(await G.run('pfE.textContent'), /없는 공간/);
    await G.shot('2-go');
    await G.run('closeSheet()');
    await G.wait(1800);
  });
  await step('손님도 같은 공유 시트. 이름은 못 고치고 바로 보냄', async () => {
    await G.tap('#gstS', 3500);
    assert.deepEqual(await G.run('[Sheets.id,shrH.textContent,shrTi.value,shrTi.readOnly,getComputedStyle(shrCam).display,getComputedStyle(shrK).display]'), [
      'shr',
      '이 공간 공유',
      '밤의 들판',
      true,
      'none',
      'none',
    ]);
    await G.shot('2-share-guest');
    await G.tap('#shr [data-k=ln]', 600);
    assert.match(await G.run('toastEl.textContent'), /복사했어요/);
    await G.run('closeSheet()');
    await G.wait(1800);
  });
  await step('라디오 말풍선을 누르면 노래 정보', async () => {
    await G.run('const r=Props.list.find(p=>p.type==="radio");r.meta.song={t:"밤 산책",a:"누구",art:"",id:"7"};X=r.x+1.4;Z=r.z+1.4;home()');
    await G.until('Song.near&&bub.style.display==="flex"&&+bub.style.opacity>.9');
    await G.calm('#bub');
    await G.tap('#bubMain', 1200);
    assert.deepEqual(await G.run('[Sheets.id,siT.textContent,siS.textContent]'), ['si', '밤 산책', '누구']);
    await G.shot('2-song');
    await G.run('closeSheet()');
    await G.wait(1800);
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
    // 키보드가 떠서 보이는 높이가 줄어도: 종이와 보내기 단추가 다 보이고, 뒤 풍경은 다시 그리지 않음
    await G.run('penT.focus()');
    await G.p.setViewportSize({ width: 390, height: 470 });
    await G.wait(900);
    const seen = await G.run(
      '[penP,document.getElementById("penGo")].map(e=>{const r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth})',
    );
    assert.deepEqual(seen, [true, true]);
    await G.shot('3-letter-keyboard');
    await G.p.setViewportSize({ width: 390, height: 780 });
    await G.run('document.activeElement.blur()');
    await G.wait(900);
    await G.tap('#penS .pchip:nth-child(4)', 500);
    await G.tap('#penTabs [data-t=sticker]', 600);
    await G.tap('#penS .schip:nth-child(2)', 700);
    await G.tap('#penTabs [data-t=stamp]', 900);
    await G.tap('#penS .mchip:nth-child(3)', 900);
    await G.shot('3-letter');
    await G.run('window.__t0=performance.now()');
    await G.tap('#penGo', 0);
    await G.until('okEl.classList.contains("on")', 25000);
    const took = await G.run('performance.now()-__t0');
    console.log('  보내기 연출 ' + Math.round(took) + 'ms');
    assert.ok(took < 4000, took);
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
  await step('새 편지 배지: 누르면 바로 그 편지. 시트를 연 채로 와도 바뀌고, 로그인이 풀리면 풀렸다고 말함', async () => {
    const mail = t =>
      fetch(`${S.url}/api/w/${name}/letters`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ text: t, from: '여우', paper: 'sky' }),
      }).then(r => assert.equal(r.status, 200));
    // 설정을 연 채로 편지가 옴
    await A.run('openHome()');
    await A.wait(900);
    await mail('두 번째 편지');
    await A.run('mailPull()');
    await A.until('hMail.textContent==="새 편지 1"');
    await A.run('closeSheet()');
    await A.wait(900);
    await A.shot('6-mail-badge');
    await A.tap('#tbMail', 1500);
    assert.deepEqual(await A.run('[Sheets.id,Mail.list[Mail.view].text,unread()]'), ['box', '두 번째 편지', 0]);
    // 읽는 동안 새 편지가 앞에 끼어들어도 읽던 편지 그대로
    await mail('세 번째 편지');
    await A.run('mailPull()');
    await A.until('Mail.list.length===3');
    assert.equal(await A.run('Mail.list[Mail.view].text'), '두 번째 편지');
    await A.run('boxBack.click()');
    await A.wait(500);
    assert.match(await A.run('boxL.textContent'), /여우/);
    await A.run('closeSheet()');
    // 로그인이 풀림
    const ctx = A.p.context(),
      keep = await ctx.cookies();
    await ctx.clearCookies();
    await A.run('Mail.list=[];Mail.at=-1e9;mailApply();boxOpen()');
    await A.until('/로그인이 풀려서/.test(boxL.textContent)');
    await A.shot('6-mail-lost');
    await ctx.addCookies(keep);
    await A.run('mailPull()');
    await A.until('Mail.list.length===3');
    await A.run('boxRead(Mail.list.findIndex(l=>!l.read));closeSheet()');
    await A.wait(1500);
  });
  await step('주인이 다시 열면 그동안 일을 한 줄로', async () => {
    await A.p.reload();
    await A.ready();
    await A.until('/1명이 다녀갔어요. 돌이 2개 늘었어요/.test(toastEl.textContent)');
    assert.equal(await A.run('!!Coach.steps'), false);
    await A.until('!coverOn()');
  });
  await step('새로고침해도 나를 다른 사람으로 세지 않음', async () => {
    await A.run('Here.t=0');
    await A.wait(2500);
    await A.p.reload();
    await A.ready();
    await A.run('Here.t=0');
    await A.wait(2500);
    const me = await A.run('Here.id'),
      now = async id =>
        (await (await fetch(`${S.url}/api/w/${name}/here`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id }) })).json()).now;
    await now(me);
    assert.ok((await A.run('Here.n')) <= 1); // 손님 하나까지만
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
  await step('로그인: 설정에서 주소와 열쇠로 들어오고, 나갔다가 다시 들어옴', async () => {
    await G.wait(3000);
    await G.until('!Visit.on');
    await G.tap('#gstR', 1800);
    await G.tap('#pfLog', 1200);
    assert.equal(await G.run('Sheets.id'), 'log');
    const go = async (n, k, ms = 1500) => {
      await G.p.fill('#logN', n);
      await G.p.fill('#logK', k);
      await G.tap('#logG', ms);
      return G.run('typeof logE==="undefined"?"":logE.textContent').catch(() => '');
    };
    assert.match(await go('no-such-place', key), /없는 주소/);
    assert.match(await go(name, 'AAAA-AAAA-AAAA'), /맞지 않아요/);
    await G.shot('7-login');
    await go(`https://myliminal.vercel.app/${name}?x=1`, key.toLowerCase(), 4000); // 링크를 통째로 붙여 넣어도 됨
    const mine = async () => {
      await G.ready();
      await G.until('!coverOn()&&!WORLD.guest');
      assert.deepEqual(await G.run('[!!WORLD.guest,Home.name,First.on]'), [false, name, false]);
      assert.equal((await G.run('JSON.stringify(localStorage)')).includes(key.slice(0, 4)), false);
    };
    await mine();
    // 로그아웃 → 첫 화면에도 로그인이 보이고, 쓰던 주소가 채워져 있음
    await G.run('openHome()');
    await G.wait(1000);
    assert.equal(await G.run('getComputedStyle(pfLog).display!=="none"&&pfLog.offsetHeight>0'), false);
    await G.run('hOut.click();hOut.click()');
    await G.p.waitForURL(S.url + '/');
    await G.ready();
    await G.until('!coverOn()');
    await G.run('openHome()');
    await G.wait(1200);
    await G.shot('7-out');
    await G.tap('#pfLog', 1200);
    assert.equal(await G.run('logN.value'), name);
    await go(name, key, 4000);
    await G.p.waitForURL('**/' + name);
    await mine();
    await G.wait(3000);
  });
  await step('꾸미기: 빈 곳을 끌면 시점만 돌고 자리는 그대로', async () => {
    await G.run('setEdit(true)');
    await G.wait(3500);
    await G.shot('6-edit');
    const at = () => G.run('[targetYaw,...Edit.focus]'),
      a = await at();
    // 물건도 정령도 없는 빈 곳을 찾아서 끔
    const from = await G.run(
      '(()=>{for(let y=150;y<620;y+=40)for(let x=40;x<200;x+=40)if(!pickProp(x,y,[20,40])&&!heroHit(x,y)&&document.elementFromPoint(x,y)===c)return[x,y]})()',
    );
    await G.drag(from, [from[0] + 140, from[1] + 30], null, 900);
    const b = await at();
    assert.ok(Math.abs(b[0] - a[0]) > 0.4 && Math.hypot(b[1] - a[1], b[2] - a[2]) < 0.05, JSON.stringify([a, b]));
    await G.wait(1500);
    assert.deepEqual(await at(), b); // 손을 떼면 저절로 움직이지 않음
    await G.run('setEdit(false)');
    await G.wait(800);
  });
  await step('불빛·카페: 하나씩 놓이고, 스탠드는 테이블을 따라다니고, 저장해도 그대로', async () => {
    await G.run('setEdit(true);Edit.focus=[ZONE.x,ZONE.z+3]');
    await G.wait(2500);
    await G.tap('#sheetTabs [data-t=obj]', 2500);
    assert.equal(await G.run('sheet.classList.contains("full")'), true);
    await G.tap('.tgc[data-k="카페"]', 900);
    const shown = () => G.run('Drawer.cells.filter(q=>q.el.offsetWidth).map(q=>q.id).join()');
    assert.match(await shown(), /table/);
    assert.doesNotMatch(await shown(), /mailbox|crt/);
    await G.shot('6-tags');
    const box = await G.run('[tagF,document.querySelector(".tgc")].map(e=>{const r=e.getBoundingClientRect();return[r.top,r.height]})');
    assert.deepEqual(box[0], box[1]); // 찾기 칸과 꼬리표의 높이가 같음
    await G.p.fill('#tagQ', '기차');
    await G.wait(400);
    assert.equal(await shown(), 'train'); // 꼬리표를 켜 뒀어도 전체에서, 다른 말로 찾아도 나옴
    await G.p.fill('#tagQ', '');
    await G.run('document.activeElement.blur()');
    await G.wait(900); // 찾기 칸이 줄어들며 꼬리표가 밀리는 동안에는 누르지 않음
    await G.tap('.tgc[data-k="카페"]', 900);
    const n = await G.run('Props.list.length');
    await G.tap('.cell[aria-label="긴 테이블 놓기"]', 2500);
    assert.deepEqual(await G.run('[Props.list.length,Edit.sel.type]'), [n + 1, 'table']); // 같은 터치로 두 개가 놓이지 않음
    await G.until('propMesh(Edit.sel)[2]&&!propMesh(Edit.sel).raw', 60000); // 놓은 뒤에 마감이 끝남
    assert.ok((await G.run('hypot(Edit.sel.x-Edit.focus[0],Edit.sel.z-Edit.focus[1])')) < 6.5); // 보는 곳 가까이에 놓임
    await G.shot('6-table');
    const ride = await G.run(`(()=>{const t=Edit.sel,l=Props.add('lamp',t.x+3,t.z+3);moveProp(l,t.x+.2,t.z);const a=l.h;
      moveProp(t,t.x-.6,t.z+.3);Props.update(t,{yaw:t.yaw+1});const b=!!topUnder(l,l.x,l.z),d=JSON.stringify(Props.dump());Props.load(JSON.parse(d));
      const same=JSON.stringify(Props.dump())===d,q=Props.list.find(p=>p.type==='lamp'),u=topUnder(q,q.x,q.z);Props.remove(u.o);return[a>.7,b,same,q.h]})()`);
    assert.deepEqual(ride, [true, true, true, 0]);
    // 전구 줄의 사진 이름도 서버가 치우지 않고 남겨 둠
    await G.run(`(()=>{const k=document.createElement('canvas');k.width=k.height=40;const id=picId();picPut(id,k.toDataURL('image/jpeg'));Props.add('bulbs',ZONE.x-4,ZONE.z,{meta:{ims:[id]}});window.imId=id;setEdit(false)})()`);
    await G.until('Net.dirty===0&&!Net.busy');
    const w = await (await fetch(`${S.url}/api/w/${name}`)).json(),
      id = await G.run('imId');
    assert.ok(w.props.some(p => p.id === 'bulbs' && p.m?.ims?.[0] === id));
    assert.equal((await fetch(`${S.url}/api/w/${name}/p/${id}`)).status, 200);
  });
  await step('눈사람: 하나만, 눈이 오면 안 녹고, 다 녹으면 다시', async () => {
    await G.run('setEdit(true);Fx.test="snow";Fx.on="";fxUI();for(const q of Props.list.filter(q=>q.type==="snowman"))Props.remove(q);Edit.focus=[ZONE.x+4,ZONE.z-3];Hist.commit()');
    await G.wait(1500);
    const n = () => G.run('Props.list.filter(q=>q.type==="snowman").length'),
      put = async () => {
        await G.run('editSelect(null);setTab("obj");setSheet(true);Tag.on="";tagApply();document.querySelector(".cell[aria-label=\\"눈사람 놓기\\"]").scrollIntoView({block:"center"})');
        await G.wait(1200);
        await G.tap('.cell[aria-label="눈사람 놓기"]', 1500);
      };
    await put();
    assert.equal(await n(), 1);
    assert.equal(await G.run('getComputedStyle(dkTwin).display'), 'none'); // 하나 더도 없음
    await G.shot('8-snowman');
    await put();
    assert.equal(await n(), 1);
    assert.match(await G.run('document.getElementById("toast").textContent'), /다 녹으면/);
    // 사흘짜리 시계를 앞으로 돌려 봄: 절반 녹음 → 눈을 켜면 멈춤 → 끄면 이어서 녹음
    const sm = 'Props.list.find(q=>q.type==="snowman")';
    await G.run(`${sm}.meta.at=Date.now()-MELT_MS/2-1000;Hist.last=Hist.snap()`);
    assert.equal(await G.run(`meltOf(${sm}.meta)`), 4);
    const steps = await G.run('Hist.past.length');
    await G.run('fxRow.onclick()');
    await G.wait(1500);
    const hold = await G.run(`${sm}.meta.hold`);
    assert.ok(hold > 0, hold);
    await G.wait(1500);
    assert.equal(await G.run(`${sm}.meta.hold`), hold);
    await G.run(`${sm}.meta.at=1`); // 아무리 오래돼도
    assert.equal(await G.run(`meltOf(${sm}.meta)`), 4);
    assert.ok((await G.run('Props.dump().find(q=>q.id==="snowman").m.hold')) > 0); // 저장도 됨
    assert.equal(await G.run('Hist.past.length'), steps); // 되돌리기 칸이 늘지 않음
    await G.run('fxRow.onclick()');
    await G.wait(1500);
    assert.deepEqual(await G.run(`[${sm}.meta.hold,meltOf(${sm}.meta)]`), [-1, 4]);
    // 다 녹으면 새로 만들 수 있고, 남은 것은 치워짐
    await G.run(`${sm}.meta.at=Date.now()-MELT_MS*1.1`);
    const old = await G.run(`${sm}.uid`);
    await put();
    assert.equal(await n(), 1);
    assert.notEqual(await G.run(`${sm}.uid`), old);
    assert.equal(await G.run(`meltOf(${sm}.meta)`), 0);
    await G.run(`Props.remove(${sm});Hist.commit();Fx.test=null;fxUI();setEdit(false)`);
    await G.wait(1200);
  });
  await step('그림 벽: 사진이 벽에 그려지고 다른 사람도 봄', async () => {
    await G.run(`(()=>{const k=document.createElement('canvas');k.width=300;k.height=200;const z=k.getContext('2d');z.fillStyle='#fff';z.fillRect(0,0,300,200);z.fillStyle='#c33';z.fillRect(90,50,120,100);
      window.muT=Props.add('mural',X+.5,Z-4,{yaw:0});muralPaint(muT,k)})()`);
    await G.until('!muT._live&&muT.meta.img', 90000);
    await G.run('netPush()'); // 저장은 잠깐 모았다가 하므로 바로 보내게 함
    await G.until('Net.dirty===0&&!Net.busy');
    await G.shot('6-mural');
    const id = await G.run('muT.meta.img'),
      w = await (await fetch(`${S.url}/api/w/${name}`)).json();
    assert.ok(w.props.some(p => p.id === 'mural' && p.m.img === id));
    assert.equal((await fetch(`${S.url}/api/w/${name}/p/${id}`)).status, 200);
  });
  await step('넘겨받기 링크: 낯선 기기에 모습과 공간이 이어짐', async () => {
    await G.run('passGet()');
    const url = await G.run('bringURL()');
    assert.equal(decodeURIComponent(atob(url.split('#bring=')[1].replace(/-/g, '+').replace(/_/g, '/'))).includes('"key"'), false); // 열쇠는 링크에 없음
    const N = await device('새 브라우저', '/' + name + url.slice(url.indexOf('#')));
    assert.equal(await N.run('location.hash'), '');
    assert.deepEqual(await N.run('[Look.mat,Home.name]'), [await G.run('Look.mat'), '']);
    await N.until('Sheets.id==="home"');
    await N.wait(900);
    await N.shot('6-bring');
    await N.run('window.old=1');
    await N.tap('#pfBring', 2500);
    await N.until('window.old===undefined');
    await N.ready();
    assert.deepEqual(await N.run('[WORLD.guest,Home.name]').then(r => [!!r[0], r[1]]), [false, name]);
    // 자기 공간이 있는 사람이 남의 공간에서 갈아입으면 돌아왔을 때 그대로
    await N.run('jset("meadow-look-new",1);jset("meadow-spirit-v1",{...Look,mat:"6"});location.reload()');
    await N.wait(1500);
    await N.ready();
    assert.equal(await N.run('Look.mat'), '6');
    await N.until('Net.dirty===0&&!Net.busy');
    assert.equal((await (await fetch(`${S.url}/api/w/${name}`)).json()).look.mat, '6');
    await N.p.context().close();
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
