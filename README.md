# Liquid Glass UI for Antigravity (`agy-liquid-glass-input`)

> **Global Apple Liquid Glass UI & 165Hz Motion Suite for Google Antigravity**  
> **Version**: `2.0.0` · **Zero External npm Dependencies** · **Zero `app.asar` Modification** · **165Hz GPU-Optimized** · **License**: MIT

将 Google Antigravity 全局界面升级为克制统一的 **Apple Liquid Glass (macOS Tahoe / visionOS)** 光学玻璃质感——覆盖悬浮输入框、左侧边栏、顶部导航与折叠工具栏、设置弹窗、对话气泡与代码块、全局搜索命令面板（FastPick）、右键菜单与弹窗气泡、Toast 通知、右侧分屏工作台、Swarm 总览、内置浏览器栏、终端头部、插件市场与自动化页，并内置 **Shadow DOM 独立悬浮控制中心**、**11 栏 Studio 设置面板** 与 **6 套精选预设**。

---

## 一键下载即用（Quick Start）

> **前置要求**：已安装 **Node.js `>= 18.18.0`**（推荐 Node 20 / 22 LTS；零第三方依赖，**无需 `npm install`**）。

### Windows（双击一键部署 — 无需 Git 也可直接用）

**方式 A — 下载 ZIP 直接用（最简单）**：
1. 在 GitHub 页面点击 **`Code` → `Download ZIP`** 并解压到任意文件夹；
2. 进入解压目录，**双击运行 `install.bat`**！

**方式 B — Git 克隆部署**：
```powershell
git clone https://github.com/Bing4528/agy-liquid-glass-input.git
cd agy-liquid-glass-input
.\install.bat
```

`install.bat`（或 `npm run setup`）会自动完成以下全部步骤：
- 自动编译运行时、Userscript 与 Sidecar Studio 面板；
- 以真实目录安全部署插件至 `~/.gemini/config/plugins/agy-liquid-glass-input`；
- 自动为桌面 / 开始菜单 / 任务栏固定的 `Antigravity` 快捷方式安全补齐 `--remote-debugging-port=9339`（已有则跳过，绝不修改 `app.asar`）；
- 若 Antigravity 已开启调试端口运行，**秒级热挂载立即生效**；若尚未开启，重启一次 Antigravity 即可由内置后台 Sidecar（`restart_policy: always`）永久自动挂载。

### macOS / Linux（一行命令部署）

```bash
git clone https://github.com/Bing4528/agy-liquid-glass-input.git
cd agy-liquid-glass-input
chmod +x install.sh uninstall.sh
./install.sh
```

> **macOS 启动提示**：首次启用时通过 `open -a "Antigravity" --args --remote-debugging-port=9339` 启动一次即可（本插件严格遵守无侵入原则，不篡改 `.app` 签名与系统文件；若 Antigravity 已生成 `DevToolsActivePort` 也会自动发现端口）。

---

## 搭配 Obsidian Prism 使用，效果更好

