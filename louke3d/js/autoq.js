// 自動畫質：看實際流暢度，不順就降一級，穩定有餘裕就試著升一級；升了又卡，就退回並隔一段時間才再試
export const LADDER = [['low', .8], ['low', 1], ['mid', .85], ['mid', 1], ['high', .85], ['high', 1], ['ultra', .85], ['ultra', 1]];
export class AutoQ {
  constructor(i, apply) { this.i = Math.max(0, Math.min(LADDER.length - 1, i)); this.apply = apply; this.ceil = LADDER.length - 1; this.wait = 60; this.now = 0; this.until = 0; this.hold(2); this.run = null; this.floor = 0; this.trial = 0; this.big = 0; }
  // 換場景、載入模型時會頓一下，這段時間不列入計算
  hold(s = 1.5) { this.skip = Math.max(this.skip || 0, s); this.n = this.t = 0; this.lo = this.hi = 0; }
  go(i, s = 1) { this.i = i; this.apply(...LADDER[i], i); this.hold(s); }
  frame(dt) {
    this.now += dt; if (this.skip > 0) { this.skip -= dt; return; } if (dt > .3) { if (++this.big < 3) return; } else this.big = 0; this.n++; this.t += dt; if (this.t < 1.5) return;
    const fps = this.n / this.t; this.n = this.t = 0; this.fps = fps; if (this.now > this.until && this.ceil < LADDER.length - 1) { this.ceil++; this.until = this.now + this.wait; }
    if (this.trial > 0) { if (fps < 50) { this.trial = 0; this.ceil = this.i - 1; this.until = this.now + this.wait; this.wait = Math.min(600, this.wait * 2); return this.go(this.i - 1); } this.trial--; }
    // 連降三級都沒有變快：瓶頸不在畫質（例如螢幕或省電模式鎖在 30 格），還原後就不再降
    if (this.run && this.run.k >= 3 && fps < this.run.fps * 1.08) { const r = this.run; this.run = null; this.floor = r.i; this.base = fps; return this.go(r.i); }
    if (this.floor && fps < this.base * .75) this.floor = 0;
    if (fps < 42) { this.hi = 0; if (++this.lo >= (fps < 25 ? 1 : 2) && this.i > this.floor) { this.run ||= { i: this.i, fps, k: 0 }; const d = fps < 25 && this.i - 2 >= this.floor ? 2 : 1; this.run.k += d; this.go(this.i - d); } }
    else { this.lo = 0; this.run = null; if (fps > 56) { if (++this.hi >= 4 && this.i < this.ceil) { this.trial = 3; this.go(this.i + 1); } } else this.hi = 0; }
  }
}
