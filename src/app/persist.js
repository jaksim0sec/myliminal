// 창을 닫거나 숨길 때 밀린 저장 마무리, 정령 설정 저장
//   공간 설정(시간·몽환)은 WORLD 저장의 env에, 내 정령은 hero/look이 기기별 키에
for (const id of ['timeRange', 'flow', 'dream'])
  document.getElementById(id).addEventListener('change', () => {
    if (id === 'timeRange') WORLD.timeSet = true;
    Props._saveT = 0.3;
  });
const flushSave = () => {
  if (WORLD.booted && !WORLD.gone && (Props._saveT > 0 || WORLD.timeSet)) {
    Props._saveT = 0;
    Props.save();
  }
};
addEventListener('pagehide', flushSave);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) flushSave();
});