本插件与 [**Obsidian Prism**](https://github.com/RMvdesi/obsidian-prism)（Antigravity 的光学 UI 与动效套件：四档弹簧编排、日光水晶主题、512K 上下文遥测瓶、推理强度滑杆）是互补关系，**两个一起装，效果最好**：

- **Obsidian Prism 负责「动」**：流式输出编排、主题与氛围、模型选择器、上下文遥测；
- **Liquid Glass UI 负责「质感」**：全局液态玻璃材质、边缘折射透镜、悬浮输入框与侧栏、设置弹窗三层毛玻璃、FastPick 与工作台玻璃化；
- 两者已做过联合性能调优：切换会话时双方对 `<html>` / `<body>` 的样式写入、强制回流与属性删除已统一收敛到帧开始批量处理，避免互相打架造成的卡顿，视觉与动效 100% 保留。

推荐安装顺序：先装 Obsidian Prism，再双击本插件的 `install.bat` 一键部署；如再配合动态壁纸类插件，玻璃组件会实时折射背景画面，质感再上一个台阶。

---

## 全局液态玻璃覆盖清单

| 模块 | 覆盖的 Antigravity 原生界面与动画 | 性能设计 |
| :--- | :--- | :--- |
| **1. 悬浮聊天输入框** | 曲面 SVG 边缘透镜折射、1px 菲涅尔高光边棱、GPU `translate3d` 流光动画、光标跟随柔光、智能内容高度/宽度自适应、底层文字自动极透明透视、发送微弹动画 | 流光迁移至 `::before` GPU 合成线程；`ResizeObserver` 缓存、单调滚动剪枝与切换静默窗消除回流 |
| **2. 左侧边栏与导航** | 悬浮圆角毛玻璃侧栏、顶部 5 图标对齐、粘性分组标题、可拖拽纵向液态胶囊透镜 + 邻项融合桥 + 速度拉伸形变 | 侧栏与菜单栏胶囊透镜均运行于隔离 Shadow DOM（0 Light-DOM 变更）；点击切会话零回流选中态更新，仅真实拖拽提升 SVG 折射 |
| **3. 顶栏、右中菜单胶囊与折叠工具栏** | 右中垂直悬浮菜单胶囊 + Shadow DOM 滑动透镜、两层等速线性跑道折叠右工具栏（展开玻璃先行，收起图标先行，永不悬空）、顶部/底部可拖拽液态会话切换栏 | 纯 `translate3d` / `width` 线性时钟驱动，配置/尺寸签名 Diff 跳过一切无变化 DOM 写入 |
| **4. 统一三层毛玻璃设置弹窗** | 外窗 Tier-1 折射毛玻璃 + 光标追光、左侧栏 Tier-2 烟熏毛玻璃 + Shadow DOM 165Hz 拖拽导航透镜、分段控件弹簧胶囊、双 A/B 关键帧无回流切页动画 | 36 KB 设置样式仅在打开弹窗时按需懒加载；剔除右栏 50+ 无效嵌套 `backdrop-filter`；内置宿主排版记忆化与幂等 DOM 守卫，切页 DOM 变更降 99% |
| **5. 对话流、代码块与制品卡片** | 用户/队友液态气泡、附件/提及微胶囊、步骤计划卡 (`step-plan`)、工具/思考折叠胶囊、代码块 (`<pre>`)、Markdown 表格、引用块、制品/变更文件/权限确认/问答卡片、悬浮回底胶囊、珍珠半透滚动条 | 列表项采用无离屏 RenderPass 光学渐变玻璃 + `contain: layout style`，长对话滚动锁定 165 FPS |
| **6. 全局弹窗、FastPick、气泡与通知** | `Ctrl+K` 命令面板 (`fastpick`) / Spotlight、确认/媒体/MCP/凭据弹窗、底部抽屉 (`bottom-sheet`)、模型与权限选择器、右键菜单、悬浮卡片、Tooltip、Toast 通知弹簧滑入、语音浮窗 | 仅浮层根节点启用毛玻璃；GPU-only `opacity + transform` 绽放动效；打开弹窗自动暂停底层流光并联动收起底部会话栏 |
| **7. 右侧分屏工作台、浏览器与终端** | 右侧辅助分屏标签、制品编辑器顶栏、Side-Question 抽屉、迷你悬浮输入框、Swarm/Subagent 总览卡片、内置浏览器地址栏、PDF 悬浮工具栏、底部终端顶栏与侧栏 | 严格保护 `<webview>`、Monaco 与 xterm 原生渲染画布零干扰 |
| **8. 插件市场、自动化与全局氛围底景** | 插件/扩展卡片、MCP/Sidecar 行、自动化调度页、欢迎页提示卡、全局分段控件弹簧胶囊；内置静态深/浅色氛围光场底景（检测到 `agy-wallpaper-engine` 时自动无缝让位） | 0% 待机 CPU；全局 **`0` 条 `:has()`**、**`0` 条通配 `*`** 选择器 |

---

## 165Hz 性能工程实测（全视觉与动效 100% 保留）

在 `165 Hz` 显示器（`1707×1019 @ 1.5x DPR`）开启 `Ultra Liquid` + `高质量` 模式下实测：

- **主界面交互（鼠标滑动 + 长对话滚轮滚动）**：`99.5 FPS → 151.6 FPS`（P95 `36.5 ms → 12.1 ms`，Max `127.2 ms → 24.3 ms`，`>33ms` 掉帧与 `>50ms` LongTasks 全部清零，V8 主线程空闲余量提升 **85 倍**）。
- **打开设置弹窗 & 连续切换 15 个设置分页**：打开帧率 `36.4 FPS → 111.7～118.4 FPS`（P95 `96.8 ms → 12.0 ms`），原生分页切换 `34～74 FPS → 124～157 FPS`，弹窗内 `backdrop-filter` 从 `51` 层降至 `2` 层，单次切页 DOM 变更数从 `4,600+` 降至 `14～38`（**-99%**）。
- **切换会话窗口（插件净开销）**：优化后插件引入的 `Layout` 耗时、`getBoundingClientRect` 调用、`innerText` 同步回流与 `<html>` 属性写入全部压至 **`0`**，透镜 Light-DOM 变更从 `140+` 降至 **`0`**。

---

## 控制面板与快捷键

- **打开 Studio 完整设置面板**：在 Antigravity 右侧辅助栏打开 **Liquid Glass UI**（`sidecar://agy-liquid-glass-input/liquid_glass_studio/`），或在悬浮控制中心点击 **「完整设置面板」**。
- **6 套内置苹果原厂风格预设**：`Apple Dark Glass`、`Apple Light Glass`、`Crystal Clear`、`Frosted Glass`、`Ultra Liquid`、`Minimal Glass`，支持自定义预设保存、改名、删除与 JSON 导入导出。
- **全局快捷键**：

| 快捷键 | 功能 |
| :--- | :--- |
| `Ctrl + Alt + G` | 唤起 / 展开 / 收起 Shadow DOM 独立悬浮控制中心 |
| `Ctrl + Alt + Shift + L` | 紧急一键停用并 100% 还原 Antigravity 原生界面 |

---

## 常用 CLI 与排查命令

```bash
npm run setup              # 一键构建 + 安装插件 + 配置快捷方式 + 实时热挂载（支持 --port 9339 / --no-autostart）
npm run doctor             # 一键体检（Node 版本、构建产物、安装目录、禁用状态、Sidecar 与 CDP 连接）
npm run status             # 查看 CDP 端口发现与当前挂载状态
npm run attach             # 手动强制重载并挂载到运行中的 Antigravity
npm run detach             # 立即卸载运行时并还原原生界面
npm run studio             # 独立在本地浏览器启动 Studio 与多对话模拟工作台
npm run enable-autostart   # 仅配置快捷方式 --remote-debugging-port=9339
npm run disable-autostart  # 还原快捷方式启动参数
npm test                   # 运行全量测试（单元测试 + Sidecar 集成 + 真实 Chrome E2E，E2E 需 Node >= 22）
```

### 常见问题排查（FAQ）

1. **运行 `install.bat` 后界面没有立刻变玻璃？**
   - 如果 Antigravity 在安装前已启动且未带 `--remote-debugging-port=9339`，请**完全退出并重新从桌面/开始菜单/任务栏快捷方式打开一次 Antigravity**；也可运行 `npm run doctor` 查看具体连接状态。
2. **端口冲突怎么更换调试端口？**
   - 运行 `node scripts/setup.mjs --port 9229` 即可切换为自定义端口并同步写入配置与快捷方式。
3. **之前在插件管理器里手动禁用过怎么办？**
   - 在 Antigravity 插件管理器中重新启用 **Liquid Glass UI** 即可；`npm run setup` 与 `npm run doctor` 也会自动检测并提示。

---

## 干净卸载（Zero Residue）

- **Windows**：双击运行 **`uninstall.bat`**（自动卸载运行时、还原快捷方式参数并移除插件目录）。
- **macOS / Linux**：运行 **`./uninstall.sh`**。
- 如需连同个人配置与自定义预设一并彻底清除，附加 `--purge-data` 参数：
  ```bash
  node scripts/uninstall-local.mjs --purge-data
  ```

---

## 安全声明与开源协议

本项目为独立开源社区插件，与 Google LLC 无隶属或官方背书关系。本插件坚持**零 `app.asar` 文件修改**、**零外部 npm 依赖**、**纯本地回环（`127.0.0.1`）strict-CORS 鉴权通信**，采用 [MIT License](./LICENSE) 开源发布。
