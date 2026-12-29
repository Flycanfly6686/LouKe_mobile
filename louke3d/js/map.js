// 霜渡鎮地圖：用原作的地圖，點地名前往，讀條跑完就到
import SND from './sound.js';
const PLACE = { hall: ['客棧', 21.9, 20.2, '回歸雁樓。'], market: ['市集', 48.1, 37.6, '攤販在雨棚底下吆喝。小七的貨擔、餛飩攤和賭攤都在這裡。'], temple: ['城隍廟', 67.2, 12.9, '香煙繚繞。可以找老溫求籤，也能替樓裡的人上香。'], yamen: ['縣衙', 84.9, 37.6, '鄒主簿整天趴在戶籍冊後面。花點錢，可以查一位住客。'], grave: ['亂葬崗', 18.4, 61, '城外的荒地。孟婆子拄著鐵鍬，在一座新墳前立木牌。'], ferry: ['渡口', 77.1, 85.2, '河面起了一層薄霧。余老篙坐在棧橋盡頭，可以釣魚。'] };
const WAY = { hall: '你抖掉蓑衣上的雨水，往歸雁樓走。', market: '你披著蓑衣，往人聲最多的地方走。', temple: '你往鎮北走。遠遠的，已經聞到香灰味。', yamen: '你往鎮東走。路上的人，都低著頭。', grave: '你走出城門，路越走越窄，也越來越安靜。', ferry: '你走出城門，風裡開始有河水的味道。' };

export function makeMap(E) {
  const $ = i => document.getElementById(i), box = $('map'), bar = box.querySelector('#map-l i'), txt = $('map-t'), S = $('map-s'), day = k => PLACE[k][3]; let pick = null, now = 'hall';
  const idle = () => { txt.textContent = now === 'hall' ? '你披上蓑衣，推開大門。要去哪裡？' : '接下來要去哪裡？'; }, B = {}; for (const k in PLACE) { const [n, x, y] = PLACE[k], b = B[k] = S.appendChild(document.createElement('button')); b.type = 'button'; b.title = b.ariaLabel = n; b.style.left = x + '%'; b.style.top = y + '%'; b.onclick = () => pick?.(k); b.onmouseenter = b.onfocus = () => { if (!box.classList.contains('go')) txt.textContent = k === now ? `${n}。你就在這裡。` : `${n}　${day(k)}`; }; b.onmouseleave = b.onblur = () => { if (!box.classList.contains('go')) idle(); }; }
  $('map-x').onclick = () => pick?.(null); addEventListener('keydown', e => { if (pick && (e.code === 'Escape' || e.code === 'KeyM') && !e.repeat) { e.preventDefault(); e.stopImmediatePropagation(); pick(null); } }, true);
  // from：現在在哪；travel(k) 把人和場景準備好。回傳去了哪裡，留在原地是 null
  async function open(from, travel) {
    now = from; for (const k in B) B[k].classList.toggle('me', k === from); $('map-x').textContent = from === 'hall' ? '留在樓裡' : '留在這裡'; idle(); box.classList.remove('go'); bar.style.width = '0'; box.classList.add('on'); SND.one('paper'); E.X.hold(2);
    const k = await new Promise(r => pick = r); pick = null; if (!k || k === from) { box.classList.remove('on'); return null; }
    B[k].classList.add('to'); B[k].blur(); txt.textContent = `前往${PLACE[k][0]}……\n${WAY[k]}`; box.classList.add('go'); SND.one('step'); let done = false, v = 0; const t0 = performance.now(), work = travel(k).catch(e => console.error(e)).then(() => done = true);
    // 讀條：東西還沒載好時越走越慢，載好了才走完；至少走一秒半，不要一閃就過
    await new Promise(r => { const f = () => { const s = (performance.now() - t0) / 1000, lim = done ? Math.min(1, s / 1.5) : .92 * (1 - Math.exp(-s / 1.6)); v = Math.max(v, Math.min(lim, v + .04)); bar.style.width = v * 100 + '%'; if (v >= .999) return r(); setTimeout(f, 16); }; f(); });
    await work; await new Promise(r => setTimeout(r, 180)); box.classList.remove('on'); B[k].classList.remove('to'); return k;
  }
  return { open };
}
