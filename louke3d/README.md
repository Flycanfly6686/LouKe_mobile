# 樓客 3D 試玩版（十二夜）
瀏覽器限制 3D 程式不能直接雙擊 `index.html` 開啟，需要本機伺服器。Windows 裝好 Python 後，雙擊 `start.bat` 即可。

- `js/main.js` 玩法與介面　`js/world.js` 場景建模　`js/zones.js` 把各處接成一張地圖　`js/actor.js` 角色模型　`js/hands.js` 門口的雙手特寫　`js/post.js` 墨綠版畫風後製
- `js/rooms.js` 灶房、客房、後院、柴房　`js/day.js` 白天的玩法　`js/night.js` 三更巡樓　`js/quests.js` 個人託付　`js/rules.js` 難度　`js/tips.js` 教學提示與玩法說明　`js/audio.js` 配樂與音效　`js/sound.js` 有位置的聲音　`js/crowd.js` 找路、走動、各人的作息　`js/autoq.js` 自動畫質　`js/lod.js` 遠近精細度
- `js/day_data.js` 白天的台詞，由 `tools/build_day.cjs` 從原作 `story.js` 產生
- `js/data.js` 台詞，由 `tools/build_data.cjs` 從原作 `story.js` 產生
- `art/` 標題字與雙手特寫，由 `tools/build_hands.py` 從原畫產生
- `tools/art/` 放大過的角色原畫（`ID_r` 真人、`ID_f` 畫皮），遊戲不會載入，只在重建模型的臉時使用。由 `tools/build_figures.py` 產生；同資料夾的其他圖和 `build_lower.py`、`build_cast.py`、`align_chen_fake.py` 是早期浮雕版用的，現在已經沒有用到

使用的外部成果：three.js（MIT）、meshoptimizer（MIT，減面與索引解碼）、Real-ESRGAN（BSD-3，放大原畫）、Depth Anything V2 Small（Apache-2.0，估計深度）。後兩者只在製作素材時使用。

## 玩法流程

一局十二夜。前八夜陸續有十五個客人叩門，盤查後決定開不開門；被擋在門外、趕走或自己離開的人，過幾夜可能回來，不一定還是本人。三更可以提燈巡樓，或睡覺。清晨收房錢、付伙食，第三、六、九夜後的早上收稅。白天有 8 次行動（尋常難度），用掉一半進入午後，用完或按「入夜」就天黑。第十一夜前吃團圓飯，第十二夜攻城，依結果有十五種結局。畫皮多過活人就屠樓。每次天亮、入夜自動存檔（瀏覽器的 localStorage）。
- 主線在 `js/chapter.js`：派人、回頭客、收稅、密函預告、召集指認、門主、團圓飯、攻城夜。台詞在 `js/story_data.js`，由 `tools/build_story.cjs` 從原作 `story.js` 產生。難度數值在 `js/rules.js`。
- 四層真相在 `js/truth.js`：疑點從閒聊、住客簿、香灰、巡樓等處撿來，湊夠就往下查；秦嬸、沈姑娘、葉姑娘、王嫂各有一場戲，查到第四層時第十二夜改由門主來叩門，有四種結局。亂葬崗場景和沒有臉的人在 `js/grave.js`。
- 鎮上在 `js/town.js`（場景）和 `js/errand.js`（活動）：推開大堂的大門就是市集，穿過牌樓是渡口，同一張地圖。小七賣貨、餛飩攤的閒話、猜碗、余老篙、釣魚、第十天最後一班船。台詞在 `js/errand_data.js`，同樣由 `tools/build_story.cjs` 產生。小七和余老篙的模型在 `tools/model/xiaoqi.py`、`yu.py`，輸出時用 `DRAFT=1.34` 省容量。

