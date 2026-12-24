# 主题工作室 · Theme Studio 4.1

DSH 左侧栏 **主题**：全界面双模式调色工坊。内置 **56 款** 经 WCAG AA 对比度校验的双模式预设，含圣诞、2027 春节等 **24 个节日专题**，支持 **浅深分搭双主题**、**三色自动合成自定义主题**、**四场景实时样张**、**150+ 项 DSH 令牌接管**，并能把任何一款主题带去 **Antigravity App、CLI 和 IDE**。

![圣诞雪夜主题下的「节日专题」展台](docs/festivals.webp)

## 核心能力

1. **56 款精选主题库 + 我的主题**：保留 3.0 全部 24 款的 ID 与顺序，新增 24 款节日主题，以及 8 款常驻主题——**敦煌飞天、雨过天青、朱墙金瓦、藏蓝黄铜、樱桃可乐、柠檬汽水、蒸汽波、珊瑚礁**。支持中英文名称、氛围标签与 `#十六进制` 搜索（快捷键 `/`）、分组筛选、星标收藏与**最近使用**快捷栏。
2. **全界面深度着色（150+ 项 DSH 官方令牌）**：通过 `ctx.theme.overrideTokens` 统一接管底色层次、聊天气泡、主输入框、卡片、悬停态、菜单与下拉选择器、侧栏激活项与毛玻璃控件、滚动条、提示条、文件差异、悬停卡片、JSON 树与图表，以及 **Shiki 代码块语法高亮**（`--shiki-token-*`）；DSH 0.4 的文件预览也会使用同一套代码配色。随 DSH 浅色/深色自动切换，恢复默认或停用插件时彻底清理。
3. **四场景双色实时样张 + WCAG 对比度仪**：可在 **对话与代码**、**卡片与控件**、**色板与对比度**、**Antigravity** 四个场景间切换，模拟红、绿、蓝色盲的观感，实时标注当前宿主模式，查看主文字、次要文字与强调色的精确对比度（AA / AAA），并在色板视图点击任意色块复制色值。
4. **四分区调色工作台（配色 / 样式 / 工坊与分享 / Antigravity）**：
   - **配色**：强调色取色器、7 组自动生成的和谐色推荐豆、浅/深生效色值与对比度透明读数、色彩浓度（极简素雅 / 柔和 / 标准 / 浓郁）、高对比增强（AAA 7:1）与代码语法风格（自动 / 随主题 / 鲜明 / 极简）。
   - **样式**：圆角尺度、边角曲率（`--dsw-corner-shape`：平滑 / 超椭圆 / 切角）、界面字体（沿用 / 无衬线 / 衬线 / 等宽）、侧栏层次（主题色 / 融合底色 / 高区分）与工作室间距。
   - **工坊与分享**：**浅深分搭双主题**（例如白天用水墨宣纸、入夜切深空 OLED）、**三色合成自定义主题**（自动补齐通过 WCAG AA 验证的 13 项浅/深角色色，最多保存 24 套，可重新编辑）、一键复制/下载 JSON 配方、复制 CSS 变量，以及严格校验的 JSON 导入（也接受 Antigravity App 与 CLI 主题）。
   - **Antigravity**：把样张中的主题下载为 App 插件、CLI 配色或 IDE 扩展。
5. **安全试用与顺滑回退**：**试用到全局** 仅在内存生效，按 `Escape`、点击 **结束试用** 或离开面板自动恢复；支持 **撤销 / 重做**（`Cmd/Ctrl+Z`）与 **换个灵感** 随机探索；**恢复 DSH 默认** 仅撤下本插件覆盖层，保留全部收藏与自定义主题。

## 节日专题

24 个世界重大节日，每个都有一幅日景、一幅夜景，共 48 幅 2560×1440 的三维画卷，全部由仓库里的脚本建模、布光并用 Blender 渲染（[`art/`](art/README.md)）。展台把最近的节日排在最前，显示「正在进行」或倒计时。

