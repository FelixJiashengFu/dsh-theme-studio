# 主题工作室 · Theme Studio

DSH 左侧栏 **主题**：16 款可搜索、可收藏的预设，每款都配有浅色和深色。先看样张，再决定是否改变整个 DSH。

1. **浏览主题库**，按名称、风格筛选，或用星标收藏。点主题只更换样张。
2. 用 **双色对照** 比较浅深两版。可修改强调色、圆角及工作室间距；强调色会按浅深底色分别调整，样张显示实际用色。
3. **试用到全局** 不会保存。点 **结束试用**、按 Escape 或离开面板可恢复原外观；**应用主题** 才保存。切换样张不改变 DSH 的外观模式。间距只影响工作室的列表与样张，不改变聊天密度。
4. **恢复 DSH 默认** 只解除工作室自己的覆盖，保留收藏。停用插件后不再覆盖外观；重新启用后仍可读到保存的设置。

## 构建与安装

目标环境：DeepSeek Harness `0.3.0-rc.4`。没有运行时 npm 依赖，也不联网传送偏好。

```sh
npm run build
node --check client.js
npm test
npm pack --dry-run --ignore-scripts
npm pack --ignore-scripts
```

用 DSH **插件 → 添加插件** 安装生成的 `.tgz`。当前 DSH 的本地归档没有「版本」更新入口；从 1.0.0 升级前保留原归档，在插件管理器卸载旧包，再安装 2.0.0 归档。若无法启用，新包卸载后用原归档重新安装。不要手工改写 profile 或 `node_modules`。

首次启动 2.0 会读取旧版已选的 `default`、`sunset`、`forest`、`neon` 或 `pixel`。2.0 只写新浏览器键 `theme-studio:preferences:v2`，保留 1.0 的 `theme-studio:style`；换回旧包时，旧版仍读取原来的选择。无可用浏览器存储时，工作室会提示仅当前页面有效。

## English

Open **Themes** in the sidebar. Search, filter, or star any of the 16 presets, then compare light and dark without changing the app. Tune the accent, corners, or spacing inside Studio. **Try across DSH** does not save; end it with Escape, **End trial**, or by navigating away. Choose **Apply theme** to remember the look in this browser. **Restore DSH default** retracts only Studio’s overrides and retains favorites. DSH still owns the light/dark preference.

Install the built tarball through the Plugins page, or through DSH’s `plugin_manager`. To upgrade a local 1.0 tarball, keep the original archive and uninstall it through the manager before installing 2.0. The original preference is only read, never overwritten, so it remains available if reinstalling 1.0.
