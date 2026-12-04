// 《樓客》渡口釣魚（從 小遊戲/8_渡口釣魚.html 搬過來）。遊戲呼叫 Fishing.play(opts)，釣完回傳釣到的東西。
// 數值、價錢在 story.js 的 fishing；這裡只管「怎麼釣」。
window.Fishing = (() => {
const BITE_MS = 1300;                 // 真咬之後幾毫秒內要點（出現「！」）
const GHOST_MS = 2500;                // 那隻手：線自己繃直，給久一點
const REEL_MAX = 30;                  // 保險：收線超過幾秒，鉤子鬆脫
const SNAP_GRACE = .35;               // 拉力頂滿之後還能撐幾秒才斷線

// 能釣到的東西：depth＝會出現在哪些深度（0 近、1 中、2 遠）；str＝力氣（越大越難收、越常掙扎）
const CATCH = {
  crucian: { name: "鯽魚", value: 6,  str: .1,  depth: [0, 1], w: 5, text: "一條巴掌大的鯽魚。" },
  carp:    { name: "鯉魚", value: 12, str: .35, depth: [1, 2], w: 4, text: "一條肥鯉魚，尾巴還在甩。" },
  catfish: { name: "鯰魚", value: 18, str: .55, depth: [1, 2], w: 3, text: "一條大鯰魚，鬍鬚一抖一抖的。" },
  eel:     { name: "鱔魚", value: 15, str: .7,  depth: [0, 1, 2], w: 2, text: "一條滑溜溜的鱔魚，纏住了你的手腕。" },
  coins:   { name: "一串銅錢", value: 20, str: .2, depth: [1, 2], w: 1.2, text: "一串生了綠鏽的銅錢。不知道是誰掉的。" },
  sandal:  { name: "破草鞋", value: 0, str: 0, depth: [0, 1], w: 2, text: "一隻破草鞋。余老篙在旁邊哼了一聲。" },
  paper:   { name: "濕紙錢", value: 0, str: .05, depth: [1, 2], w: 1.2, eerie: true, text: "一疊泡爛的紙錢。上面的紅印還沒褪——是昨夜才燒的。" },
  shoe:    { name: "紅繡鞋", value: 0, str: .15, depth: [2], w: 1, special: true, eerie: true, text: "一隻紅色的繡花小鞋。鞋裡塞滿了濕泥……還有一小撮頭髮。" },
  hand:    { name: "一隻手", value: 0, str: .4, depth: [], w: 0, special: true, eerie: true, text: "你拉上來一隻手。蒼白、浮腫。\n手指還緊緊勾著你的魚鉤。" }
};

// 背景：碼頭上往河面看（素材/background/釣魚_早上、釣魚_晚上）
const BG = { day: new Image(), night: new Image() };
BG.day.src = "assets/fishing_day.jpg"; BG.night.src = "assets/fishing_dusk.jpg";
let night = false;
// 圖上能下鉤的水面（圖的比例座標）：遠處（對岸前）到近處（碼頭前），避開左右兩邊的木樁和竹簍
const WATER_BY = { day: { x0: .2, x1: .8, far: .47, near: .76 }, night: { x0: .2, x1: .8, far: .4, near: .76 } };
let WATER = WATER_BY.day;
const LAND = { x: .55, y: .87 };                            // 收線時浮標被拉向碼頭邊

// 釣獲圖（tools/make_catch.py 從 素材/小遊戲素材 切出來）。沒載到就用程式畫的
Object.entries(CATCH).forEach(([k, c]) => c.id = k);
const SPR = {};
Object.keys(CATCH).forEach(k => { SPR[k] = new Image(); SPR[k].src = `assets/catch_${k}.png`; });
// 怎麼掛在鉤上：ax/ay＝鉤子在圖上的位置（比例）；rot＝旋轉（魚咬鉤、頭朝上）；size＝最長邊佔畫面多少
const HANG = {
  carp:    { ax: .02, ay: .55, rot: Math.PI / 2, size: .30 },
  catfish: { ax: .02, ay: .42, rot: Math.PI / 2, size: .34 },
  eel:     { ax: .03, ay: .86, rot: Math.PI / 2, size: .28 },
  crucian: { ax: .02, ay: .58, rot: Math.PI / 2, size: .22 },
  sandal:  { ax: .5,  ay: .12, rot: 0, size: .26 },
  coins:   { ax: .5,  ay: 0,   rot: 0, size: .24 },
  paper:   { ax: .5,  ay: .15, rot: 0, size: .26 },
  shoe:    { ax: .45, ay: .12, rot: 0, size: .20 },
  hand:    { ax: .165, ay: .026, rot: 0, size: .42 }      // 鉤眼位置（make_catch.py 算出來的）
};
// 釣到手：獨立的驚嚇事件（點一下看下一句）
const HAND_LINES = [
  { t: "你拉上來一隻手。" },
  { t: "蒼白、浮腫，泡得發皺。破爛的袖口還纏在手腕上。" },
  { t: "……手指，動了一下。", fx: "twitch" },
  { who: "余老篙", t: "（余老篙一把搶過竿子，連鉤帶手甩回河裡）\n「說了。不該釣的，別多看。」", fx: "fling" },
  { t: "那隻手沉下去之前——\n朝你的方向，招了招。", fx: "beckon" }
];

// opts：{ casts, dusk, shoeAt, handAt, lines }；shoeAt／handAt＝第幾竿（0 起算）必出，-1＝不出
// 回傳 Promise：{ catches: [id...], hand: 有沒有釣到手, used: 用掉幾竿 }
function play(opts) { return new Promise(resolve => {
  const CASTS = opts.casts, SHOE_AT = opts.shoeAt ?? -1, HAND_AT = opts.handAt ?? -1;
  if (opts.lines) HAND_LINES.splice(0, HAND_LINES.length, ...opts.lines);
  if (opts.values) Object.entries(opts.values).forEach(([k, v]) => { if (CATCH[k]) CATCH[k].value = v; });   // 收購價（畫面上顯示 +N 文）
  night = !!opts.dusk;
  const stage = document.getElementById("stage");
  const root = document.createElement("div"); root.id = "fish";
  // 遊戲畫面是 16:9：畫面放左邊用滿高度，按鈕、拉力條、說明放右邊一欄
  // 畫面全滿，按鈕、資訊都浮在畫面上：左上資訊、右上收竿、中上拉力條（提示在畫布上方）、右下圓形按鈕、下方字幕
  root.innerHTML = `<div class="fish-box"><canvas id="cv"></canvas>
    <div class="fish-info"><span id="qn"></span>・魚餌 <b id="sc"></b></div>
    <a href="#" id="quit">收竿 ✕</a>
    <div class="bars" id="bars"><span>拉力</span><div class="bar" id="ten-bar"><i id="ten"></i></div><span>收線</span><div class="bar"><i id="prog"></i></div></div>
    <div class="msg" id="msg"></div>
    <button class="fish-act" id="act">提竿</button>
  </div>`;
  stage.appendChild(root);
  const Q = s => root.querySelector(s);
  const MG = { $: Q };
  const cv = MG.$("#cv"), g = cv.getContext("2d"), msg = MG.$("#msg");
  const dpr = Math.min(2, devicePixelRatio || 1);
  let W, H;
  const fit = () => { W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); };
  fit(); addEventListener("resize", fit);
  const ro = window.ResizeObserver ? new ResizeObserver(() => fit()) : null;   // 版面排好、手機轉向時，畫布跟著量一次
  if (ro) ro.observe(cv); else setTimeout(fit, 80);
  let msgT = 0;
  const say = (h) => { msg.innerHTML = h; msg.classList.toggle("on", !!h); clearTimeout(msgT); if (h) msgT = setTimeout(() => msg.classList.remove("on"), 3200); };
  WATER = WATER_BY[night ? "night" : "day"];
  // 背景圖畫在哪（cover）：圖上的比例座標 → 畫布座標
  const img = () => BG[night ? "night" : "day"];
  const view = () => { const im = img(), iw = im.naturalWidth || 1280, ih = im.naturalHeight || 720, s = Math.max(W / iw, H / ih);
                       return { ox: (W - iw * s) / 2, oy: (H - ih * s) / 2, w: iw * s, h: ih * s }; };
  const at = (fx, fy) => { const v = view(); return { x: v.ox + fx * v.w, y: v.oy + fy * v.h }; };

  // ---- 狀態 ----
  let cast = 0, ended = false, gotHand = false;
  const log = [];                      // 釣到的東西（id）
  let st = "cast", stT = 0;           // 目前階段與已經過的秒數
  let hold = false, tension = 0, prog = 0, struggle = 0, nextStruggle = 0, reelT = 0;
  let flt = { fx: 0, fy: 0, dip: 0, sink: 0 }, depth = 0, target = null, ghost = false, taut = 0;
  let events = [], biteAt = 0, ripples = [], shake = 0, tipKick = 0, snapT = 0, shown = null;

  let early = 0, overT = 0, dark = 0, sc = null, AC = null, hv = null;
  const biteLive = () => biteAt && performance.now() - biteAt < (ghost ? GHOST_MS : BITE_MS);
  const set = s => { st = s; stT = 0; if (s !== "reel") hold = false; };   // 換階段就放開（按鈕停用時收不到放開的事件）
  const fp = () => at(flt.fx, flt.fy);                    // 浮標落點的畫布座標

  // ---- 輸入：按住＝收線；等魚時按下＝提竿 ----
  const down = () => {
    if (ended) return;
    if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (_) {} }   // 聲音要在玩家按下時才能開
    hold = true;
    if (st === "ready") { set("cast"); swish(); return; }
    if (st === "wait") hookAttempt();
    else if (st === "scare") advance();
  };
  const up = () => { hold = false; };
  // 點畫面、按下方的大按鈕都可以（按鈕的字跟著階段變）
  const act = MG.$("#act");
  [cv, act].forEach(el => {
    el.addEventListener("pointerdown", e => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch (_) {} down(); });
    el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
    el.addEventListener("contextmenu", e => e.preventDefault());       // 手機長按不要跳選單
    el.addEventListener("touchstart", e => e.preventDefault(), { passive: false });   // iOS：長按不選字
  });
  let actTx = "";
  const actLabel = () => {
    const t = st === "reel" ? (struggle > 0 ? "放手" : "收線") : st === "heavy" ? "拉" : st === "scare" ? "繼續" : st === "ready" ? "拋竿" : biteLive() ? "提竿！" : "提竿";
    if (t !== actTx) { actTx = t; act.textContent = t; }
    act.classList.toggle("warn", st === "reel" && struggle > 0);
    act.classList.toggle("go", st === "wait" && !!biteLive());
    const on = ["ready", "wait", "cast", "reel", "heavy", "scare"].includes(st);
    act.disabled = !on; act.classList.toggle("hide", !on);
    act.classList.toggle("held", hold && (st === "reel" || st === "heavy"));
  };
  const kd = e => { if (e.code === "Space") { e.preventDefault(); if (!e.repeat) down(); } };
  const ku = e => { if (e.code === "Space") up(); };
  addEventListener("keydown", kd); addEventListener("keyup", ku);

  // ---- 每一竿 ----
  function newCast() {
    cast++;
    MG.$("#qn").textContent = `第 ${cast} / ${CASTS} 竿`;
    MG.$("#sc").textContent = CASTS - cast;
    const shoe = cast - 1 === SHOE_AT;
    depth = Math.floor(Math.random() * 3);
    ghost = cast - 1 === HAND_AT && (SHOE_AT < 0 || log.includes("shoe"));   // 釣到手、紅繡鞋：遊戲決定在第幾竿，都在遠處；這一輪的鞋子沒拉上來，手就不出
    if (ghost || shoe) depth = 2;
    // 浮標落點（圖的比例座標）：近 0／中 1／遠 2
    const fy = WATER.near + (WATER.far - WATER.near) * (depth / 2) + (Math.random() - .5) * .03;
    flt = { fx: WATER.x0 + Math.random() * (WATER.x1 - WATER.x0), fy, dip: 0, sink: 0 };
    target = ghost ? CATCH.hand : shoe ? CATCH.shoe : pickCatch(depth);
    tension = 0; prog = 0; struggle = 0; reelT = 0; taut = 0; tipKick = 0;
    MG.$("#bars").classList.remove("on");
    say(cast === 1 ? "按「拋竿」把線甩出去。浮標整個沉下去、跳出「！」時，再按「提竿」。" : "");
    overT = 0; early = 0;
    set("ready");
  }
  function pickCatch(d) {
    const pool = Object.values(CATCH).filter(c => c.depth.includes(d) && !c.special);
    let r = Math.random() * pool.reduce((a, c) => a + c.w, 0);
    return pool.find(c => (r -= c.w) < 0) || pool[0];
  }
  function planWait() {
    // 試咬 0～3 次，最後一次真咬
    events = []; let t = .8 + Math.random() * 1.2;
    const n = Math.floor(Math.random() * 4);
    for (let i = 0; i < n; i++) { events.push({ t, kind: "nibble" }); t += .7 + Math.random() * 1.1; }
    events.push({ t, kind: ghost ? "ghost" : "bite" });
    biteAt = 0;
  }
  function hookAttempt() {
    if (biteLive() && ghost) {
      set("heavy"); prog = 0; tipKick = 1; hold = true; say("");
      hv = { creak: 0, tug: 2.5 + Math.random() * 1.5, tugT: 0, fingers: 0 };
      dread(true); droneStart(); droneSet(.06, 0); noise(.9, .3, "bandpass", 300, 900, 0, .1, 10);
    } else if (biteLive()) {
      set("reel"); nextStruggle = 1.5 + Math.random(); tension = .2; tipKick = 1; hold = true;
      MG.$("#bars").classList.add("on");
      say("上鉤了！按住收線，魚掙扎時放手。");
    } else {
      hold = false; early = .6;           // 還沒咬：不算失敗，只是浮標旁邊提醒一下
    }
  }
  function fail(text) {
    ripples.push({ ...fp(), r: 2, a: 1 });
    say(text); MG.$("#bars").classList.remove("on");
    set("gap");
  }
  function landed() {
    const c = target;
    log.push(c.id);
    shown = c;
    say(`<span class="${c.eerie ? "eerie" : ""}">${c.text.replace(/\n/g, "<br>")}</span>${c.value ? `（+${c.value} 文）` : ""}`);
    MG.$("#bars").classList.remove("on");
    set("show");
  }
  // ---- 聲音（全部即時合成；音量跟著設定裡的「音效」）----
  let OUT = null, drone = null;
  const sfxVol = () => { try { return window.SFX && SFX.getVolume ? SFX.getVolume().sfx : .9; } catch (_) { return .9; } };
  function out() { if (!OUT) { OUT = AC.createGain(); OUT.gain.value = sfxVol(); OUT.connect(AC.destination); } return OUT; }
  const dread = on => { try { window.SFX && SFX.setDread && SFX.setDread(on); } catch (_) {} };   // 背景音樂淡出、疊上遊戲本來的緊張層
  function noiseBuf(len, sparse = 0) {
    const b = AC.createBuffer(1, AC.sampleRate * len, AC.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = sparse && Math.random() > sparse ? 0 : Math.random() * 2 - 1;
    return b;
  }
  function tone(type, f0, f1, len, vol, at = 0, filt = null) {
    if (!AC) return;
    const t = AC.currentTime + at, o = AC.createOscillator(), g = AC.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + len);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + len);
    let node = o; if (filt) { const f = AC.createBiquadFilter(); f.type = filt[0]; f.frequency.value = filt[1]; f.Q.value = filt[2] || 1; node = o.connect(f); }
    node.connect(g).connect(out()); o.start(t); o.stop(t + len + .05);
  }
  function noise(len, vol, type, f0, f1, at = 0, sparse = 0, q = 1) {
    if (!AC) return;
    const t = AC.currentTime + at, n = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
    n.buffer = noiseBuf(len, sparse); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + len);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .015); g.gain.exponentialRampToValueAtTime(.001, t + len);
    n.connect(f).connect(g).connect(out()); n.start(t);
  }
  // 線很沉：低沉的嗡鳴（越拉越高、越響），兩個音互相拍打、濾波器慢慢呼吸
  function droneStart() {
    if (!AC || drone) return;
    const t = AC.currentTime, g = AC.createGain(), f = AC.createBiquadFilter(), o1 = AC.createOscillator(), o2 = AC.createOscillator(), lfo = AC.createOscillator(), lg = AC.createGain();
    g.gain.value = 0; f.type = "lowpass"; f.frequency.value = 240; f.Q.value = 4;
    o1.type = o2.type = "sawtooth"; o1.frequency.value = 41; o2.frequency.value = 43.6;
    lfo.frequency.value = .25; lg.gain.value = 90; lfo.connect(lg).connect(f.frequency);
    o1.connect(f); o2.connect(f); f.connect(g).connect(out());
    [o1, o2, lfo].forEach(o => o.start(t));
    drone = { g, o1, o2, lfo };
  }
  function droneSet(level, k) {
    if (!drone) return;
    const t = AC.currentTime;
    drone.g.gain.setTargetAtTime(level, t, .25);
    drone.o1.frequency.setTargetAtTime(41 + k * 18, t, .5); drone.o2.frequency.setTargetAtTime(43.6 + k * 20, t, .5);
  }
  function droneStop(fade = 1.5) {
    if (!drone) return;
    const t = AC.currentTime, d = drone; drone = null;
    d.g.gain.setTargetAtTime(0, t, fade / 3); [d.o1, d.o2, d.lfo].forEach(o => o.stop(t + fade + .3));
  }
  const creak = k => noise(.2 + k * .1, .3 + k * .15, "bandpass", 520 + k * 600, 360 + k * 420, 0, .12, 9);    // 釣線、竹竿吱吱響
  const bloop = () => tone("sine", 240 + Math.random() * 120, 70, .22, .18);                                    // 水底冒泡
  const whisper = v => { noise(1.3, v, "bandpass", 1700, 2600, 0, 0, 3); noise(1.1, v * .8, "bandpass", 2400, 1500, .25, 0, 3); };
  const tugSound = () => { tone("sine", 70, 34, .5, .7); noise(.25, .4, "bandpass", 700, 300, 0, .15, 7); };   // 被往下猛拽
  function screech() {        // 破水而出：三個刺耳的音一起往下滑
    [1046, 1109, 1480].forEach((f, i) => tone("sawtooth", f, f * .62, .9, .07, i * .02, ["bandpass", 1500, 1.2]));
    noise(.9, .25, "highpass", 3000, 900);
  }
  const crack = () => { noise(.05, .6, "highpass", 2600); tone("sine", 90, 45, .25, .6, .01); noise(.18, .25, "lowpass", 900, 300, .02); };   // 手指抽動：濕濕的一聲
  const fling = () => { noise(.5, .3, "bandpass", 500, 2200, 0, 0, 1.5); noise(.7, .35, "lowpass", 900, 200, .55); tone("sine", 110, 40, .5, .35, .55); };
  function musicBox() {       // 招手：走了音的鈴，一聲比一聲遠
    [0, 1.1, 2.3].forEach((d, i) => { const v = .09 * (1 - i * .28); tone("sine", 1318.5, 0, 3, v, d); tone("sine", 1343, 0, 2.6, v * .7, d + .01); tone("sine", 659.3, 0, 2.2, v * .4, d); });
    whisper(.05);
  }
  function swish() {
    if (!AC) return;
    try {
      AC.resume(); const t0 = AC.currentTime, len = .35;
      const b = AC.createBuffer(1, AC.sampleRate * len, AC.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / d.length);
      const n = AC.createBufferSource(), f = AC.createBiquadFilter(), gn = AC.createGain();
      n.buffer = b; f.type = "bandpass"; f.frequency.setValueAtTime(900, t0); f.frequency.exponentialRampToValueAtTime(3500, t0 + len); gn.gain.value = .25;
      n.connect(f).connect(gn).connect(out()); n.start(t0);
    } catch (_) {}
  }
  // ---- 釣到手 ----
  function thump() {
    if (!AC) return;
    try {
      AC.resume(); const t0 = AC.currentTime;
      screech();
      try { window.SFX && SFX.sting && SFX.sting(); } catch (_) {}
      const o = AC.createOscillator(), og = AC.createGain();
      o.type = "sine"; o.frequency.setValueAtTime(95, t0); o.frequency.exponentialRampToValueAtTime(28, t0 + .7);
      og.gain.setValueAtTime(1, t0); og.gain.exponentialRampToValueAtTime(.001, t0 + .9);
      o.connect(og).connect(out()); o.start(t0); o.stop(t0 + .9);
      const b = AC.createBuffer(1, AC.sampleRate * .5, AC.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
      const n = AC.createBufferSource(), ng = AC.createGain(); n.buffer = b; ng.gain.value = .45;
      n.connect(ng).connect(out()); n.start(t0);
    } catch (_) {}
  }
  function startScare() {
    set("scare"); hold = false; MG.$("#bars").classList.remove("on");
    const p = fp();
    sc = { t: 0, line: -1, lineT: 0, from: p, rot: 0, vr: 0, flung: 0, flinging: false, beckon: 0, flash: .55 };
    shake = .8; tipKick = 1; thump(); droneSet(.09, 1.25);
    try { navigator.vibrate && navigator.vibrate([120, 60, 220]); } catch (_) {}
  }
  function advance() {
    if (!sc || sc.t < 1 || sc.lineT < .45) return;          // 太快連點不跳句
    sc.line++; sc.lineT = 0;
    const L = HAND_LINES[sc.line];
    if (!L) { gotHand = true; sc = null; say(opts.handAfter || ""); set("gap"); droneStop(3); dread(false); return; }
    if (L.fx === "twitch") { sc.vr += 10; shake = .3; crack(); try { navigator.vibrate && navigator.vibrate(80); } catch (_) {} }
    if (L.fx === "fling") { sc.flinging = true; tipKick = 1; fling(); droneSet(.05, .6); }
    if (L.fx === "beckon") { sc.beckon = .001; musicBox(); }
  }
  function finish() {
    if (ended) return; ended = true;
    if (drone) { droneStop(.8); dread(false); }
    removeEventListener("keydown", kd); removeEventListener("keyup", ku); removeEventListener("resize", fit);
    if (ro) ro.disconnect();
    root.classList.add("out");
    setTimeout(() => { root.remove(); resolve({ catches: log, hand: gotHand, used: cast }); }, 250);
  }
  // 收竿：只有等魚、空檔時可以走（收線、驚嚇事件中不行）；這一竿還沒咬鉤就不算用掉魚餌
  Q("#quit").addEventListener("click", e => {
    e.preventDefault();
    if (!["ready", "wait", "cast", "gap", "show"].includes(st)) return;
    if (st === "ready" || st === "wait" || st === "cast") cast--;
    finish();
  });
  // ---- 更新 ----
  function update(dt) {
    stT += dt;
    actLabel();
    if (st === "cast" && stT > .7) { planWait(); set("wait"); }
    else if (st === "wait") {
      // 浮標：平常輕晃；試咬點一下；真咬整個沉下去
      while (events.length && stT >= events[0].t) {
        const e = events.shift();
        if (e.kind === "nibble") { flt.dip = 1; ripples.push({ ...fp(), r: 2, a: .6 }); }
        else if (e.kind === "bite") { flt.sink = 1; biteAt = performance.now(); tipKick = .8; shake = .15; try { navigator.vibrate && navigator.vibrate(60); } catch (_) {} for (let i = 0; i < 3; i++) ripples.push({ ...fp(), r: 2 + i * 6, a: 1 }); }
        else if (e.kind === "ghost") { biteAt = performance.now(); }
      }
      if (ghost && biteAt) taut = Math.min(1, (performance.now() - biteAt) / 1500);     // 浮標不動，線自己慢慢繃直
      if (biteAt && !biteLive()) {
        fail(ghost ? "線又鬆了下來。水面底下，好像有什麼東西慢慢沉回去了。" : "慢了一步，魚把餌吃走了。");
      }
    }
    else if (st === "reel") {
      reelT += dt;
      // 掙扎：力氣越大越常掙扎、掙扎越久
      if (struggle > 0) { struggle -= dt; if (struggle <= 0) nextStruggle = 1.8 - target.str + Math.random() * 1.2; }
      else if (target.str > .05 && (nextStruggle -= dt) <= 0) { struggle = .6 + target.str * .6 + Math.random() * .3; shake = .3; }
      const s = struggle > 0;
      if (hold && s) tension += (.55 + target.str * .3) * dt;                 // 掙扎時還按著：拉力一直漲
      else if (hold) tension += (Math.min(.5, tension + .3) - tension) * Math.min(1, 4 * dt);   // 平常按著：穩在一半左右
      else tension = Math.max(0, tension - 1.2 * dt);                         // 放手：很快降下來
      tension = Math.min(1, tension);
      overT = tension >= 1 ? overT + dt : 0;
      if (hold && !s) prog += (.3 - target.str * .1) * dt;                    // 只有平常按著才會收線
      else if (!hold) prog = Math.max(0, prog - .03 * dt);
      if (overT > SNAP_GRACE) { snapT = 1; fail("啪——線斷了。"); }
      else if (prog >= 1) landed();
      else if (reelT > REEL_MAX) fail("拉扯了太久，鉤子鬆脫了。");
      MG.$("#ten").style.width = tension * 100 + "%";
      MG.$("#ten-bar").classList.toggle("hot", tension > .8);
      MG.$("#prog").style.width = Math.min(100, prog * 100) + "%";
    }
    else if (st === "heavy") {             // 線很沉：只能慢慢拉，越拉越暗；水底下的東西會往下拽
      if (hold) prog += .17 * dt; else prog = Math.max(0, prog - .02 * dt);
      dark = Math.min(.6, prog * .6);
      droneSet(.06 + prog * .16, prog);
      if (hold && (hv.creak -= dt) <= 0) { creak(prog); hv.creak = .6 - prog * .35 + Math.random() * .15; }
      if (Math.random() < dt * (.6 + prog)) { bloop(); ripples.push({ ...fp(), r: 1, a: .5 }); }
      if (prog > .65 && Math.random() < dt * .5) whisper(.03 + (prog - .65) * .15);
      if ((hv.tug -= dt) <= 0 && prog > .08) {             // 猛拽一下：退一點、竿子一沉、畫面晃
        hv.tug = 2.2 + Math.random() * 1.8; hv.tugT = .9;
        prog = Math.max(0, prog - .07); tipKick = 1.2; shake = .35; tugSound();
        try { navigator.vibrate && navigator.vibrate(90); } catch (_) {}
      }
      hv.tugT = Math.max(0, hv.tugT - dt);
      if (prog > .6 && hv.fingers <= 0 && Math.random() < dt * .4) hv.fingers = 1;    // 指尖探出水面
      hv.fingers = Math.max(0, hv.fingers - dt * .8);
      if (prog >= 1) startScare();
      else if (stT > 20) { droneStop(); dread(false); fail("線忽然鬆了。水面底下，有什麼東西慢慢沉了回去。"); }
    }
    else if (st === "scare") {
      sc.t += dt; sc.lineT += dt; dark = .6;
      if (sc.t >= 1 && sc.line < 0) { sc.line = 0; sc.lineT = 0; }
      sc.vr += (-sc.rot * 28 - sc.vr * 3.5) * dt; sc.rot += sc.vr * dt;    // 抽動之後彈回來
      sc.flash = Math.max(0, sc.flash - dt * 3);
      if (sc.flinging) sc.flung = Math.min(1, sc.flung + dt * 1.6);
      if (sc.beckon) sc.beckon += dt;
    }
    else if (st === "show" && stT > (shown && shown.eerie ? 2.6 : 1.8)) { shown = null; cast >= CASTS ? finish() : newCast(); }
    else if (st === "gap" && stT > 1.8) { cast >= CASTS ? finish() : newCast(); }

    flt.dip = Math.max(0, flt.dip - dt * 4);
    if (st !== "wait") flt.sink = Math.max(0, flt.sink - dt * 2);
    tipKick = Math.max(0, tipKick - dt * 3);
    early = Math.max(0, early - dt);
    if (st !== "heavy" && st !== "scare") dark = Math.max(0, dark - dt * .5);
    shake = Math.max(0, shake - dt);
    snapT = Math.max(0, snapT - dt * 1.5);
    ripples = ripples.filter(r => { r.r += 30 * dt; r.a -= dt * .9; return r.a > 0; });
  }

  // ---- 畫面 ----
  function drawWater(now) {
    const im = img(), v = view();
    if (im.complete && im.naturalWidth) {
      g.drawImage(im, v.ox, v.oy, v.w, v.h);
      g.fillStyle = night ? "rgba(0,8,8,.18)" : "rgba(0,8,8,.08)"; g.fillRect(0, 0, W, H);
    } else {
      g.fillStyle = "#0b1c1b"; g.fillRect(0, 0, W, H);
    }
    if (!night || dark > .15) { ripples.forEach(r => { g.strokeStyle = `rgba(230,245,240,${r.a * .6})`; g.beginPath(); g.ellipse(r.x, r.y, r.r, r.r * .35, 0, 0, 7); g.stroke(); }); return; }
    // 雨
    g.strokeStyle = "rgba(143,232,210,.10)";
    for (let i = 0; i < 40; i++) { const x = (i * 97 + now * .12) % W, y = (i * 61 + now * .5) % H; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 2, y + 10); g.stroke(); }
    ripples.forEach(r => { g.strokeStyle = `rgba(143,232,210,${r.a * .5})`; g.beginPath(); g.ellipse(r.x, r.y, r.r, r.r * .35, 0, 0, 7); g.stroke(); });
  }
  // 竿子：從右下角的竿尾到竿尖，越往竿尖越細；bend 越大竿尖越往下彎
  function rodPoints(bend, jitter, castK) {
    const B = { x: W * .8, y: H + 8 };                          // 竿尾在右下圓形按鈕的左邊（像拇指按著按鈕、手握著竿）
    const rest = { x: W * .55, y: H * .22 }, back = { x: W * .92, y: H * .02 };
    const T = { x: back.x + (rest.x - back.x) * castK, y: back.y + (rest.y - back.y) * castK };
    const dx = T.x - B.x, dy = T.y - B.y, L = Math.hypot(dx, dy);
    const nx = dy / L, ny = -dx / L;            // 往左下彎的法向量
    const pts = [];
    for (let i = 0; i <= 16; i++) {
      const s = i / 16, off = bend * L * .45 * s * s + jitter * s * s;
      pts.push({ x: B.x + dx * s + nx * off, y: B.y + dy * s + ny * off });
    }
    return pts;
  }
  // 竹竿：深色外框＋淺色竹身＋一道亮邊，暗的河面上也看得清楚；握把纏著布條；粗細跟著畫面大小
  function drawRod(pts) {
    const n = pts.length - 1, base = Math.max(8, Math.min(W, H * 1.6) * .013);
    const width = i => base * (1 - i / n * .78);
    const seg = (i, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(pts[i - 1].x, pts[i - 1].y); g.lineTo(pts[i].x, pts[i].y); g.stroke(); };
    g.save(); g.lineCap = "round";
    g.shadowColor = "rgba(0,0,0,.55)"; g.shadowBlur = base * 1.2; g.shadowOffsetY = base * .3;     // 竿子底下的影子，跟背景分開
    for (let i = 1; i <= n; i++) seg(i, width(i) + 3, "#1a0f06");
    g.shadowColor = "transparent";
    for (let i = 1; i <= n; i++) {
      const k = i / n;
      seg(i, width(i), i <= 4 ? "#5a2a1c" : `rgb(${176 + k * 40},${140 + k * 36},${80 + k * 30})`);   // 握把（布條）→ 竹身越往竿尖越淺
    }
    for (let i = 5; i <= n; i++) {                       // 亮邊
      const a = pts[i - 1], b = pts[i], dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1, ox = -dy / L * width(i) * .25, oy = dx / L * width(i) * .25;
      g.strokeStyle = "rgba(255,236,190,.55)"; g.lineWidth = Math.max(1, width(i) * .22);
      g.beginPath(); g.moveTo(a.x + ox, a.y + oy); g.lineTo(b.x + ox, b.y + oy); g.stroke();
    }
    for (let i = 1; i <= 4; i++) {                       // 握把上纏的布條紋路
      const p = pts[i]; g.strokeStyle = "rgba(20,8,4,.6)"; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(p.x - width(i) * .5, p.y - width(i) * .2); g.lineTo(p.x + width(i) * .5, p.y + width(i) * .2); g.stroke();
    }
    for (let i = 6; i < n; i += 3) {                     // 竹節
      const p = pts[i]; g.fillStyle = "#3a2410"; g.beginPath(); g.arc(p.x, p.y, width(i) * .62, 0, 7); g.fill();
      g.fillStyle = "rgba(255,230,180,.35)"; g.beginPath(); g.arc(p.x - width(i) * .15, p.y - width(i) * .15, width(i) * .22, 0, 7); g.fill();
    }
    g.restore();
  }
  function drawLine(tip, to, sag, hot) {
    g.strokeStyle = hot ? `rgba(200,53,44,.9)` : "rgba(210,230,225,.55)"; g.lineWidth = 1;
    g.beginPath(); g.moveTo(tip.x, tip.y);
    g.quadraticCurveTo((tip.x + to.x) / 2, Math.max(tip.y, to.y) + sag, to.x, to.y); g.stroke();
  }
  function drawFloat(x, y, sink) {
    const v = view(), s = (.55 + (y - v.oy - WATER.far * v.h) / ((WATER.near - WATER.far) * v.h) * .45) * Math.max(.8, v.w / 900);   // 遠小近大，跟著畫面縮放（手機上不要小到看不見）
    g.save(); g.translate(x, y + sink * 7 * s);
    g.beginPath(); g.rect(-8 * s, -20 * s, 16 * s, 20 * s + 2); g.clip();
    g.fillStyle = "#c8352c"; g.beginPath(); g.ellipse(0, -6 * s, 3.5 * s, 7 * s, 0, 0, 7); g.fill();
    g.fillStyle = "#e9e2cf"; g.fillRect(-1 * s, -16 * s, 2 * s, 6 * s);
    g.restore();
  }
  // 釣到的東西（之後換成素材表的圖）
  function drawCatch(c, x, y, k) {
    g.save(); g.translate(x, y); g.scale(k, k);
    const fish = (len, col, belly) => {
      g.fillStyle = col; g.beginPath(); g.ellipse(0, 0, len, len * .32, 0, 0, 7); g.fill();
      g.beginPath(); g.moveTo(len * .9, 0); g.lineTo(len * 1.35, -len * .3); g.lineTo(len * 1.35, len * .3); g.closePath(); g.fill();
      g.fillStyle = belly; g.beginPath(); g.ellipse(0, len * .12, len * .8, len * .12, 0, 0, 7); g.fill();
      g.fillStyle = "#111"; g.beginPath(); g.arc(-len * .7, -len * .06, 2.2, 0, 7); g.fill();
    };
    switch (c) {
      case CATCH.crucian: fish(26, "#7d8a72", "#b9b79a"); break;
      case CATCH.carp: fish(40, "#a07a3a", "#d8c07a"); break;
      case CATCH.catfish: fish(50, "#3d4238", "#6f7466"); g.strokeStyle = "#3d4238"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-48, 4); g.quadraticCurveTo(-62, 10, -70, 2); g.moveTo(-48, 6); g.quadraticCurveTo(-60, 18, -66, 16); g.stroke(); break;
      case CATCH.eel: g.strokeStyle = "#3a3020"; g.lineWidth = 9; g.lineCap = "round"; g.beginPath(); g.moveTo(-50, 0); g.bezierCurveTo(-20, -25, 10, 25, 50, 0); g.stroke(); break;
      case CATCH.coins: for (let i = 0; i < 7; i++) { g.fillStyle = "#6f8a5a"; g.beginPath(); g.arc(-36 + i * 12, Math.sin(i) * 3, 8, 0, 7); g.fill(); g.fillStyle = "#1a2010"; g.fillRect(-38 + i * 12, Math.sin(i) * 3 - 2, 4, 4); } break;
      case CATCH.sandal: g.fillStyle = "#8a7448"; g.beginPath(); g.ellipse(0, 0, 40, 16, 0, 0, 7); g.fill(); g.strokeStyle = "#5a4a28"; g.lineWidth = 2; for (let i = -30; i < 34; i += 8) { g.beginPath(); g.moveTo(i, -12); g.lineTo(i + 4, 12); g.stroke(); } break;
      case CATCH.paper: for (let i = 0; i < 3; i++) { g.save(); g.rotate((i - 1) * .2); g.fillStyle = "#cfc6a0"; g.fillRect(-22, -28, 44, 56); g.strokeStyle = "#8a2a20"; g.strokeRect(-15, -20, 30, 40); g.restore(); } break;
      case CATCH.shoe: g.fillStyle = "#8a1a16"; g.beginPath(); g.moveTo(-34, 8); g.quadraticCurveTo(-36, -14, -10, -12); g.lineTo(30, -4); g.quadraticCurveTo(38, 8, 26, 12); g.closePath(); g.fill(); g.strokeStyle = "#d8b04a"; g.beginPath(); g.moveTo(-20, -4); g.quadraticCurveTo(0, -12, 18, -2); g.stroke(); break;
      case CATCH.hand:
        g.fillStyle = "#b8c4bd";
        g.beginPath(); g.ellipse(0, 10, 22, 26, 0, 0, 7); g.fill();
        [[-16, -30, -.3], [-6, -38, -.1], [5, -38, .05], [15, -32, .25]].forEach(([x, y, r]) => { g.save(); g.translate(x, -6); g.rotate(r); g.beginPath(); g.ellipse(0, y / 2, 5, -y / 2, 0, 0, 7); g.fill(); g.restore(); });
        g.save(); g.translate(-22, 8); g.rotate(-.9); g.beginPath(); g.ellipse(0, -12, 6, 14, 0, 0, 7); g.fill(); g.restore();
        g.fillStyle = "#1e2826"; g.fillRect(-12, 38, 24, 16);
        break;
    }
    g.restore();
  }

  // 釣獲圖：鉤子在 (x, y)，照 HANG 的設定旋轉、縮放；沒載到就用程式畫的
  function drawSprite(c, x, y, rot = 0, mul = 1, alpha = 1) {
    const im = SPR[c.id], h = HANG[c.id];
    g.save(); g.globalAlpha = alpha; g.translate(x, y); g.rotate(h.rot + rot);
    if (im && im.complete && im.naturalWidth) {
      const L = h.size * Math.min(W, H * 1.33) * mul, k = L / Math.max(im.naturalWidth, im.naturalHeight);
      const w = im.naturalWidth * k, hh = im.naturalHeight * k;
      g.drawImage(im, -h.ax * w, -h.ay * hh, w, hh);
    } else { g.rotate(-h.rot); drawCatch(c, 0, H * .12, Math.min(1.6, W / 320) * mul); }
    g.restore();
  }
  // 對話框（畫在畫面下方）
  function dialog(who, text, now) {
    const font = getComputedStyle(document.body).fontFamily, pad = 14, bw = W - 24, fs = Math.max(15, Math.min(19, W / 30));
    g.save(); g.font = `${fs}px ${font}`;
    const lines = [];
    text.split("\n").forEach(par => { let cur = ""; for (const ch of par) { if (g.measureText(cur + ch).width > bw - pad * 2) { lines.push(cur); cur = ch; } else cur += ch; } lines.push(cur); });
    const bh = pad * 2 + lines.length * fs * 1.5 + (who ? fs * 1.4 : 0), by = H - bh - 12;
    g.fillStyle = "rgba(3,12,11,.86)"; g.strokeStyle = "rgba(143,232,210,.35)"; g.lineWidth = 1;
    g.beginPath(); g.roundRect(12, by, bw, bh, 6); g.fill(); g.stroke();
    let y = by + pad + fs;
    if (who) { g.fillStyle = "#e8c76a"; g.fillText(who, 12 + pad, y); y += fs * 1.4; }
    g.fillStyle = "#d8e6e1"; lines.forEach(l => { g.fillText(l, 12 + pad, y); y += fs * 1.5; });
    if (Math.sin(now / 250) > 0) { g.fillStyle = "#8fe8d2"; g.fillText("▼", 12 + bw - pad - fs, by + bh - pad * .6); }
    g.restore();
  }
  function drawScare(tip, now) {
    const t = sc.t, hp = { x: Math.min(W * .62, tip.x - 10), y: H * .2 };
    const e = k => k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
    let x, y, sz;
    if (t < .22) { const k = t / .22; x = sc.from.x + (W * .5 - sc.from.x) * k; y = sc.from.y + (H * .35 - sc.from.y) * k; sz = .3 + 1.5 * k; }   // 衝出水面撲向鏡頭
    else { const k = e(Math.min(1, (t - .22) / .7)); x = W * .5 + (hp.x - W * .5) * k; y = H * .35 + (hp.y - H * .35) * k; sz = 1.8 - .8 * k; }   // 退回竿尖吊著
    const sway = Math.sin(now / 700) * .06;
    let rot = sc.rot + sway, alpha = 1;
    if (sc.flung) { const f = e(sc.flung); x -= f * W * .55; y += f * H * .55 - Math.sin(f * Math.PI) * H * .25; rot -= f * 2.5; alpha = 1 - f; }
    if (!sc.flung) { g.strokeStyle = "rgba(210,230,225,.6)"; g.lineWidth = 1; g.beginPath(); g.moveTo(tip.x, tip.y); g.lineTo(x, y); g.stroke(); }
    if (alpha > 0) drawSprite(CATCH.hand, x, y, rot, sz, alpha);
    // 水面上招手（手倒過來、指尖朝上，慢慢沉下去）
    if (sc.beckon) {
      const b = sc.beckon, wp = at(.4, WATER.far + .08), a = Math.min(1, b * 1.5) * Math.max(0, 1 - Math.max(0, b - 2.6) / 1.2);
      if (b < .1) for (let i = 0; i < 3; i++) ripples.push({ ...wp, r: 3 + i * 8, a: .8 });
      g.save(); g.beginPath(); g.rect(0, 0, W, wp.y + 6); g.clip();        // 水面以下切掉
      drawSprite(CATCH.hand, wp.x, wp.y + 8 + b * 6, Math.PI + Math.sin(b * 5) * .35, .4, a * .85);
      g.restore();
    }
    if (sc.flash > 0) { g.fillStyle = `rgba(235,245,240,${sc.flash})`; g.fillRect(0, 0, W, H); }
    const L = HAND_LINES[sc.line];
    if (L) dialog(L.who, L.t, now);
  }
  function bubble(x, y, t, col, k) {
    g.save(); g.translate(x, y); g.scale(k, k);
    g.font = "bold 22px " + getComputedStyle(document.body).fontFamily; g.textAlign = "center"; g.textBaseline = "middle";
    const w = Math.max(30, g.measureText(t).width + 16);
    g.fillStyle = "rgba(3,17,16,.8)"; g.strokeStyle = col; g.lineWidth = 2;
    g.beginPath(); g.roundRect(-w / 2, -16, w, 32, 8); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(-6, 16); g.lineTo(0, 24); g.lineTo(6, 16); g.fill();
    g.fillStyle = col; g.fillText(t, 0, 1); g.restore();
  }
  function banner(t, col) {
    g.save(); g.font = "bold 20px " + getComputedStyle(document.body).fontFamily; g.textAlign = "center"; g.textBaseline = "middle";
    const w = g.measureText(t).width + 36;
    g.fillStyle = "rgba(3,17,16,.72)"; g.beginPath(); g.roundRect(W / 2 - w / 2, 10, w, 36, 18); g.fill();
    g.fillStyle = col; g.fillText(t, W / 2, 29); g.restore();
  }
  let last = performance.now();
  function frame(now) {
    if (ended) return;
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    update(dt);
    if (ended) return;
    g.save();
    if (shake > 0) g.translate(Math.sin(now / 30) * 4 * Math.min(1, shake * 3), 0);      // 輕微、規律的晃，不要亂跳
    g.clearRect(-10, -10, W + 20, H + 20);
    drawWater(now);
    if (dark > 0) { g.fillStyle = `rgba(0,4,4,${dark})`; g.fillRect(-10, -10, W + 20, H + 20); }

    // 浮標位置：收線時慢慢拉近
    const p0 = fp(), p1 = at(LAND.x, LAND.y), fx = p0.x + (p1.x - p0.x) * prog * .7, fy = p0.y + (p1.y - p0.y) * prog * .7;
    let bend = .05 + Math.sin(now / 900) * .02, jitter = 0, castK = 1;
    if (st === "ready") castK = .12 + Math.sin(now / 500) * .03;            // 舉竿在後面，輕輕晃
    if (st === "cast") castK = .12 + .88 * Math.min(1, stT / .35) ** .6;
    if (st === "reel") { bend = .12 + tension * .55; if (struggle > 0) jitter = Math.sin(now / 55) * 16 * (.6 + target.str); }   // 掙扎：竿尖左右甩（規律的擺動）
    bend += tipKick * .2 - snapT * .1;
    if (ghost && st === "wait") bend += taut * .25;
    if (st === "heavy") { bend = .55 + Math.sin(now / 90) * .03; jitter = Math.sin(now / 40) * 2; }
    if (st === "scare") bend = sc.flung ? .05 : .45;
    const pts = rodPoints(bend, jitter, castK), tip = pts[pts.length - 1];

    if (st === "heavy") {  // 水下有一團蒼白的東西，越拉越近、越清楚；快到的時候指尖探出水面
      const a = .08 + prog * .3, wob = Math.sin(now / 300) * 4;
      g.fillStyle = `rgba(200,215,210,${a})`; g.beginPath(); g.ellipse(fx + wob, fy + 14 + (1 - prog) * 10, 18 + prog * 26, 6 + prog * 8, 0, 0, 7); g.fill();
      if (hv && hv.fingers > 0) {
        g.strokeStyle = `rgba(215,228,224,${Math.min(1, hv.fingers * 1.4) * .85})`; g.lineCap = "round";
        [-10, -3, 4, 11].forEach((dx, i) => { g.lineWidth = 3.2 - Math.abs(dx) * .06; g.beginPath(); g.moveTo(fx + dx, fy + 4); g.lineTo(fx + dx * 1.2 + Math.sin(now / 200 + i) * 2, fy - 8 - (i % 3) * 3 - hv.fingers * 6); g.stroke(); });
      }
    }
    if (st === "reel") {   // 水下的魚影
      g.fillStyle = "rgba(0,0,0,.35)"; g.beginPath(); g.ellipse(fx + (struggle > 0 ? (Math.random() - .5) * 10 : 0), fy + 8, 14 + target.str * 16, 5, 0, 0, 7); g.fill();
    }
    const showFloat = st !== "ready" && !(st === "cast" && stT < .35) && st !== "show" && st !== "scare" && !(st === "gap" && snapT > 0);
    if (st === "ready") {                 // 線短短垂在竿尖，末端是浮標
      const sw = Math.sin(now / 420) * 6;
      g.strokeStyle = "rgba(210,230,225,.55)"; g.lineWidth = 1; g.beginPath(); g.moveTo(tip.x, tip.y); g.lineTo(tip.x + sw, tip.y + H * .12); g.stroke();
      g.fillStyle = "#c8352c"; g.beginPath(); g.ellipse(tip.x + sw, tip.y + H * .12 + 5, 3.5, 7, 0, 0, 7); g.fill();
    } else if (st === "cast" && stT < .7) {      // 線飛出去的弧線
      const k = Math.min(1, stT / .7), q = fp(), mx = tip.x + (q.x - tip.x) * k, my = tip.y + (q.y - tip.y) * k - Math.sin(k * Math.PI) * H * .2;
      g.strokeStyle = "rgba(210,230,225,.5)"; g.lineWidth = 1; g.beginPath(); g.moveTo(tip.x, tip.y); g.lineTo(mx, my); g.stroke();
    } else if (showFloat && snapT <= 0) {
      const sag = st === "reel" ? (1 - tension) * 40 : st === "heavy" ? 0 : ghost && st === "wait" ? (1 - taut) * 30 : 30;
      drawLine(tip, { x: fx, y: fy - 10 }, sag, st === "reel" && tension > .8);
    }
    if (snapT > 0) {                      // 斷線：兩截飄走
      g.strokeStyle = `rgba(210,230,225,${snapT * .5})`; g.beginPath(); g.moveTo(tip.x, tip.y); g.quadraticCurveTo(tip.x - 20, tip.y + 60 * (1 - snapT), tip.x - 40, tip.y + 120 * (1 - snapT)); g.stroke();
    }
    if (showFloat && st !== "reel" && st !== "heavy") drawFloat(fx, fy, Math.max(flt.dip * .5, flt.sink));
    if (st === "reel") drawFloat(fx, fy, .8 + (struggle > 0 ? (Math.sin(now / 70) * .5 + .5) * .4 : 0));
    drawRod(pts);
    // 浮標上方的記號：咬鉤「！」、提早點「還沒」
    if (st === "wait" && biteLive()) bubble(fx, fy - 34, ghost ? "……" : "！", ghost ? "#cfd8d4" : "#e8c76a", 1 + Math.sin(now / 80) * .08);
    else if (st === "wait" && early > 0) bubble(fx, fy - 30, "還沒", "rgba(143,232,210,.9)", .8);
    // 畫面上方一行提示（只有一句，跟按鈕一致）
    const ban = st === "ready" ? ["拋竿", "#8fe8d2"] : st === "wait" ? (biteLive() ? ["提竿！", "#e8c76a"] : ["等魚咬鉤……", "#8fe8d2"])
              : st === "heavy" ? (hv && hv.tugT > 0 ? ["……有什麼在往下拽", "#ff8a7a"] : prog < .35 ? ["線很沉……", "#cfd8d4"] : prog < .7 ? ["水底下有東西跟著上來……", "#cfd8d4"] : ["那不是魚。", "#e8e8e8"])
              : st === "reel" ? (struggle > 0 ? ["牠在掙扎，放手！", "#ff6b5e"] : ["按住收線", "#8fe8d2"])
              : st === "show" && shown ? [shown.name + (shown.value ? `　+${shown.value} 文` : ""), shown.eerie ? "#cfd8d4" : "#e8c76a"] : null;
    if (ban) banner(ban[0], ban[1]);
    if (st === "show" && shown) {         // 拉上岸：掛在竿尖下面晃
      const hp = { x: Math.min(W * .6, tip.x - 10), y: H * .3 }, sw = Math.sin(now / 260) * .12 * Math.max(.3, 1 - stT / 2);
      g.strokeStyle = "rgba(210,230,225,.6)"; g.lineWidth = 1; g.beginPath(); g.moveTo(tip.x, tip.y); g.lineTo(hp.x, hp.y); g.stroke();
      drawSprite(shown, hp.x, hp.y, sw, Math.min(1, stT * 4) * .3 + .7);
    }
    if (st === "scare") drawScare(tip, now);
    g.restore();
    requestAnimationFrame(frame);
  }
  window.__fish = () => ({ st, biteAt, struggle, tension, prog, cast, ghost, line: sc ? sc.line : null, log });   // 自動測試用
  newCast();
  requestAnimationFrame(frame);
}); }

return { play, CATCH };
})();
