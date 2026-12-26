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
  console.log(r.status(), await p.title(), await p.locator('#shrT svg').count());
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
  await p.waitForTimeout(1500);
  await p.screenshot({ path: '/tmp/share.jpg' });
  await p.locator('#shr [data-k=dc]').tap();
  await p.waitForTimeout(500);
  await p.locator('#shr [data-k=ig]').tap();
  await p.waitForTimeout(4000);
  const sent = await p.evaluate(() => window.sent);
  console.log(sent);
  if (!sent[0]?.url.endsWith('/share-test') || sent[1]?.image !== 'image/jpeg') throw Error('share failed');
  await p.evaluate("closeSheet(); Net.world={}; location.hash='mail';arriveInvite()");
  await p.locator('#acceptInvite').tap();
  if (!(await p.evaluate("Sheets.id==='pen'"))) throw Error('pen failed');
  console.log('mail opened');
} finally {
  await browser.close();
}
