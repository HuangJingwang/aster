---
title: 让 Coding Agent 自动修 Bug 不难，难的是不让它烧光额度、删掉断言、改坏主分支
summary: 拆解无人值守 Agent 自动修复最容易翻车的四个现场——死循环烧额度、测试作弊、工作区污染与无效重试，以及我如何用零依赖 Python 框架把验证、归因、隔离分支、四层熔断与人工审批收口成确定性闭环。
tags: [AI Agent, Self-Healing, Git Worktree, 工程效率, 开源项目]
publishedAt: 2026-12-27
canonical: https://www.asterh.me/posts/agentic-self-heal-harness-design
---

# 让 Coding Agent 自动修 Bug 不难，难的是不让它烧光额度、删掉断言、改坏主分支

把报错日志丢给 Coding Agent，让它改两行代码把单测跑绿，这件事今天已经不难了。真正让人不敢把“自动修复”接进日常研发流水线的，是下面这四个在真实工程里一定会撞上的现场：

1. **同一条脆弱测试或环境故障反复失败**：外层脚本傻傻地把报错继续喂给模型，一晚上烧光额度，问题纹丝不动。
2. **Agent 为了“把测试修绿”走捷径**：直接删掉失败的断言、顺手贴一个 `@unittest.skip` / `xfail`，或者把 `expected` 改成错误返回值——流水线绿了，线上的 Bug 被悄悄掩埋。
3. **修复中途直接污染主分支**：改动范围失控，顺带碰了 `.env`、CI 配置或无关模块；修复失败回滚不干净，本地工作区留下一堆半成品和未跟踪文件。
4. **第二次重试没有记忆，反复犯同一个错**：上一轮补丁为什么没过复验、触发了哪条护栏，下一轮提示词里只字未提，Agent 又用同一套假设改了一遍。

如果你也尝试把 Codex CLI、Claude Code 或其他 Coding Agent 接进自动化回归闭环，很快会发现：**核心瓶颈从来不是“模型会不会写补丁”，而是模型外围那层确定性的约束框架（Harness）够不够硬。**

