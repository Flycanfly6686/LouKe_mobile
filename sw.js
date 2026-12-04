// 樓客 離線快取（由 build_mobile.py 產生）
//  ・程式和開場檔案：放在 louke-<版本>，版本號變了就整批重抓（很小）
//  ・圖片：放在 louke-img，鍵是「路徑?h=內容雜湊」；發佈新版時只有內容變了的圖才要重新下載
//    圖片由 mobile.js 的下載畫面抓進來，這裡負責在遊戲要用時從快取拿
const VERSION = "1936c5d40a";
const FILES = ["./", "index.html", "assets/data.js", "assets/town.js", "audio.js", "cups.js", "fishing.js", "game.js", "mobile.css", "mobile.js", "story.js", "style.css", "apple-touch-icon.png", "icon-192.png", "icon-512.png", "manifest.webmanifest", "og.jpg"];
const IMG = {"assets/catch_carp.png": "eed6aa6fad", "assets/catch_catfish.png": "c9e6a44d59", "assets/catch_coins.png": "ece312d269", "assets/catch_crucian.png": "d618251807", "assets/catch_eel.png": "ff758a7f65", "assets/catch_hand.png": "1322d4cdac", "assets/catch_paper.png": "612e36bd6b", "assets/catch_sandal.png": "ad2e340b11", "assets/catch_shoe.png": "51dc05ea46", "assets/end_burned.jpg": "c7e3d6a049", "assets/end_dawn.jpg": "4398d3dd7d", "assets/end_give.jpg": "1bc59cf36b", "assets/end_harem.jpg": "11b8071029", "assets/end_jail.jpg": "bce4125c89", "assets/end_lover_shen.jpg": "e826d12bbb", "assets/end_lover_su.jpg": "3352f10c72", "assets/end_lover_yagu.jpg": "0aab30a65f", "assets/end_lover_ye.jpg": "0c1e36d60b", "assets/end_lover_yun.jpg": "d421dac0b7", "assets/end_mask.jpg": "6bcf24ef13", "assets/end_mind.jpg": "c71b271e5a", "assets/end_result.jpg": "422a82c5de", "assets/end_shura.jpg": "d523ec5a07", "assets/end_taken.jpg": "e78013882e", "assets/event_afu.jpg": "f61a32fff6", "assets/event_chen.jpg": "eff4977e41", "assets/event_doctor.jpg": "f6365f5245", "assets/event_gu.jpg": "4ba12f2385", "assets/event_han.jpg": "bfce322716", "assets/event_he.jpg": "d3ac300e38", "assets/event_liu.jpg": "22d0d1811e", "assets/event_mother.jpg": "b5eb9a9cfa", "assets/event_passer_f.jpg": "2d49ee6f25", "assets/event_passer_fy.jpg": "c63e000893", "assets/event_passer_m.jpg": "fab1885bae", "assets/event_qian.jpg": "cf2884ca34", "assets/event_qin.jpg": "b32853cdf9", "assets/event_shen.jpg": "b2f3f69f88", "assets/event_su.jpg": "ab6514f11f", "assets/event_tou.jpg": "78a4e7aed7", "assets/event_wang.jpg": "451ddf7c8e", "assets/event_yagu.jpg": "f49b4a8f9a", "assets/event_ye.jpg": "e5c785d546", "assets/event_yun.jpg": "8775c05d66", "assets/event_zhou.jpg": "5750107a10", "assets/fig_afu.png": "bfcf48cbe3", "assets/fig_afu_color.png": "4ab09e7b7a", "assets/fig_afu_fake.png": "19baa2fc9d", "assets/fig_chen.png": "3e59ba0b3b", "assets/fig_chen_color.png": "e0aeb33f13", "assets/fig_chen_fake.png": "1216253741", "assets/fig_doctor.png": "cadbf693b6", "assets/fig_doctor_color.png": "e16166a895", "assets/fig_doctor_fake.png": "1a04a262b3", "assets/fig_gu.png": "7eccb5b171", "assets/fig_gu_color.png": "7db4a194fb", "assets/fig_gu_fake.png": "df4f9acdb1", "assets/fig_han.png": "638deab55d", "assets/fig_han_color.png": "b771b25be4", "assets/fig_han_fake.png": "6d3e6cd7ba", "assets/fig_he.png": "c2a4c0e78f", "assets/fig_he_color.png": "46c88f1776", "assets/fig_he_fake.png": "2f6ba94c55", "assets/fig_heizi.png": "de515e2747", "assets/fig_liu.png": "8c93a7ae66", "assets/fig_liu_color.png": "776485d025", "assets/fig_liu_fake.png": "93adf0f0e7", "assets/fig_meng.png": "5680243553", "assets/fig_mother.png": "0df314b16a", "assets/fig_mother_color.png": "01ab64a76f", "assets/fig_mother_fake.png": "82035e8cd7", "assets/fig_passer_f.png": "09d728b9ff", "assets/fig_passer_f_fake.png": "a6ab44d68e", "assets/fig_passer_fy.png": "dbe9b4f655", "assets/fig_passer_fy_fake.png": "5ce8cd20d3", "assets/fig_passer_m.png": "5e2ac5276c", "assets/fig_passer_m_fake.png": "db9115c27b", "assets/fig_qian.png": "2216cdfae5", "assets/fig_qian_color.png": "919191d94f", "assets/fig_qian_fake.png": "1c7ba863e8", "assets/fig_qin.png": "8a7f5d66ed", "assets/fig_qin_color.png": "b395c984ae", "assets/fig_qin_fake.png": "ed61f9cbc3", "assets/fig_shen.png": "f4c87ed5f8", "assets/fig_shen_blush.png": "5128b278b6", "assets/fig_shen_color.png": "0b2db02c22", "assets/fig_shen_fake.png": "d53bc430f7", "assets/fig_shen_love.png": "bf92849a01", "assets/fig_su.png": "bd768f5ca3", "assets/fig_su_blush.png": "7aca8054d9", "assets/fig_su_color.png": "7e923b5ebc", "assets/fig_su_fake.png": "3d183ab8cc", "assets/fig_su_love.png": "452382d7dd", "assets/fig_tou.png": "22d49787f5", "assets/fig_tou_color.png": "b600846b3a", "assets/fig_tou_fake.png": "7124e2690c", "assets/fig_wang.png": "191d0b4c1b", "assets/fig_wang_color.png": "e3c96272a9", "assets/fig_wang_fake.png": "f429baa190", "assets/fig_wen.png": "9992f490dd", "assets/fig_xiaoqi.png": "098b1e3a61", "assets/fig_yagu.png": "5b0cf43841", "assets/fig_yagu_blush.png": "fec334a38f", "assets/fig_yagu_color.png": "3c2bdf3377", "assets/fig_yagu_fake.png": "66730d14d7", "assets/fig_yagu_love.png": "75148381c1", "assets/fig_ye.png": "76d154b112", "assets/fig_ye_blush.png": "3836c7fa19", "assets/fig_ye_color.png": "c2c7d9c613", "assets/fig_ye_fake.png": "b1fe9b832b", "assets/fig_ye_love.png": "9a1b8d0316", "assets/fig_yu.png": "7bee0c6f9e", "assets/fig_yun.png": "90a444108f", "assets/fig_yun_blush.png": "7693076a7b", "assets/fig_yun_color.png": "1d26d8c08c", "assets/fig_yun_fake.png": "b03c7aebf3", "assets/fig_yun_love.png": "2ddcb6a9bd", "assets/fig_zhou.png": "f2be42b473", "assets/fig_zhou_color.png": "e39eb6c6e7", "assets/fig_zhou_fake.png": "067905bd91", "assets/fig_zou.png": "cf38e47565", "assets/fishing_day.jpg": "2c9c34befc", "assets/fishing_dusk.jpg": "2aa2e74c6f", "assets/hall.jpg": "5d1687a1a7", "assets/hands_afu_2.jpg": "66aa09fc6f", "assets/hands_afu_3.jpg": "7b4e8d41d4", "assets/hands_afu_4.jpg": "b713be9e91", "assets/hands_afu_5.jpg": "c62ca99016", "assets/hands_afu_6.jpg": "84a91c733d", "assets/hands_chen_1.jpg": "b472271ba7", "assets/hands_chen_2.jpg": "fd1bd55b05", "assets/hands_chen_3.jpg": "c63a59db5c", "assets/hands_chen_4.jpg": "6d3e3ad7c4", "assets/hands_chen_5.jpg": "8989889538", "assets/hands_chen_6.jpg": "75ed275ca9", "assets/hands_doctor_2.jpg": "e5218b0ab9", "assets/hands_doctor_3.jpg": "e1d430010d", "assets/hands_doctor_4.jpg": "38dd92f542", "assets/hands_doctor_5.jpg": "d67dc1bb87", "assets/hands_doctor_6.jpg": "6e08993acb", "assets/hands_generic_a_2.jpg": "a4809cf5e7", "assets/hands_generic_a_3.jpg": "bd8548ca76", "assets/hands_generic_a_4.jpg": "d249bab5f1", "assets/hands_generic_a_5.jpg": "72f0898c7d", "assets/hands_generic_a_6.jpg": "8482d398e2", "assets/hands_gu_2.jpg": "019247e796", "assets/hands_gu_3.jpg": "07e11fe94d", "assets/hands_gu_4.jpg": "7d5c6a4549", "assets/hands_gu_5.jpg": "8359c54ba7", "assets/hands_gu_6.jpg": "1a457bdaed", "assets/hands_han_2.jpg": "de9e0c16e9", "assets/hands_han_3.jpg": "1c2d2356f8", "assets/hands_han_4.jpg": "0aebe33869", "assets/hands_han_5.jpg": "485223a7c4", "assets/hands_han_6.jpg": "ef3bda96c0", "assets/hands_he_2.jpg": "01c34d391b", "assets/hands_he_3.jpg": "df2adb3a01", "assets/hands_he_4.jpg": "8eba9a3706", "assets/hands_he_5.jpg": "7380cfdd96", "assets/hands_he_6.jpg": "e006d86640", "assets/hands_liu_2.jpg": "04fc140729", "assets/hands_liu_3.jpg": "a8bc00b141", "assets/hands_liu_4.jpg": "de670597fd", "assets/hands_liu_5.jpg": "ac3864559c", "assets/hands_liu_6.jpg": "5d8538430b", "assets/hands_passer_m_2.jpg": "0581a02ac3", "assets/hands_passer_m_3.jpg": "afb0b85d5f", "assets/hands_passer_m_4.jpg": "82916e5ccf", "assets/hands_passer_m_5.jpg": "2ff745fdd2", "assets/hands_passer_m_6.jpg": "0b3ae7a38d", "assets/hands_qian_2.jpg": "f66136bc5e", "assets/hands_qian_3.jpg": "aeeedbf9ae", "assets/hands_qian_4.jpg": "f588c31f6a", "assets/hands_qian_5.jpg": "2a8c2776bd", "assets/hands_qian_6.jpg": "f2d5afdfe6", "assets/hands_qin_2.jpg": "3e0bb5e076", "assets/hands_qin_3.jpg": "4e56ada5c3", "assets/hands_qin_4.jpg": "6532073a94", "assets/hands_qin_5.jpg": "01267c2941", "assets/hands_qin_6.jpg": "bd499cc2f2", "assets/hands_shen_2.jpg": "ce0f3e2934", "assets/hands_shen_3.jpg": "727350ba7b", "assets/hands_shen_4.jpg": "f07496eab3", "assets/hands_shen_5.jpg": "846732c634", "assets/hands_shen_6.jpg": "1774797d28", "assets/hands_tou_2.jpg": "e98e7716b2", "assets/hands_tou_3.jpg": "b093f8f9e9", "assets/hands_tou_4.jpg": "280a283e8f", "assets/hands_tou_5.jpg": "1855ce1f6d", "assets/hands_tou_6.jpg": "e8a5ac72cc", "assets/hands_yun_2.jpg": "4d55f6dfe9", "assets/hands_yun_3.jpg": "bdcd33e326", "assets/hands_yun_4.jpg": "2c1d95fb1f", "assets/hands_yun_5.jpg": "20130c8ead", "assets/hands_yun_6.jpg": "e45dba1102", "assets/hands_zhou_2.jpg": "722e99ef0a", "assets/hands_zhou_3.jpg": "c6d8f36d56", "assets/hands_zhou_4.jpg": "ad9edac454", "assets/hands_zhou_5.jpg": "27ab4f2d6d", "assets/hands_zhou_6.jpg": "4733a3507c", "assets/kitchen.jpg": "f9c410b1de", "assets/loc_corridor.jpg": "b5cdd853e1", "assets/loc_counter.jpg": "edb816dae7", "assets/loc_hall.jpg": "348300c37d", "assets/loc_kitchen.jpg": "2395fbaf14", "assets/loc_room1.jpg": "776a7287ea", "assets/loc_room2.jpg": "ae5fd056f2", "assets/loc_room3.jpg": "3032fc4067", "assets/loc_woodshed.jpg": "73f8604b27", "assets/loc_yard.jpg": "5d6fc643bf", "assets/paper.jpg": "099dbc29cc", "assets/street_afu_real.jpg": "6042d0c0c9", "assets/street_chen_real.jpg": "0597e892d0", "assets/street_doctor_real.jpg": "beea250160", "assets/street_empty.jpg": "e381550353", "assets/street_gu_real.jpg": "2f32ea5711", "assets/street_han_real.jpg": "9e86c0a087", "assets/street_he_real.jpg": "62ad03bb43", "assets/street_liu_real.jpg": "25f6021f26", "assets/street_mother_real.jpg": "c768040911", "assets/street_passer_f_real.jpg": "bb038e54d5", "assets/street_passer_fy_real.jpg": "e58780fffc", "assets/street_passer_m_real.jpg": "64bbbdda15", "assets/street_qian_real.jpg": "5bd814716b", "assets/street_qin_real.jpg": "5b01256704", "assets/street_shen_real.jpg": "4cd8ff652b", "assets/street_su_real.jpg": "c18a199f32", "assets/street_tou_real.jpg": "db0fd8bc37", "assets/street_wang_collar.jpg": "cb1de12aa4", "assets/street_wang_real.jpg": "af5adfd70b", "assets/street_yagu_real.jpg": "47274d0d1c", "assets/street_ye_real.jpg": "fcde6a78d4", "assets/street_yun_real.jpg": "c21d494e71", "assets/street_zhou_real.jpg": "6c1e5ace67", "assets/thanks.jpg": "2aaf7725b9", "assets/title.jpg": "d46f4d0d0e", "assets/town_ferry_day.jpg": "a933cf900e", "assets/town_ferry_night.jpg": "d997929196", "assets/town_grave_day.jpg": "dfe54e6764", "assets/town_grave_night.jpg": "c11ebede85", "assets/town_map.jpg": "fc1e2ef49d", "assets/town_market_day.jpg": "34e58e99d3", "assets/town_market_night.jpg": "212d604ad8", "assets/town_temple_day.jpg": "104fa9134b", "assets/town_temple_night.jpg": "0fa0a06457", "assets/town_yamen_day.jpg": "7ddb4f929a", "assets/town_yamen_night.jpg": "47e2d74180", "assets/manual/day.jpg": "2a0bc69f4a", "assets/manual/door.jpg": "6827ff2d5d", "assets/manual/fish.jpg": "c568d42005", "assets/manual/hands.jpg": "fa094060b5", "assets/manual/judge.jpg": "7e26826c30", "assets/manual/love.jpg": "3a0af853bb", "assets/manual/money.jpg": "c18968d4d4", "assets/manual/person.jpg": "49be3f3c21", "assets/manual/tax.jpg": "90492b6c30", "assets/manual/town.jpg": "38b77ec5ad"};                       // { "assets/x.jpg": "雜湊", ... }
const CACHE = "louke-" + VERSION, IMG_CACHE = "louke-img";
const SCOPE = self.registration.scope;
const imgKey = rel => new URL(rel + "?h=" + IMG[rel], SCOPE).href;

