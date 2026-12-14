# Mina Agent 架构设计 · 从多路输入流到可控输出流

同一句发言，字幕要立即显示，实时总结要等语义明确，创建正式任务还要等人确认。**会议上下文持续更新，主控 Agent 按需决策**。每种输出都有自己的交付时机、证据要求和权限边界。

这是一份会议智能架构讨论稿。桌面端可打开[交互版全文](/files/mina-agent-architecture.html)，在架构图中切换实时问答、任务提案和文档协作等路径。

## 01 核心场景与首期边界

首期优先打通**任务跟进、文档协作和 AI 实时总结**。用下面三个场景检验架构，其中报表查询复用现有业务接口。

1. **方案可行性讨论与观点汇总** 按议题展示观点、分歧和已确认的决定，保留发言出处。有人认领工作时生成任务提案，改期后更新同一事项，总结同步反映变化。
2. **文档实时协同修改** 讨论明确了改哪一段、怎么改，AI 就在后台修改工作副本，侧栏随讨论更新差异（diff）。编辑人逐项采纳后合并原文。个人试改的草稿默认仅本人可见。
3. **数据报表实时查看** 语音或群聊请求可以调出任务进度与明细。核对会上展示的数字时回查当时的画面，查询最新值时读取业务系统，标明统计范围、来源和取数时间。