这段时间我把自己在测试自愈上的踩坑收口成了一个零第三方核心依赖的开源框架 [`agentic-self-heal-harness`](https://github.com/HuangJingwang/agentic-self-heal-harness)（目前已发布 `v0.2.0`）。这篇文章不讲概念，只拆解四个最容易被忽略的工程机制与取舍边界。

![Agentic Self-Heal Harness Studio 控制台实景](https://www.asterh.me/images/projects/agentic-self-heal-harness-studio.png)

## 为什么不能用“while 测试失败: 调 Agent”？

最直觉的自动化自愈脚本长这样：跑单测，失败了就把 stderr 拼进 Prompt 调一次 Agent，再跑单测，最多试 5 次。

这套脚本在演示仓库里能跑通，但一进真实项目就会暴露三个结构性漏洞：

| 常见简陋做法 | 真实工程里怎么翻车 | 确定性闭环的做法 |
| --- | --- | --- |
| 直接把原始 stderr 拼进上下文 | 报错里带时间戳、随机端口号、临时路径，系统分不清“同一故障第 3 次出现”还是“新故障” | 先做易变噪声清洗，再生成稳定 SHA-256 故障指纹（Fingerprint） |
| 仅靠“最多重试 N 次”计数 | 同一 Bug 昨天修完合并，今天复发；或者 5 个模块同时挂，总派发量失控 | 基于追加式审计账本做 **4 层熔断**（单指纹次数、冷却窗、全局预算、修后复发升级） |
| 让 Agent 直接在当前目录改代码 | 改动文件数失控、删断言骗过单测、失败后脏文件污染主分支 | 强制在独立 `git worktree` + `autofix/<ticket>` 分支执行，叠加改动范围与反作弊守卫 |

换句话说，**验证、归档、归因、熔断、隔离、复验这六步里，只有“生成补丁”这一小步适合交给大模型；其余五步全部必须是确定性代码。**

## 机制一：先清洗噪声再算指纹，并用 4 层账本熔断死循环

很多自愈脚本把“有没有修过”存在内存字典里，进程一重启就忘；或者直接对整段报错做哈希，结果行号、毫秒时间戳、临时目录名每次都不一样，同一个故障永远被当成新工单。

在 `TriageEngine` 里，先把所有退出码非零的检查输出做规范化：剔除 ISO 时间戳、UUID、十六进制地址、毫秒耗时与不同操作系统路径分隔符（Windows 反斜杠统一转 POSIX 路径），再结合检查项 ID 与关键异常栈计算稳定指纹；同时把失败确定性地归为 5 类：

- `code_bug`：明确的断言失败或业务运行时异常，允许进入自动修复。
- `contract_drift`：接口 Schema 或契约校验漂移。
- `flaky_env`：连接超时、端口占用、瞬时网络错误（注意：如果堆栈里同时出现 `AssertionError` 和 `"timeout"` 字样，优先级必须判给 `code_bug`，避免把真实断言失败误当环境抖动放过）。
- `config_error`：依赖缺失或配置错误。
- `design_escalation`：历史重复出现次数过高或修复后再次复发——**这一类直接跳过 Agent 派发，转交人工做架构拍板**。

为了彻底杜绝无限重试烧额度，所有工单状态流转只允许以追加方式写入 `events.jsonl`，每次准备派发 Agent 前，由跨进程文件锁保护的 `CircuitBreaker` 实时校验四道门禁：

1. **单指纹重试上限**（如最多 2 次）：达到阈值直接切入 `circuit_broken`，后续周期零额外派发、零 Token 消耗。
2. **单指纹冷却窗口**：短时间内刚失败过的指纹不立刻重打，防止高频抖动放大开销。
3. **全局派发预算窗口**：即便每次都是不同指纹（例如上游依赖整体不可用），全局滑动窗口上限也会立刻拉闸。
4. **修复后复发保护（Post-Fix Recurrence）**：工单曾经被人工 `approve` 标为 `resolved`，结果同一指纹在后续验证里再次出现，说明之前的局部补丁治标不治本——不再自动重试，直接升级 `needs_decision`。

这一层最关键的工程细节是**单调事件序号与跨进程锁**：即使两次运行发生在同一秒内，或者有两个定时任务并发拉起，也绝不能靠“改时间戳”或竞态读到旧状态绕过熔断。

## 机制二：真 Git Worktree 隔离 + 反“测试作弊”守卫

让 Agent 在当前工作区直接改代码，是把风险交给运气。更稳的做法是为每张工单在 `.self-heal/worktrees/<ticket_id>` 下拉出独立的 `git worktree` 和 `autofix/<ticket_id>` 分支，把主分支的工作树彻底隔离开。

但在落地 `WorktreeIsolator` 时，有两个特别容易漏掉的边界：

- **未跟踪子目录绕过 Diff 检查**：如果只跑 `git diff`，Agent 新建一个深层目录往里面塞 `.pem` 证书或大量无关文件，`git diff` 根本看不见。必须显式用 `git -c core.quotepath=false status --porcelain -uall` 展开所有未跟踪文件，把它们全部纳入改动文件数、改动行数和敏感路径黑名单校验。
- **靠弱化测试骗过复验**：单靠“禁止修改测试目录”太粗暴（有时修 Bug 确实要补一条回归测试），但完全放开又会被 Agent 删断言或加跳过标记钻空子。折中方案是解析测试文件的统一 Diff：
  1. 统计新增断言与删除断言的净差值，默认要求 `max_net_assertion_removals = 0`（允许同步补充新断言，不允许净削弱断言）；
  2. 正则扫描新增行里是否夹带了 `@unittest.skip`、`@pytest.mark.skip`、`xfail`、`.skip(`、`#[ignore]` 等测试跳过标记，命中即直接判护栏失败，拒绝提交补丁并转交人工裁决。

而且，复验不能只重跑最初挂掉的那一条单测——必须把该仓库配置的**全部必选检查项**都在隔离 Worktree 里跑一遍。否则很容易出现“把单测修绿了，却顺手删掉接口响应里的必填字段导致契约检查挂掉”的隐性回归。

## 机制三：第二次重试带入“前次失败反思”，并把证据做成标准 Trace

如果第 1 次派发没有一次修绿（例如改错了公式符号，或者触碰了改动行数护栏），第 2 次重试绝不能原封不动把同样的 Prompt 再发一遍。

在 `v0.2.0` 里，编排器会在 `attempts > 1` 时自动在提示词中注入一段经脱敏清洗的 **Prior Attempt Critique**：明确告诉 Agent 上一轮提交了什么修复摘要、复验在哪条检查上失败、触发了什么具体报错或护栏告警，要求它先推翻上一个假设再落笔。

同时，每次验证产出的 `EvidenceBundle`（`manifest.json`、`checks.json`、脱敏后的日志片段与内容摘要哈希）默认不可变落盘，且所有写盘和 HTTP 报错返回都强制经过 `SecretRedactor` 脱敏（屏蔽 API Key、Bearer Token、内网域名与本机绝对路径）。除了给人类在 Web Studio 里查看高亮 Diff 和 30 次运行时间轴外，还直接提供了 `/api/runs/<id>/otel`（按 OpenTelemetry GenAI 语义规范导出 `invoke_agent` / `execute_tool` Span 树）与 `/api/runs/<id>/compare?base=<id>`（精准对比两次运行的新增失败与恢复项），方便接入已有的可观测平台。

## 机制四：人工审批是终点，不是可选项

这套框架里最克制的一条设计原则是：**Harness 永远不会自动执行 `git push` 或合并到主分支。**

当一个可自动修复的 Bug 在隔离分支通过全量复验且满足所有爆炸半径护栏后，工单只会停在 `pending_review` 状态。工程师可以在 Studio 控制台里直接看清：

- 故障归因理由与完整状态机流转历史（`queued → running → verifying → pending_review`）；
- 隔离分支的语法高亮 Unified Diff、新增/删除断言计数与护栏通过状态；
- 一键复制补丁或 `git checkout autofix/<ticket-id>` 到本地复核，再决定 `Approve & Resolve`、`Reject Patch` 还是升级为架构决策。

在自带的双场景真实 Git Worktree 演示中，你可以用一条命令看到两个闭环同时发生：场景一注入计费折扣符号 Bug，系统在隔离分支自动修复、通过 2/2 复验并停在 `pending_review`，主分支完好无损；场景二注入无法通过简单改码消除的策略冲突，系统在 2 次尝试后由熔断器自动拦截进入 `circuit_broken`，第 3 周期消耗 0 次派发。

```bash
git clone https://github.com/HuangJingwang/agentic-self-heal-harness.git
cd agentic-self-heal-harness

# 运行双场景真实 Git Worktree 闭环演示
PYTHONPATH=src python3 -m self_heal_harness demo run

# 启动零依赖 Web Studio 控制台（浏览器可一键注入故障并导出 OTel Trace）
PYTHONPATH=src python3 -m self_heal_harness serve --port 8792 --demo-mode
```

## 边界与还不解决什么

把一个工程工具做好，和说清它的边界同样重要。`agentic-self-heal-harness` 当前明确**不做**三件事：

1. **不做跨多仓库的分布式事务级自动修复**：它面向单仓库内可确定性验证的回归闭环；跨服务协议破坏性变更应触发 `contract_drift` / `design_escalation`，交回人类设计评审。
2. **不替代测试质量本身**：如果仓库的测试套件本身覆盖率极低，或者核心路径缺乏断言，再严的防删断言护栏也拦不住未覆盖区域的逻辑退化。
3. **默认不自动合入主干**：自动修复的价值在于把工程师从“定位日志、拉分支、写机械补丁、跑回归”的重复劳动里解放出来，但把关合并的责任依然归人类。

---

这套“用确定性外围约束托住大模型不确定性”的思路，其实也贯穿了我最近做的另外几个个人工程项目：

- **[Agentic Self-Heal Harness](https://www.asterh.me/projects/agentic-self-heal-harness)**：本文拆解的自愈编排框架（[GitHub 仓库](https://github.com/HuangJingwang/agentic-self-heal-harness)，零核心依赖，79 项跨平台单测）。
- **[Mina / Voice Agent 架构推演实验室](https://www.asterh.me/voice-lab)**：把实时语音助手的前后台双循环、`<50ms` 抢话停播与 Write-Once 幂等重放做成站内可步进、可注入故障的交互式架构手记。
- **[中文 Voice AI 评测基准站](https://www.asterh.me/voice-benchmark)**：持续追踪 67 款语音模型的延迟、成本帕累托前沿与 TCO 估算活榜单。
- **[Personal OKF / LLM Wiki](https://www.asterh.me/projects/personal-llm-wiki)**：离线优先的编译型个人知识库，用 SQLite FTS5 + 图谱多跳检索（PPR/RRF）把日常实践沉淀为人类与 Agent 都能复用的结构化 Markdown 与 `llms.txt`（[GitHub 仓库](https://github.com/HuangJingwang/personal-llm-wiki)）。

如果你也在把 Coding Agent 接入自动化测试或 CI 自愈，欢迎拉下来跑一遍 `demo run`，也欢迎在仓库里交流你遇到过的更棘手的失控现场。
