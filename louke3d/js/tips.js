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
  letter: ['樓裡藏了一封密函。去列出來的幾個地方找，每找一處花一次行動。地點記在住客簿裡。', '#b-notice'],
  master: ['你知道了一件關於「門主」的事。湊到兩條，跟可疑的人說話時就能指認他。'],
  truth: ['這件事好像跟你自己有關。住客簿裡多了「真相」一頁，疑點會慢慢湊起來。', '#b-notice'],
  market: ['鎮上辦一件事花一次行動，走路不用。小七的貨比秦嬸代買便宜，還有銅鏡和艾草。要去別的地方，點路牌或右上角的「地圖」。'],
  ferry: ['余老篙在棧橋盡頭。跟他說說話，或在橋邊釣魚，釣到的魚能賣錢，也能換米抵伙食。'],
  temple: ['老溫在正殿裡，可以求籤。院子的香爐能上香，心會安下來。過了午後，還能躲在神像後面聽夜審。'],
  grave: ['孟婆子在坑邊挖土，跟她說話可以幫忙。午後天色暗了，也能去挖那座沒有名字的墳，但可能會有東西跟著你回去。'],
  yamen: ['鄒主簿管著一鎮的戶籍，花錢可以查一位住客。查到「已歿」的，多半有問題。'],
  dog: ['黑子平常待在後院。叩門時可以牽牠來聞，一夜一次。牠多半聞得出畫皮，但偶爾會認錯。'],
  fish: ['盯著浮標。輕輕點一下是試探，整個沉下去才收竿。按畫面、空白鍵或 E 都可以。'],
  back: ['來過的人又回來了，不一定還是本人。問問他「上回的事」。'],
  pass: ['這是過路客，只住一晚，隔天傍晚就走。查驗的方法一樣。放進來能多收一晚房錢，但畫皮只要一晚就能動手。'],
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
<h3>你要做什麼</h3><p>你是歸雁樓的掌櫃，要撐過十二夜。叩門的人裡，有些是畫皮。第十二夜攻城時，樓裡一張畫皮也沒有，就守住了。畫皮要是多過活人，當夜就會屠樓。每過一夜會自動存檔。</p>
<h3>夜裡叩門</h3><p>看告示記住今夜的破綻，再查路引、舉燈照臉、看雙手、問話。燈油和鹽每夜會補。放錯了人，白天還有機會。</p><p>第三夜起，除了住客，還會有過路客。每一局來的人都不一樣。他們只住一晚，睡在灶房的地鋪，隔天傍晚就走。</p><p>被你擋在門外、趕出去或自己離開的人，過幾夜可能會回來。回來的不一定還是本人，可以問問他「上回的事」。</p>
<h3>三更</h3><p>可以提燈巡樓，看看聲音是從哪裡來的。說不定救得了人，也可能撞見不該看的。</p>
<h3>白天</h3><p>上午和午後各有一半的行動。大堂、二樓客房、灶房、後院、柴房都能去，每一扇門都可以推開走過去。</p><p>電腦：滑鼠轉頭，W A S D 走動，左鍵或 E 互動，Q 貼門偷聽，B 住客簿，N 入夜，按住 Alt 浮出游標。</p><p>・灶房的飯碗：剩幾碗，樓裡就有幾張畫皮<br>・客房：貼門偷聽、翻行李<br>・後院：井邊的濕腳印，可以追一次<br>・客人：閒聊、打聽、奉茶、觀察、旁聽、跟蹤</p>
<h3>找到了怎麼辦</h3><p>跟他說話，選「處置」。硃砂符會讓畫皮現形；現形後關進柴房，隔天縣衙會送賞銀來。桃木釘能直接釘死牠，但釘錯兩個活人，你就得坐牢。這些都可以請灶房的秦嬸代買。</p><h3>出門</h3><p>按大堂的大門會打開霜渡鎮地圖，選一個地方就能過去。到了那裡，點路牌或右上角的「地圖」（M）可以再換地方，選「客棧」就回來。小七賣銅鏡、艾草和各種用品，街坊會說閒話，也能猜碗、釣魚。左邊是城隍廟，求籤、上香、換紙錢。右邊是縣衙，可以查戶籍。左邊走到底的柵門通往亂葬崗。有些住客白天會出門。</p><h3>錢</h3><p>住客付房錢，每天要扣伙食。第三、六、九夜後的早上縣衙來收稅，付不出來就會封樓。</p><h3>密函</h3><p>聽說樓裡藏了密函，就去那幾個地方找。找到了會知道畫皮要對哪間房下手。那一夜三更守在那裡，救得下人，也看得見是誰。</p><h3>召集和門主</h3><p>第二天起，可以在大堂櫃台召集大家，一天一次。畫皮也會指認活人，別全信。畫皮現形時可能說出門主的線索，有兩條以上就能當面指認門主。</p><h3>真相</h3><p>有些事跟你自己有關。留意大家說到你的話，疑點會記在住客簿的「真相」裡，夠了就能往下查。查到最後，第十二夜來叩門的人會不一樣。</p>
<h3>好感與託付</h3><p>好感夠了，客人會託你辦事。辦成了，他會私下告訴你誰可疑。</p><div class="row"><button data-x>關閉</button></div>`;