- 畫皮在大堂裡大多看不出來，約三分之一會一直盯著你（`dtell: 'stare'`），其他要靠奉茶、打聽、旁聽、觀察找出來。
- 白天可以走到大堂、二樓、三間客房、灶房、後院、柴房。灶房看得到幾碗飯沒人動過，也就是樓裡有幾張畫皮；秦嬸在灶房，要買銅鎖、硃砂符去那裡找。
- 大堂、二樓、客房、灶房、後院、柴房是同一張地圖（`js/zones.js`），用門相連，走過去不切換畫面。只畫看得到的區塊；燈光由固定數量的燈輪流使用，只點附近的。走近門口會先載入門後的人，走遠就關門收掉。二樓房門關著時可以貼門偷聽；進房可以翻行李，本人在場不行。
- 電腦操作：滑鼠轉視角，按住 Alt 浮出游標，左鍵或 E 互動，Q 偷聽，B 住客簿，N 入夜或回房。游標鎖不住時（例如嵌在別的網頁裡）改用移動量，貼到畫面邊緣會繼續轉。
- 後院從灶房右邊的門出去，井邊的濕腳印每天可以追一次，七成停在畫皮住的那間。柴房在後院角落，關起來的人都在裡面：可以聽辯解、觀察、貼符、放出來；已經現形的可以問牠樓裡還有誰，七成是實話。
- 三更可以提燈巡樓（`js/night.js`）：借用白天的走動和開門，`nightify` 把場景熄燈，投影的那盞燈改當手上的燈籠。燈油時間在 `rules.js`，事件間隔在 `NIGHT`；事件有 calm 睡不著的人、peel 畫皮換臉、take 有人要被換掉。鋪位在 `rooms.js` 的 `SLEEP`。
- 難度（平靜、尋常、兇險）開局時選，跟著存檔走，數值都在 `js/rules.js`。教學卡第一次遇到時才出現，文字在 `js/tips.js` 的 `T`。
- 聲音全部由程式合成，沒有音檔。曲子在 `js/audio.js` 的 `THEMES`；每個地點的雨聲、回音、地面在 `js/sound.js` 的 `PL`，住客動作的聲音在 `DOING`，開門、鎖鍊、打更在 `ONE`。
- 18 件個人託付（`js/quests.js`）：台詞與步驟由 `tools/build_day.cjs` 從原作取出。`SPOT` 是要去的地點，`PROPS` 是留在場景裡的東西，`VIG` 是完成時的演出（誰站哪裡、做什麼動作、鏡頭怎麼走）。葉姑娘的託付是友情版，不放戀愛選項。
- 誰在哪裡：`js/day.js` 的 `assign`。誰的行李放哪一間：`LODGE` 與 `story.js` 的 `room`。
- 新增站位或障礙：大堂在 `js/world.js` 的 `STATIONS`、`SOLID`，二樓在 `UPSTATIONS`、`UPSOLID`，其他地方在 `js/rooms.js` 各場景的 `stations`、`solid`。每個人會做什麼：`js/crowd.js` 的 `DO`。
- 畫質預設「自動」：依實際流暢度升降，設定裡可以改成固定。

## 畫皮

畫皮和真人共用同一個 3D 模型。`js/fake.js` 把臉換成畫皮的臉、衣服與手指發黑、頸子加上縫線；撕臉皮時另外疊一層真人的臉皮，從額頭捲下來，最後拎在手上。`角色.fake()` 下載資料，`fk.set(1)` 直接變成畫皮，`fk.peel(場景)` 演出撕臉皮。用在：大堂貼硃砂符、噩夢、結局的大堂、角色模型頁。

- `models/fake/角色.webp`、`.json`：畫皮的臉與對位資料，由 `tools/model/fake.py 角色` 從 `tools/art/角色_f.webp` 產生。五官位置標在程式裡的 `LM_`。
- `models/fake/角色.bin`：三個動作（peel 撕、hold 拎著、lurk 垂手歪頭），由 `tools/model/fakeclip.py 角色` 產生。

