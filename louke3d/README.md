# 樓客 3D 試玩版（第一夜）
瀏覽器限制 3D 程式不能直接雙擊 `index.html` 開啟，需要本機伺服器。Windows 裝好 Python 後，雙擊 `start.bat` 即可。

- `js/main.js` 玩法與介面　`js/world.js` 場景建模　`js/figure.js` 角色網格　`js/post.js` 墨綠版畫風後製
- `js/data.js` 台詞，由 `tools/build_data.cjs` 從原作 `story.js` 產生
- `art/` 角色與手部素材，由 `tools/build_figures.py`、`tools/build_hands.py` 從原畫產生

使用的外部成果：three.js（MIT）、Real-ESRGAN（BSD-3，放大原畫）、Depth Anything V2 Small（Apache-2.0，估計深度）。後兩者只在製作素材時使用。

## 全身模型

- `js/lower.js`：裙子／褲管／鞋子的形狀與走路動作。要加新角色，在 `LOWER` 填接縫位置與身高。
- `tools/build_lower.py`：從原畫取樣產生 `ID_lr`、`ID_lf`（下半身，真人／畫皮）、`ID_b`（側面與背面）、（`ID_t` 輪廓厚度由 `build_cast.py` 產生）。
- `tools/align_chen_fake.py`：陳小六畫皮的取景與真人不同，重跑 `build_figures.py` 後要接著跑一次（只能跑一次）。

18 位都已有全身。`tools/build_cast.py` 處理其餘 16 位（每人一行設定：接縫、借用的布紋、頭髮、腰帶、手上物件），並替全部角色清理輪廓深度。順序：`build_figures.py` → `align_chen_fake.py` → `build_lower.py` → `build_cast.py`。

## 全新建模（帶骨架，18 位角色全部完成）

`models/角色.glb` 是從頭雕出來的模型，含手指、眼皮等骨頭與 10～13 個動作，可直接匯入 Blender、Unity、Unreal。遊戲內由 `js/actor.js` 載入，角色模型頁預設就是這一套，可以看動作、骨架與網格，也能切回門口浮雕版；大堂試走也用這些模型。門口盤查仍用原畫浮雕版。記憶體裡最多留六位，太久沒看的會自動釋放。新增角色時，把 GLB 放進 `models/`，並在 `js/actor.js` 的 `ACTORS` 加一行。

- 阿福：約 17.8 萬面、49 根骨頭。
- 蘇姑娘 25.8 萬面、沈姑娘 26.3 萬面、葉姑娘 24.8 萬面、秦嬸 27.0 萬面、王嫂 23.6 萬面、啞姑 24.3 萬面，各 70～78 根骨頭。
- 老周 27.7 萬面、柳先生 22.5 萬面、婦人 23.3 萬面、郎中 25.9 萬面、韓捕快 24.5 萬面、雲道長 26.4 萬面、錢婆婆 25.4 萬面、石頭 26.0 萬面、何老闆 29.2 萬面、陳小六 23.3 萬面、顧老 25.0 萬面，各 68～76 根骨頭。
- 裙襬、大袖與長髮有自己的骨頭，擺動是先算好物理再存進動作裡，所以在任何引擎播放都一樣。

產生方式（Python 3，需要 numpy、scipy、opencv-python-headless、scikit-image、fast-simplification、xatlas、numba；在 `tools/model/` 執行）：

- 共用：`sculpt.py`（雕塑、減面、展 UV、GLB 輸出）、`body.py`（手臂、手、貼頭髮束）、`paintkit.py`（筆觸、墨線、布紋）、`posekit.py`、`rig.py`（骨架與手腳求解）。
- 角色共用：`face.py`（臉、鼻梁、脖子、領口）、`drape.py`（裙襬、大袖、長髮的擺動）、`gown.py`（衣裙與髮型的形體）、`gown_paint.py`（上色）、`gown_wear.py`（骨架權重、道具與共用動作）。`man.py` 再補上男子的身形、鬍鬚、梳髻與亂髮、拱手等動作。
- 角色專屬：阿福、蘇姑娘是 `角色_form.py`（形體與頭髮）加 `角色_paint.py`（上色，臉的筆觸取自 `art/`），`su_wear.py` 是蘇姑娘的琵琶與動作；沈姑娘、葉姑娘、秦嬸、王嫂、啞姑和其餘 11 位各只有一個檔案（例如 `shen.py`、`han.py`），服裝規格、配色、道具和專屬動作都寫在裡面。
- `python parts.py 角色 暫存.pkl`：塑形加上色，每位數分鐘。想先看草稿可設環境變數 `DRAFT=1.7`，解析度較低、不到一分鐘。
- `python moves.py 角色 暫存.pkl ../../models/角色.glb`：綁骨架、做動作、輸出。只改動作時重跑這一步即可。

