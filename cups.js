// 《樓客》夜市猜碗（從 小遊戲/6_夜市猜碗.html 搬過來）。遊戲呼叫 Cups.play(opts)，猜完回傳有沒有猜中。
// 由上往下 45 度看賭桌：三只茶碗蓋一枚銅錢，換碗時一只從前面繞、一只從後面繞。
// 押注、賠率、次數在 story.js 的 cups；這裡只管「怎麼玩」。
window.Cups = (() => {
const SLOTS = [.24, .5, .76];        // 三個位置（桌面寬度的比例）
const TILT = .5;                     // 透視：圓形在畫面上的扁平程度（1＝正上方，越小越斜）
const bgImg = new Image(); bgImg.src = "assets/town_market_night.jpg";

// opts：{ swaps: 換幾次, ms: 每次換碗幾毫秒, title, lines: { show, shuffle, ask } }
// 回傳 Promise<boolean>：猜中了沒有
function play(opts) { return new Promise(resolve => {
  const T = opts.lines || {};
  const stage = document.getElementById("stage");
  const root = document.createElement("div"); root.id = "cups";
  root.innerHTML = `<div class="cups-box"><canvas></canvas><div class="hud">${opts.title || ""}</div><div class="msg"></div></div>`;
  stage.appendChild(root);
  const cv = root.querySelector("canvas"), g = cv.getContext("2d"), msg = root.querySelector(".msg");
  const dpr = Math.min(2, devicePixelRatio || 1);
  let W = 0, H = 0;
  const fit = () => { W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); if (cups) place(); };
  const ro = window.ResizeObserver ? new ResizeObserver(fit) : null;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const ease = t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;

  // 碗：slot＝目前位置；x,y,s 是畫面上的位置與遠近縮放；lift＝掀起高度 0～1
  let cups = null;
  cups = [0, 1, 2].map(i => ({ i, slot: i, x: 0, y: 0, s: 1, lift: 0, pick: 0 }));
  let coinCup = Math.floor(Math.random() * 3), coinShow = true, picking = false, hover = -1, ended = false;
  const table = () => ({ cx: W / 2, cy: H * .58, rx: Math.min(W * .46, H * .9), ry: Math.min(W * .46, H * .9) * TILT });
  const slotPos = k => { const t = table(); return { x: t.cx + (SLOTS[k] - .5) * 2 * t.rx * .82, y: t.cy }; };
  const cupR = () => Math.min(W * .1, H * .14, 70);
  function place() { cups.forEach(c => { const p = slotPos(c.slot); c.x = p.x; c.y = p.y; c.s = 1; }); }
  fit(); if (ro) ro.observe(cv); addEventListener("resize", fit);

  // ---- 畫面 ----
  function drawTable(now) {
    g.clearRect(0, 0, W, H);
    if (bgImg.complete && bgImg.naturalWidth) {
      const s = Math.max(W / bgImg.naturalWidth, H / bgImg.naturalHeight);
      g.globalAlpha = .35; g.drawImage(bgImg, (W - bgImg.naturalWidth * s) / 2, (H - bgImg.naturalHeight * s) / 2, bgImg.naturalWidth * s, bgImg.naturalHeight * s); g.globalAlpha = 1;
    }
    g.fillStyle = "rgba(2,6,6,.55)"; g.fillRect(0, 0, W, H);
    const t = table();
    g.fillStyle = "#24160c"; g.beginPath(); g.ellipse(t.cx, t.cy + t.ry * .16, t.rx, t.ry, 0, 0, 7); g.fill();
    const wood = g.createLinearGradient(0, t.cy - t.ry, 0, t.cy + t.ry);
    wood.addColorStop(0, "#4a2f18"); wood.addColorStop(1, "#6a4424");
    g.fillStyle = wood; g.beginPath(); g.ellipse(t.cx, t.cy, t.rx, t.ry, 0, 0, 7); g.fill();
    g.save(); g.beginPath(); g.ellipse(t.cx, t.cy, t.rx, t.ry, 0, 0, 7); g.clip();
    g.strokeStyle = "rgba(30,15,5,.35)"; g.lineWidth = 1;
    for (let i = -8; i <= 8; i++) { g.beginPath(); g.ellipse(t.cx + i * 6, t.cy + i * t.ry / 9, t.rx * 1.3, t.ry * .25, -.05, 0, 7); g.stroke(); }
    const flick = 1 + Math.sin(now / 130) * .03 + Math.sin(now / 47) * .02;
    const lamp = g.createRadialGradient(t.cx - t.rx * .55, t.cy - t.ry * .5, 5, t.cx - t.rx * .2, t.cy, t.rx * 1.2 * flick);
    lamp.addColorStop(0, "rgba(255,190,90,.35)"); lamp.addColorStop(.5, "rgba(255,150,60,.10)"); lamp.addColorStop(1, "rgba(0,0,0,.45)");
    g.fillStyle = lamp; g.fillRect(0, 0, W, H);
    g.restore();
    g.strokeStyle = "rgba(255,200,120,.12)"; g.lineWidth = 2; g.beginPath(); g.ellipse(t.cx, t.cy, t.rx, t.ry, 0, Math.PI, 0); g.stroke();
    // 油燈（桌子左後方）
    const lx = t.cx - t.rx * .78, ly = t.cy - t.ry * .55;
    g.fillStyle = "#3a2a18"; g.beginPath(); g.ellipse(lx, ly, 14, 6, 0, 0, 7); g.fill();
    const fl = g.createRadialGradient(lx, ly - 14, 1, lx, ly - 14, 26 * flick);
    fl.addColorStop(0, "rgba(255,240,200,1)"); fl.addColorStop(.25, "rgba(255,170,70,.8)"); fl.addColorStop(1, "rgba(255,120,40,0)");
    g.fillStyle = fl; g.beginPath(); g.arc(lx, ly - 14, 26 * flick, 0, 7); g.fill();
    // 攤主：桌子後面一團看不清的影子（臉藏在燈影裡）
    const sx = t.cx + t.rx * .1, sy = t.cy - t.ry * 1.25;
    g.fillStyle = "rgba(0,0,0,.55)"; g.beginPath(); g.ellipse(sx, sy + 40, t.rx * .32, 60, 0, Math.PI, 0); g.fill();
    g.beginPath(); g.ellipse(sx, sy - 10, 26, 30, 0, 0, 7); g.fill();
  }
  function drawCoin(x, y, R) {
    const w = R * .42, h = w * TILT;
    g.fillStyle = "#6b4c16"; g.beginPath(); g.ellipse(x, y + 2, w, h, 0, 0, 7); g.fill();
    const cg = g.createLinearGradient(x - w, y - h, x + w, y + h);
    cg.addColorStop(0, "#f0cf70"); cg.addColorStop(1, "#a8782a");
    g.fillStyle = cg; g.beginPath(); g.ellipse(x, y, w, h, 0, 0, 7); g.fill();
    g.fillStyle = "#3a2a10"; g.beginPath(); g.moveTo(x, y - h * .35); g.lineTo(x + w * .3, y); g.lineTo(x, y + h * .35); g.lineTo(x - w * .3, y); g.closePath(); g.fill();
  }
  // 倒扣的茶碗：碗口貼著桌面（大橢圓），往上收成圈足（小橢圓）
  function drawCup(c) {
    const R = cupR() * c.s, x = c.x, base = c.y - c.lift * R * 1.1, rimH = R * TILT, Hc = R * .95;
    g.fillStyle = `rgba(0,0,0,${.45 - c.lift * .25})`; g.beginPath(); g.ellipse(x + R * .12, c.y + rimH * .25, R * (1.05 + c.lift * .3), rimH * (1 + c.lift * .3), 0, 0, 7); g.fill();
    const fw = R * .42, fh = fw * TILT, top = base - Hc;
    const body = g.createLinearGradient(x - R, 0, x + R, 0);
    body.addColorStop(0, "#8fa6a0"); body.addColorStop(.35, "#b9cdc6"); body.addColorStop(.7, "#6d8580"); body.addColorStop(1, "#3c4e4a");
    g.fillStyle = body; g.beginPath();
    g.moveTo(x - R, base);
    g.bezierCurveTo(x - R, base - Hc * .75, x - fw * 1.1, top + fh * .3, x - fw, top);
    g.lineTo(x + fw, top);
    g.bezierCurveTo(x + fw * 1.1, top + fh * .3, x + R, base - Hc * .75, x + R, base);
    g.ellipse(x, base, R, rimH, 0, 0, Math.PI);
    g.closePath(); g.fill();
    g.strokeStyle = "rgba(230,240,235,.55)"; g.lineWidth = 1.5; g.beginPath(); g.ellipse(x, base, R, rimH, 0, .1, Math.PI - .1); g.stroke();
    g.fillStyle = "#5c726d"; g.beginPath(); g.ellipse(x, top, fw, fh, 0, 0, 7); g.fill();
    g.fillStyle = "#3a4a46"; g.beginPath(); g.ellipse(x, top + 1, fw * .7, fh * .7, 0, 0, 7); g.fill();
    g.fillStyle = "rgba(255,255,255,.18)"; g.beginPath(); g.ellipse(x - R * .45, base - Hc * .5, R * .1, Hc * .28, -.25, 0, 7); g.fill();
    if (c.pick || (picking && hover === c.i)) {
      g.strokeStyle = c.pick ? "#e8c76a" : "rgba(143,232,210,.8)"; g.lineWidth = 2.5;
      g.beginPath(); g.ellipse(x, c.y + 2, R * 1.15, rimH * 1.25, 0, 0, 7); g.stroke();
    }
  }
  function frame(now) {
    if (ended) return;
    drawTable(now);
    const cc = cups[coinCup];
    cups.slice().sort((a, b) => a.y - b.y).forEach(c => { if (c === cc && coinShow) drawCoin(c.x, c.y, cupR() * c.s); drawCup(c); });
    requestAnimationFrame(frame);
  }

  // ---- 動畫 ----
  function animate(ms, step) {
    return new Promise(res => {
      const t0 = performance.now();
      const tick = now => { const k = Math.min(1, (now - t0) / ms); step(k); k < 1 ? requestAnimationFrame(tick) : res(); };
      requestAnimationFrame(tick);
    });
  }
  const lift = (list, to, ms = 300) => { const from = list.map(c => c.lift); return animate(ms, k => list.forEach((c, j) => c.lift = from[j] + (to - from[j]) * ease(k))); };
  async function swap(a, b, ms) {
    const pa = slotPos(a.slot), pb = slotPos(b.slot), t = table(), depth = t.ry * .55 * (Math.abs(a.slot - b.slot) === 2 ? 1.2 : 1);
    const front = Math.random() < .5 ? a : b;
    await animate(ms, k => {
      const e = ease(k), arc = Math.sin(Math.PI * e) * depth;
      a.x = pa.x + (pb.x - pa.x) * e; b.x = pb.x + (pa.x - pb.x) * e;
      a.y = pa.y + (front === a ? arc : -arc); b.y = pb.y + (front === b ? arc : -arc);
      a.s = 1 + (a.y - pa.y) / t.ry * .25; b.s = 1 + (b.y - pb.y) / t.ry * .25;
    });
    [a.slot, b.slot] = [b.slot, a.slot]; place();
  }

  // ---- 一局 ----
  async function round() {
    place();
    msg.textContent = T.show || "「看好了，錢在這只碗底下。」";
    await wait(400);
    await lift([cups[coinCup]], 1, 350); await wait(900); await lift([cups[coinCup]], 0, 300);
    await wait(350);
    msg.textContent = T.shuffle || "攤主的手開始動了……";
    for (let k = 0; k < opts.swaps; k++) {
      const a = Math.floor(Math.random() * 3), b = (a + 1 + Math.floor(Math.random() * 2)) % 3;
      await swap(cups.find(c => c.slot === a), cups.find(c => c.slot === b), opts.ms);
    }
    msg.textContent = T.ask || "「錢在哪只碗底下？」（點一只碗）";
    picking = true;
  }
  async function choose(c) {
    picking = false; c.pick = 1;
    const ok = c.i === coinCup;
    await lift(ok ? [c] : [c, cups[coinCup]], 1, 350);
    await wait(1100);
    ended = true;
    removeEventListener("resize", fit); if (ro) ro.disconnect();
    root.classList.add("out");
    setTimeout(() => { root.remove(); resolve(ok); }, 250);
  }

  // ---- 點碗 ----
  const hit = e => {
    const rc = cv.getBoundingClientRect(), x = (e.clientX - rc.left) * (W / rc.width), y = (e.clientY - rc.top) * (H / rc.height);
    const R = cupR();
    return cups.filter(c => Math.abs(x - c.x) < R * 1.1 && y > c.y - R * 1.3 && y < c.y + R * TILT * 1.3).sort((a, b) => b.y - a.y)[0];
  };
  cv.addEventListener("pointermove", e => { const c = hit(e); hover = c ? c.i : -1; });
  cv.addEventListener("pointerdown", e => { if (!picking) return; const c = hit(e); if (c) choose(c); });
  window.__cups = () => ({ picking, coinCup, cups: cups.map(c => ({ x: c.x, y: c.y })), rect: cv.getBoundingClientRect(), W, H });   // 自動測試用

  requestAnimationFrame(frame);
  round();
}); }

return { play };
})();