self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    for (let i = 0; i < FILES.length; i += 6) {
      // cache: "reload"：不要拿瀏覽器 HTTP 快取裡的舊檔（GitHub Pages 會讓檔案在瀏覽器留 10 分鐘）
      await Promise.all(FILES.slice(i, i + 6).map(f => fetch(f, { cache: "reload" })
        .then(r => r.ok ? c.put(f, r) : null).catch(() => {})));
    }
    self.skipWaiting();
  })());
});

self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE && k !== IMG_CACHE) await caches.delete(k);
    // 圖片快取裡已經不用的舊版本刪掉
    const ic = await caches.open(IMG_CACHE), keep = new Set(Object.keys(IMG).map(imgKey));
    for (const req of await ic.keys()) if (!keep.has(req.url)) await ic.delete(req);
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  const rel = url.pathname.startsWith(new URL(SCOPE).pathname) ? decodeURIComponent(url.pathname.slice(new URL(SCOPE).pathname.length)) : "";
  // 下載畫面指定了別的版本（新版剛發佈、這個 sw 還是舊的）：不攔，直接上網
  const want = url.searchParams.get("h");
  if (IMG[rel] && want && want !== IMG[rel]) return;
  // 圖片：用「路徑＋雜湊」找；沒有就上網抓，存起來
  if (IMG[rel]) {
    e.respondWith((async () => {
      const ic = await caches.open(IMG_CACHE), key = imgKey(rel);
      const hit = await ic.match(key);
      if (hit) return hit;
      try {
        const res = await fetch(key);   // 網址帶雜湊：不會拿到瀏覽器 HTTP 快取裡的舊圖
        if (res.ok) await ic.put(key, res.clone());
        return res;
      } catch (err) {
        return new Response("", { status: 504 });
      }
    })());
    return;
  }
  // 其他：先看快取，沒有再上網抓（抓到順便存起來）
  e.respondWith((async () => {
    const hit = await caches.match(e.request, { ignoreSearch: true });
    if (hit) return hit;
    try {
      const res = await fetch(e.request);
      if (res.ok) (await caches.open(CACHE)).put(e.request, res.clone());
      return res;
    } catch (err) {
      return new Response("", { status: 504 });
    }
  })());
});
