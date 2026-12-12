# Liquid Glass UI (`agy-liquid-glass-input`) — v2.0.0 测试与验收报告

- **项目**：`agy-liquid-glass-input`（Liquid Glass UI）`v2.0.0`
- **设计主方向**：Apple Liquid Glass (macOS Tahoe / visionOS 光学玻璃体系)
- **测试环境**：Windows · Node.js `v24.22.0` · Google Chrome Headless (2× Retina DPR) · Antigravity 实机 `165 Hz` (`1707×1019 @ 1.5x DPR`)
- **测试命令**：`npm test`（`scripts/build.mjs` → `test/unit.test.mjs` → `test/server.test.mjs` → `test/browser-e2e.mjs`）

---

## 1. 自动化测试套件汇总

| 测试套件 | 覆盖范围 | 结果 |
| :--- | :--- | :--- |
| 构建与确定性打包 (`npm run build`) | 零外部依赖输出 `dist/host-runtime.js`、`dist/liquid-glass-chat-input.user.js`、`sidecars/liquid_glass_studio/index.html` | **已实测通过** |
| 单元测试 (`test/unit.test.mjs`) | Schema 边界、6 套内置预设与自定义预设、光学 Token、自适应尺寸、液态物理弹簧、零 `:has()` / 零通配 `*` CSS 防回归、零 `innerText` 会话扫描、多端口 CDP 发现、独立沙箱一键安装/卸载闭环 | **已实测通过** |
| Sidecar 集成测试 (`test/server.test.mjs`) | 鉴权 401、DNS 重绑定 Host 403、严格回环 CORS 防外站窃取、原子落盘重启恢复、预设 CRUD、导入导出、重置 | **已实测通过** |
| 真实无头 Chrome E2E (`test/browser-e2e.mjs`) | Workbench + 11 栏 Studio + Shadow DOM 悬浮控制中心 + 侧栏 Shadow DOM 拖拽透镜 + 折叠跑道工具栏 + 懒加载设置弹窗 + 全局气泡/制品卡/FastPick/Toast/分段胶囊滑动，0 Console/Page Error | **已实测通过** |

---

## 2. 165Hz 实机性能优化实测（100% 保留全部视觉与动画）

| 场景 | 优化前 | **优化后（实测）** | 改善幅度 |
| :--- | :---: | :---: | :--- |
| **主界面交互（鼠标滑动 + 长对话滚动）** | `99.5 FPS` / P95 `36.5 ms` / Max `127.2 ms` | **`151.6 FPS`** / P95 **`12.1 ms`** / Max **`24.3 ms`** | 帧率 `+52.4%`，`>33ms` 掉帧与 LongTasks 清零 |
| **打开设置弹窗** | `36.4 FPS` / P95 `96.8 ms` / DOM 变更 `4,112` | **`111.7～118.4 FPS`** / P95 **`12.0 ms`** / DOM 变更 **`339`** | 帧率 `+216%`，P95 `-87.6%`，DOM 变更 `-91.8%` |
| **切换 15 个设置分页（原生页）** | `34～74 FPS` / `51` 层 `backdrop-filter` / `4,600+` DOM 变更 | **`124～157 FPS`** / **`2` 层 `backdrop-filter`** / **`14～38` DOM 变更** | 剔除 96% 无效嵌套模糊，DOM 变更 `-99%` |
| **切换会话窗口（插件净开销）** | `+131 ms` RecalcStyle / `+16.7 ms` Layout / `8` 次 `innerText` / `140+` 透镜 Light-DOM 变更 | **`+0 ms` Layout / `+0` `getBoundingClientRect` / `0` 次 `innerText` / `0` 次 `<html>` 写入 / `0` 透镜 Light-DOM 变更** | 插件布局与回流开销归零 |

---

## 3. 安全与发布合规核验

- 零 `app.asar` 文件修改，零外部 npm 依赖，纯标准库 Node.js（`>= 18.18.0`）即可运行与部署；
- Sidecar 严格绑定 `127.0.0.1`，开启 Host DNS 重绑定防护（403）、严格回环 CORS 白名单（屏蔽外站读取）与写接口 Token 鉴权（401）；
- `.gitattributes` 统一锁定跨平台换行符（`.sh` 强制 LF、`.bat` 强制 CRLF），Windows/macOS/Linux 克隆即用。
