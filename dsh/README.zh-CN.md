# Fermata v1.2 · Qoder CN 与 DeepSeek Harness 原生适配

已加入 **真正的 DSH Cordis 插件**（`adapters/dsh/`）。可监听 `agent/status`、`session/event`、`agent/assistant-stream` 的生命周期事件，并通过只监听本机的事件服务驱动四种原创 SVG，不上传提示词、代码和模型输出。

安装步骤：在根目录运行 `npm test`、`npm start`，另开终端运行 `dsh plugin --profile web add ./adapters/dsh`，再运行 `dsh --profile web --dump-config` 核对插件加载。使用其他 DSH profile 时改成实际正在使用的名称。详见 [DSH 插件 README](adapters/dsh/README.md) 与 [本机联调交接文件](DSH_QODER_HANDOFF.md)。

当前已完成 Node 测试及浏览器静态视觉验收；尚未在用户本机 DSH 实际安装与模型工作流中验证，不能当作已完成真机联调。

---

# Fermata：真实 Qoder Agent 状态伴随插件

这是独立的 **Qoder CN 插件 + 本机伴随窗口**，不是官网的模拟聊天动画。它读取 Qoder 生命周期 Hook，只转换为五种视觉状态：Thinking / Tool Calling / Generation（手动显式触发）/ Creation / Idle。空闲时插画完全消失。

## 最短使用流程

1. 安装 Node.js 20+；在 Qoder CN 的 Plugins 页面导入 `fermata-agent-companion-1.1.0.zip`，或者用 `qodercn --plugin-dir <插件目录>` 加载解压目录（具体使用方法以本机 `qodercn --help` 为准）。
2. 在插件目录执行 `npm start`，打开 `http://127.0.0.1:4173/companion.html`。
3. 在已经信任的 Qoder 项目输入一次提示，执行读取文件、修改文件等操作，观察四种手绘状态自动转换；Stop 后进入完全安静的 Idle。
4. 打开 **Open floating companion** 可以尝试浏览器画中画窗口。它不是原生桌面全局置顶应用，支持程度取决于浏览器。

如果无法使用原生插件，可以在工程目录选择手动项目 Hooks（二选一，不要重复安装）：

```bash
node src/install-hooks.mjs --project "/绝对路径/你的Qoder工程"          # 仅预览
node src/install-hooks.mjs --project "/绝对路径/你的Qoder工程" --write  # 显式安装
node src/install-hooks.mjs --project "/绝对路径/你的Qoder工程" --uninstall
```

测试：`npm test`。模拟单独状态：`node src/emit.mjs tool`、`node src/emit.mjs generation`、`node src/emit.mjs idle`。

**隐私：** 只向本机 `127.0.0.1` 发送状态枚举和临时会话哈希；不会发送提示词、文件内容、路径、模型输出或原始会话标识。授权令牌存放在当前用户的 `~/.fermata-agent/connection.json` 中，不进 GitHub。多个会话单独跟踪，停止一个不会打断另一个。

**能力边界：** 标准 Hook 无法可靠判断正在进行逐 token 的 Generation，也不能知道真正的内部推理阶段与完成百分比。当前 Generation 由显式事件模拟。联网的 Qoder Sites 官网不能直接访问用户的本机事件。此包还未在你自己登录的 Qoder CN 客户端上完成真实安装验收，也没有上架插件市场。

这是可供 GitHub 发布的完整源码和符合官方插件目录规范的 ZIP；详细配置、测试与限制见 [README.md](README.md)。
