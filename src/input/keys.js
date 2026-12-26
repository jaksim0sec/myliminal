// 키보드 단축키
addEventListener('keydown', e => {
  if ((e.key === 'c' || e.key === 'C') && e.target.tagName !== 'SELECT') manualSit = !(sit > 0.5 || manualSit);
  if (e.key === 'Escape') setPanel(false);
});
