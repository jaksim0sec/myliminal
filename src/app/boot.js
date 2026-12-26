// 부팅 순서
let costume;
async function boot() {
  bringTake();
  await netBoot();
  lookBoot();
  faceBoot();
  costume = await wardrobe(g);
  noiseTextures();
  lookColors();
  timeUI();
  g.useProgram(P);
  stream(true);
  {
    const t = newTex();
    texFill(t, new ImageData(new Uint8ClampedArray([240, 236, 228, 255]), 1, 1));
  }
  cairnBoot(Net.stones ?? jget('meadow-stones-n', 0));
  Props.boot();
  picSweep();
  netWorldReady();
  firstRun();
  fxUI();
  avaUI();
  try {
    document.fonts.load('700 20px Pretendard', '가a');
  } catch (_) {}
  {
    let n = 0;
    const f = () => {
      if (!avaURL && !avaShot() && n++ < 20) setTimeout(f, 1500);
    };
    setTimeout(f, 2200);
  }
  range = rangeF = 14.85;
  // 모자까지 갖춘 모습으로 첫 장면을 보여 줌. 느린 연결이면 기다리지 않고 엶
  await Promise.race([
    Promise.all([costume.load(Look.hat), Mk.on && costume.load(Mk.look.hat)]),
    new Promise(r => setTimeout(r, 2500)),
  ]);
  loop = requestAnimationFrame(animate);
  visitArrive();
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      coverOff();
      visitClock();
    }),
  );
  if (Bring.home) setTimeout(() => (visitSettle(), openHome()), 1500);
  sinceTell();
  arriveInvite();
  if (document.getElementById('inviteAction').hidden) coachStart();
}
boot().catch(e => {
  console.error(e.stack);
  coverBad('여는 중에 문제가 생겼어요', true);
});
