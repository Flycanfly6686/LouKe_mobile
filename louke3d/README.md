# 樓客 3D 試玩版（第一夜）
瀏覽器限制 3D 程式不能直接雙擊 `index.html` 開啟，需要本機伺服器。Windows 裝好 Python 後，雙擊 `start.bat` 即可。

- `js/main.js` 玩法與介面　`js/world.js` 場景建模　`js/figure.js` 角色網格　`js/post.js` 墨綠版畫風後製
- `js/data.js` 台詞，由 `tools/build_data.cjs` 從原作 `story.js` 產生
- `art/` 角色與手部素材，由 `tools/build_figures.py`、`tools/build_hands.py` 從原畫產生

使用的外部成果：three.js（MIT）、Real-ESRGAN（BSD-3，放大原畫）、Depth Anything V2 Small（Apache-2.0，估計深度）。後兩者只在製作素材時使用。
