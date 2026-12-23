# 主题工作室 · Theme Studio 3.0

DSH 左侧栏 **主题**：全界面双模式调色工坊。内置 **24 款** 经 WCAG AA 对比度校验的双模式预设，支持 **浅深分搭双主题**、**三色自动合成自定义主题**、**三场景实时样张**、**100+ 项 DSH 全界面与代码语法高亮令牌接管**，以及安全 JSON / CSS 导入导出。

## 核心能力

1. **24 款精选主题库 + 我的主题**：保留原有 16 款全部 ID（含默认、暖阳橙、森林静绿、午夜霓虹、像素街机等），新增 8 款高辨识度风格——**京都抹茶、北欧峡湾、赤陶暖泥、薰衣草暮、焦糖代码、赛博翡翠、建筑蓝图、水墨宣纸**。支持中英文名称、氛围标签与 `#十六进制` 搜索（快捷键 `/`）、分组筛选、星标收藏与**最近使用**快捷栏。
2. **全界面深度着色（100+ 项 DSH 官方令牌）**：通过 `ctx.theme.overrideTokens` 统一接管底色层次、聊天气泡、主输入框、卡片、悬停态、菜单与下拉选择器、侧栏激活项与毛玻璃控件、滚动条、提示条，以及 **Shiki 代码块语法高亮**（`--shiki-token-*`），随 DSH 浅色/深色自动切换，恢复默认或停用插件时彻底清理。
3. **三场景双色实时样张 + WCAG 对比度仪**：可在 **对话与代码**、**卡片与控件**、**色板与对比度** 三个场景间切换，实时标注当前宿主模式，查看主文字、次要文字与强调色的精确对比度（AA / AAA），并在色板视图点击任意色块复制色值。
4. **三分区调色工作台（配色 / 样式 / 工坊与分享）**：
   - **配色**：强调色取色器、7 组自动生成的和谐色推荐豆、浅/深生效色值与对比度透明读数、色彩浓度（极简素雅 / 柔和 / 标准 / 浓郁）、高对比增强（AAA 7:1）与代码语法风格（自动 / 随主题 / 鲜明 / 极简）。
   - **样式**：圆角尺度、边角曲率（`--dsw-corner-shape`：平滑 / 超椭圆 / 切角）、界面字体（沿用 / 无衬线 / 衬线 / 等宽）、侧栏层次（主题色 / 融合底色 / 高区分）与工作室间距。
   - **工坊与分享**：**浅深分搭双主题**（例如白天用水墨宣纸、入夜切深空 OLED）、**三色合成自定义主题**（自动补齐通过 WCAG AA 验证的 13 项浅/深角色色，最多保存 24 套）、一键复制/下载 JSON 配方、复制 CSS 变量，以及严格校验的 JSON 导入。
5. **安全试用与顺滑回退**：**试用到全局** 仅在内存生效，按 `Escape`、点击 **结束试用** 或离开面板自动恢复；支持 **撤销 / 重做**（`Cmd/Ctrl+Z`）与 **换个灵感** 随机探索；**恢复 DSH 默认** 仅撤下本插件覆盖层，保留全部收藏与自定义主题。

## 构建与安装

目标环境：DeepSeek Harness `0.3.0-rc.4`。零运行时依赖、零网络访问、不劫持 DSH 自身的浅色/深色/跟随系统设置。

```sh
npm run build
node --check client.js
npm test
npm pack --dry-run --ignore-scripts
npm pack --ignore-scripts
```

用 DSH **插件 → 添加插件** 安装生成的 `local-theme-studio-3.0.0.tgz`。从 1.0 或 2.0 升级时，保留原 `.tgz` 归档，通过插件管理器卸载旧版后再安装 3.0。3.0 自动读取并迁移 1.0（`theme-studio:style`）与 2.0（`theme-studio:preferences:v2`）的偏好设置并写入新键 `theme-studio:preferences:v3`，绝不覆盖旧键，需要回退旧版时原配置依然完好。

## English

Open **Themes** in the DeepSeek Harness sidebar to explore **24 WCAG-verified light-and-dark presets** (16 originals + 8 new themes: *Kyoto Matcha, Nordic Fjord, Terracotta, Lavender Dusk, Monokai Craft, Cyber Jade, Blueprint, Ink Wash*), **pair separate day and night presets**, or **synthesize custom palettes** from three seed colors.

- **Full-surface DSH theming (100+ official tokens)**: harmonizes surfaces, chat bubbles, composer inputs, cards, hover states, menus, sidebar active/glass controls, scrollbars, toasts, and Shiki syntax highlighting (`--shiki-token-*`) through `ctx.theme.overrideTokens`.
- **Three live preview scenes**: switch between *Chat & Code*, *Cards & UI*, and *Palette & WCAG* (click any swatch to copy hex) with live WCAG contrast badges and active host scheme detection.
- **Tabbed Atelier Tuner**: tune accent harmonies, surface saturation, AAA contrast boost, code syntax style, corner radius & curvature (`--dsw-corner-shape`), typography, sidebar finish, split day/night pairing, custom palette creation (up to 24 saved), Undo/Redo (`Cmd/Ctrl+Z`), and strict JSON/CSS export & import.
- **Safe, offline, reversible**: **Try across DSH** stays in memory and reverts on `Escape`, **End trial**, or navigating away. **Restore DSH default** retracts only Studio’s overrides while preserving favorites and custom themes. Reads v1 and v2 preferences without overwriting them.
