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

## 全新建模（帶骨架，目前只有阿福）

`models/afu.glb` 是從頭雕出來的模型：約 17.8 萬面、49 根骨頭（含手指、眼皮）、10 個動作，可直接匯入 Blender、Unity、Unreal。遊戲內由 `js/actor.js` 載入，角色模型頁的「阿福（全新建模）」可以看動作、骨架與網格；大堂試走時阿福也用這個模型。門口盤查仍用原畫浮雕版。

產生方式（Python 3，需要 numpy、scipy、opencv-python-headless、scikit-image、fast-simplification、xatlas、numba）：

- `tools/model/sculpt.py`：雕塑、減面、展 UV、GLB 輸出工具。
- `tools/model/afu_form.py`：形體與頭髮。`afu_paint.py`：上色，臉的筆觸取自 `art/afu_r.webp`。
- `python afu_parts.py 暫存.pkl`：塑形加上色，約 1 分鐘。
- `python afu_moves.py 暫存.pkl ../../models/afu.glb`：綁骨架、做動作、輸出。只改動作時重跑這一步即可。