| 时段 | 节日 |
| --- | --- |
| 冬 | 圣诞雪夜、宽扎节、跨年烟火、里约狂欢、**丁未新春（2027 羊年）**、情人节、元宵灯会 |
| 春 | 尔德节、圣帕特里克节、诺鲁孜节、洒红节、复活节、泼水节、卫塞节 |
| 夏 | 端午龙舟、太阳祭、仲夏节、七夕星桥 |
| 秋 | 中秋月圆、排灯节、万圣夜、亡灵节、感恩节 |
| 岁末 | 光明节 |

浮动节日的日期收录到 2030 年，之后仍可使用主题，只是不再显示倒计时。农历节日以北京时间为准；尔德节采用乌姆库拉历，可能与当地见月公告相差一天。DSH 只支持颜色，画卷会出现在工作室的展台和样张中；想把它铺满背景，请导出到 Antigravity App。

## 带去 Antigravity

![朱墙金瓦主题下的主题工作室，正在预览 Antigravity 首页](docs/studio-antigravity.webp)

![敦煌飞天主题在 VS Code 内核编辑器中的效果](docs/ide-dunhuang.webp)

| 目标 | 产物 | 安装位置 | 启用方式 |
| --- | --- | --- | --- |
| **Antigravity App** 2.42+ | 主题插件，含浅、深配色、代码高亮和壁纸 | `~/.gemini/config/plugins/` | **Settings > Appearance > Preset** |
| **Antigravity CLI** 1.6.1+ | 浅、深两份原生 JSON 配色 | `~/.gemini/antigravity-cli/themes/` | 运行 `/theme` |
| **Antigravity IDE** | VS Code 颜色主题扩展 `.vsix` | 命令面板 **Extensions: Install from VSIX…** | **Preferences: Color Theme** |

**导出一款主题**：在工作室选好主题，打开「Antigravity」标签页下载。强调色、色彩浓度、对比度增强、代码高亮和浅深分搭都会带走；圆角、字体与间距只属于 DSH。

**安装整个主题库**：在仓库根目录运行（需要 Node.js 22 或更高版本）：

```sh
npm run antigravity -- install                 # 安装 App 插件与 CLI 配色
npm run antigravity -- install --only festival --lang zh   # 只装节日专题，也可填主题 ID
npm run antigravity -- install --recipe ~/Downloads/dsh-theme-neon.json
npm run antigravity                            # 生成安装包到 dist/antigravity，含 IDE 的 .vsix
npm run antigravity -- uninstall
```

App 每个插件最多加载 32 个主题，所以整个主题库会自动拆成 4 个插件。每次 `install` 都会替换上一次的选择，包括你在 `theme-studio*` 插件文件夹里的手动改动；其他插件和配色不受影响。加上 `--dry-run` 可先查看改动。

**从 Antigravity 带回 DSH**：在「工坊与分享 > 导入 JSON」中粘贴 App 插件的 `themes/*.json` 或 CLI 配色。每份文件只有一种模式，先后导入同名的浅色和深色文件，会合成一款完整的自定义主题。

## 构建与安装

目标环境：DeepSeek Harness `0.3.0-rc.4` 及以上的 0.3 版本，以及 `0.4.0-alpha.1` 及以上的 0.4 版本。已在 `0.3.0-rc.4`、`0.3.0-rc.5` 和 `0.4.0-alpha.1` 上实测。零运行时依赖、零网络访问、不劫持 DSH 自身的浅色/深色/跟随系统设置。

```sh
npm run build
node --check client.js
npm test
npm pack --dry-run --ignore-scripts
npm pack --ignore-scripts
```

用 DSH **插件 → 添加插件** 安装生成的 `local-theme-studio-4.1.0.tgz`。升级时保留原 `.tgz` 归档，通过插件管理器卸载旧版后再安装 4.1。4.1 沿用 3.0 和 4.0 的偏好设置（`theme-studio:preferences:v3`），收藏与自定义主题无需迁移；也会读取 1.0（`theme-studio:style`）与 2.0（`theme-studio:preferences:v2`）的设置，且绝不改写旧键。回退到 3.0 时，如果正在使用 4.0 新增的 32 款主题（24 款节日主题和 8 款常驻主题），会恢复为默认主题。

