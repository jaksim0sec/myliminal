import { chromium } from 'playwright';
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
  proxy: !process.env.LOCAL && process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY } : undefined,
});
try {
  const p = await browser.newPage({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
    ignoreHTTPSErrors: true,
  });
  p.on('pageerror', e => console.error(e.message));
  p.on('console', m => {
    if (m.type() === 'error') console.log(m.text().slice(0, 130));
  });
  await p.addInitScript(() => {
    window.requestAnimationFrame = f => setTimeout(() => f(performance.now()), 250);
  });
  const r = await p.goto(process.env.LOCAL || 'https://myliminal.vercel.app/', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await p.screenshot({ path: '/tmp/loading.jpg' });
  console.log(r.status(), await p.title(), await p.locator('#shrT svg rect').count());
  for (let i = 0; i < 50; i++) {
    if (await p.evaluate('typeof WORLD!=="undefined"&&!!WORLD.booted')) {
      console.log('booted');
      break;
    }
    await p.waitForTimeout(1000);
  }
  if (!(await p.evaluate('typeof WORLD!=="undefined"&&!!WORLD.booted'))) throw Error('Boot failed');
  await p.evaluate(() => {
    window.sent = [];
    Object.defineProperty(navigator, 'share', {
      value: async d => window.sent.push({ url: d.url, text: d.text, image: d.files?.[0]?.type }),
    });
    Object.defineProperty(navigator, 'canShare', { value: () => true });
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => {} } });
  });
  await p.locator('#load').waitFor({ state: 'hidden', timeout: 60000 });
  await p.route('**/api/w/share-test/**', r => r.fulfill({ json: { now: 0 } }));
  await p.evaluate("if(First.on)setPanel(false);coachEnd();Net.name='share-test';shareOpen();WORLD.guest=true");
  await p.waitForTimeout(1200);
  await p.screenshot({ path: '/tmp/invite2.jpg' });
  await p.locator('#shrGo').tap();
  await p.fill('#inviteText', '친구야 안녕');
  await p.locator('[data-k=kk]').tap();
  await p.locator('[data-invite=stone]').tap();
  await p.locator('[data-k=dc]').tap();
  await p.locator('#toImage').tap({ timeout: 60000 });
  await p.waitForTimeout(1200);
  await p.screenshot({ path: '/tmp/card2.jpg' });
  await p.locator('[data-k=ig]').tap();
  const sent = await p.evaluate(() => window.sent);
  console.log(sent);
  if (
    !sent[0]?.url.endsWith('#mail') ||
    sent[0].text !== '제 우체통을 채워주세요 📮' ||
    sent[1]?.text !== '친구야 안녕' ||
    !sent[2]?.url.endsWith('#stone') ||
    sent[3]?.image !== 'image/jpeg'
  )
    throw Error('share failed');
  await p.evaluate("shareClose(); Net.world={}; location.hash='mail';arriveInvite()");
  await p.locator('#acceptInvite').tap();
  if (!(await p.evaluate("Sheets.id==='pen'"))) throw Error('pen failed');
  console.log('mail opened');
} finally {
  await browser.close();
}
