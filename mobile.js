// ============================================================
//  樓客 手機版追加程式（只在 mobile 打包時加進去，不改 game/ 的檔案）
//  ・字級：手機上放大（原本 1em = 舞台寬 / 80）
//  ・聲音：iPhone 切回前景、靜音鍵、第一次觸控時把聲音喚醒
//  ・離線：註冊 service worker
// ============================================================
(function () {
  // ---- 聲音：記下遊戲建立的 AudioContext，之後才能喚醒 ----
  const Orig = window.AudioContext || window.webkitAudioContext;
  const ctxs = [];
  if (Orig) {
    const Wrapped = function (...a) { const c = new Orig(...a); ctxs.push(c); return c; };
    Wrapped.prototype = Orig.prototype;
    window.AudioContext = Wrapped; window.webkitAudioContext = Wrapped;
  }
  const wake = () => ctxs.forEach(c => { if (c.state !== "running" && c.state !== "closed") c.resume().catch(() => {}); });

  // iPhone 的靜音鍵會把網頁音效關掉；先播一段無聲的 <audio>，讓聲音走「媒體」通道
  let unlocked = false;
  function unlock() {
    wake();
    if (unlocked) return; unlocked = true;
    if (!/iP(hone|ad|od)/.test(navigator.userAgent) && !(navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)) return;   // 只有 iPhone、iPad 需要
    try {
      const a = document.createElement("audio");
      a.setAttribute("x-webkit-airplay", "deny"); a.preload = "auto"; a.loop = true; a.volume = 0.01;
      // 一秒的無聲檔。長度不能是 0：循環播放 0 秒的聲音，瀏覽器會每秒重播上萬次，整個分頁卡住
      const n = 8000, b = new Uint8Array(44 + n).fill(128), v = new DataView(b.buffer), w = (o, t) => [...t].forEach((c, i) => { b[o + i] = c.charCodeAt(0); });
      w(0, "RIFF"); v.setUint32(4, 36 + n, true); w(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
      v.setUint32(24, n, true); v.setUint32(28, n, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, "data"); v.setUint32(40, n, true);
      a.src = URL.createObjectURL(new Blob([b], { type: "audio/wav" }));
      a.play().catch(() => {});
    } catch (e) {}
  }
  ["touchend", "click"].forEach(ev => document.addEventListener(ev, unlock, { capture: true, passive: true }));
  document.addEventListener("visibilitychange", () => { if (!document.hidden) wake(); });
  window.addEventListener("pageshow", wake);

  // 兩指縮放：關掉（雙擊放大由 CSS 的 touch-action: manipulation 處理，連點對話不會被吃掉）
  document.addEventListener("gesturestart", e => e.preventDefault());

  // ---- 版面：手機的字級由 mobile.css 決定；轉向後補發一次 resize，讓新手提示重新對位 ----
  window.addEventListener("orientationchange", () => setTimeout(() => window.dispatchEvent(new Event("resize")), 300));
  // 網址列收起／露出時，看得到的高度會變：補發 resize，讓遊戲依新的大小重排
  if (window.visualViewport) { let t = 0; visualViewport.addEventListener("resize", () => { clearTimeout(t); t = setTimeout(() => window.dispatchEvent(new Event("resize")), 150); }); }
  window.addEventListener("load", () => {
    // 頂端列在客人資訊後面換行（手機版的 CSS 才會用到）
    const gi = document.getElementById("guest-info");
    if (gi && !(gi.nextElementSibling && gi.nextElementSibling.classList.contains("br"))) { const br = document.createElement("span"); br.className = "br"; gi.after(br); }
    // 直拿手機的提示
    const h = document.createElement("div"); h.id = "rotate-hint";
    h.innerHTML = '<div class="phone-icon"></div><div>請把手機轉成橫向</div><small>建議加入主畫面、戴耳機遊玩</small>';
    document.body.appendChild(h);
  });

  // ---- 離線：service worker ----
  const hasSW = "serviceWorker" in navigator && location.protocol !== "file:";
  if (hasSW) navigator.serviceWorker.register("sw.js").catch(() => {});

  // ---- 下載畫面：全部圖片下載完才能玩 ----
  //  game.js 原本一次 new Image() 兩百多張（約 45 MB），手機會卡住；改成這裡用 fetch 一次抓 4 張，只下載不解碼。
  //  抓到的檔案經過 sw 存進快取，之後顯示、離線遊玩都從快取拿；第二次開啟幾乎瞬間完成。
  //  ALL 由 build_mobile.py 填入：[[路徑, 位元組], ...]
  const ALL = [["assets/catch_carp.png", 16857, "eed6aa6fad"], ["assets/catch_catfish.png", 9958, "c9e6a44d59"], ["assets/catch_coins.png", 8450, "ece312d269"], ["assets/catch_crucian.png", 9945, "d618251807"], ["assets/catch_eel.png", 10041, "ff758a7f65"], ["assets/catch_hand.png", 21471, "1322d4cdac"], ["assets/catch_paper.png", 15740, "612e36bd6b"], ["assets/catch_sandal.png", 14436, "ad2e340b11"], ["assets/catch_shoe.png", 7942, "51dc05ea46"], ["assets/end_burned.jpg", 205473, "c7e3d6a049"], ["assets/end_dawn.jpg", 202807, "4398d3dd7d"], ["assets/end_give.jpg", 198034, "1bc59cf36b"], ["assets/end_harem.jpg", 188190, "11b8071029"], ["assets/end_jail.jpg", 154709, "bce4125c89"], ["assets/end_lover_shen.jpg", 165171, "e826d12bbb"], ["assets/end_lover_su.jpg", 141943, "3352f10c72"], ["assets/end_lover_yagu.jpg", 185721, "0aab30a65f"], ["assets/end_lover_ye.jpg", 189652, "0c1e36d60b"], ["assets/end_lover_yun.jpg", 178337, "d421dac0b7"], ["assets/end_mask.jpg", 170843, "6bcf24ef13"], ["assets/end_mind.jpg", 123409, "c71b271e5a"], ["assets/end_result.jpg", 166550, "422a82c5de"], ["assets/end_shura.jpg", 237560, "d523ec5a07"], ["assets/end_taken.jpg", 181419, "e78013882e"], ["assets/event_afu.jpg", 164699, "f61a32fff6"], ["assets/event_chen.jpg", 168041, "eff4977e41"], ["assets/event_doctor.jpg", 165636, "f6365f5245"], ["assets/event_gu.jpg", 164277, "4ba12f2385"], ["assets/event_han.jpg", 161074, "bfce322716"], ["assets/event_he.jpg", 172538, "d3ac300e38"], ["assets/event_liu.jpg", 167980, "22d0d1811e"], ["assets/event_mother.jpg", 163244, "b5eb9a9cfa"], ["assets/event_passer_f.jpg", 166607, "2d49ee6f25"], ["assets/event_passer_fy.jpg", 166423, "c63e000893"], ["assets/event_passer_m.jpg", 168742, "fab1885bae"], ["assets/event_qian.jpg", 162437, "cf2884ca34"], ["assets/event_qin.jpg", 163467, "b32853cdf9"], ["assets/event_shen.jpg", 162739, "b2f3f69f88"], ["assets/event_su.jpg", 167032, "ab6514f11f"], ["assets/event_tou.jpg", 163892, "78a4e7aed7"], ["assets/event_wang.jpg", 165141, "451ddf7c8e"], ["assets/event_yagu.jpg", 168252, "f49b4a8f9a"], ["assets/event_ye.jpg", 171567, "e5c785d546"], ["assets/event_yun.jpg", 163839, "8775c05d66"], ["assets/event_zhou.jpg", 163563, "5750107a10"], ["assets/fig_afu.png", 39986, "bfcf48cbe3"], ["assets/fig_afu_color.png", 44710, "4ab09e7b7a"], ["assets/fig_afu_fake.png", 35489, "19baa2fc9d"], ["assets/fig_chen.png", 52045, "3e59ba0b3b"], ["assets/fig_chen_color.png", 56768, "e0aeb33f13"], ["assets/fig_chen_fake.png", 46404, "1216253741"], ["assets/fig_doctor.png", 52091, "cadbf693b6"], ["assets/fig_doctor_color.png", 57702, "e16166a895"], ["assets/fig_doctor_fake.png", 45804, "1a04a262b3"], ["assets/fig_gu.png", 57610, "7eccb5b171"], ["assets/fig_gu_color.png", 63225, "7db4a194fb"], ["assets/fig_gu_fake.png", 44390, "df4f9acdb1"], ["assets/fig_han.png", 45803, "638deab55d"], ["assets/fig_han_color.png", 46824, "b771b25be4"], ["assets/fig_han_fake.png", 38566, "6d3e6cd7ba"], ["assets/fig_he.png", 83709, "c2a4c0e78f"], ["assets/fig_he_color.png", 96236, "46c88f1776"], ["assets/fig_he_fake.png", 74657, "2f6ba94c55"], ["assets/fig_heizi.png", 13890, "de515e2747"], ["assets/fig_liu.png", 52318, "8c93a7ae66"], ["assets/fig_liu_color.png", 57883, "776485d025"], ["assets/fig_liu_fake.png", 43825, "93adf0f0e7"], ["assets/fig_meng.png", 65338, "5680243553"], ["assets/fig_mother.png", 43364, "0df314b16a"], ["assets/fig_mother_color.png", 46526, "01ab64a76f"], ["assets/fig_mother_fake.png", 36327, "82035e8cd7"], ["assets/fig_passer_f.png", 47485, "09d728b9ff"], ["assets/fig_passer_f_fake.png", 39743, "a6ab44d68e"], ["assets/fig_passer_fy.png", 46640, "dbe9b4f655"], ["assets/fig_passer_fy_fake.png", 39889, "5ce8cd20d3"], ["assets/fig_passer_m.png", 61210, "5e2ac5276c"], ["assets/fig_passer_m_fake.png", 51927, "db9115c27b"], ["assets/fig_qian.png", 56297, "2216cdfae5"], ["assets/fig_qian_color.png", 61635, "919191d94f"], ["assets/fig_qian_fake.png", 50558, "1c7ba863e8"], ["assets/fig_qin.png", 55931, "8a7f5d66ed"], ["assets/fig_qin_color.png", 63074, "b395c984ae"], ["assets/fig_qin_fake.png", 46768, "ed61f9cbc3"], ["assets/fig_shen.png", 40216, "f4c87ed5f8"], ["assets/fig_shen_blush.png", 1324, "5128b278b6"], ["assets/fig_shen_color.png", 44615, "0b2db02c22"], ["assets/fig_shen_fake.png", 34620, "d53bc430f7"], ["assets/fig_shen_love.png", 47733, "bf92849a01"], ["assets/fig_su.png", 46398, "bd768f5ca3"], ["assets/fig_su_blush.png", 1301, "7aca8054d9"], ["assets/fig_su_color.png", 51950, "7e923b5ebc"], ["assets/fig_su_fake.png", 40726, "3d183ab8cc"], ["assets/fig_su_love.png", 54813, "452382d7dd"], ["assets/fig_tou.png", 51353, "22d49787f5"], ["assets/fig_tou_color.png", 53714, "b600846b3a"], ["assets/fig_tou_fake.png", 39783, "7124e2690c"], ["assets/fig_wang.png", 55135, "191d0b4c1b"], ["assets/fig_wang_color.png", 58964, "e3c96272a9"], ["assets/fig_wang_fake.png", 50889, "f429baa190"], ["assets/fig_wen.png", 58946, "9992f490dd"], ["assets/fig_xiaoqi.png", 94772, "098b1e3a61"], ["assets/fig_yagu.png", 49043, "5b0cf43841"], ["assets/fig_yagu_blush.png", 1305, "fec334a38f"], ["assets/fig_yagu_color.png", 50772, "3c2bdf3377"], ["assets/fig_yagu_fake.png", 43905, "66730d14d7"], ["assets/fig_yagu_love.png", 52637, "75148381c1"], ["assets/fig_ye.png", 63139, "76d154b112"], ["assets/fig_ye_blush.png", 1311, "3836c7fa19"], ["assets/fig_ye_color.png", 70417, "c2c7d9c613"], ["assets/fig_ye_fake.png", 60257, "b1fe9b832b"], ["assets/fig_ye_love.png", 72708, "9a1b8d0316"], ["assets/fig_yu.png", 96530, "7bee0c6f9e"], ["assets/fig_yun.png", 52554, "90a444108f"], ["assets/fig_yun_blush.png", 1374, "7693076a7b"], ["assets/fig_yun_color.png", 56229, "1d26d8c08c"], ["assets/fig_yun_fake.png", 45112, "b03c7aebf3"], ["assets/fig_yun_love.png", 58890, "2ddcb6a9bd"], ["assets/fig_zhou.png", 53820, "f2be42b473"], ["assets/fig_zhou_color.png", 56879, "e39eb6c6e7"], ["assets/fig_zhou_fake.png", 44527, "067905bd91"], ["assets/fig_zou.png", 54205, "cf38e47565"], ["assets/fishing_day.jpg", 242210, "2c9c34befc"], ["assets/fishing_dusk.jpg", 248681, "2aa2e74c6f"], ["assets/hall.jpg", 150626, "5d1687a1a7"], ["assets/hands_afu_2.jpg", 212817, "66aa09fc6f"], ["assets/hands_afu_3.jpg", 213930, "7b4e8d41d4"], ["assets/hands_afu_4.jpg", 214262, "b713be9e91"], ["assets/hands_afu_5.jpg", 210551, "c62ca99016"], ["assets/hands_afu_6.jpg", 204774, "84a91c733d"], ["assets/hands_chen_1.jpg", 212504, "b472271ba7"], ["assets/hands_chen_2.jpg", 212027, "fd1bd55b05"], ["assets/hands_chen_3.jpg", 214008, "c63a59db5c"], ["assets/hands_chen_4.jpg", 213422, "6d3e3ad7c4"], ["assets/hands_chen_5.jpg", 209904, "8989889538"], ["assets/hands_chen_6.jpg", 204315, "75ed275ca9"], ["assets/hands_doctor_2.jpg", 216739, "e5218b0ab9"], ["assets/hands_doctor_3.jpg", 213517, "e1d430010d"], ["assets/hands_doctor_4.jpg", 216704, "38dd92f542"], ["assets/hands_doctor_5.jpg", 214312, "d67dc1bb87"], ["assets/hands_doctor_6.jpg", 210657, "6e08993acb"], ["assets/hands_generic_a_2.jpg", 193992, "a4809cf5e7"], ["assets/hands_generic_a_3.jpg", 196676, "bd8548ca76"], ["assets/hands_generic_a_4.jpg", 201807, "d249bab5f1"], ["assets/hands_generic_a_5.jpg", 194265, "72f0898c7d"], ["assets/hands_generic_a_6.jpg", 188382, "8482d398e2"], ["assets/hands_gu_2.jpg", 224135, "019247e796"], ["assets/hands_gu_3.jpg", 218062, "07e11fe94d"], ["assets/hands_gu_4.jpg", 219521, "7d5c6a4549"], ["assets/hands_gu_5.jpg", 219379, "8359c54ba7"], ["assets/hands_gu_6.jpg", 216321, "1a457bdaed"], ["assets/hands_han_2.jpg", 223889, "de9e0c16e9"], ["assets/hands_han_3.jpg", 217622, "1c2d2356f8"], ["assets/hands_han_4.jpg", 219686, "0aebe33869"], ["assets/hands_han_5.jpg", 219334, "485223a7c4"], ["assets/hands_han_6.jpg", 216485, "ef3bda96c0"], ["assets/hands_he_2.jpg", 216429, "01c34d391b"], ["assets/hands_he_3.jpg", 213550, "df2adb3a01"], ["assets/hands_he_4.jpg", 216669, "8eba9a3706"], ["assets/hands_he_5.jpg", 214195, "7380cfdd96"], ["assets/hands_he_6.jpg", 210588, "e006d86640"], ["assets/hands_liu_2.jpg", 208983, "04fc140729"], ["assets/hands_liu_3.jpg", 208182, "a8bc00b141"], ["assets/hands_liu_4.jpg", 215877, "de670597fd"], ["assets/hands_liu_5.jpg", 212367, "ac3864559c"], ["assets/hands_liu_6.jpg", 208512, "5d8538430b"], ["assets/hands_passer_m_2.jpg", 213876, "0581a02ac3"], ["assets/hands_passer_m_3.jpg", 214262, "afb0b85d5f"], ["assets/hands_passer_m_4.jpg", 215694, "82916e5ccf"], ["assets/hands_passer_m_5.jpg", 210153, "2ff745fdd2"], ["assets/hands_passer_m_6.jpg", 199885, "0b3ae7a38d"], ["assets/hands_qian_2.jpg", 212803, "f66136bc5e"], ["assets/hands_qian_3.jpg", 214216, "aeeedbf9ae"], ["assets/hands_qian_4.jpg", 213838, "f588c31f6a"], ["assets/hands_qian_5.jpg", 210773, "2a8c2776bd"], ["assets/hands_qian_6.jpg", 204638, "f2d5afdfe6"], ["assets/hands_qin_2.jpg", 224410, "3e0bb5e076"], ["assets/hands_qin_3.jpg", 218095, "4e56ada5c3"], ["assets/hands_qin_4.jpg", 219592, "6532073a94"], ["assets/hands_qin_5.jpg", 219553, "01267c2941"], ["assets/hands_qin_6.jpg", 216573, "bd499cc2f2"], ["assets/hands_shen_2.jpg", 212216, "ce0f3e2934"], ["assets/hands_shen_3.jpg", 213733, "727350ba7b"], ["assets/hands_shen_4.jpg", 213557, "f07496eab3"], ["assets/hands_shen_5.jpg", 209870, "846732c634"], ["assets/hands_shen_6.jpg", 204815, "1774797d28"], ["assets/hands_tou_2.jpg", 212936, "e98e7716b2"], ["assets/hands_tou_3.jpg", 214162, "b093f8f9e9"], ["assets/hands_tou_4.jpg", 214381, "280a283e8f"], ["assets/hands_tou_5.jpg", 210597, "1855ce1f6d"], ["assets/hands_tou_6.jpg", 204581, "e8a5ac72cc"], ["assets/hands_yun_2.jpg", 212875, "4d55f6dfe9"], ["assets/hands_yun_3.jpg", 214139, "bdcd33e326"], ["assets/hands_yun_4.jpg", 214114, "2c1d95fb1f"], ["assets/hands_yun_5.jpg", 210658, "20130c8ead"], ["assets/hands_yun_6.jpg", 204398, "e45dba1102"], ["assets/hands_zhou_2.jpg", 224305, "722e99ef0a"], ["assets/hands_zhou_3.jpg", 215879, "c6d8f36d56"], ["assets/hands_zhou_4.jpg", 219131, "ad9edac454"], ["assets/hands_zhou_5.jpg", 216771, "27ab4f2d6d"], ["assets/hands_zhou_6.jpg", 212706, "4733a3507c"], ["assets/kitchen.jpg", 151604, "f9c410b1de"], ["assets/loc_corridor.jpg", 163686, "b5cdd853e1"], ["assets/loc_counter.jpg", 162346, "edb816dae7"], ["assets/loc_hall.jpg", 150053, "348300c37d"], ["assets/loc_kitchen.jpg", 150840, "2395fbaf14"], ["assets/loc_room1.jpg", 164799, "776a7287ea"], ["assets/loc_room2.jpg", 157784, "ae5fd056f2"], ["assets/loc_room3.jpg", 162084, "3032fc4067"], ["assets/loc_woodshed.jpg", 180281, "73f8604b27"], ["assets/loc_yard.jpg", 162284, "5d6fc643bf"], ["assets/paper.jpg", 35803, "099dbc29cc"], ["assets/street_afu_real.jpg", 220892, "6042d0c0c9"], ["assets/street_chen_real.jpg", 222295, "0597e892d0"], ["assets/street_doctor_real.jpg", 224853, "beea250160"], ["assets/street_empty.jpg", 217386, "e381550353"], ["assets/street_gu_real.jpg", 220885, "2f32ea5711"], ["assets/street_han_real.jpg", 219604, "9e86c0a087"], ["assets/street_he_real.jpg", 218089, "62ad03bb43"], ["assets/street_liu_real.jpg", 219721, "25f6021f26"], ["assets/street_mother_real.jpg", 217449, "c768040911"], ["assets/street_passer_f_real.jpg", 226176, "bb038e54d5"], ["assets/street_passer_fy_real.jpg", 223726, "e58780fffc"], ["assets/street_passer_m_real.jpg", 223309, "64bbbdda15"], ["assets/street_qian_real.jpg", 216090, "5bd814716b"], ["assets/street_qin_real.jpg", 221454, "5b01256704"], ["assets/street_shen_real.jpg", 216659, "4cd8ff652b"], ["assets/street_su_real.jpg", 218212, "c18a199f32"], ["assets/street_tou_real.jpg", 224495, "db0fd8bc37"], ["assets/street_wang_collar.jpg", 211106, "cb1de12aa4"], ["assets/street_wang_real.jpg", 211334, "af5adfd70b"], ["assets/street_yagu_real.jpg", 214377, "47274d0d1c"], ["assets/street_ye_real.jpg", 214473, "fcde6a78d4"], ["assets/street_yun_real.jpg", 214971, "c21d494e71"], ["assets/street_zhou_real.jpg", 219910, "6c1e5ace67"], ["assets/thanks.jpg", 196192, "2aaf7725b9"], ["assets/title.jpg", 193321, "d46f4d0d0e"], ["assets/town_ferry_day.jpg", 233361, "a933cf900e"], ["assets/town_ferry_night.jpg", 184132, "d997929196"], ["assets/town_grave_day.jpg", 210820, "dfe54e6764"], ["assets/town_grave_night.jpg", 167333, "c11ebede85"], ["assets/town_map.jpg", 248998, "fc1e2ef49d"], ["assets/town_market_day.jpg", 194839, "34e58e99d3"], ["assets/town_market_night.jpg", 185374, "212d604ad8"], ["assets/town_temple_day.jpg", 219962, "104fa9134b"], ["assets/town_temple_night.jpg", 186774, "0fa0a06457"], ["assets/town_yamen_day.jpg", 177806, "7ddb4f929a"], ["assets/town_yamen_night.jpg", 151799, "47e2d74180"], ["assets/manual/day.jpg", 154372, "2a0bc69f4a"], ["assets/manual/door.jpg", 194066, "6827ff2d5d"], ["assets/manual/fish.jpg", 187799, "c568d42005"], ["assets/manual/hands.jpg", 74904, "fa094060b5"], ["assets/manual/judge.jpg", 73122, "7e26826c30"], ["assets/manual/love.jpg", 160524, "3a0af853bb"], ["assets/manual/money.jpg", 73416, "c18968d4d4"], ["assets/manual/person.jpg", 158202, "49be3f3c21"], ["assets/manual/tax.jpg", 71177, "90492b6c30"], ["assets/manual/town.jpg", 259586, "38b77ec5ad"]];
  window.LOUKE_PRELOAD = function () {};   // game.js 的預載交給下面的下載畫面

  const gate = document.createElement("div");
  gate.id = "dl-gate";
  gate.innerHTML = '<div class="dl-title">樓　客</div><div class="dl-bar"><div class="dl-fill"></div></div>' +
    '<div class="dl-text">準備中……</div><div class="dl-note">第一次開啟需要下載遊戲圖片，下載完之後可以離線遊玩</div>' +
    '<button class="dl-retry" hidden>重新下載</button>';
  document.body.appendChild(gate);
  const fill = gate.querySelector(".dl-fill"), text = gate.querySelector(".dl-text"), retryBtn = gate.querySelector(".dl-retry");
  const TOTAL = ALL.reduce((s, f) => s + f[1], 0), MB = b => (b / 1048576).toFixed(1);
  let doneBytes = 0;
  const show = () => {
    const p = TOTAL ? doneBytes / TOTAL : 1;
    fill.style.width = (p * 100).toFixed(1) + "%";
    text.textContent = `下載中　${Math.floor(p * 100)}%　（${MB(doneBytes)} / ${MB(TOTAL)} MB）`;
  };

  // 一個檔案：圖片快取裡已經有同一個版本（路徑＋雜湊）就跳過；沒有就下載、自己存進去。失敗重試兩次。
  //（自己存，不靠 sw 攔截，所以 sw 什麼時候接手都不會漏存；sw.js 用同樣的鍵讀）
  let imgCache = null;
  const get = async ([u, , hsh]) => {
    const key = new URL(u + "?h=" + hsh, location.href).href;
    if (imgCache && await imgCache.match(key).catch(() => null)) return true;
    for (let t = 0; t < 3; t++) {
      try {
        const r = await fetch(u + "?h=" + hsh);   // 帶雜湊：舊版 sw 認不得就會直接上網抓，不會拿到舊圖
        if (r.ok) {
          if (imgCache) await imgCache.put(key, r); else await r.blob();
          return true;
        }
      } catch (e) {}
      await new Promise(ok => setTimeout(ok, 800 * (t + 1)));
    }
    return false;
  };
  async function run(list) {
    const q = list.slice(), failed = [];
    retryBtn.hidden = true; show();
    await Promise.all(Array.from({ length: 4 }, async () => {
      while (q.length) {
        const f = q.shift();
        if (await get(f)) { doneBytes += f[1]; show(); } else failed.push(f);
      }
    }));
    if (failed.length) {
      text.textContent = `有 ${failed.length} 個檔案下載失敗，請確認網路後重試`;
      retryBtn.hidden = false;
      retryBtn.onclick = () => run(failed);
      return;
    }
    fill.style.width = "100%"; text.textContent = "下載完成";
    gate.classList.add("done");
    setTimeout(() => gate.remove(), 600);
  }
  // 打開圖片快取（瀏覽器不支援、或是 file:// 開啟時就只下載不存）
  const openCache = async () => {
    try { if (hasSW && window.caches) imgCache = await caches.open("louke-img"); } catch (e) {}
  };
  // 已經裝過舊版：先問一下有沒有新版（離線或超過 5 秒就算了）。有的話等新版接手後重新整理，
  // 這次開啟就玩到新版，下載畫面也只會抓內容變了的圖
  const checkUpdate = async () => {
    if (!hasSW || !navigator.serviceWorker.controller) return;
    text.textContent = "檢查更新中……";
    try {
      const reg = await navigator.serviceWorker.ready;
      await Promise.race([reg.update(), new Promise(ok => setTimeout(ok, 5000))]);
      if (reg.installing || reg.waiting) {
        text.textContent = "發現新版本，更新中……";
        await Promise.race([
          new Promise(ok => navigator.serviceWorker.addEventListener("controllerchange", ok, { once: true })),
          new Promise(ok => setTimeout(ok, 20000)),
        ]);
        location.reload();
        return new Promise(() => {});   // 等重新整理，不往下跑
      }
    } catch (e) {}
  };
  checkUpdate().then(openCache).then(() => run(ALL));
})();