## English

Open **Themes** in the DeepSeek Harness sidebar to explore **56 WCAG-verified light-and-dark presets**, including a **24-festival collection**, pair separate day and night presets, or synthesize custom palettes from three seed colors. Then take any theme to **Antigravity App, CLI, and IDE**.

- **Festival collection**: Christmas, Lunar New Year 2027 (Year of the Goat), Eid, Diwali, Halloween, Hanukkah, and 18 more, each with a day and a night scene modeled and rendered in Blender at 2560×1440 ([sources](art/README.md)). The shelf lists the nearest festival first with a countdown; movable dates are included through 2030.
- **Full-surface DSH theming (150+ official tokens)**: surfaces, chat bubbles, composer, menus, sidebar, scrollbars, toasts, file diffs, hover cards, JSON trees, and Shiki syntax highlighting, all through `ctx.theme.overrideTokens`. File previews in DSH 0.4 use the same syntax colors.
- **Four live preview scenes**: *Chat & Code*, *Cards & UI*, *Palette & WCAG*, and *Antigravity*, with contrast badges and protanopia, deuteranopia, and tritanopia simulation.
- **Tabbed tuner**: accent harmonies, surface saturation, AAA contrast boost, code syntax style, corners, typography, sidebar finish, day and night pairing, editable custom themes (up to 24), undo and redo, and strict JSON/CSS export and import.
- **Safe, offline, reversible**: **Try across DSH** stays in memory and reverts on `Escape`, **End trial**, or navigating away. **Restore DSH default** retracts only Studio’s overrides.

### Use a theme in Antigravity

| Target | You get | Install | Turn it on |
| --- | --- | --- | --- |
| **Antigravity App** 2.42+ | Theme plugin with light and dark palettes, syntax colors, and wallpapers | Unzip into `~/.gemini/config/plugins/` | **Settings > Appearance > Preset** |
| **Antigravity CLI** 1.6.1+ | Two native JSON color schemes | Unzip into `~/.gemini/antigravity-cli/themes/` | Run `/theme` |
| **Antigravity IDE** | VS Code color theme extension (`.vsix`) | **Extensions: Install from VSIX…** | **Preferences: Color Theme** |

Download one theme from the **Antigravity** tab, or install the whole library with Node.js 22 or later:

```sh
npm run antigravity -- install     # App plugin and CLI schemes
npm run antigravity -- install --only festival
npm run antigravity                # packages in dist/antigravity, including the IDE .vsix
npm run antigravity -- --help
```

The App loads at most 32 themes per plugin, so the full library is split into four. Each `install` replaces the previous one, including manual edits inside the `theme-studio*` plugin folders. Other plugins and schemes are left alone.

To bring an Antigravity theme into DSH, paste its App or CLI JSON under **Mix & Share > Import JSON**. Import the light and dark files of one theme in turn to combine them.

### Install in DeepSeek Harness

Theme Studio 4.1 supports DeepSeek Harness 0.3 from `0.3.0-rc.4` and 0.4 from `0.4.0-alpha.1`. It has been tested on `0.3.0-rc.4`, `0.3.0-rc.5`, and `0.4.0-alpha.1`. It has no runtime dependencies and makes no network requests.

1. Download `local-theme-studio-4.1.0.tgz` from the release, or build it with `npm run build` and `npm pack --ignore-scripts`.
2. To upgrade, remove the old version in the DSH plugin manager first. Preferences, favorites, and custom themes from 3.0 and 4.0 are kept.
3. In DSH, add the `.tgz` file from the **Plugins** page.

If you go back to 3.0 while using one of the 32 themes added in 4.0, DSH returns to the default theme.