共享 PPT、文档和画布都属于会议输入。自动制作演示稿、脑图和外部绘图列入后续扩展，见[第 09 章](#09-外部-agent-如何接入与回传图稿)和[附一](#附一-从-tana-看还能交付哪些会议成果)。

## 02 会议的输入流与输出流

### 六类输入

- **明确请求** 语音点名、群聊 `@AI`、指令与追问
- **会议音频** 发言、停顿、插话与共享媒体声音
- **画面与协作** 共享屏幕、PPT 翻页、文档选区与编辑
- **消息与附件** 群聊消息、回复关系、链接与文件版本
- **人工反馈** 补充澄清、转写纠错、确认与驳回
- **系统变化** 业务回执、成员进出与资料权限变更

### 公共输出与私人侧栏

- **实时交互** 字幕、语音答复、群消息与报表明细
- **AI 实时总结** 观点、分歧、决议与发言出处
- **任务跟进** 待办提案、认领、改期与执行回执
- **文档协作** 人工共编、AI 改稿差异（diff）与新版本
- **实时画图** 二期扩展，画布预览与图稿（拟由 [Vectra](#09-外部-agent-如何接入与回传图稿) 提供）
- **私人侧栏** 仅本人可见的提醒、本地检索与未公开草稿

这六类输入按用途划分，可能来自同一条消息或同一段音频。语音点名既有转写，又会产生明确请求，两者用同一来源标识关联。人工确认和业务回执也会进入下一轮上下文。

**实时与异步区分交付时机**。两者都能按权限使用六类输入。后台可以持续改稿，侧栏也可以实时展示最新差异。字幕直接消费转写，人工编辑由协同服务同步，两者都不必等待主控推理。

## 03 AI Core 总体架构

公共时间线记录发生过什么，持续会议理解维护当前结论，主控 Agent 处理需要判断的请求。**输入可以持续到达，只有部分变化需要唤起主控**。

![Mina · 会议智能架构。主控和后台工作流分别调用任务 Tool、文档 Tool。会议调度器在 AI Core 内发布定时与阶段事件，业务回执经事件总线更新公共时间线。](/images/mina-agent-architecture/overall.svg)

*图 1　输入流 → AI Core → 输出流　同一份会议上下文支持实时答复与后台交付。在[交互版](/files/mina-agent-architecture.html#overall)切换「任务提案」「文档提案」可查看确认、提交与回执。 [查看原图](/images/mina-agent-architecture/overall.svg)*

### 哪些工作要持续运行

转写和共享画面随时变化，逐条交给主控会挤占实时问答的时间。只靠定时总结又会让主控看不到刚发生的纠错。架构需要让后台理解和当轮问答独立推进，同时让两者读到同一事项的最新依据。

### 参考项目

- [Rowboat Harbor](https://github.com/rowboatlabs/rowboat/blob/dccad96de4460f2d5ae98e74350624339fbd1fe2/apps/harbor/packages/server/src/core/graph.ts#L262-L285) 等讨论暂歇后再处理有变化的讨论串。收到请求时，按[上次送达位置](https://github.com/rowboatlabs/rowboat/blob/dccad96de4460f2d5ae98e74350624339fbd1fe2/apps/harbor/packages/server/src/connectors/space-agent/index.ts#L289-L299)补读近期消息。
- [DeerFlow MessageBus](https://github.com/bytedance/deer-flow/blob/2d7d8f24eb5eda7bfeee1163aa1c2dc66e4dcdcf/backend/docs/IM_CHANNEL_CONNECTIONS.md#L111-L154) 管理渠道排队与回复，[Agent Teams 扩展](https://github.com/bytedance/deer-flow/blob/2d7d8f24eb5eda7bfeee1163aa1c2dc66e4dcdcf/examples/deerflow-extension-agent-teams/README.md#L100-L110)将工作交给指定成员，结果回到发起会话。
- [Tana Voice Agent](https://tana.inc/learn/features/meetings#voice-agent) 在会议继续时处理后台请求，等发言自然停顿再反馈结果。

**适用边界**　最近送达的消息可能还没有进入总结。渠道队列也无法说明某个议题已处理到哪里。Mina 需要单独保存会议状态、对应的证据和处理进度。

### Mina 的方案

#### 持续理解会议

上下文整理把获准的片段写入公共时间线。持续会议理解按变化更新议题状态。总结、任务和文档工作流订阅相关事件，分别更新公屏、提案卡和工作副本。

#### 按需处理请求

Voice / IM 网关把明确请求交给主控。主控读取议题快照，补齐尚未处理的发言与画面，再决定答复、查证、委派或提出修改。插话和撤权直接控制输出。

事件总线负责分发变化通知，会议调度器负责定时小结、进度对账与散会归档。主控和后台工作流共用任务、文档工具，正式写入由对应业务服务校验并执行。Private 只能订阅获准的公共事件，公共侧无法反查个人上下文。

## 04 上下文整理与公共时间线

### 音频、画面和文档各该保留什么

一句发言结束时，演示可能已经翻页，文档也可能换了版本。若只保存一段转写，主控很难知道发言指向哪张图，也无法判断讨论中的修改是否已由人完成。

### 参考项目

- **音频**。[Meetily](https://github.com/Zackriya-Solutions/meetily/blob/2166bc6fe3ba585580f3f94b79cda7e7b91deb76/frontend/src-tauri/src/audio/pipeline.rs#L1130-L1178) 将同一段混音分给录音和识别。[Tana](https://tana.inc/learn/features/meetings#transcription) 按参会人转写，共用麦克风时再区分说话人。[Meetly](https://www.getmeetly.ai/) 将发言关联到录音时间。[LiveKit Agents](https://github.com/livekit/agents-js/blob/main/agents/src/stt/stt.ts#L20-L49) 把文字定稿和语音结束拆成独立事件。
- **实时媒体**。[Recall.ai](https://docs.recall.ai/docs/how-to-get-separate-audio-per-participant-realtime) 支持分参会人接收音频和[视频帧](https://docs.recall.ai/docs/how-to-get-separate-videos-per-participant-realtime)。实时独立音轨受平台能力限制，且不含屏幕共享的声音。
- **共享画面**。[Screenpipe](https://github.com/screenpipe/screenpipe/blob/001ff61f988bb553f3c6954656ab6f1b50f89157/crates/screenpipe-engine/src/event_driven_capture.rs#L2065-L2078) 结合画面变化和[会中补采](https://github.com/screenpipe/screenpipe/blob/001ff61f988bb553f3c6954656ab6f1b50f89157/crates/screenpipe-engine/src/event_driven_capture.rs#L614-L622)，视觉变化触发采集时可[绕过控件文字去重](https://github.com/screenpipe/screenpipe/blob/001ff61f988bb553f3c6954656ab6f1b50f89157/crates/screenpipe-engine/src/event_driven_capture.rs#L3107-L3127)。[Tana Meetings](https://tana.inc/learn/features/meetings#screen-capture) 定期截图、去重并生成描述，[会议插件](https://github.com/tanainc/tana-plugin/blob/689527e928a8e5e5b4b49741fa7514e3bc5bff3e/skills/tana-meeting/SKILL.md#L58-L80)按可见区间关联发言，核对图表时再取原图。
- **文档**。[Outline 协同服务](https://github.com/outline/outline/blob/1f70e0d1b49a208a7497b490227b08aab3c5b184/server/collaboration/PersistenceExtension.ts#L135-L206) 接收编辑更新，[版本处理器](https://github.com/outline/outline/blob/1f70e0d1b49a208a7497b490227b08aab3c5b184/server/queues/processors/RevisionsProcessor.ts#L10-L78) 比较快照并跳过内容未变的修订。[版本历史](https://docs.getoutline.com/s/guide/doc/revision-history-AiL6p22Ssq) 可用于查看差异。
- **证据与状态**。[OpenViking](https://github.com/volcengine/OpenViking) 按层次提供摘要与原始内容，[Graphiti](https://github.com/getzep/graphiti) 记录事实的有效期和来源，便于追溯结论怎样变化。

**适用边界**　停顿不代表整句话已经定稿，截图也无法可靠定位可编辑段落。采集端应保留原始来源和版本，让下游能按任务选择证据。

### Mina 的方案

#### 音频分两路处理

优先使用原生参会人音轨，混音或共用麦克风时再做说话人分离。共享媒体声单独标记，接入方未提供这一音轨时，记录缺失范围。AI 自己的播报不参与唤醒或承诺识别。

#### 流式转写 → 字幕和会议理解

同一份转写供字幕、语义唤醒和会议理解复用。临时文字按片段 ID 原位更新，稳定片段带说话人和起止时间进入时间线。一轮发言可以包含多个稳定片段。

#### 实时音频 → Voice Agent

网关对同一音源进行语音活动检测（VAD），结合语调和对话上下文判断轮次。插话检测直接使用音频，确认打断即可停播，无需等最后一段文字。

#### 画面按可见区间取证，文档按对象和版本定位

- **共享屏幕、PPT 和文件预览**。检测画面变化时截帧，限制连续采集频率，长时间无变化时定期补采。每条共享轨独立记录可见区间、轻量描述和原图引用。同页重现可复用图片，保留各自的展示时段。发言跨页时取相邻两帧核对。
- **文档操作**。优先接入原生选区、段落锚点与协同编辑事件。只能读文档库时，比较相邻历史版本，记录文档 ID、基准版本和改动范围。截图可帮助找目标，提交前必须定位到实际文档对象。
- **请求、消息与附件**。关联发起人、受众、回复关系、文件版本和请求 ID。附件先保存授权引用，按需读取正文。私聊和本机资料留在 Private。
- **反馈与系统变化**。转写纠错沿用片段 ID，递增版本。参会人改变决定时新增发言并关联旧决定。业务回执按操作 ID 关联，权限变化先阻断受影响的交付。

#### 从原始证据到本轮上下文

1. **原始证据**保留获准的录音、转写原文、关键帧和文档版本引用。能否回查取决于[留存策略和当前权限](#07-public-与-private-如何共享会议信息)。
2. **公共时间线**在会议内按发生时间对齐发言、展示和操作。迟到纠错保留原发生时间，获得新的写入序号。每条记录携带会议与片段 ID、版本、来源、可见范围和证据引用。
3. **会议状态**按议题保存提议、分歧、决议、待办和改稿意图，标明结论出处、替代关系和已处理到的位置。
4. **本轮上下文**是主控为当前请求选出的材料。相同的议题可以因目标、受众或证据时效不同，组装出不同的上下文。

`event_time` 用于还原当时的画面，`arrival_seq` 记录会议内的写入顺序。按权限过滤后序号可以跳跃，后台如何续读见[第 06 章](#06-为什么用事件驱动持续会议理解)。

## 05 主控 Agent 如何组装上下文、决策与委派

### 有了会议状态，为什么还要补读

会议状态可能还没覆盖刚才的改口，屏幕上的数据也可能早于业务系统的最新记录。主控首先要判断用户问的是当时看到的内容、会上形成的决定，还是系统里已经生效的结果。这决定了它应该读哪一份证据。

### 参考项目

- [LiveKit 轮次检测器](https://docs.livekit.io/agents/logic/turns/turn-detector/) 采用多模态信号判断发言是否结束，旧文本检测器已弃用。[自适应打断](https://docs.livekit.io/agents/logic/turns/adaptive-interruption-handling/)通过声音区分接话和简短附和。[Recall.ai](https://docs.recall.ai/docs/bot-real-time-transcription) 建议实时语音对话走音频通道，[Meeting Agent API](https://docs.recall.ai/docs/meeting-agents-overview) 提供媒体传输，应用控制响应。
- [Rowboat](https://github.com/rowboatlabs/rowboat/blob/dccad96de4460f2d5ae98e74350624339fbd1fe2/apps/harbor/packages/server/src/connectors/space-agent/index.ts#L289-L299) 按消息送达位置选取最多 50 条近期消息。[Ask Tana](https://github.com/tanainc/tana-plugin/blob/689527e928a8e5e5b4b49741fa7514e3bc5bff3e/skills/ask-tana/SKILL.md#L12-L39) 优先缩小检索范围，[Find Prior Art](https://github.com/tanainc/tana-plugin/blob/689527e928a8e5e5b4b49741fa7514e3bc5bff3e/skills/find-prior-art/SKILL.md#L15-L43) 扩展线索并回读原文。
- [Google Research](https://research.google/blog/towards-a-science-of-scaling-agent-systems-when-and-why-agent-systems-work/) 的多 Agent 实验中，严格串行的任务可能因协作开销而表现下降。[DeerFlow Agent Teams](https://github.com/bytedance/deer-flow/blob/2d7d8f24eb5eda7bfeee1163aa1c2dc66e4dcdcf/examples/deerflow-extension-agent-teams/README.md#L100-L110) 支持定向委派，结果在后续轮次返回。

**适用边界**　消息送达位置不能代表总结覆盖范围。检索多份资料也未必需要多个 Agent。只要对象和读取步骤明确，主控可以直接取证。

### Mina 的方案

**一个请求维护一个决策循环**。新请求由网关发起，等待澄清或异步任务时保存进度，收到关联结果再继续。持续会议理解有自己的处理进度，普通发言无需进入这个循环。

![主控 Agent · 一次请求的决策循环。主控组装上下文，直接调用工具、委派内部资料检索或经 A2A 委派外部绘图，结果经核验后回到原请求。](/images/mina-agent-architecture/decision.svg)

*图 2　主控 Agent 的决策循环　直接查询的结果立即核验。异步委派通过事件恢复原请求。有效证据回到本轮上下文，主控再决定是否继续。 [查看原图](/images/mina-agent-architecture/decision.svg)*

#### 第一步，绑定请求和受众

Voice Agent 与群聊共用主控。网关识别点名、追问和回复关系，记录请求 ID、当前发起人、交付渠道与最大可见范围。多人抢话时先确定接续关系，无法归属就澄清。换人后重新核验身份，声音标签不能代替登录身份。

确认插话后立即停播并清空待播队列。停止播放、取消检索和撤销业务操作分别处理。已经提交的写入仍需核实回执。

#### 第二步，从会议状态补到提问时刻

1. **读相关议题**。取出当前决定、未决条件、关联对象和证据引用，同时取得这份快照已覆盖的时间线位置。
2. **补齐变化**。服务端按当前权限，从快照覆盖位置读到本轮开始时已经提交的最新记录，把新增原话、画面、纠错和回执与旧状态合并。没有可用快照时，直接检索相关片段。
3. **裁剪上下文**。保留请求、关键依据、否定条件和未解决的冲突。已结束议题压缩为结论和出处。恢复请求时再补等待期间的变化，并复核受众。

#### 第三步，按缺少的证据选择下一步

- **目标明确且证据充分，直接回答**。标明依据和适用范围。目标段落、任务或统计口径不唯一时，只追问影响结果的条件。
- **缺少历史依据，回查原文**。按来源引用取回原话、关键帧或目标文档版本。证据已经失效或过期时，说明无法核实的部分。
- **对象和字段已知，调用只读工具**。并行查询正式任务、文档版本或统计明细。[Meetly MCP](https://www.getmeetly.ai/mcp/) 同时提供读写方法，Mina 的查询路径只开放获准的读取方法。
- **检索方向取决于新线索，委派内部资料检索子 Agent**。限定问题、资料范围、时限和预算。子 Agent 自行选择后续检索步骤，返回结论、反例和可复核的引用。
- **目标是修改或生成产物，明确交付边界**。创建任务或改稿由[业务工具](#08-任务和文档如何从提案变成正式结果)生成提案。需要外部专业服务时，先校验外发授权，再按[第 09 章](#09-外部-agent-如何接入与回传图稿)委派。

#### 第四步，校验结果并决定何时结束

直查结果直接返回。异步检索完成后，事件总线按请求 ID 通知主控。主控先判断请求是否仍有效，再核对来源、权限和对象版本，把有效结果补入本轮上下文。结果与已有证据冲突时，优先查权威记录。

**证据充分就交付，仍有歧义就澄清**。达到时限或预算后，说明已核实的内容和剩余缺口。请求取消或过期后停止交付。提案等待人工确认期间，主控释放本轮执行资源。

## 06 为什么用事件驱动持续会议理解

### 一次变化，哪些模块需要响应

稳定转写需要进入会议理解，观点变化需要更新总结，只有明确的承诺或改稿意图才需要调用业务工具。如果这些动作串行执行，一次缓慢的文档查询就可能拖延下一次总结。固定周期扫描又会反复读取没有变化的内容。

### 参考项目

- [Screenpipe WorkflowEvent](https://github.com/screenpipe/screenpipe/blob/001ff61f988bb553f3c6954656ab6f1b50f89157/crates/screenpipe-events/src/custom_events/workflow.rs#L5-L29) 表达从连续活动中识别出的工作流，[执行完成事件](https://github.com/screenpipe/screenpipe/blob/001ff61f988bb553f3c6954656ab6f1b50f89157/crates/screenpipe-events/src/custom_events/pipes.rs#L5-L22)另行报告执行结果。两类变化可以分别订阅。
- [DeerFlow Run Evidence](https://deerflow.tech/en/docs/harness/extensions/run-evidence) 提醒调用方，单次运行的事件序号可能跳跃，续读应沿用服务端返回的位置。[AWS 事务发件箱](https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/transactional-outbox.html) 将业务状态与待发事件放入同一事务。
- [Recall.ai 实时 Webhook](https://docs.recall.ai/docs/real-time-webhook-endpoints#retry-policy) 以固定 1 秒间隔重试，最多 60 次。实时端点连续失败后会停止投递，无法手动重放。

**适用边界**　事件可重复、乱序或缺失。收到一条通知只能说明有变化，后台还需要知道数据存在哪里、上次处理到哪里，以及上游是否成功采集。

### Mina 的方案

#### Event · 多个订阅者　通知发生了什么

事件总线按会议、主题和权限投递对象 ID、版本与来源引用。消费者按当前权限读取内容。需要恢复主控时，事件同时关联原请求 ID。

#### Command · 指定执行方　交代谁执行哪项操作

创建任务、改期和合并文档各自交给对应业务服务。命令绑定操作 ID、确认版本及授权依据，订阅通知本身不会授予写权限。

#### 哪些事件推进后台工作

1. **片段就绪或修订**。整理模块先保存转写、画面索引、编辑记录或纠错，再发通知。持续会议理解按语义停顿、累计片段量或最长等待时间合并处理，凭游标读新增内容。
2. **议题状态变化**。持续会议理解是可调用模型的增量工作流。它更新受影响的观点、决议、候选待办和改稿意图，保存证据与覆盖位置。没有实质变化时只推进处理进度。
3. **总结和提案更新**。总结工作流按议题版本推送变化。任务与文档工作流分别调用工具查重、生成提案或修改副本。遇到纠错、条件冲突、证据不足或关键写入，沿引用回查原话和画面。
4. **定时、换议题或散会**。会议调度器检查积压和订阅进度，触发必要的补读与归档。同一版本不重复推送。若仍有未处理片段，显示已覆盖范围，补齐后再更新归档。
5. **人工确认和业务回执**。确认只交给对应业务流程。核实后的回执按操作 ID 更新提案，回到时间线并修订关联状态。AI 生成的总结和答复保留生成标记，避免下一轮将它们当成独立证据。

明确请求直接进入主控。后台完成检索、收到澄清、外部任务需要输入或结束时，只有仍在等待该结果的请求才恢复。权限收缩直接阻断交付，总线随后通知订阅者清理受影响的数据。

#### 漏掉一次通知，如何恢复

- **已保存的记录**。每个消费者独立保存服务端返回的续读游标。处理结果持久化后再推进，重复事件按事件 ID 去重，旧版本不能覆盖新版本。可同库提交的状态与待发通知采用事务发件箱。
- **未送达的通知**。重连和定时对账时，服务端按订阅范围检查是否还有未处理记录。即使最后一条通知丢失也能发现积压。权限变化导致游标失效时，按新范围重建可见状态。
- **未采集的内容**。本地游标只能恢复已接收的记录。采集端报告中断区间，有授权存档时补拉并去重，无法恢复时在总结和查询结果中注明缺口。

## 07 Public 与 Private 如何共享会议信息

### 公共回答的可见范围由谁决定

个人助手可以使用本机文件、账号和 CLI 工具。公共答复要面向实际听众，即使有人询问自己负责的任务，个人身份也只改变筛选条件。中途加入访客或撤销文档授权，还会改变已有摘要和在途结果的可见范围。

### 参考项目

- [Tana 多人语音](https://tana.inc/learn/features/meetings#voice-agent) 只使用在场者共同可读的内容。[Tana External Agents](https://tana.inc/learn/features/external-agents) 支持接入个人工具，[会中建议](https://tana.inc/learn/features/meetings#during-the-call)定向送达相关人员。
- [Recall.ai Desktop SDK](https://docs.recall.ai/docs/desktop-sdk) 说明端侧采集所需的系统权限。[Recall.ai 媒体留存](https://docs.recall.ai/docs/storage-and-playback) 与[零留存](https://docs.recall.ai/docs/zero-data-retention)分别说明到期删除和录制媒体从采集开始就不落盘的区别。
- [OWASP 的间接提示注入防护建议](https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html) 将外部内容视为不可信数据，要求在工具执行前独立检查权限和参数。

**适用边界**　本机可读、允许公开和允许发送给外部服务是三项独立授权。供应商的媒体留存设置也无法替 Mina 或其他转写服务决定数据保留范围。

### Mina 的方案

**Private 可以读取本人获准的公共内容。Public 无权访问个人上下文**。群聊公开请求和公开发言走公共权限。回答个人名下任务时注明“仅统计本次会议全员可见的任务”，不查询或暗示私人条目。

在[交互版总图](/files/mina-agent-architecture.html#overall)中选择「Private」，可查看公私协作路径。

#### 个人草稿如何进入公共协作

1. 个人 Agent 订阅获准的事件引用，在本机或私域查资料、生成提醒和草稿，仅展示在私人侧栏。离线不影响公共会议，重连后只补读仍获准且有效的内容。
2. 本人选择要公开的片段、目标和受众，服务端核对分享权与接收范围。未通过时只向本人反馈。检索历史、原文件与其他草稿留在私域。
3. 通过后将选中内容作为新的公共记录或提案。确认公开只决定谁能看，写入正式任务、合并原文和外发各自需要相应授权。

#### 成员和资料权限如何动态生效

会议成员、关联群或资料授权发生变化时，权限服务更新 `permission_version`。受众扩大前先重新计算共同可见范围。权限收缩或范围未确认时，直接通知输出端停播、清队列、隐藏受影响的展示，并拒绝基于旧权限生成的结果。

事件总线随后通知各模块，依照来源引用将受影响的议题、摘要、统计差值和模型上下文标记为失效。新一轮只用仍可见的证据重建。已播出的内容无法撤回，因此每次播报、发布和提交前都要再次验权。共享画面、文档、网页和外部返回文本都不能直接触发执行命令。

#### 留存策略决定能回查到哪里

首期建议按企业策略限时保存获准证据。能否让供应商零留存，还要看语种和转写模式。例如，[Recall.ai 的自有转写](https://docs.recall.ai/docs/zero-data-retention)目前仅在英文低延迟模式下支持零留存。中文会议需要另行验证转写服务的留存条件。

- **供应商不留存，Mina 按授权保存**。Mina 保存获准的转写、关键帧和索引，在保留期内支持回查与恢复。
- **限时留存**。企业按用途为供应商和 Mina 分别设置期限，到期清理原始证据和需同步删除的派生数据。证据过期后标记不可回查，不以历史描述替代精确数值。
- **全链路零留存**。会议内容只在内存窗口中处理，放弃持久化时间线、跨时段原图回查、离线补读和历史回放。若策略也禁止保存会议成果，关闭归档和对外写入。

## 08 任务和文档如何从提案变成正式结果

### 怎样避免重复建单和覆盖人工修改

主控和后台可能从不同发言中识别出同一件事。提案等待确认时，原文可能已被其他人修改。即使业务接口超时，修改也可能已经生效。三种情况需要分别核对事项、提案与执行记录。

### 参考项目

- [Screenpipe 承诺提取模板](https://github.com/screenpipe/screenpipe/blob/001ff61f988bb553f3c6954656ab6f1b50f89157/crates/screenpipe-core/assets/pipes/commitments/pipe.md?plain=1#L14-L45) 复用承诺标识。[Teams Facilitator](https://support.microsoft.com/en-us/teams/copilot/facilitator-in-microsoft-teams-meetings) 对自动提取的待办要求确认同步，用户直接要求创建的任务则会自动同步到 Planner。
- [Tana Proposals](https://tana.inc/learn/features/proposals#automatic-approval) 支持审核修改，也允许定期总结和部分后台创建自动通过。
- [Google Docs](https://developers.google.com/workspace/docs/api/reference/rest/v1/documents/batchUpdate) 可用 `requiredRevisionId` 拒绝基于旧版本的写入。[AWS 幂等请求实践](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/) 通过调用方提供的请求标识区分重试与新操作。

**适用边界**　自动推断、公开分享和正式提交的风险不同。首期允许 AI 自动更新总结、提案和工作副本。正式创建或修改任务、合并文档原文，都由有权限的人确认当前版本。

### Mina 的方案

主控提交明确意图，后台提交候选待办和改稿意图，个人 Agent 只提交本人选定且获准公开的草稿。三种来源共用任务 Tool 和文档 Tool，可经 MCP 调用。业务服务校验身份、锁和版本，返回实际执行结果。

![任务提案 · 从待办到正式任务。成员确认当前提案后，任务服务校验身份与版本，返回任务编号和实际期限。驳回不改正式任务。](/images/mina-agent-architecture/taskflow.svg)

*任务提案 · 从待办到正式任务　成员确认当前提案后，任务服务校验身份与版本，返回任务编号和实际期限。驳回不改正式任务。 [查看原图](/images/mina-agent-architecture/taskflow.svg)*

![文档提案 · 从讨论到合并修改。讨论中自动编辑副本。确认后只合并选中的差异。原文换版时先更新 diff，保留人工改动。](/images/mina-agent-architecture/docflow.svg)

*文档提案 · 从讨论到合并修改　讨论中自动编辑副本。确认后只合并选中的差异。原文换版时先更新 diff，保留人工改动。 [查看原图](/images/mina-agent-architecture/docflow.svg)*

#### 用三个标识区分同一件事、同一份提案和同一次提交

- `commitment_id`　**会议事项**。任务工具先查已有任务关联，再用交付物、对象、责任人和原始证据查找候选。匹配不唯一时请人选择。确定为同一事项后复用编号，改期或换人也保留关联。
- `proposal_id`　**待审修改**。同一提案修改字段或 diff 时递增版本。确认绑定提案编号、版本、选中内容、确认人、目标版本和参数摘要。旧确认不能批准新差异。
- `operation_id`　**一次业务提交**。确认后为每项独立写入分配操作 ID，同一确认重复到达时复用已有操作。相同意图的重试沿用原 ID，变更参数要重新确认。

当主控和后台同时申请创建任务时，任务工具在同一会议内串行核对候选事项。确定关联后，按事项和动作复用待审提案。业务服务对同一提案版本的确认做原子校验，避免并发点击产生两次提交。

#### 任务与文档各自如何执行

- **任务提案卡**。有权限的成员可修订负责人和期限，再确认或驳回。任务系统返回正式编号和实际生效字段。等待回执时分开显示会上约定与系统上次确认值，改期沿用原任务编号。
- **文档提案侧栏**。改稿意图明确后，先核对人工编辑是否已实现该修改，再更新工作副本和逐段 diff。编辑人勾选差异后仅合并所选部分，其余继续待审。个人未公开的试改保留在私人侧栏。
- **并发修改**。目标段落正在编辑时先等待。正式提交前由业务服务校验版本。原文换版时保留人工修改，重新定位锚点，核对关联条件并重算差异，再请编辑人确认。任务被其他人修改时也要展示最新字段。

#### 超时后先核实，再决定是否重试

请求超时先显示“待核实”，按原操作 ID 查询权威记录。当前值恰好相同不能单独证明本次操作成功。只有业务服务支持幂等、原键仍有效且参数一致时才自动重试。状态仍不明时保留原操作，转人工核查。多项写入分别显示结果。

接收业务回调时先验证来源，可靠保存回执或写入持久队列后再返回成功响应。后台按事件 ID 去重，按操作 ID 核对进度，忽略晚到的旧状态。提案卡、文档侧栏和会议总结根据已核实的回执更新，保留实际期限、新版本或修订链接。

#### 报表查询如何保证统计和明细一致

只读查询沿用当前受众、筛选条件与查询快照。业务系统无法提供同一快照时，分别标明取数时间和口径差异，避免把两个时点的结果直接做差。权限变化时一并隐藏受限明细和由它推算出的统计值。

## 09 外部 Agent 如何接入与回传图稿

### 什么时候需要跨服务委派

Vectra 实时绘图列为二期扩展。若服务只提供绘图 API，主控直接调用授权工具即可。只有外部服务能够独立维护任务、报告进度并交付产物时，才考虑采用 A2A。

### 参考项目

- [A2A 规范](https://a2a-protocol.org/latest/specification/) 通过 Agent Card 声明服务能力，区分消息、任务和产物。[A2A JS 客户端](https://github.com/a2aproject/a2a-js/blob/main/docs/migration-guide.md#L201-L223) 分别处理状态通知和产物更新。
- [tldraw Agent](https://tldraw.dev/starter-kits/agent) 在绘图动作完整到达后逐步更新画布，用户可以在整个任务结束前看到进度。

**适用边界**　A2A 可以标识产物分片是否追加、是否为最后一片。画布基准版本、图形操作顺序、缺失恢复和人工编辑冲突，需要 Mina 与 Vectra 另行约定。

### Mina 的方案

![外部委派 · Vectra 实时画图。主控经 A2A 适配器委派获准内容。适配器核验图稿和受众后展示预览，完成通知按原请求恢复主控。](/images/mina-agent-architecture/externalflow.svg)

*外部委派 · Vectra 实时画图　主控经 A2A 适配器委派获准内容。适配器核验图稿和受众后展示预览，完成通知按原请求恢复主控。 [查看原图](/images/mina-agent-architecture/externalflow.svg)*

**主控 Agent**（目标与获准片段） → **A2A 适配器**（外发核验与请求映射） → **Vectra**（生成图稿与进度） → **结果校验**（版本与当前受众） → **画布与主控**（预览或继续决策）

1. **限定外发内容**。适配器核对服务能力、身份和外发授权。只发送绘图目标、必要节点关系与画布基准版本。外部服务不订阅公共总线，不能自行读取会议时间线或发布到公屏。
2. **发起请求**。服务支持[流式更新](https://a2a-protocol.org/latest/topics/streaming-and-async/)时用 `SendStreamingMessage`，否则先用 `SendMessage`。直接返回消息时校验后处理。返回任务时才关联远端任务 ID，按需用 `GetTask` 查询。
3. **按进度展示**。状态事件更新进度。适配器接收产物后验证来源、受众及画布版本，按双方约定组装完整绘图动作。缺少操作时暂停增量应用，取回最新快照再恢复，保留人工修改。
4. **恢复或结束**。外部任务等待补充信息时恢复主控，沿用原任务继续。收到[终态](https://a2a-protocol.org/latest/topics/life-of-a-task/)后通知原请求，交付结果或说明失败。取消时先停本地展示，再核实远端状态。修改已结束的任务需要发起关联新任务。

预览与正式保存分别授权。保存前检查最新画布版本和编辑权限，最终以画布服务的回执为准。

## 10 如何验证架构与首期边界

### 故障时还能交付什么

主控限流或检索超时时，流式字幕和人工共编仍可继续。后台积压时，公屏显示总结已覆盖的时间。采集端中断时标记影响的媒体和时间段。排障通过请求、来源片段、提案版本、操作和事件 ID 关联记录，日志默认不存敏感原文和个人上下文。

### 用同一批授权回放核对五条路径

| 验证对象 | 观测指标 | 验收条件 |
| --- | --- | --- |
| 音画与上下文 | 说话人归属准确率、翻页命中率、数字变化漏检率、每小时成本 | 迟到纠错能回到原议题与画面。监测[采集中断和恢复](https://docs.recall.ai/docs/desktop-recording-sdk-event-types)，没有可用原图时说明限制。 |
| 语音与主控 | 首句有效答复延迟、插话至停播 P95、误打断率、引用准确率 | 问答无需等待总结。插话后不补播旧结果。统计明细共享快照，无法共享时标明各自取数时间。 |
| 会议理解与总结 | 发言到公屏更新 P95、处理积压、失效结论残留时间 | 乱序、重复和丢失最后一条通知后仍可对账。已采集且有权保留的记录可恢复，未决意见不提前写成决议。 |
| 任务和文档 | 重复建单率、首份 diff 延迟、段落定位率、回执核实耗时 | 显式请求与后台同时识别只产生一份有效提案。超时后核对原操作。未确认写入、重复提交生效或覆盖人工修改均阻断上线。 |
| 权限与留存 | 撤权到停播及隐藏延迟、失效引用残留量、越权次数 | 访客入会时同步收紧输出，旧权限结果失效。零留存模式不得恢复历史原图。越权展示或未授权外发均阻断上线。 |

### 首期需要实测的四项取舍

- **截帧**。对比固定间隔与变化截帧加定时补采，重点观察单个数字变化、快速翻页的遗漏与图像处理成本。
- **会议理解**。试验普通发言最长等待 10 秒和 30 秒两种配置，比较总结延迟、承诺遗漏率和推理成本。明确请求始终立即受理。
- **文档修改**。比较意图一旦明确就改副本与等讨论停顿后再改，记录首份 diff 耗时、误改率和反复撤回次数。
- **内部资料检索**。用同一批跨库问题对照主控直接查询与委派子 Agent 的证据覆盖率、首句延迟和总成本。

上述时长是实验参数。首期评审先确认权限、写入和证据可追溯的边界，再根据回放结果确定延迟与成本目标。

## 附一 从 Tana 看还能交付哪些会议成果

首期保留决议出处，个人行动建议只送给相关人。后续可沿用会议状态和来源引用生成工单、简报或视觉材料。跨会取证时重新校验访问权，向外部系统提交前另行确认。

- **带出处的会议记录**。[Tana](https://tana.inc/learn/features/meetings#screen-capture) 将共享截图放在相关讨论旁，会后选取代表画面。[提前生成的总结卡片](https://tana.inc/learn/features/meetings#after-the-call)保留生成当时的内容。
- **定向建议和执行进度**。[Tana 会中建议](https://tana.inc/learn/features/meetings#during-the-call)将任务、问题或决定送给被指派、主动认领或提出事项的人，接收人可以查看进度、待审草稿和执行结果。
- **工单与跟进沟通**。根据[会议成果指南](https://tana.inc/learn/guides/get-meeting-outcomes-to-people-and-tools)，Tana 可以用转写和截图补全工单，起草跟进邮件或团队频道摘要。
- **可编辑的视觉材料**。[Tana Artifacts](https://tana.inc/learn/features/artifacts) 可按需从转写和截图生成故事板、客户旅程图与演示稿，支持逐版修改。
- **下次会议的准备材料**。[Tana 会前简报](https://tana.inc/learn/features/meetings#meeting-brief) 汇总参会人、上次见面的时间和当时的承诺。

## 附二 参考项目与技术依据

源码链接用于核对实现，产品文档说明公开行为，协议用于界定互操作范围。Mina 的模块划分、权限策略和 Vectra 接入属于设计建议。文中录音项目 Meetily 与提供会议 MCP 的 Meetly 是两个独立产品。

### 采集与对齐

- [LiveKit Agents](https://github.com/livekit/agents-js/blob/main/agents/src/stt/stt.ts#L20-L49)　临时与最终转写记录文字稳定度，语音起止有独立的事件
- [Meetily](https://github.com/Zackriya-Solutions/meetily/blob/2166bc6fe3ba585580f3f94b79cda7e7b91deb76/frontend/src-tauri/src/audio/pipeline.rs#L1130-L1178)　同一段混音分别供连续录音与语音识别使用
- [Tana 会议转写](https://tana.inc/learn/features/meetings#transcription)　按参会人分别转写，共用麦克风时可区分说话人
- [Meetly](https://www.getmeetly.ai/)　逐句关联说话人、发言时间与录音
- [Recall.ai 参会人音轨](https://docs.recall.ai/docs/how-to-get-separate-audio-per-participant-realtime)　实时分轨有平台限制，分轨流不含屏幕共享声音
- [Recall.ai 视频分轨](https://docs.recall.ai/docs/how-to-get-separate-videos-per-participant-realtime)　按参与者和来源接收摄像头或屏幕共享画面
- [Screenpipe](https://github.com/screenpipe/screenpipe/blob/001ff61f988bb553f3c6954656ab6f1b50f89157/crates/screenpipe-engine/src/event_driven_capture.rs#L2065-L2078)　根据屏幕变化决定是否采集新画面
- [Screenpipe 会中补采](https://github.com/screenpipe/screenpipe/blob/001ff61f988bb553f3c6954656ab6f1b50f89157/crates/screenpipe-engine/src/event_driven_capture.rs#L614-L622)　限制会议期间的最长采集间隔
- [Screenpipe 去重逻辑](https://github.com/screenpipe/screenpipe/blob/001ff61f988bb553f3c6954656ab6f1b50f89157/crates/screenpipe-engine/src/event_driven_capture.rs#L3107-L3127)　会议中由视觉变化触发的采集可绕过控件文本去重
- [Tana Meetings](https://tana.inc/learn/features/meetings#screen-capture)　定时采集、去重与画面描述
- [Tana 会议插件](https://github.com/tanainc/tana-plugin/blob/689527e928a8e5e5b4b49741fa7514e3bc5bff3e/skills/tana-meeting/SKILL.md#L58-L80)　按可见时段对齐发言，按需回看原图
- [Outline 版本历史](https://docs.getoutline.com/s/guide/doc/revision-history-AiL6p22Ssq)　按修订版本查看差异，保留协作者与版本记录
- [Outline 协同编辑](https://github.com/outline/outline/blob/1f70e0d1b49a208a7497b490227b08aab3c5b184/server/collaboration/PersistenceExtension.ts#L135-L206)　监听协作更新，持久化文档快照
- [Outline 版本处理器](https://github.com/outline/outline/blob/1f70e0d1b49a208a7497b490227b08aab3c5b184/server/queues/processors/RevisionsProcessor.ts#L10-L78)　响应文档变化，比较前一版并跳过重复内容
- [OpenViking](https://github.com/volcengine/OpenViking)　按目录组织摘要、概览与原始内容，按需加载
- [Recall.ai Desktop SDK](https://docs.recall.ai/docs/desktop-sdk)　申请系统权限，订阅录制期间的实时事件
- [Recall.ai 采集状态](https://docs.recall.ai/docs/desktop-recording-sdk-event-types)　区分整场媒体采集中断和单个参与者画面中断

### 状态与事件

- [Rowboat Harbor](https://github.com/rowboatlabs/rowboat/blob/dccad96de4460f2d5ae98e74350624339fbd1fe2/apps/harbor/packages/server/src/core/graph.ts#L262-L285)　等待讨论暂歇，跳过未变化的讨论串
- [Rowboat 消息补读](https://github.com/rowboatlabs/rowboat/blob/dccad96de4460f2d5ae98e74350624339fbd1fe2/apps/harbor/packages/server/src/connectors/space-agent/index.ts#L289-L299)　按上次送达位置选取近期消息，排除已删除和自身发言
- [Graphiti](https://github.com/getzep/graphiti)　保存事实的来源、有效期及记录时间
- [DeerFlow MessageBus](https://github.com/bytedance/deer-flow/blob/2d7d8f24eb5eda7bfeee1163aa1c2dc66e4dcdcf/backend/docs/IM_CHANNEL_CONNECTIONS.md#L111-L154)　渠道入站排队、并发限制与回复回调
- [DeerFlow Run Evidence](https://deerflow.tech/en/docs/harness/extensions/run-evidence)　按服务端返回的位置续读，结果持久化后再保存游标
- [Screenpipe WorkflowEvent](https://github.com/screenpipe/screenpipe/blob/001ff61f988bb553f3c6954656ab6f1b50f89157/crates/screenpipe-events/src/custom_events/workflow.rs#L5-L29)　将用户活动归纳成可供订阅的工作流事件
- [Screenpipe 执行结果](https://github.com/screenpipe/screenpipe/blob/001ff61f988bb553f3c6954656ab6f1b50f89157/crates/screenpipe-events/src/custom_events/pipes.rs#L5-L22)　流程完成后发送事件，明确标记成功或失败
- [AWS 事务发件箱](https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/transactional-outbox.html)　状态与待发事件在同一事务内提交，接收端处理重复事件
- [Recall.ai 实时 Webhook](https://docs.recall.ai/docs/real-time-webhook-endpoints#retry-policy)　实时端点以固定间隔有限重试，失败后无法手动重放

### 会议成果

- [Tana 会议总结](https://tana.inc/learn/features/meetings#after-the-call)　提前生成的总结只覆盖生成时已有的内容
- [Tana Artifacts](https://tana.inc/learn/features/artifacts)　从转写和截图生成可编辑的故事板、客户旅程图或演示稿
- [Tana 会议成果指南](https://tana.inc/learn/guides/get-meeting-outcomes-to-people-and-tools)　更新已有文档，拟定工单、跟进邮件和团队消息
- [Tana 会前简报](https://tana.inc/learn/features/meetings#meeting-brief)　将历史讨论和上次承诺整理成个人会前简报
- [Tana 会中建议](https://tana.inc/learn/features/meetings#during-the-call)　建议定向送达相关人员，呈现处理进度及待审草稿

### 语音与协作

- [LiveKit 轮次判断](https://docs.livekit.io/agents/logic/turns/)　轮次结束、语音活动与打断的处理方式
- [LiveKit 轮次检测器](https://docs.livekit.io/agents/logic/turns/turn-detector/)　多模态轮次检测与旧文本检测器的弃用说明
- [LiveKit 自适应打断](https://docs.livekit.io/agents/logic/turns/adaptive-interruption-handling/)　从语音信号区分主动打断和简短附和
- [Recall.ai 实时转写](https://docs.recall.ai/docs/bot-real-time-transcription)　实时问答使用音频通道，临时转写适用于文字展示
- [Recall.ai Meeting Agent API](https://docs.recall.ai/docs/meeting-agents-overview)　接入会议并双向传输媒体，由应用控制响应
- [Tana Voice Agent](https://tana.inc/learn/features/meetings#voice-agent)　多人语音的受众范围与后台请求
- [Ask Tana](https://github.com/tanainc/tana-plugin/blob/689527e928a8e5e5b4b49741fa7514e3bc5bff3e/skills/ask-tana/SKILL.md#L12-L39)　先缩小范围，再复核关键出处
- [Find Prior Art](https://github.com/tanainc/tana-plugin/blob/689527e928a8e5e5b4b49741fa7514e3bc5bff3e/skills/find-prior-art/SKILL.md#L15-L43)　扩展检索与原文回读
- [DeerFlow Agent Teams](https://github.com/bytedance/deer-flow/blob/2d7d8f24eb5eda7bfeee1163aa1c2dc66e4dcdcf/examples/deerflow-extension-agent-teams/README.md#L100-L110)　定向委派，结果在发起会话的后续轮次返回
- [DeerFlow 扩展约束](https://github.com/bytedance/deer-flow/blob/2d7d8f24eb5eda7bfeee1163aa1c2dc66e4dcdcf/examples/deerflow-extension-agent-teams/README.md#L311-L344)　会话串行、执行限制和权限检查
- [Google Research](https://research.google/blog/towards-a-science-of-scaling-agent-systems-when-and-why-agent-systems-work/)　比较串行和可并行任务的协作效果
- [Meetly MCP](https://www.getmeetly.ai/mcp/)　可查询会议、转写与摘要，也能更新上下文和用户偏好

### 外部委派

- [A2A 规范](https://a2a-protocol.org/latest/specification/)　能力发现、消息、任务状态与产物更新
- [A2A 流式更新](https://a2a-protocol.org/latest/topics/streaming-and-async/)　按服务端能力订阅任务更新或查询进度
- [A2A 任务生命周期](https://a2a-protocol.org/latest/topics/life-of-a-task/)　终态任务不可重启，后续修改可引用既有任务
- [A2A JS 客户端](https://github.com/a2aproject/a2a-js/blob/main/docs/migration-guide.md#L201-L223)　流式客户端分别处理任务状态和产物更新
- [tldraw Agent](https://tldraw.dev/starter-kits/agent)　结合可见画面与结构化图形，完整动作到达后增量绘制

### 输出与权限

- [Screenpipe 承诺提取模板](https://github.com/screenpipe/screenpipe/blob/001ff61f988bb553f3c6954656ab6f1b50f89157/crates/screenpipe-core/assets/pipes/commitments/pipe.md?plain=1#L14-L45)　复用承诺标识，正式建任务需要确认
- [Teams Facilitator](https://support.microsoft.com/en-us/teams/copilot/facilitator-in-microsoft-teams-meetings)　自动提取的任务需确认，同步方式随任务创建入口变化
- [Tana Proposals](https://tana.inc/learn/features/proposals#automatic-approval)　审核提案，部分更新可自动通过
- [Google Docs](https://developers.google.com/workspace/docs/api/reference/rest/v1/documents/batchUpdate)　版本前置条件与并发写入
- [AWS 幂等请求实践](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/)　以同一标识重试同一意图
- [Tana External Agents](https://tana.inc/learn/features/external-agents)　桌面端接入用户自己的工具与账号
- [OWASP](https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html)　不可信材料与间接提示注入
- [Recall.ai 媒体留存](https://docs.recall.ai/docs/storage-and-playback)　定期删除与采集时不落盘有不同的使用条件
- [Recall.ai 零留存](https://docs.recall.ai/docs/zero-data-retention)　录制媒体只在内存处理，未接收的数据无法事后从供应商补拉
