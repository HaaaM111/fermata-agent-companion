<!--
  Fermata — Agent Companion
  An independent, non-commercial art project. See NOTICE.md.
-->

# Fermata — Agent Companion

*一张手绘的、安静的存在感，跟着 AI 干活的状态出现，停下来就消失。*

Fermata 是一套**原创手绘状态的伴侣插件**：当 AI 在思考、调用工具、写文件或输出文字时，界面上会出现对应的一幅线稿；工作结束时画面完全留白，不留任何进度条或百分比。

本项目包含两套彼此独立的集成：

| 目录 | 面向 | 形态 |
|---|---|---|
| `dsh/` | DeepSeek Harness | host 侧插件 + 本地回环桥 + 浏览器 companion 页面 |
| `claude-mod/` | Claude Code（桌面端） | mod：在动作行/工具行左侧绘制插画 |

四张原创插画（`art/`）：Thinking（便签）、Tool Calling（风筝）、Generation（植物）、Creation（纸船）。

---

## 一、DeepSeek Harness 版

`dsh/` 内含完整的 host 插件与本地桥。核心设计：

- 只监听 `127.0.0.1`，随机 token 鉴权，Host/Origin/Sec-Fetch-Site 三重校验
- 只读取事件类型、工具名、调用 ID 与流式分块类型，不读取提示词、工具参数、结果文本
- 会话 ID 经 HMAC 截断后再上报

安装概要：

```bash
cd dsh
npm test
npm start            # 本地桥，打开 http://127.0.0.1:4173/companion.html
dsh plugin --profile <你的 profile> add ./adapters/dsh
```

详细说明见 `dsh/adapters/dsh/README.md` 与 `dsh/DSH_QODER_HANDOFF.md`。

## 二、Claude Code 版（mod）

`claude-mod/` 是一个 Claude Code mod，用官方 mod API 的 `ui.render` 扩展点绘制：

- `Spinner`：AI 工作那一行左侧显示当前状态的插画
- `ToolUse`：仅在工具**正在执行**时显示，已完成的命令行不再挂图
- 状态映射：`tool-use` → 风筝/纸船，`responding` → 植物，其余 → 便签

安装：

```bash
cp -R claude-mod ~/.claude/dev-mods/<你的会话目录>/fermata-companion
# 或在设置中用 --plugin-dir 指向该目录
```

> 已知限制：桌面端行内渲染尺寸约 45px 封顶；且上游存在间歇性把 mod 绘制的 Spinner 回退为默认行的问题（anthropics/claude-code#110333），与本 mod 无关。

---

## 免责声明（请先阅读）

- **本项目与 Anthropic、Claude、DeepSeek、DeepSeek Harness 及任何第三方公司均无关联**，未获其赞助、认可或授权。
- **本项目完全非商业、非盈利**：不售卖、不含广告、不接受以本项目名义的付费分发或打赏。
- 文中出现的产品名与商标（如 “Claude”、“DeepSeek”、“DeepSeek Harness”）仅用于**说明兼容性**，其权利归各自所有者。
- 所有插画均为本项目原创绘制；仓库内**不包含**上述产品的任何图标、截图、字体或其他受版权保护的素材。
- 集成仅使用公开的插件扩展点与本地接口；不绕过任何授权、不采集用户数据、不上报到任何外部服务。

完整条款见 [NOTICE.md](NOTICE.md)。

## 许可证

代码与插画以 MIT 许可证发布，见 [LICENSE](LICENSE)。商用请自行评估并遵守各平台的服务条款；本项目本身不提供任何商业用途的担保。
