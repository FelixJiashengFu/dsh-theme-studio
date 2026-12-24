# 节日画卷 · Festival artwork

24 个节日，每个一幅夜景、一幅日景。所有画面都由这里的 Python 脚本建模、布光并用 Blender Cycles 渲染，没有使用外部素材、照片或图像生成模型。

| 文件 | 作用 |
| --- | --- |
| `scenes/<节日 ID>.py` | 场景本身；同一份脚本用 `dark` 或 `light` 渲染夜景或日景 |
| `shapes.py` | 花瓣、烛火、水面、屋檐、针叶、侵蚀地形等造型 |
| `kit.py` | 渲染设置、材质、噪声与调色 |
| `render.py` | 渲染并调色，母版写入 `art/out/`（不入库） |
| `bake.py` | 由母版生成 `assets/festivals/*.webp`，并更新 `src/festival-art.js` |

```sh
python3.13 -m venv .venv && .venv/bin/pip install bpy==5.3.1 numpy scipy pillow shapely scikit-image
.venv/bin/python art/render.py eid --size 800x450 --samples 20   # 先看小样
.venv/bin/python art/render.py                                   # 全部 48 幅，2560×1440
.venv/bin/python art/bake.py art/out .
npm run build && npm test
```

在 4 核 CPU 上，小样约需半分钟，成品每幅约需 2–10 分钟，圣诞因为针叶多，约需 25 分钟。

小样看不出细节毛病。改完场景后，可以设置 `CROP=x0,x1,y0,y1`（占画面的比例，y 向上）直接运行场景脚本，只渲染一小块原尺寸画面。

`bake.py` 为每幅画生成三个文件：

- **home**：原图。Antigravity 首页的问候语落在画面中部，脚本会实测对比度，并选出能保住 4.5:1 的最高不透明度。
- **chat**：柔焦、压暗、清出阅读栏，再逐像素收敛，直到次要文字对比度不低于 4.5:1。它按主题当前的底色烘焙，所以改动节日配色后必须重新运行，测试会检查这一点。
- **card**：展台用的小图。

## English

Every festival has a night and a day picture, modeled, lit, and rendered in Blender Cycles by the scripts in this folder. No stock assets, photos, or image generators are involved. Run `render.py` for PNG masters, then `bake.py` to write the shipping WebP files and `src/festival-art.js`. Chat pictures are muted against the current theme colors, so bake again after changing a festival palette; the tests check for this.
