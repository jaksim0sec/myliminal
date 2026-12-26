// 글자 입력 중에는 이동·편집 단축키가 끼어들지 않게 (가장 먼저 등록)
addEventListener(
  'keydown',
  e => {
    const t = e.target;
    if (t.tagName === 'TEXTAREA' || (t.tagName === 'INPUT' && t.type === 'text')) {
      e.stopImmediatePropagation();
      t._key && t._key(e);
    }
  },
  { capture: true },
);