## 全新建模（帶骨架，18 位角色全部完成）

城隍廟和縣衙的場景在 `js/civic.js`，亂葬崗在 `js/hill.js`，三處能做的事都在 `js/shrine.js`；黑子的行為在 `js/dog.js`，牠的四足模型由 `tools/model/dog.py` 產生（塑形、骨架、上色、動作自成一支）。

網頁版用的是壓縮過的 `models/角色.mdl`（約原檔的三成七，`js/pack.js` 解開），由 `MESHOPT=套件資料夾 node tools/pack_models.mjs --check` 從 `.glb` 產生，不放進版本庫；沒有 `.mdl` 時遊戲會直接讀 `.glb`。

`models/角色.glb` 是從頭雕出來的模型，含手指、眼皮等骨頭與 10～13 個動作，可直接匯入 Blender、Unity、Unreal。遊戲內由 `js/actor.js` 載入，門口、大堂、噩夢、結局和角色模型頁都用這一套，展示頁可以看動作、骨架與網格。記憶體裡最多留八位，太久沒看的會自動釋放。新增角色時，把 GLB 放進 `models/`，並在 `js/actor.js` 的 `ACTORS` 加一行。

- 阿福：約 17.8 萬面、49 根骨頭。
- 蘇姑娘 25.8 萬面、沈姑娘 26.3 萬面、葉姑娘 24.8 萬面、秦嬸 27.0 萬面、王嫂 23.6 萬面、啞姑 24.3 萬面，各 70～78 根骨頭。
- 老周 27.7 萬面、柳先生 22.5 萬面、婦人 23.3 萬面、郎中 25.9 萬面、韓捕快 24.5 萬面、雲道長 26.4 萬面、錢婆婆 25.4 萬面、石頭 26.0 萬面、何老闆 29.2 萬面、陳小六 23.3 萬面、顧老 25.0 萬面，各 68～76 根骨頭。
- 裙襬、大袖與長髮有自己的骨頭，擺動是先算好物理再存進動作裡，所以在任何引擎播放都一樣。

產生方式（Python 3，需要 numpy、scipy、opencv-python-headless、scikit-image、fast-simplification、xatlas、numba；在 `tools/model/` 執行）：

- 共用：`sculpt.py`（雕塑、減面、展 UV、GLB 輸出）、`body.py`（手臂、手、貼頭髮束）、`paintkit.py`（筆觸、墨線、布紋）、`posekit.py`、`rig.py`（骨架與手腳求解）。
- 角色共用：`face.py`（臉、鼻梁、脖子、領口）、`drape.py`（裙襬、大袖、長髮的擺動）、`gown.py`（衣裙與髮型的形體）、`gown_paint.py`（上色）、`gown_wear.py`（骨架權重、道具與共用動作）。`man.py` 再補上男子的身形、鬍鬚、梳髻與亂髮、拱手等動作。
- 角色專屬：阿福、蘇姑娘是 `角色_form.py`（形體與頭髮）加 `角色_paint.py`（上色，臉的筆觸取自 `tools/art/`），`su_wear.py` 是蘇姑娘的琵琶與動作；沈姑娘、葉姑娘、秦嬸、王嫂、啞姑和其餘 11 位各只有一個檔案（例如 `shen.py`、`han.py`），服裝規格、配色、道具和專屬動作都寫在裡面。
- `python parts.py 角色 暫存.pkl`：塑形加上色，每位數分鐘。想先看草稿可設環境變數 `DRAFT=1.7`，解析度較低、不到一分鐘。
- `python moves.py 角色 暫存.pkl ../../models/角色.glb`：綁骨架、做動作、輸出。只改動作時重跑這一步即可。
- 重建過形體（頂點變了）的角色，要再跑 `MESHOPT=meshoptimizer套件資料夾 node ../build_lod.mjs 角色`，更新 `models/lod/角色.bin`。

