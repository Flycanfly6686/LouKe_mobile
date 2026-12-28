// 掌櫃手記：第一次遇到某件事時跳出一張小卡，不會擋住操作。看過就記在瀏覽器裡
const TOUCH = matchMedia('(pointer: coarse)').matches, KEY = 'louke3d_tips', get = k => { try { return localStorage.getItem(k); } catch { return null; } }, set = (k, v) => { try { localStorage.setItem(k, v); } catch { } };
let S; try { S = JSON.parse(get(KEY) || '{}'); } catch { S = {}; } S.seen ||= {};
// [文字, 要亮起來的按鈕]
const T = {
  door: ['告示寫了今夜的三種破綻。用下面的按鈕查路引、照臉、看雙手，對得上一種，就是畫皮。忘了可以再看一次告示。', '#b-notice'],
  salt: ['燈油和鹽每夜有限，用完就沒有了。畫皮怕鹽，看不出來時，可以奉一碗鹽茶試試。'],
  sly: ['有些畫皮三種破綻都不露。拿不準時，先放進來也可以，白天還能慢慢查。'],
  patrol: ['燈油燒完就得回房。上面會寫出聲音從哪裡傳來，走過去看看。推開房門，看得出誰不在被窩裡。', '#h-items'],
  walk: [TOUCH ? '點地板走過去，拖曳畫面轉頭，點人就能說話。' : '滑鼠轉頭，W A S D 走動，Shift 走快一點。準星對著人或東西，按左鍵或 E。按住 Alt 會浮出游標，可以點右上角的按鈕。'],
  talk: ['左上角的圓點是今天剩下的行動。閒聊、打聽、奉茶各花一次；走路和開門不用。', '#h-items'],
  places: ['大堂後面的門通往灶房，再過去是後院，樓梯上去是客房。走到門前推開就行。灶房數得出有幾碗飯沒人動，去看看。'],
  up: ['站在房門口可以貼門偷聽。開門進去可以翻行李，但主人在場時不行。'],
  book: ['你發現的疑點會記在住客簿裡，隨時可以翻。', '#b-notice'],
  dispose: ['一個人的疑點夠多了，就跟他說話，選「處置」：關進柴房、趕出去，或貼硃砂符讓牠現形。小心別冤枉活人。'],
  quest: ['頭上寫著「有事相求」的人，想託你辦一件事。辦成了，他會告訴你一句真話。'],
  shed: ['關起來的人都在柴房。可以聽他辯解；認錯了人，也能放出來。']
};
const box = document.body.appendChild(Object.assign(document.createElement('aside'), { id: 'tip' })), P = box.appendChild(document.createElement('p')), B = box.appendChild(document.createElement('button')); box.setAttribute('role', 'status'); B.textContent = TOUCH ? '知道了' : '知道了（Enter）'; addEventListener('keydown', e => { if (e.key === 'Enter' && cur && !dlg.classList.contains('on')) closeTip(); });
// place：直式畫面時貼在對話框上方
let cur = null, q = [], lit = null, tm = 0; const dlg = document.getElementById('dialog'), place = () => { if (cur) box.style.setProperty('--tb', (dlg.classList.contains('on') ? innerHeight - dlg.getBoundingClientRect().top + 10 : 24) + 'px'); }; setInterval(place, 200); const dark = () => { lit?.classList.remove('lit'); lit = null; };
function next() { if (cur || !q.length) return; cur = q.shift(); const [t, sel] = T[cur]; P.textContent = t; box.classList.add('on'); lit = sel && document.querySelector(sel); lit?.classList.add('lit'); place(); clearTimeout(tm); tm = setTimeout(() => closeTip(), 24000); }
export function closeTip(id) { if (id) { q = q.filter(x => x !== id); if (cur !== id) return; } if (!cur) return; cur = null; clearTimeout(tm); box.classList.remove('on'); dark(); setTimeout(next, 500); }
B.onclick = e => { e.stopPropagation(); closeTip(); };
export function tip(id) { if (S.off || S.seen[id] || !T[id]) return; S.seen[id] = 1; set(KEY, JSON.stringify(S)); q.push(id); next(); }
export const clearTips = () => { q = []; cur = null; box.classList.remove('on'); dark(); };
export const tipsOn = () => !S.off, setTips = v => { S.off = v ? 0 : 1; if (v) S.seen = {}; else clearTips(); set(KEY, JSON.stringify(S)); };
export const HELP = `<h2>玩法說明</h2>
<h3>你要做什麼</h3><p>你是歸雁樓的掌櫃。三夜裡會有十五個人叩門，有些是畫皮。第三天黃昏，樓裡一張畫皮也沒有，就守住了。畫皮要是多過活人，當夜就會屠樓。</p>
<h3>夜裡叩門</h3><p>看告示記住今夜的破綻，再查路引、舉燈照臉、看雙手、問話。燈油和鹽每夜會補。放錯了人，白天還有機會。</p>
<h3>三更</h3><p>可以提燈巡樓，看看聲音是從哪裡來的。說不定救得了人，也可能撞見不該看的。</p>
<h3>白天</h3><p>上午和午後各有一半的行動。大堂、二樓客房、灶房、後院、柴房都能去，每一扇門都可以推開走過去。</p><p>電腦：滑鼠轉頭，W A S D 走動，左鍵或 E 互動，Q 貼門偷聽，B 住客簿，N 入夜，按住 Alt 浮出游標。</p><p>・灶房的飯碗：剩幾碗，樓裡就有幾張畫皮<br>・客房：貼門偷聽、翻行李<br>・後院：井邊的濕腳印，可以追一次<br>・客人：閒聊、打聽、奉茶、觀察、旁聽、跟蹤</p>
<h3>找到了怎麼辦</h3><p>跟他說話，選「處置」。硃砂符會讓畫皮現形；現形後關進柴房，隔天縣衙會送賞銀來。銅鎖和硃砂符可以請灶房的秦嬸代買。</p>
<h3>好感與託付</h3><p>好感夠了，客人會託你辦事。辦成了，他會私下告訴你誰可疑。</p><div class="row"><button data-x>關閉</button></div>`;
