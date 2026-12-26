// 되돌리기 (배치 스냅샷)
//   동작 하나가 끝나고 0.35초 조용하면 한 단계로 묶어 기록. 끄는 중에는 기록 안 함
const Hist = {
  past: [],
  future: [],
  last: '[]',
  busy: false,
  _t: 0,
  MAX: 60,
  snap() {
    return JSON.stringify(Props.dump());
  },
  reset() {
    this.past = [];
    this.future = [];
    this.last = this.snap();
    this._t = 0;
    this.ui();
  },
  commit() {
    this._t = 0;
    const s = this.snap();
    if (s === this.last) return;
    this.past.push(this.last);
    if (this.past.length > this.MAX) this.past.shift();
    this.future = [];
    this.last = s;
    this.ui();
  },
  _go(from, to) {
    if (Props.list.some(p => p._drag)) return;
    this.commit();
    if (!from.length) return;
    to.push(this.last);
    this.last = from.pop();
    this.busy = true;
    editSelect(null);
    Props.load(JSON.parse(this.last));
    this.busy = false;
    this._t = 0;
    Props._saveT = 0.2;
    this.ui();
  },
  undo() {
    this._go(this.past, this.future);
  },
  redo() {
    this._go(this.future, this.past);
  },
  frame(dt) {
    if (this._t > 0 && !Props.list.some(p => p._drag) && (this._t -= dt) <= 0) this.commit();
  },
  ui() {
    document.getElementById('tbUndo').classList.toggle('dim', !this.past.length);
    document.getElementById('tbRedo').classList.toggle('dim', !this.future.length);
  },
};
Props.on(() => {
  if (!Hist.busy) {
    Hist._t = 0.35;
    document.getElementById('tbUndo').classList.remove('dim');
  }
});
document.getElementById('tbUndo').onclick = () => Hist.undo();
document.getElementById('tbRedo').onclick = () => Hist.redo();
addEventListener(
  'keydown',
  e => {
    if (!UI.editMode || !(e.ctrlKey || e.metaKey)) return;
    const k = e.key.toLowerCase();
    if (k === 'z' || k === 'y') {
      e.preventDefault();
      e.stopImmediatePropagation();
      k === 'y' || e.shiftKey ? Hist.redo() : Hist.undo();
    }
  },
  { capture: true },
);
