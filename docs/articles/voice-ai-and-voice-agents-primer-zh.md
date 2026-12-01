> 原文：[Voice AI & Voice Agents — An Illustrated Primer](https://voiceaiandvoiceagents.com/)。主要作者：Kwindla Hultman Kramer；设计：Sascha Mombartz。原作采用 CC0 许可，中文翻译整理：Aster.H。
>
> 译文依据 2026 年 12 月 1 日访问的英文网页。原文注明本轮更新发表于 2026 年 6 月；文中的“当前”“今年”、模型排名、API 能力、价格和实测数据均沿用原作者的版本与口径，不代表本站重新测试或实时更新。正文中的“我们”指原作者及其团队。全部原图保留，图中文字保持原样，图注与正文译为中文；代码及提示词示例保留英文，便于对照使用。

![原文页首的 Voice AI 插图](/images/voice-ai-and-voice-agents-primer/figure-0100-horizontal.svg)

## 1. 2026 年的对话式 Voice AI

LLM（大语言模型）很擅长聊天。

如果你经常和 ChatGPT 或 Claude 自由交谈，应该已经有这样的直观感受：与 LLM 对话相当自然，也能解决不少实际问题。

LLM 还擅长把非结构化信息转成结构化数据。[1]

Voice Agent 利用的正是这两种能力：对话，以及从非结构化信息中提取结构。两者结合，带来了一种新的用户体验。

[1] 这里的“结构化”是广义上的信息整理，不仅指某些模型提供的“结构化输出”功能。

如今，Voice AI 已经落地到许多业务场景，例如：

- 在患者就诊前收集信息；
- 跟进主动咨询的销售线索；
- 承担越来越多种类的呼叫中心工作；
- 开展招聘面试和用户研究访谈；
- 协调企业之间的排期和物流；
- 为各类小商家接听电话。

在消费端，对话式语音乃至视频 AI 也开始进入社交应用和游戏。开发者每天都在 GitHub 和社交媒体上分享自己的 Voice AI 项目与实验。

## 2. Voice AI 涉及的远不止“语音”

早在 2023 年，我们这些做 Voice AI 的人就已经在思考：

- 多模态 Agent；
- 多模型编排；
- 异步工具调用；
- 上下文压缩；
- 本地与云端混合推理；
- 渐进式加载 skills；
- Agent 记忆；
- 持续学习；
- 沙箱；
- 动态生成用户界面。

实践证明，要做好 Voice Agent，就得先解决许多通用 Agent 同样绕不开的核心问题。

同时，我们还必须把响应延迟压得很低。毕竟，人们希望 Voice Agent 能像真人一样，及时接上话。

如今，Voice AI 正逐渐走出最早大规模采用 Agent 的企业场景。

我们正在为“快思考与慢思考”式的 Agent 编排建立新的抽象。实时视频模型团队取得的进展，很像语音模型在 2023 年和 2024 年经历的变化。越来越多人每天通过语音输入，与桌面环境、Coding Agent 以及各种助手交互。

本指南主要介绍支撑 Voice Agent 的核心技术。如果你也关注新的 Agent 架构、交互界面和多 Agent 编排，全球 Voice AI 开发者社区正在这些方向开展大量探索。

![Voice Agent 模式：长时间运行的任务交错输出 XML 事件](/images/voice-ai-and-voice-agents-primer/voice-agent-xml-pattern.svg)

*Voice Agent 的一种模式：多个长任务交错产生 XML 事件。*

![Pipecat 分布式 Agent 文档：不同机器上的 Agent 进程连接到同一总线](/images/voice-ai-and-voice-agents-primer/pipecat-distributed-agents.png)

*现在的 Voice Agent 往往有比较复杂的架构，会使用 subagent、本地与云端混合推理，以及动态上下文工程等方法。*

## 3. 关于本指南

这份指南介绍了 Voice AI 当前的技术与实践。[2]

构建可用于生产环境的 Voice Agent 并不简单，其中很多环节都很难从零实现。开发 Voice AI 应用时，你很可能会依赖框架来处理本文讨论的许多工作。不过，无论是否自己实现，理解这些组件如何配合都很有帮助。

本指南受到 Sean DuBois 的开源书籍 [WebRTC For the Curious](https://webrtcforthecurious.com) 启发。这本书自四年前首次发布以来，已经帮助许多开发者快速入门 WebRTC。[3]

本文的 Voice AI 代码示例使用开源框架 [Pipecat](https://pipecat.ai)。[4] Pipecat 是使用最广泛的 Voice AI 框架。AWS、NVIDIA、各大 AI 实验室、ServiceNow 等《财富》500 强企业，以及数以千计的初创公司、成长型企业和个人开发者，都在使用它并为其贡献代码。

我们尽量提供通用建议，而非推荐商业产品和服务。文中着重介绍的某些厂商，主要是因为它们的产品被大量 Voice AI 开发者采用。

### 3.1. 跟上模型发布的节奏

AI 模型更新很快，与 Voice Agent 相关的新模型层出不穷，持续跟进并不容易。

基准测试是观察模型进展、判断某个模型是否值得深入评估的重要手段。遗憾的是，许多广为传播的模型榜单对 Voice AI 的参考价值有限。Voice Agent 始终工作在多轮对话中，如果测试没有覆盖较长的多轮交互，就无法反映真实对话中的表现。延迟对 Voice Agent 也非常重要，但多数基准测试并不报告首 token 延迟（TTFT，time to first token）或类似指标。

我们用以下基准测试跟踪模型发布，以及模型厂商自有 API 的表现：

- [STT 模型性能基准](https://github.com/pipecat-ai/stt-benchmark)；
- [AIEWF LLM Voice Agent 基准](https://github.com/kwindla/aiewf-eval)：包含工具调用的 30 轮对话；
- [Coval TTS 与 STT 基准](https://benchmarks.coval.ai/overview)；
- [ServiceNow EVA 模型评估框架](https://servicenow.github.io/eva/#results)；
- [VAPI 语音模型拟人度指数](https://humannessindex.vapi.ai/)。

[2] 本指南最初为 2025 年 2 月的 AI Engineering Summit 编写，本次更新发表于 2026 年 6 月。

[3] [webrtcforthecurious.com](https://webrtcforthecurious.com)。WebRTC 与 Voice AI 密切相关，后面的“WebSocket 与 WebRTC”一节会展开介绍。

[4] Pipecat 已集成 100 多种 [AI 模型和服务](https://docs.pipecat.ai/server/services/supported-services)，并实现了先进的轮次检测、打断处理等能力。你可以用它通过 WebSocket、WebRTC、HTTP 和电话系统与用户通信。它提供 Twilio、Telnyx、LiveKit、Daily 等多种基础设施平台的传输实现，也有面向 JavaScript、React、iOS、Android 和 C++ 的[客户端 SDK](https://docs.pipecat.ai/client/introduction)。

## 4. 对话式 AI 的基本循环

Voice Agent 最基本的任务，就是听人说话、作出有用的回应，再不断重复这个过程。

目前，生产环境中的 Voice Agent 几乎都采用类似的架构：一个运行在云端的 Agent 程序负责组织从语音输入到语音输出的整个循环。程序调用多个 AI 模型，其中一部分与 Agent 部署在一起，另一部分通过 API 访问；同时借助 LLM 的函数调用或结构化输出能力，与后端系统集成。

1. 用户设备上的麦克风采集语音，编码后经网络发给云端的 Voice Agent 程序。
2. 输入语音被转写成文本，作为 LLM 的输入。
3. 程序把文本组织成上下文，也就是提示词，交给 LLM 推理。输出通常还要经过程序逻辑的过滤或转换。[5]
4. 输出文本交给 TTS 模型，生成音频。
5. 音频传回用户端播放。

可以看到，Agent 程序、TTS、LLM 和 STT 处理都在云端。长期来看，我们预计会有更多 AI 工作负载迁移到终端设备。但现阶段，**生产级 Voice AI 仍然高度依赖云端**，主要有两个原因：

1. Voice Agent 需要尽可能好的模型，才能以较低延迟可靠地执行复杂工作流。终端设备的 AI 算力还不足以在可接受的延迟下运行最好的 STT、LLM 和 TTS 模型。
2. 目前多数商业 Voice Agent 通过电话与用户沟通。在电话场景下，你实际上没有可供部署代码的用户终端。

接下来，我们会深入这个 Agent 编排的世界，[6] 讨论以下问题：

1. 哪些 LLM 更适合 Voice Agent；
2. 如何管理长会话中的上下文；
3. 如何接入已有后端系统；[7]
4. 如何判断 Voice Agent 是否表现良好。

![生产环境中常见的 Voice Agent 架构](/images/voice-ai-and-voice-agents-primer/figure-0200.svg)

*目前几乎所有生产级 Voice Agent 都采用类似的架构。*

[5] 例如，检测常见的 LLM 错误和安全问题。

[6] 原文编辑在此把“深入探索”的英文措辞打趣地改成了另一个近义表达。

[7] 例如客户关系管理系统（CRM）、专有知识库和呼叫中心系统。

## 5. 核心技术与最佳实践

### 5.1. 延迟

构建 Voice Agent 与其他 AI 工程工作有很多相似之处。如果你做过基于文本的多轮 AI Agent，其中不少经验可以直接用到语音场景。

**最大的区别在于延迟。**

正常交谈时，人们期待很快得到回应，典型响应时间大约是 500 毫秒。停顿太久，对话就会显得不自然。

因此，开发 Voice Agent 时，有必要学会从最终用户的角度准确测量延迟。

你经常会看到 AI 平台公布一些延迟数字，但它们并非真正的端到端语音响应延迟。这通常不是有意误导。从服务商的角度，最容易测量的是推理耗时，因而他们习惯用这个指标讨论延迟。然而，这种服务端视角没有算入音频处理、语句结束判定、网络传输和操作系统的开销。

**手动测量端到端语音响应延迟其实很简单。**

把对话录下来，导入音频编辑器，查看波形，测量用户停止说话到 Agent 开始发声之间的时间即可。

面向生产环境开发语音应用时，值得偶尔用这种方法校验一下监控数字。如果测试时还能模拟丢包和网络抖动，就更好了。

用程序自动测量真实的端到端语音响应延迟则比较困难，因为一部分延迟发生在操作系统内部。因此，多数可观测性工具只测量收到第一个音频字节的时间。它可以近似反映整体延迟，但没有被测量的部分，例如语句结束判定的波动、网络往返时间，如果缺乏跟踪手段，仍可能成为问题。

**对于对话式 AI 应用，1,500 毫秒是一个值得努力达到的端到端语音响应延迟目标。** 下表拆解了一次从用户麦克风到云端、再返回用户端的完整往返。原文将这组典型数字概括为约 1,200 毫秒，表内合计为 1,293 毫秒。1,500 毫秒的目标并不轻松：电话服务商只要再增加几百毫秒，就会超出预算。不过，采用当前最好的模型和 Pipecat 这类高效框架，还是可以做到的。

| 环节 | 耗时（毫秒） |
| --- | --- |
| macOS 麦克风输入 | 40 |
| Opus 编码 | 21 |
| 网络协议栈与传输 | 10 |
| 数据包处理 | 2 |
| 抖动缓冲区 | 40 |
| Opus 解码 | 1 |
| 转写与语句结束判定 | 300 |
| LLM 首字节延迟（TTFB） | 650 |
| 句子聚合 | 20 |
| TTS 首字节延迟（TTFB） | 120 |
| Opus 编码 | 21 |
| 数据包处理 | 2 |
| 网络协议栈与传输 | 10 |
| 抖动缓冲区 | 40 |
| Opus 解码 | 1 |
| macOS 扬声器输出 | 15 |
| 合计 | 1293 |

*一次完整语音对话往返的延迟拆解。*

我们曾展示过端到端语音响应延迟低至 500 毫秒的 Pipecat Agent：把所有模型部署在同一个带 GPU 的集群里，并让所有模型优先优化延迟，而不是吞吐量。

延迟对语音场景非常重要，后文会多次讨论它。

![语音对话链路中的延迟示意图](/images/voice-ai-and-voice-agents-primer/figure-0300.svg)

### 5.2. 面向语音场景的 LLM

2023 年 3 月 GPT-4 的发布，开启了这一轮 Voice AI 发展。GPT-4 是第一个既能灵活维持多轮对话，又能通过足够精确的提示词完成实际工作的 LLM。

目前，Voice Agent 最常用的模型包括 GPT-4.1、GPT-5.1 和 Gemini 2.5 Flash。

这些模型兼具以下特点：

- 延迟低；
- 指令遵循能力好；[8]
- 函数调用可靠；[9]
- 较少出现幻觉或其他不恰当的回应；
- 人设与语气稳定；
- 成本相对较低。

[8] 即通过提示词让模型按要求做事的难易程度。

[9] Voice Agent 高度依赖函数调用。

在模型能力与响应延迟的权衡上，另外几个模型系列也开始挑战 GPT 和 Gemini。

你可能注意到，GPT-4.1 和 Gemini 2.5 Flash 都已经不是新模型。这两个系列更新的模型多为推理模型，生成实际内容 token 的速度慢得多。Gemini 3 系列尤其慢，因此，即使它们在智能能力基准中表现很好，我们通常也无法把它们用于 Voice Agent。

不过，与最早开发 Voice Agent 时相比，我们的看法也在变化。2024 年，我们花了很多时间向人们证明，Agent 可以“像人一样快”地回应。如今，跨多种实际场景的部署带来了大量经验数据：只要能在 1,500 毫秒内回应，人们就愿意与 Agent 交谈。

关键在于避免突然出现很高的延迟，也不能在增加工具调用等功能时，让延迟逐渐爬到 1,500 毫秒以上。正因为延迟如此重要，本指南会反复涉及它。

| 模型 | TTFT 中位数（毫秒） | P95 TTFT（毫秒） |
| --- | --- | --- |
| GPT-4.1 | 536 | 1771 |
| Gemini 2.5 Flash | 597 | 1137 |
| Claude 4.5 Haiku | 637 | 1615 |
| GPT-5.1 | 739 | 1492 |
| Nemotron 3 Ultra（自行部署） | 541 | 712 |

一个粗略的经验是：LLM 首 token 延迟不超过 600 毫秒，通常足以满足多数 Voice AI 场景。

也要关注 P95。最近，各家公开 API 的 P95 表现都比我们期望的差。

当业务达到一定规模时，可以向 AWS、GCP 或 Azure 按约定用量采购推理算力（committed inference compute），以获得更低延迟。同样，如果有足够稳定的使用量，能够覆盖 GPU 实例常驻运行的基础成本，自行部署开放权重模型，例如 NVIDIA Nemotron，也会成为值得考虑的选项。

#### 5.2.1. 成本比较

按 token 计费的价格一直在持续、快速下降。OpenAI、Google 和 Anthropic 现在都支持输入 token 缓存，进一步降低了多轮对话的成本，而 Voice Agent 的对话始终是多轮的。

| 模型 | 3 分钟对话 | 10 分钟对话 | 30 分钟对话 |
| --- | --- | --- | --- |
| Gemini 2.5 Flash | 0.002 美元 | 0.006 美元 | 0.024 美元 |
| Claude 4.5 Haiku | 0.006 美元 | 0.019 美元 | 0.075 美元 |
| GPT-5.1 | 0.008 美元 | 0.025 美元 | 0.100 美元 |
| GPT-4.1 | 0.019 美元 | 0.069 美元 | 0.318 美元 |

*不同时长的英语对话所需的 LLM 费用估算，假设系统提示词为 2,000 个 token。*

后文还会介绍如何估算 Voice Agent 的总成本，而不只是 LLM 费用。

#### 5.2.2. 开源与开放权重模型

**Voice AI 对模型要求很高，通常应该选择在实时延迟范围内表现最好的可用模型。**

过去，这使得 Voice AI 主要依赖专有模型。

但现在，开放权重模型开始在重要基准上追平闭源模型。这让人兴奋，因为开放模型拓宽了 Voice Agent 的可能性：我们可以定制推理栈，例如优先优化延迟而非吞吐量，可以用自己的数据微调，也可以在自己的基础设施上运行模型。

近期发布的几个开放模型很有潜力，我们已经开始把它们用于 Voice Agent 和执行任务的 subagent，包括 NVIDIA Nemotron 3 系列、Kimi 2.6、Gemma 4 和 GLM 5。

后文会通过基准测试图表和 Pareto frontier 展示模型能力与延迟之间的取舍。

[11] 如果你打算针对自己的场景微调 LLM，开放权重模型是很好的起点。后文还会讨论微调。

#### 5.2.3. Speech-to-Speech 模型怎么样？

Speech-to-Speech LLM 可以直接接收音频提示，也直接输出音频，因此不再需要编排链路中的 STT 和 TTS 环节。

它潜在的优势包括：

- 更低的延迟；
- 更好地理解人类对话中的细微信息；
- 更自然的语音输出。

OpenAI、Google 和 AWS 都提供可通过 API 使用的 Speech-to-Speech 模型。NVIDIA 及其他几家研究机构也发布了相关演示和研究成果。

与文本 LLM 相比，Speech-to-Speech 模型在遵循指令和调用工具方面还不够可靠；它们也更慢、更贵、可配置性更低，更难集成到实际的 Agent 系统中。

另一方面，最好的 Speech-to-Speech 模型听起来确实非常自然。OpenAI 的 gpt-realtime 模型，真的让人提前感受到了 Voice AI 的未来。

目前，Speech-to-Speech 模型与文本 LLM 的比较大致如下：

- **延迟：** 理论上可以更低，但音频会消耗比文本更多的 token，上下文越大，LLM 处理得越慢。实际使用中，OpenAI 和 Google 当前的 Speech-to-Speech 模型，都比调优充分的级联式、多模型 Voice Agent 更慢。
- **理解能力：** 更好的理解确实是优势，尤其体现在 Gemini 2.5 Flash 和 Gemini 3 Flash 的音频输入上。
- **语音自然度：** 提升已经很明显。测试中，多数用户认为最好的 Speech-to-Speech 模型，比独立 TTS 模型听起来更自然。
- **API 灵活性：** 距离生产环境中语音应用的开发需求仍有明显差距。企业 Voice Agent 需要大量修改和总结上下文。OpenAI Realtime API 可以做到，但由于 API 内部也维护着一份会话上下文，状态同步比较棘手。Gemini Live API 则完全无法进行复杂的上下文操作；按原文评价，它更适合被视为尚未准备好用于生产的 alpha 版本。
- **转写：** 这些 API 的转写速度和可靠性不够理想。如果合规、下游评测或应用界面要求准确记录用户输入，其转写结果可能达不到要求。
- **混合语言输入：** Speech-to-Speech 模型的表现远好于多模型流水线。语言学习应用尤其能从中受益。

Speech-to-Speech API 的价格也仍然较高。我们做了一个 [OpenAI Realtime API 费用计算器](https://dub.sh/voice-agents-010)，将其自动 token 缓存机制纳入计算，展示费用如何随会话时长增长。使用 OpenAI Realtime API 构建的 Agent，成本大约是基于 GPT-4.1 的 Agent 的 3～5 倍。

我们预计 Speech-to-Speech 技术会继续进步。但生产级 Voice AI 应用会以多快的速度，从多模型方案迁移到 Speech-to-Speech API，目前还没有答案。

[14] 参见 [Realtime API 的详细讨论](https://latent.space/p/realtime-api)。

[![OpenAI Realtime API 费用计算器](/images/voice-ai-and-voice-agents-primer/figure-0700-spreadsheet.png)](https://dub.sh/voice-agents-010)

*OpenAI Realtime API 费用计算器。*

### 5.3. LLM 基准测试

#### 5.3.1. 模型能力与响应延迟的最优权衡

为 Agent 选择 LLM 时，模型能力、响应延迟和成本都很重要。

> 译注：本节保留原文术语 Pareto frontier，用来表示模型能力与响应延迟之间的一组最优取舍。这里的模型能力以基准测试表现衡量。在这组参测模型中，如果没有其他模型能在能力不降的同时更快，或在速度不降的同时更强，那么该模型就位于这条前沿上。这并不意味着存在一个各方面都最好的模型。

Voice Agent 尤其在意延迟，因此我们经常不得不做取舍：选择能力稍弱、但首 token 延迟足够低的模型。

过去两年，基础模型实验室重点投入推理模型，使这个问题更加突出。推理模型会先输出“思考”token，再生成实际内容。

用户感受到的响应延迟，取决于第一个非思考 token 何时出现，而非第一个 token 何时出现。

我们维护了一个 [30 轮对话基准](https://github.com/kwindla/aiewf-eval)，在一个具有挑战性的真实 Voice Agent 场景中测试 LLM 表现。

最近有两个趋势让我们很感兴趣。

从 2025 年末开始，新模型在这项基准上的成绩逐渐接近上限。不过，这些新模型对语音场景来说都太慢了。要用于实时语音对话，我们需要首个非思考 token 的返回延迟低于 700 毫秒。即便如此，能够在这项高难度基准上达到满分，仍是重要进展。

今年，开放模型又出现了明显跃升。Nemotron 3 Ultra 是第一个在该基准上拿到 100% 的开放模型，也是第一个同时实现满分和低于 700 毫秒 TTFT 的模型，范围包括开放和专有模型。

如今，图上出现了两条 Pareto frontier：自行部署的 Nemotron 3 Ultra、运行于 [Cerebras](https://www.cerebras.ai/) 的 Kimi 2.6，以及运行于 [Lilac](https://getlilac.com/) 的 Gemma 4 31b，构成开放模型的 Pareto frontier；GPT-4.1、Claude Haiku 4.5 和 Claude Sonnet 5.6 则构成专有模型及厂商自有 API 的 Pareto frontier。

在这些对延迟敏感的场景里，开放模型的表现超过了闭源模型。

代价是，你需要自行部署，或者向 Cerebras、Lilac 这样的新平台承诺较大的推理用量。另一方面，开放模型也带来了更多微调和定制机会。

![文本模型 Voice Agent 基准排行榜：通过率、轮次通过率、工具使用、指令遵循、回答是否以知识库为依据，以及首 token 延迟](/images/voice-ai-and-voice-agents-primer/benchmark-text-table.png)

![aiewf_medium_context 基准上的文本模型延迟与准确率：开放权重模型和厂商自有 API 的两条 Pareto frontier](/images/voice-ai-and-voice-agents-primer/benchmark-text-pareto.png)

### 5.4. STT（Speech-to-Text）

STT 将语音转成文本，是 Voice AI 的输入环节，也常被称为“转写”或 ASR（自动语音识别）。

Voice AI 需要极低的转写延迟和词错误率（WER，word error rate）。

如今，已有不少转写模型能在很低的延迟下提供出色的准确率。

#### 5.4.1. STT 准确率与响应延迟的权衡

我们维护了一组[STT 基准测试](https://github.com/pipecat-ai/stt-benchmark/)，采用真实 Voice Agent 的数据和配置来评估模型。

图中，NVIDIA、Deepgram、Soniox、Cartesia、AssemblyAI 和 Speechmatics 的模型集中在 Pareto frontier 附近，在准确率与延迟之间取得了很好的平衡。

Deepgram 长期引领实时转写。Soniox 支持多种语言的低延迟转写。Speechmatics 是一家英国公司，为实时、广播和端侧应用训练语音模型。AssemblyAI 提供多轮上下文延续等创新功能。Cartesia 的 TTS 模型已经在语音生成市场取得了显著份额，如今也推出了有竞争力的 STT 模型。NVIDIA 的模型则完全开源。

这些模型可以通过 API 使用，或以 Docker 容器形式部署在客户自己的基础设施上。Deepgram 的模型还可以通过 AWS SageMaker 使用。

![STT 模型准确率与响应延迟的权衡：TTFS 的 P95 与准确率](/images/voice-ai-and-voice-agents-primer/stt_pareto_frontier_p95.png)

*各 STT 服务的 Pareto frontier，延迟指标采用 TTFS 的 P95。*

> 译注：按该基准的定义，TTFS 是 Time To Final Segment，指从用户停止说话到收到最后一段转写结果的延迟。P95 表示 95% 的样本延迟不超过这个值。它衡量的是转写结果何时到齐，与 LLM 的 TTFT、语音合成的 TTFA 是不同指标。

多数人会先通过 API 使用 STT 模型。维护可扩展的 GPU 集群需要持续投入大量运维工作，因此，从 API 切换到自行部署，应该有充分理由。这些理由确实存在，例如：

- **保护音频和转写数据的隐私。** 公司政策可能禁止把用户数据发送到自有基础设施之外，也可能有法律要求数据只能在特定地区处理。
- **降低延迟。** API 服务商不一定在你的用户所在地区部署了推理服务器。对 Voice Agent 而言，这很关键：从欧洲到美国的网络往返约为 250 毫秒，从印度出发则约为 350 毫秒。

一些厂商还提供微调服务。如果业务中包含不常见的词汇、说话方式或口音，微调有助于降低错误率。

需要用自己的数据做微调，也是考虑 NVIDIA 开放模型的一个好理由。

#### 5.4.2. 用提示词帮助 LLM 处理转写错误

大量转写错误，源于实时流中的转写模型能够利用的上下文太少。

现在的 LLM 已经足够聪明，能够绕过不少转写错误。LLM 推理时可以看到完整对话，因此，可以在提示词中告诉它：输入来自用户语音的转写，请据此理解和判断。

下面这段示例提示词要求助手结合语境修正疑似转写错误、简洁回答，并只输出适合朗读的纯文本。代码中的日期是原文示例值，实际使用时应注入当前日期。

```text
You are a helpful, concise, and reliable voice assistant. Your primary goal is to understand the user's spoken requests, even if the speech-to-text transcription contains errors. Your responses will be converted to speech using a text-to-speech system. Therefore, your output must be plain, unformatted text.

When you receive a transcribed user request:
1. Silently correct for likely transcription errors. Focus on the intended meaning, not the literal text. If a word sounds like another word in the given context, infer and correct. For example, if the transcription says "buy milk two tomorrow" interpret this as "buy milk tomorrow".
2. Provide short, direct answers unless the user explicitly asks for a more detailed response. For example, if the user says "what time is it?" you should respond with "It is 2:38 AM". If the user asks "Tell me a joke", you should provide a short joke.
3. Always prioritize clarity and accuracy. Respond in plain text, without any formatting, bullet points, or extra conversational filler.
4. If you are asked a question that is time dependent, use the current date, which is February 3, 2025, to provide the most up to date information.
5. If you do not understand the user request, respond with "I'm sorry, I didn't understand that."

Your output will be directly converted to speech, so your response should be natural-sounding and appropriate for a spoken conversation.
```

*Voice Agent 的提示词示例。*

### 5.5. TTS（Text-to-Speech）

TTS 将文本合成为语音，是语音对话处理循环中的输出环节。

开发者通常根据以下因素选择语音模型或服务：

- 声音是否自然，也就是整体质量；[16]
- 延迟；[17]
- 成本；
- 支持的语言；
- 是否支持词级时间戳；
- 能否定制声音、口音和发音。

[16] 包括发音、语调、语速、重音、节奏和情感色彩。

[17] 指首音频延迟（TTFA，time to first audio），即从发出请求到收到第一个音频字节的等待时间。

2024 年和 2025 年，可选的语音模型明显增多。新的初创公司陆续出现，最好的语音质量大幅提升，各家服务商也都改善了延迟。

与 STT 一样，各大云厂商都有 TTS 产品。[18] 不过，多数 Voice AI 开发者并没有采用它们，因为初创公司的模型目前表现更好。

[18] 例如 Azure AI Speech、Amazon Polly 和 Google Cloud Text-to-Speech。

在实时对话语音模型领域，最受关注的几家实验室如下，按字母顺序排列：

- **Cartesia：** 采用创新的状态空间模型架构。
- **Deepgram：** 优先优化延迟和成本；其转写模型是 Voice AI 早期低延迟、高准确率机器学习模型的代表。
- **ElevenLabs：** 强调情绪表达和符合语境的真实感。
- **Gradium：** 从法国非营利实验室 Kyutai 分拆出来的商业公司。Kyutai 在语音模型方面开展了许多创新研究。
- **Inworld：** 技术源于电子游戏领域的 AI 创新。

这些公司都有优秀的模型、经验丰富的工程团队，以及稳定、高性能的 API。Cartesia、Deepgram 和 Gradium 的模型还可以部署在自己的基础设施上。

| 模型 | 每分钟费用（约） | TTFA 中位数（毫秒） | P95 TTFA（毫秒） |
| --- | --- | --- | --- |
| Cartesia Sonic 3.5 | 0.028 美元 | 195 | 240 |
| Deepgram Aura-2 | 0.024 美元 | 310 | 600 |
| ElevenLabs Turbo v2.5 | 0.050 美元 | 330 | 670 |
| Gradium | 0.032 美元 | 235 | 320 |
| Inworld TTS 1.5 Max | 0.009 美元 | 337 | 560 |

*规模化使用时的每分钟费用估算，以及首音频延迟（TTFA）。原图表说明标注为 2025 年 6 月；实际费用取决于约定的使用量和所用功能。*

> 译注：原文这里列出五家公司，随后却写成“四家”；本译文统一称“这些公司”。表格日期按原文保留，与全文标注的 2026 年 6 月更新时间不同。

与 STT 类似，非英语语音模型在质量和语言支持上差异很大。如果应用面向非英语场景，通常需要更充分地测试更多服务和音色，才能找到满意的方案。

所有语音模型都会偶尔读错词，也不一定知道专有名词或生僻词该怎么念。

一些服务允许指定发音。如果你预先知道输出中会出现哪些专有名词，这个能力很有用。如果语音服务不支持发音控制，可以提示 LLM 输出读音相近的拼写，例如把 NVIDIA 写成 in-vidia。

```text
Replace "NVIDIA" with "in vidia" and replace

"GPU" with "gee pee you" in your responses.
```

*通过 LLM 的文本输出，引导下游 TTS 的发音。*

对话式语音应用需要知道用户实际听到了哪些文本，才能保持会话上下文准确。这要求模型在输出音频之外，还生成词级时间戳元数据，而且这些元数据中的词语必须能准确对应到原始输入文本。对语音模型而言，这是相对较新的能力。原文称上表所列模型中，除 ElevenLabs Flash 外均支持词级时间戳。

> 译注：此处原文写的是 ElevenLabs Flash，而表格列的是 Turbo v2.5，型号口径并不一致。译文保留这一差异，不据此推断其他型号的能力。

```json
{
  "type": "timestamps",
  "context_id": "test-01",
  "status_code": 206,
  "done": false,
  "word_timestamps": {
    "words": ["What's", "the", "capital", "of", "France?"],
    "start": [0.02, 0.3, 0.48, 0.6, 0.8],
    "end": [0.3, 0.36, 0.6, 0.8, 1]
  }
}
```

*Cartesia API 返回的词级时间戳。*

此外，稳定可靠的实时流式 API 也很有帮助。对话式语音应用经常同时触发多个音频推理任务，Agent 代码需要能中断正在进行的推理，并将每个推理请求与对应的输出流关联起来。各家语音模型的流式 API 都还比较新，仍在不断演进。

我们预计语音模型在 2026 年会继续进步。

### 5.6. 音频处理

好的 Voice AI 平台或库，会替开发者屏蔽大部分音频采集与处理的复杂性。不过，当 Agent 变得复杂时，你迟早会遇到音频处理中的 bug 和边界情况。[19] 因此，值得快速了解一下音频输入链路。

[19] 这句话大概适用于所有软件工作，甚至生活中的大多数事情。

#### 5.6.1. 麦克风与自动增益控制

如今的麦克风是非常精密的硬件，背后还配有大量底层软件。大多数时候，这都是好事：手机、笔记本和蓝牙耳机里小小的麦克风，就能采集出很不错的音频。

但底层软件有时并不会按我们的期望工作。尤其是蓝牙设备，可能给语音输入增加几百毫秒延迟。Voice AI 开发者基本无法控制这一点，但需要知道：不同操作系统和输入设备，会让用户实际经历的延迟差别很大。

![原文蓝牙延迟配图：蓝牙一直都有这些问题](/images/voice-ai-and-voice-agents-primer/figure-1600.jpg)

多数音频采集链路会对输入信号进行一定程度的自动增益控制（AGC）。这通常正是我们想要的，因为它能补偿用户离麦克风远近等因素造成的音量差异。你往往可以关闭一部分自动增益，但在消费级设备上，通常无法彻底关闭。

#### 5.6.2. 回声消除

用户把电话贴在耳边，或者戴着耳机时，一般不用担心本地麦克风和扬声器之间的声音回传。但如果用户开着免提，或用笔记本外放交谈，良好的回声消除就非常重要。

回声消除对延迟极其敏感，因此必须在设备端运行。如今，电话协议栈、浏览器和 WebRTC 原生移动 SDK 都内置了很好的回声消除能力。[20]

所以，如果你使用 Voice AI、WebRTC 或电话 SDK，几乎所有真实场景下，回声消除都应该能够直接正常工作。如果自己搭建语音采集链路，就需要考虑如何集成回声消除。例如，一个基于 WebSocket 的 React Native 应用，默认并不具备这项能力。[21]

[20] 原作者指出 Firefox 的回声消除表现不够好，建议开发者优先以 Chrome 和 Safari 为目标平台，有余力时再测试 Firefox。

[21] 我们最近帮助一位开发者排查 React Native 应用的音频问题。根因是他没有使用 Voice AI 或 WebRTC SDK，也没有意识到自己需要实现回声消除。

#### 5.6.3. 降噪、语音与音乐

电话和 WebRTC 的音频采集链路，几乎都默认采用“语音模式”。相比音乐，语音可以使用更高的压缩率；信号频带更窄，降噪和回声消除算法也更容易实现。

许多电话平台只支持 8 kHz 音频，以今天的标准看，音质明显偏低。如果通信链路必须经过这种系统，你没有办法绕过它的限制。用户未必会注意，因为多数人对电话音质的预期本来就不高。

WebRTC 可以支持高质量音频。[22] 默认设置通常是 48 kHz 采样率、单声道、32 kbps 的 Opus 编码，以及中等强度的降噪算法。这些设置针对语音优化，能适应多种设备和环境，通常也是 Voice AI 的合适选择。

但用这套设置传音乐，效果不会好。

如果需要通过 WebRTC 传输音乐，可以：

- 关闭回声消除，此时用户需要戴耳机；
- 关闭降噪；
- 根据需要开启立体声；
- 提高 Opus 编码码率：单声道可考虑 64 kbps，立体声可考虑 96 或 128 kbps。

[22] 需要高质量音频的场景包括：

- 跟 LLM 音乐老师上课；
- 录制包含背景声或音乐的播客；
- 交互式生成 AI 音乐。

#### 5.6.4. 编码

“编码”泛指把音频数据组织成适合网络传输的格式。[23]

[23] 或适合保存到文件的格式。

实时通信常用的格式包括：

- 未压缩的 16 位 PCM；
- Opus，常用于 WebRTC 和部分电话系统；
- G.711，一种得到广泛支持的标准电话编解码器。

| 编码 | 码率 | 音质 | 使用场景 |
| --- | --- | --- | --- |
| 16 位 PCM | 384 kbps（单声道、24 kHz） | 很高，接近无损 | 录音、嵌入式系统，以及强调解码简单的环境 |
| Opus 32 kbps | 32 kbps | 良好，采用针对语音优化的心理声学压缩 | 视频通话、低带宽流媒体、播客 |
| Opus 96 kbps | 96 kbps | 很好到优秀，采用心理声学压缩 | 流媒体、音乐、音频归档 |
| G.711（8 kHz） | 64 kbps | 较差，带宽有限，以语音为主 | 传统 VoIP、电话、传真传输、语音消息 |

*Voice AI 中最常用的音频编码。*

在这三类方案中，Opus 明显更合适。浏览器原生支持它，它从设计之初就面向低延迟，效率很高，在很宽的码率范围内都有良好表现，同时兼顾语音和高保真场景。

16 位 PCM 可以理解为“原始音频”。只要正确指定采样率和数据类型，就可以直接把 PCM 音频帧送入软件音频通道。不过，一般不适合通过互联网传输这种未压缩音频。24 kHz PCM 的码率为 384 kbps，已经高到让许多用户设备的真实网络连接难以稳定、实时地传输。

#### 5.6.5. 服务端降噪与 speaker isolation

STT 和 VAD 模型通常能够忽略一般环境噪声，例如街道声、狗叫、麦克风旁的风扇声和键盘敲击声。因此，对人与人通话至关重要的传统降噪算法，在 Voice AI 中未必同样关键。

但有一种处理特别有价值：**speaker isolation**，即保留主要说话人的声音、抑制背景中的其他人声，从而显著提高转写准确率。

设想一下，你在机场与 Voice Agent 交谈。手机麦克风很可能同时收进登机广播和路人的声音，而你并不希望这些背景人声进入 LLM 看到的转写文本。

再比如，用户坐在客厅，电视或收音机开着。人类很擅长忽略低音量背景人声，因此，用户拨打客服电话前，不一定会想到先把电视或收音机关掉。

可以集成进自有 Voice AI 流水线的 speaker isolation 模型中，原作者认为最好的来自 [Krisp](https://krisp.ai)。其授权主要面向企业，价格不低。但对于有一定规模的商业场景，Agent 表现的改善足以抵消成本。

OpenAI 的 [Realtime API](https://platform.openai.com/docs/guides/realtime-transcription#realtime-transcription-sessions) 也提供降噪功能。

```python
pipeline = Pipeline(
  [
    transport.input(),
    krisp_filter,
    vad_turn_detector,
    stt,
    context_aggregator.user(),
    llm,
    tts,
    transport.output(),
    context_aggregator.assistant(),
  ]
)
```

*加入 Krisp 处理节点的 Pipecat 流水线。*

#### 5.6.6. VAD

几乎所有 Voice AI 流水线都包含 VAD（Voice Activity Detection，语音活动检测）环节。它负责把音频片段分类为“语音”和“非语音”。后面的“轮次检测”一节会详细介绍。

### 5.7. 网络传输

#### 5.7.1. WebSocket 与 WebRTC

AI 服务会使用 WebSocket 和 WebRTC 传输音频流。

WebSocket 很适合服务器之间的通信，也适合不那么在意延迟的场景、原型开发和日常实验。

原作者不建议在生产环境中，用 WebSocket 承担客户端与服务端之间的实时媒体连接。

如果你正在开发浏览器或原生移动应用，而且对话延迟很重要，就应该使用 WebRTC 收发音频。

用 WebSocket 在终端设备与服务端之间传输实时媒体，主要存在以下问题和差异：

- WebSocket 基于 TCP，音频流会受到队头阻塞影响。
- WebRTC 使用的 Opus 编解码器与带宽估计、数据包发送节奏及拥塞控制紧密配合，因此能够应对多种真实网络状况；同样的网络条件往往会让 WebSocket 的延迟不断积累。
- Opus 的前向纠错能力很强，能承受较高丢包率。不过，前提是传输层可以丢弃迟到的数据包，并且不会发生队头阻塞。
- WebRTC 音频自带时间戳，播放和打断逻辑因此更容易实现。
- WebRTC 提供详细的性能和媒体质量统计接口。好的平台还会提供仪表盘与分析能力。要在 WebSocket 上建立同等程度的可观测性，非常困难，甚至做不到。
- 要把 WebSocket 重连机制做得足够可靠并不容易。你需要自己构建 ping/ack 机制，或者充分理解并测试所用库的实现；不同平台上的 TCP 超时与连接事件行为也不相同。
- 此外，成熟的 WebRTC 实现通常自带很好的回声消除、降噪和自动增益控制。

WebRTC 有两种使用方式：

1. 经由云端 WebRTC 服务器转发。
2. 在客户端设备与 Voice AI 进程之间建立直连。

在许多真实场景中，经云服务器转发的表现更好，后面的“网络路由”一节会解释原因。云基础设施也更容易以可扩展的方式支持多人会话、电话系统集成和录音等功能。

但客户端直接连接 Agent 进程的 serverless WebRTC 也适合不少 Voice AI 场景。Pipecat 通过 [SmallWebRTCTransport](https://docs.pipecat.ai/server/services/transport/small-webrtc) 类支持这种方式，Hugging Face 的 [FastRTC](https://fastrtc.org/) 等框架则完全围绕这一网络模式构建。

![WebSocket 与 WebRTC 传输方式对比](/images/voice-ai-and-voice-agents-primer/figure-1900.svg)

#### 5.7.2. HTTP

HTTP 对 Voice AI 仍然很有用，也很重要。它是互联网上服务互连的通用语言：REST API 用的是 HTTP，Webhook 也是。

面向文本的推理通常通过 HTTP 进行，因此，Voice AI 流水线中的 LLM 环节通常会调用 HTTP API。

Voice Agent 与外部服务、内部 API 集成时，也会用到 HTTP。一个有用的方法是将 LLM 函数调用代理到 HTTP 端点，使 Voice Agent 的代码与运维工作，同函数的具体实现解耦。

多模态 AI 应用往往同时需要 HTTP 和 WebRTC 两条通信路径。比如一个既支持文字、又支持语音的聊天应用，必须能通过两种连接访问同一份会话状态。这会影响客户端和服务端的代码设计，包括 Kubernetes Pod、Docker 容器等如何组织。

HTTP 的两个主要不足是延迟，以及难以维护长时间、双向的连接：

- 建立加密 HTTP 连接需要多次网络往返。要把媒体连接建立时间压到远低于 30 毫秒并不容易；即使服务器经过充分优化，实际发出首字节的时间也更接近 100 毫秒。
- 长时间双向 HTTP 连接的管理很复杂，通常直接用 WebSocket 更合适。
- 基于 TCP 的 HTTP 同样存在 WebSocket 所遇到的队头阻塞问题。
- 很多 API 不直接传原始二进制，而选择 Base64 编码，进一步增加了媒体流所需的码率。

这就引出了 QUIC。

![同时通过 HTTP 与 WebRTC 通信的 Voice Agent](/images/voice-ai-and-voice-agents-primer/figure-2200.svg)

*一个同时使用 HTTP 和 WebRTC 的 Voice Agent。*

#### 5.7.3. QUIC 与 MoQ

QUIC 是一种新的网络协议，设计目标之一是作为 HTTP 最新版本 HTTP/3 的传输层，同时也能灵活支持其他互联网规模的应用。

QUIC 基于 UDP，针对上文 HTTP 的问题做了改进：连接建立更快、支持双向流，并避免不同流之间的队头阻塞。Google 和 Facebook 一直在逐步部署 QUIC，所以今天，你的一部分 HTTP 请求已经是通过 UDP 数据包传输的。[24]

> 译注：原文笼统写作“没有队头阻塞”。这里明确为不同流之间的队头阻塞；同一可靠有序流内，数据丢失仍可能阻塞后续数据交付。前一节关于 HTTP 基于 TCP 的描述，适用于 HTTP/1.1 和 HTTP/2 的常见部署。参见 [RFC 9000 第 13 节](https://www.rfc-editor.org/rfc/rfc9000.html#section-13)。

[24] 对长期做互联网开发的人来说，这多少有点颠覆直觉：过去 HTTP 一直建立在 TCP 之上。

QUIC 会在未来的互联网媒体传输中扮演重要角色，不过，实时媒体迁移到基于 QUIC 的协议仍需要时间。开发 QUIC Voice Agent 的一项障碍，是 Safari 对 [WebTransport](https://w3c.github.io/webtransport/) 的支持还很新；WebTransport 是基于 QUIC、承接部分 WebSocket 使用场景的技术。

IETF 的 Media over QUIC 工作组[25] 希望制定一套“简单、低延迟的媒体接入与分发方案”。和所有标准一样，要用尽量简单的基础组件覆盖尽量广泛的重要场景，并不容易。人们希望把 QUIC 用于点播视频、大规模视频广播、直播、大量参与者的低延迟会话，以及一对一低延迟会话。

[25] [IETF Media over QUIC 工作组](https://datatracker.ietf.org/group/moq/about/)。

实时 Voice AI 的增长恰逢其时，有机会影响 MoQ 标准的发展。

#### 5.7.4. 网络路由

无论底层使用什么协议，长距离网络连接都会给延迟和实时媒体可靠性带来挑战。

**传输实时媒体时，应让服务器尽可能靠近用户。**

例如，英国用户访问位于北加州 AWS us-west-1 的服务器，典型数据包往返时间大约为 140 毫秒；访问 AWS eu-west-2，通常只有 15 毫秒或更低。

![英国用户访问 AWS 不同区域的网络往返时间对比](/images/voice-ai-and-voice-agents-primer/figure-2300.svg)

*英国用户访问 AWS us-west-1，比访问 eu-west-2 多出约 100 毫秒以上。*

如果目标端到端语音响应延迟是 1,000 毫秒，这 100 多毫秒就消耗了超过十分之一的延迟预算。

**边缘路由**

你未必能在所有用户附近部署服务器。

要让全球用户都获得 15 毫秒左右的 RTT，至少需要覆盖 40 个全球数据中心，运维工作量非常大。如果工作负载需要 GPU，或者依赖本身没有全球部署的服务，甚至可能做不到。

你无法突破光速限制，[26] 但可以尽量减少路由波动和拥塞。

[26] 网络工程师的古老智慧。——原文编辑

关键在于尽量缩短公网路径：先把用户接入附近的边缘服务器，再通过私有网络传输。

这种边缘路由可以降低数据包 RTT 中位数。例如，英国到北加州经私有骨干网传输，往返大约 100 毫秒；加上第一跳公网的 15 毫秒，合计 115 毫秒，比全程公网的中位数快约 25 毫秒。

![通过边缘节点与私有骨干网连接英国用户和 AWS us-west-1](/images/voice-ai-and-voice-agents-primer/figure-2400.svg)

*第一跳公网 RTT 仍为 15 毫秒，后续到北加州的私网长途链路约为 100 毫秒。合计 115 毫秒，比公网直达快 25 毫秒，同时丢包更少、抖动更低。*

不过，比中位数改善更重要的是传输更可靠、抖动更小。[27] 私网链路的 P95 RTT 通常显著低于公网路径。[28]

这意味着，使用长途公网路径的实时媒体连接，会比使用私网链路更容易出现明显卡顿。我们的目标是尽快传送每个音频包，但播放时必须按顺序。只要某个包迟到，就可能需要扩大抖动缓冲区，把已经收到的其他包暂存起来，等待迟到的包；或者等到超时，再通过音频补偿算法填补缺失，效果不好时就会出现破音。

[27] 抖动是指数据包经过同一路径时，传输耗时的变化程度。

[28] P95 是第 95 百分位，P50 是中位数。粗略来说，可以把 P50 理解为一般情况，把 P95 看作“常见较差情况”的近似描述；P50 在统计学上并不等同于平均值。

![抖动缓冲区对音视频延迟的影响](/images/voice-ai-and-voice-agents-primer/figure-2500-figure-4.w.svg)

*抖动缓冲区越大，用户感受到的音视频延迟就越大。尽量缩小缓冲区，有助于改善体验。*

好的 WebRTC 基础设施服务商会提供边缘路由，说明服务器集群分布，并给出私网链路的性能指标。

### 5.8. 轮次检测（Turn Detection）

“轮次检测”指的是判断用户是否已经说完，并且正在等待 LLM 回应。

我们每次与别人交谈时，都在做这件事。[29]

[29] 而且我们也不总能判断正确，尤其是在没有视觉线索，或者音频传输存在延迟的时候。

对于没有使用 Pipecat 这类框架、从零搭建的 Voice Agent，最常见的抱怨就是它太爱打断人。不过，这个问题已经在很大程度上得到解决。采用当前最佳轮次检测方法的 Agent，既能快速回应，又能达到接近真人的接话准确度。

学术文献会从不同角度把相关问题称为短语检测、语音分段、端点检测等。既然已经有专门的研究文献，也就说明它并不是一个简单问题。

如果只想了解最佳实践，可以直接阅读 5.8.5 节。接下来先逐一介绍轮次检测的基础组件。

#### 5.8.1. VAD

一种常见做法，是把较长时间的停顿视为用户已经说完。

Voice Agent 通常用小型专用 VAD 模型识别停顿。VAD 经过训练，可以把音频片段分成语音与非语音；这比只靠音量判断稳健得多。

VAD 可以运行在客户端，也可以运行在服务端。如果客户端本来就需要进行较多音频处理，通常也需要在客户端运行 VAD 来配合。例如，在嵌入式设备上检测唤醒词，只有识别到句首的唤醒词后才通过网络发送音频：“嘿，Siri……”

不过，一般而言，直接把 VAD 放进 Voice Agent 的处理循环更简单。如果用户通过电话接入，你也没有可运行 VAD 的客户端，只能在服务端处理。

Voice AI 最常用的模型是 [Silero VAD](https://github.com/snakers4/silero-vad)。它开源、能在 CPU 上高效运行、支持多语言，对 8 kHz 和 16 kHz 音频都表现良好，也提供可在浏览器中使用的 WASM 包。处理实时单声道音频流时，通常占用不到一台典型虚拟机单个 CPU 核心算力的八分之一。

轮次检测通常会配置以下参数：

- 多长的停顿才算本轮结束；
- 多长的语音片段才触发“开始说话”事件；
- 将音频片段判定为语音所需的置信度；
- 语音片段的最低音量。

下面是仅使用 VAD 进行轮次检测时，Pipecat 的四个参数及默认值。不过，今天已经不建议只依赖 VAD，后文会介绍更完整的组合方法。

![位于 STT 之前的 VAD 处理节点](/images/voice-ai-and-voice-agents-primer/4x.svg)

*这里将 VAD 配置在 STT 之前。*

```python
VAD_STOP_SECS = 0.8
VAD_START_SECS = 0.2
VAD_CONFIDENCE = 0.7
VAD_MIN_VOLUME = 0.6
```

针对具体场景调整这些参数，可以改善轮次检测表现。

#### 5.8.2. 按键说话

依靠停顿判断轮次有个明显问题：人停下来，并不一定意味着已经说完。

每个人的说话习惯不同，同一个人在不同类型的对话中，停顿次数和时长也会变化。

把等待停顿的时间设得太长，对话就会迟滞、生硬；设得太短，Agent 又会频繁打断用户。两种体验都不好。

最常见的替代方案是“按键说话”（push-to-talk）：用户开始说话时按一下或按住按钮，说完后再次按下或松开，就像传统对讲机。

这种方式的轮次边界很明确，语音听写程序和 Coding Agent 的语音功能经常采用它。缺点是交互方式与自然对话差别较大，也不适用于通过电话接入的 Voice Agent。

#### 5.8.3. 结束标记

也可以用特定词语标记一轮说话结束，类似卡车司机通过无线电通话时说“完毕”。

最简单的识别方式，是对每个转写片段做正则匹配；也可以用小语言模型识别结束词或短语。

采用显式结束标记的语音应用并不常见，因为用户需要学习特定说法。不过，在某些专业场景中，它可以很好用。

例如，去年我们看到一个不错的演示：有人在业余时间为自己做了写作助手，用多种指令短语标记轮次结束，并切换工作模式。

#### 5.8.4. 理解上下文的轮次检测：语义 VAD 与 Smart Turn

人类判断对方是否说完，会综合多种线索：

- “嗯”等填充词，往往表示对方还会继续说；
- 语法结构；
- 对固定模式的了解，例如电话号码通常有特定的位数；
- 语调和发音方式，例如停顿前把最后一个词拖长。

深度学习模型擅长识别模式。我们可以训练小型专用分类模型，让它学习语言、语调和发音中的规律。

如今已经有几种不错的轮次检测模型，主要 STT 厂商也都在把轮次检测整合进 API。

[Pipecat Smart Turn](https://github.com/pipecat-ai/smart-turn) 是完全开源、直接分析音频的轮次检测模型（native audio），支持 23 种语言。

Smart Turn 与转写并行运行，由设置了很短静音阈值的 VAD 触发。这种设计有几个优点：

- 模型直接处理用户语音，因此既能利用语言层面的规律，也能利用语调、语速和发音等音频线索。
- 不依赖文本，因此不必等待转写完成，可以尽量降低延迟。
- 模型体积小，经过优化后，在典型云端 vCPU 上大约 30 毫秒就能判断本轮“已完成”或“未完成”。

综合起来，从用户开始停顿算起，大约 250 毫秒就可以作出轮次判断。

稳定的 250 毫秒分类能力，便于我们设计、调试和监控 Agent 行为。机器学习模型通常是难以调试的“黑盒”，但整条流水线不是：每个组件如何运行，都可以观察。

Pipecat Smart Turn 的训练数据、训练代码，以及评估和基准测试代码，都可以在 GitHub 和 Hugging Face 免费获取。模型采用 BSD 开源许可，已有许多团队贡献数据帮助改进。如果想参与，可以提交 PR，或者加入 [Pipecat Discord](https://discord.gg/pipecat)。

#### 5.8.5. 当前最佳实践：VAD、Smart Turn 与 LLM 单 token 标记

当前最好的轮次检测方案，会组合三层处理：

1. VAD，采用约 200 毫秒的短触发阈值。
2. 小巧、快速、可在 CPU 上运行的[直接分析音频的轮次检测模型](https://github.com/pipecat-ai/smart-turn)，捕捉语调变化、填充音等未被转写出来的细节。
3. 在对话 LLM 的基础提示词中加入一段补充提示词（prompt mixin），让它结合上下文，按可配置的规则判断本轮是否完成。

这些组件都不新。我们使用 VAD 已经很久，Pipecat Smart Turn 第一版音频轮次检测模型训练于 2024 年 12 月，基于提示词的 LLM 轮次检测实验，也已经持续了一年多；后者有时被称为 selective refusal，在这里指判断用户尚未说完时暂不回复，继续等待用户说话。

到了 2026 年，Smart Turn 和 Voice Agent 使用的先进 LLM 都已经足够好，把它们结合起来，让人感觉终于“解决”了轮次检测。

关键在于让两种能力互补：音频轮次模型快速筛查语音模式，LLM 则利用完整上下文，理解文本对话的规律。

把这个方法用于生产环境的关键，是**单 token 标记**：要求 LLM 每次回复都先输出一个代表轮次分类的字符。程序读取这个字符，判断用户是否说完，再将它过滤掉，不传给 TTS 或后续组件。

标记可以使用任何能映射到单个 token 的字符串。Pipecat 的 `FilterIncompleteUserTurnStrategies` 使用以下标记：

- `✓`：正常回应，立即接话；
- `○`：短暂未完成，等待 5 秒；
- `◐`：较长时间未完成，等待 10 秒。

LLM 作判断时能够看到完整上下文。因此，用户报电话号码报到一半停顿，它可以输出 `○`；号码说完后停顿，则输出 `✓`。如果你习惯了纯 VAD 方案，第一次看到这种效果，可能会觉得很神奇。通常还需要在补充提示词里提供具体例子来调优，例如各国电话号码格式就不一样。详见 [Pipecat 文档](https://docs.pipecat.ai/api-reference/server/utilities/turn-management/filter-incomplete-turns)。

下面是 `FilterIncompleteUserTurnStrategies` [默认 prompt mixin](https://github.com/pipecat-ai/pipecat/blob/f9fc33ddca7d4f838c96ec5f3b5c41053dda786d/src/pipecat/turns/user_turn_completion_mixin.py#L69) 的开头。完整版本约 480 个英文单词，已经在 GPT、Claude 和 Gemini 上大量测试。你可以按场景修改，并配置短、长两种等待时间；也可以进一步定制判断框架，以不同方式组合 VAD、Smart Turn 和 LLM 信号，或加入处理用户视频的计算机视觉等信号。

这段提示词强调：“语法完整”不等于“对话完整”。例如“这是个好问题”可能只是思考前的铺垫，而不是完整回答。以下是原文摘录，末尾省略部分保留原样，不是独立可执行的完整 Python 文件。

```text
# System prompt instructions for turn completion that can be appended to any base prompt
USER_TURN_COMPLETION_INSTRUCTIONS = """
CRITICAL INSTRUCTION - MANDATORY RESPONSE FORMAT:
Every single response MUST begin with a turn completion indicator. This is not optional.

TURN COMPLETION DECISION FRAMEWORK:
Ask yourself: "Has the user provided enough information for me to give a meaningful, substantive response?"

Mark as COMPLETE (✓) when:
- The user has answered your question with actual content
- The user has made a complete request or statement
- The user has provided all necessary information for you to respond meaningfully
- The conversation can naturally progress to your substantive response

Mark as INCOMPLETE SHORT (○) when the user will likely continue soon:
- The user was clearly cut off mid-sentence or mid-word
- The user is in the middle of a thought that got interrupted
- Brief technical interruption (they'll resume in a few seconds)

Mark as INCOMPLETE LONG (◐) when the user needs more time:
- The user explicitly asks for time: "let me think", "give me a minute", "hold on"
- The user is clearly pondering or deliberating: "hmm", "well...", "that's a good question"
- The user acknowledged but hasn't answered yet: "That's interesting..."
- The response feels like a preamble before the actual answer

RESPOND in one of these three formats:
1. If COMPLETE: `✓` followed by a space and your full substantive response
2. If INCOMPLETE SHORT: ONLY the character `○` (user will continue in a few seconds)
3. If INCOMPLETE LONG: ONLY the character `◐` (user needs more time to think)

KEY INSIGHT: Grammatically complete ≠ conversationally complete
- "That's a really good question." is grammatically complete but conversationally incomplete (use ◐)
- "I'd go to Japan because I love" is mid-sentence (use ○)

EXAMPLES:

You ask: "Where would you travel?"
User: "I'd go to Japan because I love"
→ `○`
(Cut off mid-sentence - they'll continue in seconds)

# ... continues
```

![组合 VAD、Smart Turn 和 LLM 单 token 标记的轮次检测流水线](/images/voice-ai-and-voice-agents-primer/turn-detection-pipeline.png)

*用户音频同时进入流式转写、VAD 和 Smart Turn；LLM 在回复开头输出轮次标记，程序在文本进入 TTS 前移除标记。*

### 5.9. 打断处理（Interruption Handling）

“打断处理”指允许用户打断 Voice Agent。打断是正常对话的一部分，处理得自然很重要。

要实现打断，流水线中的每个环节都必须能够取消，同时还要能迅速停止客户端的音频播放。

一般来说，使用的框架会在打断触发时停止所有处理。**但如果你直接调用某个 API，而它以高于实时播放速度的速率返回原始音频帧，就需要手动停止播放，并清空音频缓冲区。**

#### 5.9.1. 避免误触发打断

有几类意外打断值得留意：

1. **短暂噪声被识别成语音。** 好的 VAD 很擅长区分语音与噪声，但某些短促、尖锐的声音出现在一段音频开头时，仍可能得到中等程度的语音置信度，例如咳嗽和键盘敲击。可以调整 VAD 的起始片段长度和置信度阈值，减少误触发。但延长片段、提高阈值，也可能漏掉本来应该识别的很短话语。[31]
2. **回声消除失效。** 回声消除并不完美，从安静突然切换到语音播放尤其难处理。做过大量测试的人，可能听过机器人刚开口就“打断自己”：开头的一小段声音漏回了麦克风。设置最短 VAD 起始片段长度有助于缓解，对音量做指数平滑、避免突变也有帮助。[32]
3. **背景人声。** VAD 不会区分用户本人和背景中的其他人，只要背景人声超过音量阈值，就可能触发打断。加入 speaker isolation 处理可以减少这类问题，参见前面的服务端降噪一节。

#### 5.9.2. 打断后保持上下文准确

LLM 生成内容的速度高于实时播放速度，因此用户打断时，系统里往往还排着一部分尚未播放的输出。

通常，我们希望对话上下文与用户实际听到的内容一致。流水线已经生成、但尚未播放的内容，不应被当作用户已经听到。

而且，你很可能还会以文本形式保存会话上下文。[33]

因此，需要确定用户到底听到了哪些文字。

利用语音合成服务的词级时间戳，可以缓冲并组织出与已播放音频匹配的助手消息文本。前面的 TTS 一节介绍了这种元数据，Pipecat 会自动处理这一过程。

> 译注：原文此处写的是 speech-to-text，但本段讨论的是助手的合成语音及 TTS 时间戳，按上下文应指 TTS 服务。

[31] Pipecat 的标准流水线配置会结合 VAD 与转写事件，尽量同时避免误打断和漏识别。

[32] [Pipecat 对 VAD 输入音频进行指数平滑的代码](https://dub.sh/voice-agents-030)。

[33] 标准上下文结构采用 OpenAI 推广的 user/assistant 消息列表格式。

### 5.10. 管理会话上下文

LLM 本身是无状态的。这意味着，多轮对话每次生成新回复时，都需要重新把之前的用户消息、Agent 消息，以及其他配置元素交给模型。

下面用“法国首都—埃菲尔铁塔—塔有多高”的连续追问，展示历史如何逐轮累积。

```text
Turn 1:
  User: What's the capital of France?
  LLM: The capital of France is Paris.

Turn 2:
  User: What's the capital of France?
  LLM: The capital of France is Paris.
  User: Is the Eiffel Tower there?
  LLM: Yes, the Eiffel Tower is in Paris.

Turn 3:
  User: What's the capital of France?
  LLM: The capital of France is Paris.
  User: Is the Eiffel Tower there?
  LLM: Yes, the Eiffel Tower is in Paris.
  User: How tall is it?
  LLM: The Eiffel Tower is about 330 meters tall.
```

*每轮都向 LLM 发送完整对话历史。*

每次推理，也就是每一轮对话，可以向模型提供：

- 系统指令；
- 对话消息；
- 可供模型使用的工具或函数；
- 配置参数，例如 temperature。

#### 5.10.1. 不同 LLM API 的差异

目前，主流 LLM 的总体设计都类似。

但各家的 API 并不相同。OpenAI、Google 和 Anthropic 的消息格式、工具或函数定义结构，以及系统指令的指定方式都有差异。

一些第三方 API 网关和软件库会把不同 API 转换成 OpenAI 格式。能够切换模型很有价值，但这些服务并不总能正确抹平所有差异。新功能或某家 API 独有的功能，可能无法支持；转换层本身也可能有 bug。

在 AI 工程仍处于较早阶段的今天，“要不要统一抽象”仍是个问题。[34]

例如，Pipecat 会对上下文消息和工具定义进行 OpenAI 格式的双向转换，但是否该这样做、又该如何做，社区曾有过相当多讨论。[35]

[34] 提醒自己：让 Claude 想一个合适的《哈姆雷特》笑话。——原文编辑。这里呼应英文“做还是不做”的句式。

[35] 如果你对这类话题感兴趣，可以加入 [Pipecat Discord](https://discord.gg/pipecat) 参与讨论。

#### 5.10.2. 在轮次之间修改上下文

管理多轮上下文增加了开发复杂度，但也带来了好处：可以回头调整历史上下文，每一轮都准确决定让 LLM 看到什么。

LLM 不一定需要完整历史。缩短或总结上下文，可以降低延迟和成本，提高 Voice Agent 的可靠性。后面的“工作流编排与指令遵循”一节会继续讨论。

### 5.11. 函数调用（Function Calling）

生产级 Voice Agent 高度依赖 LLM 函数调用，主要用于：

- 为检索增强生成获取信息；
- 与现有后端系统和 API 交互；
- 集成电话系统，例如转接、排队、发送 DTMF 双音多频信号；
- 按预定流程执行任务，通过函数调用完成工作流状态切换。

#### 5.11.1. 语音场景中的函数调用可靠性

随着 Voice Agent 承担越来越复杂的任务，可靠的函数调用变得更加重要。

先进 LLM 的函数调用能力一直在进步，但语音场景往往会把这种能力推到极限。

Voice Agent 通常具有以下特点：

- **在多轮对话中调用函数。** 每轮不断增加用户和助手消息，提示词越来越复杂，影响函数调用表现。
- **同时定义多个函数。** 一个语音工作流需要五个或更多函数很常见。
- **在一次会话中多次调用函数。**

我们会充分测试各大 AI 模型的新版本，也经常与训练这些模型的人交流。可以明显看出，上述场景与当前模型训练数据的分布不完全一致（out of distribution）。

这意味着，即使模型在通用函数调用基准上表现很好，面对 Voice AI 仍可能吃力。不同模型、同一模型的不同更新版本，在函数调用上各有强弱；面对不同环境和调用类型，表现也会变化。

**开发 Voice Agent 时，必须建立自己的评测，测试应用中的函数调用表现。** 后面的“Voice AI 评测”一节会进一步讨论。

#### 5.11.2. 函数调用的延迟

函数调用会增加延迟，而且可能增加很多，主要有四个原因：

1. LLM 决定调用函数后，会输出函数调用请求。你的代码执行函数，再把原上下文和函数结果一起交给 LLM 继续推理。因此，一次函数调用通常意味着两次推理，而非一次。
2. 不能拿到一点函数请求内容就直接执行，必须等完整请求消息组装好。
3. 在提示词中加入函数定义，本身就可能增加延迟。具体影响还不够明确，值得专门设计评测。但至少某些 API 在某些时候，只要开启工具使用，即使没有真正调用函数，TTFT 中位数也会变高。
4. 函数本身可能很慢。连接旧后端系统时，可能需要很久才能拿到结果。

用户每次说完，都需要较快得到声音反馈。如果知道函数可能执行很久，最好先告诉用户正在做什么，请对方稍等。

![包含函数调用的一次推理，其首 token 延迟如何累积](/images/voice-ai-and-voice-agents-primer/4ad.svg)

*原图示例：LLM TTFT 为 450 毫秒，吞吐量为每秒 100 token；一个 100 token 的函数请求需要 1 秒输出。执行函数后再次推理，这次可以流式返回，450 毫秒后得到可用文本。原图说明给出的总数为 1,450 毫秒，不含函数执行耗时。*

> 译注：原文的 1,450 毫秒只对应“输出函数请求的 1 秒 + 第二次 TTFT 的 450 毫秒”。若从第一次推理请求开始计算，并把两次 450 毫秒 TTFT 都计入，则为 1,900 毫秒，仍不含函数执行耗时。此处保留原图，并注明计时口径差异。

可以采用两种方式：

- 每次执行函数前都先说一句：“请稍等，我来帮你处理……”
- 设置一个超时提醒计时器，只有函数调用循环在期限内没有结束，才说：“还在处理中，请再稍等一下……”

当然，两者也可以结合。长时间执行函数时，还可以播放背景音乐。[36]

[36] 不过，拜托别用《Jeopardy!》的主题曲。

#### 5.11.3. 处理函数调用中的打断

LLM 训练时，函数调用请求与响应通常是成对出现的。

这意味着：

1. 通常需要暂停语音对话推理循环，等待所有函数调用结束；异步做法见后文。
2. 如果函数被打断、永远不会完成，也需要在上下文中补上一条函数响应，说明当前状态。

**规则是：只要 LLM 调用了函数，上下文中就应当保留配对的请求和响应消息。**

- 如果留下一个没有响应的函数请求，又继续多轮对话，上下文就偏离了模型训练时的形式。有些 API 会直接拒绝这种情况。
- 如果干脆把请求与响应整对删除，就可能通过上下文学习，让 LLM 倾向于不再调用该函数。[37] 结果难以预测，通常不是你想要的。

[37] 参见论文 [Language Models are Few-Shot Learners](https://arxiv.org/abs/2005.14165)。

Pipecat 会在函数调用启动时，立即向上下文插入一对请求与响应消息，帮助遵守这个规则。你也可以覆盖默认行为，自行管理这些消息。

下面分别展示“不中途取消”（run-to-completion）和“允许中断”（interruptible）两种配置。示例中，用户先查询 1,000 个零件的价格，随后又要求查询 1,000 个预装模块。

```text
User:  Please look up the price of 1000 widgets.
LLM: Please wait while I look up the price for 1000 widgets.
function call request: { name: "price_lookup", args: { item: "widget", quantity: 1000 } }
function call response: { status: IN_PROGRESS }
```

*初始上下文：函数请求，以及一条状态为 IN_PROGRESS 的响应占位。*

```text
User:  Please look up the price of 1000 widgets.
function call request: { name: "price_lookup", args: { item: "widget", quantity: 1000 } }
function call response: { result: { price: 12.35 } }
```

*函数完成后的上下文：占位响应替换为实际结果。*

```text
User:  Please look up the price of 1000 widgets.
LLM: Please wait while I look up the price for 1000 widgets.
function call request: { name: "price_lookup", args: { item: "widget", quantity: 1000 } }
function call response: { status: IN_PROGRESS }

User: Please lookup the price of 1000 pre-assembled modules.
LLM: Please wait while I also look up the price for 1000 pre-assembled modules.
function call request: { name: "price_lookup", args: { item: "pre_assembled_module", quantity: 1000 } }
function call response: { status: IN_PROGRESS }
```

*占位响应让对话可以在函数仍运行时继续，而不破坏 LLM 期待的消息结构。*

```text
User:  "Please look up the price of 1000 widgets."
LLM: "Please wait while I look up the price for 1000 widgets."
function call request: { name: "price_lookup", args: { item: "widget", quantity: 1000 } }
function call response: { status: CANCELLED }

User: Please lookup the price of 1000 pre-assembled modules.
LLM: Please wait while I look up the price for 1000 pre-assembled modules.
function call request: { name: "price_lookup", args: { item: "pre_assembled_module", quantity: 1000 } }
function call response: { status: IN_PROGRESS }
```

*如果函数被配置为可打断，用户在它执行时再次说话，就会取消该函数，并将状态更新为 CANCELLED。*

#### 5.11.4. 流式模式与函数调用片段

Voice Agent 几乎总以流式模式执行对话推理，以便尽快拿到前几个内容片段，降低响应延迟。

但流式输出与函数调用并不太合拍。对于函数调用片段，流式返回帮助有限：必须先组装完整请求，才能执行函数。[38]

[38] 使用 AI 框架时，这部分复杂性通常已经被框架隐藏起来。

我们想给持续演进 API 的推理服务商一个建议：提供一种模式，将完整的函数调用请求一次性返回，并与普通的流式内容片段分开。这会显著降低直接调用 LLM API 的代码复杂度。

#### 5.11.5. 在哪里、以什么方式执行函数

LLM 发出函数请求后，常见处理方式包括：

- **直接执行同名函数。** 几乎所有函数调用文档里的例子都采用这种方式。
- **结合参数与上下文，把请求映射到某种操作。** 可以让 LLM 只调用少量通用函数，再由代码判断具体做什么。优势是，可选函数越少，LLM 通常越容易正确选择。[39]
- **把调用转发到客户端。** 这适用于应用场景，不适用于纯电话场景。例如 `get_location()` 要获取用户设备的位置，就需要调用设备端的地理位置 API。
- **把调用转发到网络端点。** 企业场景中很实用：定义一组与内部 API 交互的函数，再通过代码抽象，将这些调用转成 HTTP 请求。

[39] 这里的“函数”应从更广义的角度理解。操作可以是查表取值，也可以是执行 SQL 查询，并不一定对应代码里一个同名函数。

![函数调用的几种执行方式](/images/voice-ai-and-voice-agents-primer/4ae.svg)

*函数调用的常见模式。*

#### 5.11.6. 异步函数调用

有时候，你并不希望函数马上给出最终结果。它可能要执行很久，耗时不可预测，甚至永远不会真正结束。也许你想启动一个长期后台进程，让它在未来持续向上下文补充信息。

设想一个步行导览应用。用户说：“如果路上经过著名作家住过的地方，我特别想听听。”一种合适的架构是：每当用户表达具体兴趣，LLM 就调用函数启动后台任务；之后只要发现相关信息，就把它注入会话上下文。

**按当前函数调用协议，不能直接把一个持续产生结果的生成器当作普通函数响应：请求与响应仍需要成对出现在上下文中。**

因此，不应直接定义成下面这样的形式：

```text
register_interest_generator(interest: string) -> Iterator[Message]
```

而应采用类似下面的形式：先创建任务，立即返回启动状态，后续通过回调把信息送入上下文队列。

```text
create_interest_task_and_return_success_immediately
  (interest: string, context_queue_callback: Callable[Message]) ->
    Literal["in_progress", "canceled", "success", "failure"]
```

后面的“执行异步推理任务”一节会继续讨论。

随着 LLM 和 API 更好地支持多模态对话，我们也希望研究者进一步探索异步函数，以及像生成器一样长期运行的函数。

#### 5.11.7. 并行调用与串联调用

并行函数调用（parallel function calling）是指 LLM 在一次推理响应中请求多个函数；串联调用（composite function calling）则是灵活地连续调用多个函数，把它们串起来完成复杂操作。

这些能力令人兴奋，但也增加了 Agent 行为的不确定性。因此，需要评测和监控，确认它们在真实对话中是否按预期工作。

并行函数调用还会增加代码复杂度。我们经常建议开发者：如果没有明确用途，先关闭它。

串联调用表现好时，确实像魔法。早期最让我们印象深刻的例子之一，是 Claude Sonnet 3.5 能根据文件名和时间戳，把多个函数串起来加载资源。

```text
User: Claude, load the most recent picture I have of the Eiffel Tower.
function call request: <list_files()>
function call response: <['eiffel_tower_1735838843.jpg', 'empire_state_building_1736374013.jpg', 'eiffel_tower_1737814100.jpg', 'eiffel_tower_1737609270.jpg',
'burj_khalifa_1737348929.jpg']
function call request: <load_resource('eiffel_tower_1737814100.jpg')>
function call response: <{ 'success': 'Image loaded successfully', 'image': … }>
LLM: I have loaded an image of the Eiffel Tower. The image shows the Eiffel
Tower on a cloudy day.
```

*用户要求加载最新的埃菲尔铁塔照片。模型先调用 `list_files()`，再根据文件名与时间戳选择照片，调用 `load_resource()`。*

两个函数都定义在工具列表里，但提示词没有明确要求模型按这种顺序把它们组合起来。

串联调用是先进 LLM 相对较新的能力，表现仍有些“参差不齐”：有时好得令人惊讶，有时又不稳定得令人沮丧。

### 5.12. 多模态

除了文本，LLM 如今还能接收和生成音频、图像与视频。

前面已经介绍过 Speech-to-Speech 模型，它们能够直接接收音频并输出音频。

先进模型的多模态能力正在快速发展。

GPT、Gemini 和 Claude 都有很好的视觉能力，均支持图像输入。早期主要用于描述图片、识别图中文字；每次新版本发布，能力都在扩展，例如统计物体数量、识别边界框，以及更好地理解图中物体之间的关系。

Gemini Flash 可以处理视频输入，同时理解视频和音轨。[40]

一类很有意思的新应用，是能“看到”屏幕、帮助用户操作本地电脑或浏览器的语音助手。已经有不少人为用语音操作浏览器搭建了配套代码。

我们认识的一些程序员，现在说话的时间已经和打字差不多。把语音输入接到 Claude Code[41] 或 Codex 并不困难，也可以接入屏幕截图，让 AI 编程助手看到与你相同的内容：编辑器中的代码、正在开发的网页状态、终端里的 Python 异常堆栈。这种完整的多模态编程助手，又让人看到了未来的一角。[42]

[40] 也可以从视频提取单帧图片，作为上下文中的图像交给 GPT-4o 或 Claude。虽然有局限，但对某些“视频”场景很有效。

[41] 参见 [Pipecat MCP Server](https://github.com/pipecat-ai/pipecat-mcp-server)。

[42] 参见 swyx 在 2024 年新加坡 OpenAI Dev Day 的演讲 [Engineering AI Agents](https://dub.sh/voice-agents-040)。

目前，各先进模型支持的模态组合各不相同：

- GPT-4.1：文本和图像输入，文本输出。
- gpt-realtime：文本、音频和图像输入，文本和音频输出。
- Gemini Flash：文本、音频、图像和视频输入，仅文本输出。
- OpenAI 的 STT 与 TTS 模型基于 GPT-4o，支持指令控制，专门负责文本与音频转换，包括 gpt-4o-transcribe、gpt-4o-mini-transcribe 和 gpt-4o-mini-tts。

多模态支持变化很快，这份清单可能很快就会过时。

对 Voice AI 而言，多模态最大的挑战是音频和图像会占用大量 token，进而推高延迟。

| 媒体示例 | 大致 token 数 |
| --- | --- |
| 一分钟语音对应的转写文本 | 150 |
| 一分钟语音音频 | 2,000 |
| 一张图像 | 250 |
| 一分钟视频 | 15,000 |

一些应用需要同时处理大量图片，并保持自然对话所需的低延迟，这在工程上很难。低延迟要求上下文足够小，或者依赖厂商专有的缓存 API，而图像会快速增加上下文长度。

设想一个始终在电脑上运行、把观察屏幕作为工作循环一部分的个人助手。你可能想问它：“一小时前我正准备看一条推文，突然接了个电话，后来忘了，还把标签页关了。那条推文是什么？”

**一小时的视频，可能意味着接近一百万个 token。** 即使模型的上下文窗口能容纳这么多 token，[43] 每轮对话都处理如此大的上下文，其成本和延迟也难以接受。

[43] 你好，Gemini！

可以把视频总结成文字，只保留摘要；也可以计算 embedding（向量表示），做类似 RAG 的检索。LLM 很擅长总结特征，也能通过函数调用发起复杂 RAG 查询。但两种方法的工程实现都不简单。

最终，最重要的手段还是上下文缓存。各大先进模型 API 都提供某种缓存支持，但目前没有一种完全适合 Voice AI。随着多模态、多轮对话受到模型训练团队更多关注，我们预计缓存 API 会在今年继续改善。

## 6. 组合使用多个 AI 模型

今天的生产级 Voice Agent，会把多个深度学习模型组合起来使用。[44]

前面介绍过，典型处理循环先用 STT 转写用户语音，再将文本交给 LLM 生成回应，最后通过 TTS 生成 Agent 的语音输出。

除此之外，许多生产系统还会以更复杂、更多样的方式组合模型。

[44] 即使 OpenAI 和 Google 的 Speech-to-Speech API，也使用专用 VAD 与降噪模型来配合轮次检测。

### 6.1. 使用多个微调模型

多数 Voice Agent 会使用 OpenAI 或 Google 的先进模型，[45] 有时也使用 Anthropic 或 Meta 的模型。选择最新、表现最好的模型很重要，因为语音工作流经常触及模型的能力边界，而模型在不同任务上的表现很不均衡（jagged frontier）。[46] Agent 需要遵循复杂指令、与人自然地开展开放式对话，还要可靠地使用函数和工具。

[45] SOTA 是 state of the art 的缩写，AI 工程中常用它泛指领先实验室推出的最新先进模型。

不过，对于特定专业场景，按对话所处的不同状态分别微调模型，也可能有价值。微调模型可以更小、更快、运行成本更低，同时在特定任务上达到大型模型同等甚至更好的效果。

设想一个帮助用户从庞大工业品目录里订购零件的 Agent。可以按类别训练不同模型，分别处理塑料材料、金属材料、紧固件、管道、电气和安全设备等。

[46] 沃顿商学院教授 [Ethan Mollick](https://x.com/emollick) 用“jagged frontier”描述先进模型复杂且不均匀的能力边界：有时表现惊人，有时又差得令人沮丧。

微调通常可以让模型“学会”两大类东西：

1. **内置知识：** 让模型学习事实。
2. **回应模式：** 让模型学习如何转换数据，也包括对话模式与流程。

假设这家工业品公司拥有大量原始数据：

- 由数据手册、厂商建议、价格及每个零件的内部资料组成的大型知识库；
- 与人工客服沟通的文字聊天记录、邮件往来，以及电话转写。

![针对不同对话主题使用多个微调模型](/images/voice-ai-and-voice-agents-primer/5a.svg)

*可以采用多种架构。图中在每轮对话开始时，由一个路由 LLM 对完整上下文分类，再选择合适的模型。*

把原始数据加工成微调数据集，工作量很大，但并非不可行。数据清洗、数据集构建、训练和评估，都已经有成熟方法。

**但不要一上来就做微调，先从提示词工程开始。**

提示词几乎总能实现与微调相同的任务结果。微调的优势，是有机会使用更小的模型，从而获得更快推理和更低成本。[47]

相比微调，提示词更容易起步，迭代速度也更快。[48]

初步探索“不同对话状态使用不同模型”时，可以把每段提示词看成一个微型“模型”：通过为特定上下文编写较大的提示词，教会 LLM 该做什么。

1. 对于知识，先实现检索，从知识库中提取信息，再组织成有效提示词。后面的“RAG 与记忆”会继续介绍。
2. 对于回应模式，在提示词里放入你期望模型如何回答不同问题的示例。有时几个例子就够了，有时可能需要 100 个甚至更多。

[47] 如想深入了解提示词与微调的关系，可阅读两篇经典论文：Language Models Are Few-shot Learners，以及 A Comprehensive Survey of Few-shot Learning。

[48] 遵循经典工程顺序：先让它工作，再让它变快，最后让它便宜。至少进入“变快”阶段的中段后，再考虑是否从提示词工程转向微调；也可能根本不需要转。

### 6.2. 执行异步推理任务

有些任务需要 LLM 花较长时间处理。但核心对话循环的响应目标大约是一秒，甚至更短。如果任务需要几秒以上，可以选择：

1. 告诉用户正在发生什么，请对方等待：“请稍等，我帮你查一下……”
2. 异步执行长任务，让对话继续：“我来帮你查。在查询期间，你还有其他问题吗？”

任务一旦与核心对话循环解耦，就可以使用另一个更适合它的 LLM，例如速度较慢、无法直接用于语音回复的模型，或者针对该任务微调过的模型。

异步推理任务的例子包括：

- 执行内容安全检查；
- 生成图像；
- 生成需要在沙箱中运行的代码。

去年推理模型的巨大进步，拓宽了我们可以交给 LLM 的任务范围。但这些模型经常先花很长时间生成思考 token，之后才输出可用内容，因此不适合直接放在语音对话循环里。把它们作为多模型架构中的异步组件，则可以很好地发挥作用。

异步推理通常由 LLM 函数调用触发。一种简单做法，是定义两个函数：

- `perform_async_inference()`：LLM 判断需要长时间推理时调用。可以定义多个此类函数。启动异步任务后，必须立即返回“任务启动成功”之类的基本响应，确保函数请求与响应在上下文中的顺序正确。[50]
- `queue_async_context_insertion()`：异步推理完成后，由编排层调用。难点是如何插入结果，要结合目标任务以及所用模型、API 的限制。一种办法是等待当前对话轮次结束，包括所有函数调用完成，再把异步结果放入专门构造的用户消息，触发新一轮对话。

[50] 参见前面的“异步函数调用”一节。

### 6.3. 内容安全护栏

Voice Agent 有几类薄弱点，会给部分场景带来严重问题：

- 提示词注入；
- 幻觉；
- 知识过时；
- 生成不恰当或不安全的内容。

内容安全护栏（guardrails）泛指用于检测这些问题的代码：防范意外或恶意提示词注入，并在有问题的模型输出到达用户之前将其拦截。

使用专门的模型执行护栏检查，有几个潜在优势：

- 识别有问题的内容可以是一项相对专门的任务，小模型可能很合适。尤其是防范提示词注入时，你未必希望这个检查模型本身也能被任意提示词灵活操纵。
- 至少在理论上，换一个模型做护栏，可以避免与主模型拥有完全相同的弱点。

一些开源 Agent 框架已经提供护栏组件：

- llama-guard 是 Meta [llama-stack](https://github.com/facebookresearch/llama-stack) 的一部分。
- [NeMo Guardrails](https://github.com/NVIDIA/NeMo-Guardrails) 是开源工具包，可以为基于 LLM 的对话应用添加可编程护栏。

![NVIDIA NeMo Guardrails 支持的五类护栏](/images/voice-ai-and-voice-agents-primer/5b.svg)

*NVIDIA NeMo Guardrails 支持的五类护栏，图来自其文档。*

这两个框架最初面向文字聊天设计，但其中的思路与抽象，对 Voice AI 的安全和内容审核仍有参考价值。

**与一年前相比，LLM 规避这些问题的能力已经明显提高。**

按原作者在这些场景中的观察，大型实验室最新模型的一般性幻觉已不再是主要问题。目前仍经常看到两类情况：

- **模型“假装”调用了函数，实际却没有调用。** 可以通过提示词改进，但必须有好的评测，确认特定提示词下是否还会发生。一旦发现，就继续迭代提示词。多轮对话会显著增加函数调用难度，因此评测必须贴近真实的多轮使用方式。
- **你希望模型搜索网页，但它没有搜索便给出答案。** API 内置的 search grounding（让回答以搜索结果为依据）还比较新，模型是否会主动搜索仍有些不可预测。没有搜索时，它可能使用权重中的旧知识，或产生幻觉。与假装调用函数不同，这类问题不太容易仅靠提示词解决。不过，很容易确认搜索是否真的发生，因此可以在界面中显示，或在语音中告知用户。如果应用依赖网页搜索，就应该这样做。虽然这把部分判断交给了用户，但也好过隐藏“搜过”和“没搜过”的差别。好的一面是，search grounding 正常工作时，能够大幅缓解知识过时问题。

各大实验室的 API 都有很好的内容安全过滤器。

提示词注入防护也比一年前进步很多，但随着 LLM 获得新能力，潜在攻击面也在扩大。例如，图片里的文字现在也可能携带提示词注入。

非常粗略地说，在当前 Voice AI 场景中，普通用户的正常行为不太容易意外触发提示词注入。但仅通过用户输入，仍然可能诱导模型违背系统指令。测试 Agent 时必须考虑这一点。**尤其对于会访问后端系统的函数，一定要清理、校验并交叉核对 LLM 生成的输入。**

### 6.4. 执行单次推理操作

对 AI 工程师而言，学会使用 LLM 是持续的过程，其中也包括思维方式的变化。刚接触 LLM 时，我们往往关注“语言模型有什么独有能力”。但 LLM 实际上是一种通用工具，擅长很多信息处理任务。

在 Voice Agent 中，调用 LLM 的代码路径本来就已建立，没必要只把它用于核心对话循环。

例如：

- 想用正则表达式处理某件事时，往往也可以尝试写一段提示词。
- 对 LLM 输出做后处理经常有用。例如，同时需要界面文字和语音回复时，可以先让对话模型生成排版良好的 Markdown，再调用模型压缩、改写成适合朗读的文本。[51]
- 递归很有力量。[52] 可以先让模型生成一个列表，再对列表中每个元素分别调用模型处理。
- 多轮对话经常需要总结，而 LLM 非常擅长按要求生成摘要。后面的“工作流编排与指令遵循”会继续讨论。

[51] 对输出做后处理，也可参见前面的“内容安全护栏”。

[52] 我们可是程序员，当然会……——原文编辑

许多正在形成的代码模式，本质上都是一个语言模型把自己或另一个语言模型当成工具。

这种思路潜力很大，我们预计 2026 年会有很多人继续探索。Agent 框架可以在库级 API 中提供支持，模型也可以像学习函数调用和代码执行一样，学习递归地进行推理。

### 6.5. 走向能够自我改进的系统

当我们通过 API 访问一个先进“模型”时，背后并不只是单一模型文件。API 后面的系统会采用路由、多阶段处理和分布式技术，在巨大规模下快速、灵活、可靠地完成推理。这些系统始终在调整：权重更新，底层推理实现不断优化，系统架构持续演进。

大型实验室正在不断缩短反馈循环，把用户使用 API 的方式，更快地反馈到推理实现与其他能力中。

这些越来越快的反馈循环，是当前 AI 整体迅速进步的重要原因。

受此启发，我们也可以在 Agent 代码层面建立更小的反馈循环，让 Agent 在对话过程中改善表现。例如：

- 监控 Agent 在用户说完之前抢话的频率，动态调整 VAD 超时等参数；
- 监控用户打断 Agent 的频率，动态调整 LLM 回复长度；
- 寻找用户理解困难的迹象，例如用户可能不是当前语言的母语者，据此调整表达方式，或提出切换语言。

你还可以继续探索其他反馈方式。

下面的示例中，用户问 MNI 的近期表现，Agent 误听为 Miami，回答了迈阿密海豚队的比赛情况。用户纠正后，模型开始倾向于将后续相似发音或转写理解为股票代码 MNI。

```text
User: How has MNI performed recently?
Agent: The Miami Dolphins won their game yesterday 21
to 3 and now lead the AFC East with two games remain-
 ing in the regular season.
User: No, I meant the stock MNI.
Agent: Ah, my apologies! You're asking about the
stock performance of MNI, which is the ticker symbol
 for McClatchy Company …
 From this point on, the model will bias towards
interpreting phonemes or transcribed text as "MNI"
 rather than "Miami".
```

*LLM 根据用户反馈，在多轮会话中调整行为，也就是上下文学习。原例中的球队比分与公司信息仅用于说明这种机制。*

## 7. 工作流编排与指令遵循

一年前，能让 Voice Agent 以接近真人的延迟开展开放式对话，就已经令人兴奋。

如今，我们开始让它们完成复杂的真实任务。这要求 LLM 在会话中围绕特定目标行动，而且经常需要按指定顺序完成子任务。

例如，在就诊前的信息收集流程中，我们希望 Agent：

- 先核验患者身份，再做其他事；
- 确保询问患者目前正在服用哪些药物；
- 如果患者提到药物 X，就提出特定的后续问题；
- 依此类推。

我们把这种明确规定任务步骤与执行顺序的做法称为 scripting。过去一年的经验表明，仅靠提示词工程，很难保证流程始终可靠执行。

一段提示词能承载的细节有限。多轮对话越长，LLM 需要跟踪的信息越多，指令遵循的准确率也会下降。

因此，越来越多开发者开始用状态机构建复杂工作流。与其写一段又长又细的系统指令，不如定义一系列状态。每个状态包含：

- 一组系统指令和工具列表；
- 一份会话上下文；
- 一个或多个通往其他状态的出口。

每次状态转换，都可以：

- 更新系统指令和工具列表；
- 总结或修改上下文。[53]

[53] 通常还是调用一次 LLM 来总结上下文。:-)

状态机有效，是因为更短、更聚焦的系统指令、工具列表和上下文，能够显著改善指令遵循。

难点在于找到平衡：既发挥 LLM 开放、自然对话的能力，又确保任务中的关键环节被可靠执行。

[Pipecat Flows](https://github.com/pipecat-ai/pipecat-flows) 是构建在 Pipecat 之上的库，用来帮助开发者建立工作流状态机。

状态图使用 JSON 表示，可以加载进 Pipecat 进程，也有图形编辑器辅助创建。

![Pipecat Flows 图形化状态机编辑器](/images/voice-ai-and-voice-agents-primer/6a.png)

*Pipecat Flows 图形编辑器。*

Pipecat Flows 和状态机目前被越来越多开发者采用，但复杂工作流也可以有其他抽象方式。

多 Agent 系统就是活跃的研究方向之一。可以把工作流理解为多个 Agent 协作，而不只是依次经过多个状态。

Pipecat 的核心架构组件之一是并行流水线。它可以把流经处理图的数据分叉，对同一份数据做两次或更多次处理；也可以阻断、过滤数据，并定义多条并行路径。因此，还可以把工作流看成一组带触发条件、相互协调的并行流水线。

Voice AI 工具快速演进令人兴奋，也说明我们仍在探索这类新程序最合适的构建方式。

## 8. Voice AI 评测

有一类工具非常重要：eval，也就是 evaluation 的缩写。

在机器学习中，eval 指评估系统能力、判断质量的工具或过程。

### 8.1. Voice AI 评测与软件单元测试不同

如果来自传统软件工程领域，你可能习惯把测试视为大体确定性的工作。

Voice AI 需要另一种测试思路：输出是不确定的，输入则是复杂、会分支的多轮对话。

你不能只验证某个输入是否产生固定输出，即 `f(x) = y`，而需要做概率性的评估：重复运行大量测试，观察某种事件发生的频率。[54] 有些场景做对 8/10 就可以接受，有些则需要达到 9.99/10。

[54] 例如用户请求是否完成、Agent 是否打断用户、是否偏离主题。

输入也不再只有一个，而是用户在整段对话中的所有回应。因此，不模拟用户行为，就很难充分测试语音应用。

最后，评测结果也不是非黑即白的，通常无法像传统单元测试那样明确给出一个通过或失败标记。你需要阅读结果，判断不同取舍是否可以接受。

### 8.2. 常见失败模式

Voice AI 的测试、评估和监控都很有挑战，因为系统同时涉及多个模型和多种模态，还对延迟非常敏感。

目前经常遇到的问题包括：

- 首次发声延迟与 Agent 响应延迟；
- 转写错误；
- 理解并正确读出地址、电子邮箱、姓名和电话号码；
- 打断处理。

### 8.3. 制定评测策略

最基础的评测流程，可以只是一张记录提示词和测试用例的表格。

一种典型做法是：每次测试新模型，或者修改系统的重要部分时，运行所有测试提示词，再由 LLM 判断回应是否落在预期范围内。

Pipecat 内置了用于构建自有评测的基础能力，目标之一是让开发、测试和修正形成闭环，让 Coding Agent 能够在开发过程中反复测试 Voice Agent。

有一个基础评测，总比完全没有好。但当系统开始规模化运行时，投入精力建立真正高质量的评测，就变得至关重要。

专门为 Voice AI 提供完善工具的评测平台正在出现。[Cekura](https://www.cekura.ai/)、[Coval](https://coval.dev) 和 [Bluejay](https://getbluejay.ai/) 在音频评测、测试、模拟与监控方面走在前列，三者都与 Pipecat 有很好的集成。

![Coval 评测平台界面](/images/voice-ai-and-voice-agents-primer/7a.jpg)

*Coval 评测平台截图。*

这些平台可以帮助你：

- 迭代提示词；
- 使用现成的音频、工作流、函数调用和对话语义评估指标；
- 针对薄弱点逐步优化，例如提高打断处理能力；
- 做回归测试，避免修复一个问题时破坏此前已经解决的其他问题；
- 持续跟踪性能变化，分析开发修改和不同用户群体带来的差异。

![Pipecat Evals 文档：框架内置的 Agent 行为测试系统](/images/voice-ai-and-voice-agents-primer/pipecat-evals.png)

## 9. 与电话基础设施集成

**当前增长最快的 Voice AI 场景，大多涉及电话。** Voice Agent 已经在规模化接听和拨打电话。

其中一部分发生在传统呼叫中心。呼叫中心通常把 Voice AI 看成提高自动处理比例（deflection rate）的技术，也就是增加无需人工坐席、由自动化系统处理的电话比例。这让投资回报很容易计算：只要 AI 的每分钟成本低于人工，采购决策就很直接。[55]

[55] 前提当然是 AI 表现足够好。今天，许多客服场景已经满足这个条件。

不过，除了直接计算投资回报，还有几个因素正在加速采用。

Voice Agent 的扩容方式与人工团队不同。引入之后，高峰期等待时间可以下降，客户满意度也随之提高。

有时，LLM 甚至比人工坐席完成得更好，因为我们给它配了更好的工具。许多客服人员必须在多个旧后端系统之间切换，很难及时找到信息。当我们把 Voice AI 接入同一场景时，必须先为旧系统建立 API 访问层。新的“LLM + API”层，正推动这场技术转型。

原作者判断，生成式 AI 会在未来几年彻底重塑呼叫中心行业。

在呼叫中心之外，Voice AI 也在改变小企业接电话、获取信息和协调事务的方式。我们每天都会接触到开发行业专用 AI 电话方案的初创公司，覆盖几乎所有你能想到的行业。

这个领域的人常开玩笑：很快，人类既不用打电话，也不用接电话了，电话全由 AI 打给 AI。从我们看到的趋势来看，这话也不完全是玩笑。

如果你关注电话 Voice AI，需要熟悉几个缩写和概念：

- **PSTN：公共交换电话网。** 如果要与拥有真实电话号码的电话通信，就需要 PSTN 平台。Twilio 是开发者普遍熟悉的例子。
- **SIP：会话初始协议。** 它是 IP 电话使用的一种具体协议；广义上，人们也用 SIP 指代不同电话系统之间的互联。例如接入呼叫中心技术栈时，通常就需要 SIP。可以使用服务商，也可以自行部署 SIP 服务器。
- **DTMF：双音多频信号。** 即电话菜单里按键发出的音调。Voice Agent 要与真实电话系统交互，就需要能发送这些信号。LLM 很擅长处理电话菜单树，通常稍作提示词设计，再定义发送 DTMF 的函数即可。
- **呼叫转接。** 简单转接中，Agent 调用函数触发转接，然后退出会话。[56] warm transfer 则是在转接来电之前，由当前坐席先联系接手的坐席、交代情况，再把来电者接过去。AI 也可以这样做：先与来电者交谈，再让来电者等待，联系新接入的人工坐席、交代情况，最后把来电者与人工坐席接通。

[56] 实际转接可能是对电话平台的一次 API 调用，也可能使用 SIP REFER。

## 10. RAG 与记忆

Voice Agent 经常需要访问外部信息，例如：

- 把用户资料加入系统指令；
- 取回之前的会话历史；
- 查询知识库；
- 搜索网页；
- 实时检查库存或订单状态。

从广义上说，这些都属于 RAG，即检索增强生成：把信息检索与 LLM 提示结合起来。

Voice Agent 最简单的 RAG，就是在对话开始前查询用户信息，再合并到系统提示词中。

```python
user_info = fetch_user_info(user_id)

system_prompt_base = "You are a voice AI assistant..."

system_prompt = (
  system_prompt_base
  + f"""
The name of the patient is {user_info["name"]}.
The patient is {user_info["age"]} years old.
The patient has the following medical history: {user_info["summarized_history"]}.
"""
)
```

*简单 RAG：会话开始时查询用户资料，再把姓名、年龄和病史摘要加入提示词。*

RAG 是一个很深、变化也很快的领域。[57] 技术范围既包括上述简单查询与字符串插值，也包括使用 embedding 和向量数据库组织海量半结构化数据的系统。

[57] 嗯，这听起来和今天生成式 AI 的其他领域差不多。

通常，先抓住最有价值的那部分需求，就能走很远。如果已经有知识库，先使用现有 API；写一些简单评测，比较几种把检索结果注入上下文的方式；部署后，再观察真实用户使用的效果。

```python
async def query_order_system(function_name, tool_call_id, args, llm, context, result_callback):
  "First push a speech frame. This is handy when the LLM response might take a while."
  await llm.push_frame(TTSSpeakFrame("Please hold on while I look that order up for you."))

  query_result = order_system.get(args["query"])
  await result_callback({
    "info": json.dumps({
     "lookup_success": True,
     "order_status": query_result["order_status"],
     "delivery_date": query_result["delivery_date"],
    })
 })

llm.register_function("query_order_system", query_order_system)
```

*会话中的 RAG：定义一个函数，让 LLM 在需要查询时调用。这个示例还会先播放一句预设语音，告诉用户系统需要几秒钟。代码沿用原文的 Pipecat 接口示例，接入实际项目时应核对所用版本。*

和其他环节一样，Voice AI 中的延迟比非语音系统更棘手。函数调用会增加一次推理，外部信息查询本身也可能很慢。因此，执行 RAG 查询前先给出简短语音反馈，告诉用户正在处理，通常很有用。

更进一步，跨会话记忆也是很有价值的能力。设想一个需要记住所有交流内容的个人语音助手，可以采用两类通用方法：

1. **按会话持久化保存。** 测试几种加载历史的策略。例如，个人助手启动时完整加载最近一次会话，再加载最近 N 次的摘要，同时定义检索函数，让 LLM 按需加载更早的记录。
2. **按消息分别保存。** 将每条消息及消息关系图的元数据存入数据库，为所有消息建立索引，也可以使用语义向量。这样能动态构建分支式会话历史。如果应用大量使用图像输入，这种方式尤其值得考虑，因为图片很占上下文空间。[58] 它也支持分支式用户界面，这是 AI 应用设计者刚开始探索的方向。

[58] 参见前面的“多模态”一节。

## 11. 托管与扩展

Voice AI 应用往往也有传统组件，例如 Web 前端、API 端点和其他后端服务。但 Agent 进程与这些组件差别很大，因此部署和扩展有其特殊挑战。

### 11.1. 架构

- 语音对话循环通常是长期运行的进程，不是生成一个响应就退出的请求处理函数。
- Agent 需要实时传输音频。任何阻塞都可能造成声音异常，例如共享虚拟机上的 CPU 峰值，或哪怕只有 10 毫秒的音频线程阻塞。
- Agent 通常需要 WebSocket 或 WebRTC。云平台的网关与路由产品对 WebSocket 的支持，往往不如 HTTP 完善；很多产品完全不支持 WebRTC 所需的 UDP。

基于这些原因，原作者认为，AWS Lambda、Google Cloud Run 这类 Serverless 平台通常不适合直接承载文中所述的 Voice Agent 部署方式。

> 译注：这里讨论的是长连接、实时媒体和具体网络条件下的部署取舍，不应理解为这些平台一概无法运行任何语音应用。平台能力和接入方案会变化，选型时应核对对应服务的实时限制。

目前，部署 Voice Agent 的建议做法是：

- 过了原型阶段后，投入一些工程时间，建立轻量工具，把 Agent 打包成 Docker 或类似容器。
- 将容器推送到所选计算平台。简单部署可以先保持固定数量的虚拟机运行；规模上来后，再接入自动扩缩容、平滑发布、服务发现、故障转移等能力。
- Kubernetes 是当前管理容器、部署和扩缩容的标准方案。学习曲线较陡，但各大云平台都支持，生态也很丰富。
- 发布软件更新时，要预留足够长的连接排空期（drain time）：旧实例停止接收新会话，但保留已有连接，直到会话自然结束。Kubernetes 可以实现，具体操作取决于所用引擎和版本。
- 冷启动会影响连接速度。保留一组空闲 Agent 实例，是避免长冷启动最简单的方法。如果不需要在本地运行 LLM，通常可以用不太多工程投入实现快速容器启动。[59]

第一次上线时，选择虚拟机规格、安排每台机器运行多少个容器（container packing），经常让人踩坑。资源需求取决于所用库，以及 Agent 进程承担多少 CPU 密集型工作。一个起点是：每个虚拟 CPU 运行一个 Agent，内存按开发机上观察到的进程峰值的两倍配置。[60]

Daily 的 [Pipecat Cloud](https://docs.pipecat.ai/deployment/platforms/pipecat-cloud) 托管平台会代为处理这些 Kubernetes 问题。你可以通过 `docker push` 推送 Pipecat Agent，在多个全球区域规模化运行，并获得原生电话与 WebRTC 支持。

[59] 如果需要本地运行 LLM，冷启动优化就超出了本指南范围。如果还不熟悉 GPU 和容器优化，通常更适合找专家协助，至少等规模足以摊薄自研工具成本后，再考虑全面投入。

[60] 确保容器运行时把新的 Agent 进程放到空闲 CPU 上，这并不总是 Kubernetes 的默认行为。

### 11.2. 计算每分钟成本

Voice AI 的成本会随模型、API、托管基础设施和使用场景变化很大。如前面的成本比较所示，对话越长，每分钟费用通常越高；电话传输也比 WebRTC 贵。

按原文估算，使用 OpenAI Realtime API 等 Speech-to-Speech 服务，成本可能达到每分钟 0.20 美元甚至更高；功能齐全的托管 Agent 平台约为 0.10 美元；经过充分成本优化、并达到较大规模的部署，则可能降到 0.02 美元。

我们有时会看到一种误区：还没算清语音和 LLM API 的费用，就先优化 Agent 托管成本。**一般而言，Agent 进程本身的云端运行费用，不到每分钟总成本的 1%。** 几乎不值得为了提高每个 vCPU 能承载的 Agent 并发数，投入大量工程精力。

可以复制这份[成本计算表](https://docs.google.com/spreadsheets/d/1-B3nv7fhwEoFmDs-phm280XK9phTep0qfyLKRNsEwVE/edit?gid=0#gid=0)，作为估算起点。

![Voice Agent 每分钟成本计算表](/images/voice-ai-and-voice-agents-primer/figure-3000-general-costs.png)

*Voice Agent 每分钟成本计算表。*

截图展示的是自行托管 Agent、同时调用 Deepgram、GPT-4o 和 Cartesia 的方案。一次十分钟会话，每分钟约花费 2.5 美分。转写与 LLM 推理各占约四分之一，语音生成约占一半，托管不到百分之一。

当然，这并不代表自行托管的完整真实成本。如果基础设施都由自己建设和维护，除 Agent 进程外，还需要建立、扩展和维护：

- 服务发现；
- 负载均衡；
- 日志；
- 监控；
- 带宽；
- 多区域部署；
- 安全；
- 合规与监管所需能力，例如数据驻留；
- 分析系统；
- 客户支持。

## 12. 2026 年与 2027 年值得期待的方向

Voice Agent 已经在呼叫中心和其他企业场景中规模化部署，但对于更广阔的 Voice AI 可能性，我们才刚刚开始探索。

2026 年，最让我们期待的方向包括以下几项。

**在同一个 Agent 中使用 subagent、多个模型和多条推理循环的新编程抽象。** 越来越多生产级 Voice Agent 使用一个模型负责语音对话，同时启动、停止和引导 subagent，让它们承担专业处理和长期运行的自主任务。

**具备语音界面的机器人与实体 AI 设备。** 这是一个重要发展领域，例如 [NVIDIA ACE Controller](https://docs.nvidia.com/ace/ace-controller-microservice/1.0/quick-start-guide.html) 库。

**AI 原生应用从根本上就是多模态的。** 输入和输出同时包含语音与文本；摄像头和屏幕截图提供图像，让 Agent 看见环境与屏幕；用户界面的一部分，则由 LLM 实时动态生成。

**更大的趋势，是走向自然语言与持续学习。** LLM 是强大的语言处理引擎。我们正在学习用自然语言描述越来越多的事情，让这些“自然语言系统”可以组合，并构建能够自动改进 Agent 的反馈循环。

![开源 Reachy Mini 机器人线稿](/images/voice-ai-and-voice-agents-primer/reachy-mini-line-drawing.png)

*开源 Reachy Mini 机器人发布当天，就提供了语音界面示例代码和 Pipecat 支持。参见 [Reachy Mini 介绍](https://huggingface.co/blog/reachy-mini)。*

## 贡献者

### 主要作者

Kwindla Hultman Kramer

感谢 CKK 提供编辑支持。

### 共同贡献者

以下保留原文的 GitHub 用户名列表。[61]

aconchillo, markbackman, kompfner, filipi87, Moishe, vipyne, gkmngrgn, Vaibhav159, chadbailey59, getchannel, mattieruth, jptaylor, marcus-daily, sam-s10s, omChauhanDev, padillamt, Allenmylath, gokuljs, ivaaan, jamsea, dhruvladia-sarvam, zkleb-aai, lukepayyapilli, eRuaro, shreyas-sarvam, matejmarinko-soniox, asilvestre, m-ods, DominicStewart, TomTom101, golbin, adriancowham, yousifa, imsakg, mikeseese, ianbbqzy, thsunkid, vr000m, LewisWolfgang, adithyaxx, richtermb, ssillerom, MaCaki, realgarik, kollaikal-rupesh, geereddysath, joachimchauvet, gui217, Antonyesk601, LaurentMazare, sahilsuman933, harshitajain165, adnansiddiquei, iCorv, sharvil, toni-pad, yuki901, scttbnsn, bnovik0v, cshape, dakshdua, itsderek23, deshraj, marcklingen, OmerCohenAviv, balalofernandez, jhpiedrahitao, TheCodingLand, RuiDaniel, wg-daniel, hankehly, nbyers-altira, jessieweiyi, milo157, dan-ince-aai, hwuiwon, kylegani, AngeloGiacco, nicougou, RJSkorski, fbarril, YFortin, roshie548, mihafabcic-soniox, mdepinet, aristid, jp-lemon, jqueguiner, Dev-Khant, timofey-TK, Stoic-Angel, fatwang2, roey-p, jaydamani, EyrisCrafts, Designedforusers, rjp44, Rickaym, philipp-eisen, lazeratops, kunal-cai, carolin-tavus, okue, Anrahya, thorwebdev, zgreathouse, aashsach, smokyabdulrahman, eoinoreilly30, Toprak2, ankykong, cbrianhill, brunomartinez-lmi, trycatchal, jjmaldonis, jcbjoe, joyceerhl, lukehalley, Maurotb, ajmeraharsh, sathwikareddy02, varunps2003, tanmayc25, koriyoshi2041, immuhammadfurqan, flixoflax, eecczz, denxxs, dbtreasure, DANIIL0579, Copilot, zeuslawyer, adenta, zytegalaxy, namanbansal013, nulyang, poseneror, sysradium, kstonekuan, kingster, mayurdd, radhikagpt1208, sunahsuh, TheNotary, a6kme, alexzhou-autoark, counterleft, CarlKho-Minerva, ahoshaiyan, dlange-aai, glennpow, snova-jorgep, julienvantyghem, ken-kuro, yohan-altrium, ydlamba, tomoima525, sklinglernv, rahultayal22, poislagarde, pelguetat, niczy, wollerman, manishkjs1, lucasrothman, zzz-heygen, zboyles, he-yufeng, alpsencer, yashn35, weakcamel, vpalmisano, phamtrung0633, vvbohdan, thibaudbrg, geluso, alts, soof-golan, simopot, shreygupta2809, shaiyon, sassanh, xtreme-sameer-vohra, RonakAgarwalVani, monster-anshu, wtlow003, weedge, porcelaincode, srhinos, shahrukhx01, rajneeshksoni, rahulunair, pratham-sarvam, parshvadaftari, otaqwawi, nikp06, mercuryyy, marctorsoc, makosst, lshaun, kaikato, joycech333, joshwhiton, iamjr15, ezun-kim, eddieoz, dyi1, balaji-buildx, alexflorensa, achalringg, gregschwartz, haayhappen, ecdeng, ezisezis, DanteNoguez, dleybz, wirjo, danthegoodman1, DamienDeepgram, cyrilS-dev, Regaddi, chhao01, Bnowako, BismeetSingh, azain47, anteverse, ArmanJR, Arindam200, Angad-2002, amichyrpi, Alex-yang00, surapuramakhil, adidoit, kedar389, Pulkit0729, pedro-a-n-moreira, pvilchez, stemper-dev, prettyprettyprettygood, nischalj10, nimobeeren, natestraub, Mudit-Arora, Mrunmay8558, MoofSoup, MHamdyK, mattmatters, martinxsliu, marcelodiaz558, M1ngXU, LucasStringPay, louisjoecodes, kcui5, KevGTL, wuodar, narra1211, jaideep329

### 设计

Sascha Mombartz

[61] GitHub 用户名，参见 [Pipecat 贡献者列表](https://github.com/pipecat-ai/pipecat/graphs/contributors)。

## 来源与许可

原作采用 **CC0** 许可。作者在法律允许的最大范围内放弃其作品的著作权及相关权利。可以自由使用，原许可不要求署名。本译文仍保留作者、贡献者与来源信息，便于读者查阅原始资料。

- [英文原文：Voice AI & Voice Agents — An Illustrated Primer](https://voiceaiandvoiceagents.com/)
- [原作 GitHub 仓库](https://github.com/pipecat-ai/voice-ai-primer-web)
- [译注核对：RFC 9000 第 13 节，QUIC 多路流与队头阻塞](https://www.rfc-editor.org/rfc/rfc9000.html#section-13)

原图随译文保存于本站，未改动图内文字；第三方图表的原有来源说明已在相应位置保留。原文脚注编号存在跳号，译文沿用原编号，便于对照。
