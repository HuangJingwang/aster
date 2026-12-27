import type {
  FaultInjectorSpec,
  LabEdgeSpec,
  LabNodeSpec,
  VoiceArchParadigmSpec,
  VoiceModelProfileSpec,
  WaterfallLaneId,
} from './voice-agent-types';

export const LAB_NODES: LabNodeSpec[] = [
  {
    id: 'audio-vad',
    title: 'Audio / VAD 输入与轮次检测',
    shortLabel: 'Audio / VAD',
    subtitle: 'KWS 唤醒缓存 · 16kHz PCM · Smart Turn / TEN',
    tier: 'input',
    x: 34,
    y: 58,
    designSummary:
      '对 RTC 独立参会人音轨做回声消除与 16kHz 分块，检测唤醒词期间保留前置音频防止首句丢字；插话时直接走音频通道触发 Barge-in，不等待转写定稿。',
    keyMechanisms: [
      '前置环形音频缓存：唤醒词命中后补送“小助手，查一下……”已说片段',
      '双阶段停顿区分：VAD 给出静音边界，Smart Turn / TEN 区分思考停顿与交出话语权',
      '直连打断信号：检测到参会人插话直接通知前台与输出流停播，目标 < 50ms',
    ],
    articleSlug: 'voice-agent-practice-02-realtime-pipeline',
    articleTitle: 'Voice Agent 实践与落地（二）：从唤醒到多轮对话，拆解实时语音链路',
  },
  {
    id: 'screen-collector',
    title: '共享屏幕 L1/L2 采集器',
    shortLabel: 'Screen L1/L2',
    subtitle: 'VisualObserverSession · dHash + 8×8 局部块门控',
    tier: 'input',
    x: 34,
    y: 280,
    designSummary:
      '服务端独立订阅 RTC 共享轨（不订阅摄像头、无需开启语音助手），采用 L1 轻量指纹 + 局部块门控过滤字幕/红圈抖动，仅在真实翻页或改数字时调用 L2 VLM 并记录可见区间。',
    keyMechanisms: [
      '底部 20% 字幕区裁剪 + 9×8 dHash + 亮度标准化校正，阻断编码与字幕噪音',
      '320×144 灰度图 8×8 局部块双向检测：精准捕获“99.95%→99.96%”仅 6 点改字，却复用 420 点红圈',
      '双槽单帧防积压（带 epoch 版本号）+ 120 页指纹缓存 + visible_from/until_ms 可见时间段',
    ],
    articleSlug: 'video-collector-architecture',
    articleTitle: 'AI 会议探索-让 Mina 看懂共享屏幕，定时截个图不就行了？',
  },
  {
    id: 'foreground-loop',
    title: '前台实时语音环（Fast Loop）',
    shortLabel: 'Foreground Loop',
    subtitle: '即时受理口播 · request_version · 抢话接续',
    tier: 'core',
    x: 428,
    y: 58,
    designSummary:
      '负责低延迟自然口播与说话人归属核验；收到复杂业务意图后先快速委托给后台并立即口播“我来建”，绝不因数据库或慢工具阻塞音频事件循环。',
    keyMechanisms: [
      '前后台解耦：委托受理即返回，前台继续听用户补充“截止时间改成明天下午五点”',
      '要求版本（request_version）：用户改口由 v1 升至 v2，立刻把排队中的旧播报标为 superseded',
      '受众与权限前置校验：只使用在场共同可见的会议状态，换人后重验身份',
    ],
    articleSlug: 'voice-agent-practice-03-background-memory',
    articleTitle: 'Voice Agent 实践与落地（三）：前后台分离与记忆管理',
  },
  {
    id: 'background-worker',
    title: '后台推理与记忆工作台（Slow Worker）',
    shortLabel: 'Background Worker',
    subtitle: '公共时间线 · event_time / arrival_seq · 游标续读',
    tier: 'core',
    x: 428,
    y: 280,
    designSummary:
      '拥有独立模型上下文，按语义停顿增量消费公共时间线，维护议题决议、待办提案与文档草稿；通过服务端游标补读漏掉的事件，不阻塞实时对话。',
    keyMechanisms: [
      'event_time 还原当时屏幕画面，arrival_seq 严格记录写入序号与权限过滤后的游标续读',
      '两段式修订 _amend() + _replace()：先受理 v2 修改，等 v1 创建拿到提案 ID (p1) 后带 expectedRevision 更新',
      '多路证据融合：按可见区间关联共享屏幕摘要，核对具体数字时再按需取原图',
    ],
    articleSlug: 'mina-agent-architecture',
    articleTitle: 'Mina Agent 架构设计 · 从多路输入流到可控输出流',
  },
  {
    id: 'tool-gateway',
    title: '幂等工具网关（Write-Once Gateway）',
    shortLabel: 'Tool Gateway',
    subtitle: 'commitment_id · proposal_id · operation_id (K1)',
    tier: 'execution',
    x: 822,
    y: 280,
    designSummary:
      '所有正式写入经由幂等网关统一校验身份、版本与去重键。发送前预分配 operation_id，响应超时丢失时严禁换键重试，确保同一业务意图只落库一次。',
    keyMechanisms: [
      '三层标识隔离：commitment_id（同一事项）、proposal_id（待审版本）、operation_id（单次提交幂等键）',
      'Write-Once 事务回执：提案与回执同事务提交，同键 K1 重放返回原提案 ID，同键换参数直接报冲突',
      'expectedRevision 乐观锁：防止 AI 后台修改覆盖人工刚刚确认的新版本',
    ],
    articleSlug: 'voice-agent-practice-04-write-once',
    articleTitle: 'Voice Agent 实践与落地（四）：工具调用超时，怎样重试才不会重复写入？',
  },
  {
    id: 'output-stream',
    title: '可控输出流（TTS / 卡片 / 修订）',
    shortLabel: 'Output Stream',
    subtitle: '24kHz PCM · 提案卡 / Diff · superseded 拦截',
    tier: 'execution',
    x: 822,
    y: 58,
    designSummary:
      '把业务状态与播报交付解耦成两条独立状态机：重播不重调写工具，打断只停声不撤库；每次播报与推送前复核 request_version 与 permission_version。',
    keyMechanisms: [
      '播报绑定任务与要求版本：PCM 切片发送前复查版本，过期旧音轨 50ms 内截断清队',
      '多形态可控交付：实时语音流、待审任务提案卡、文档协作 Diff 侧栏与私人侧栏分层输出',
      '权限收缩即时熔断：成员进出或撤权时立刻清队并隐藏失效展示，阻止旧上下文泄露',
    ],
    articleSlug: 'mina-agent-architecture',
    articleTitle: 'Mina Agent 架构设计 · 从多路输入流到可控输出流',
  },
];

export const LAB_EDGES: LabEdgeSpec[] = [
  { id: 'vad-to-fg', from: 'audio-vad', to: 'foreground-loop', label: 'PCM / 打断' },
  { id: 'vad-to-bg', from: 'audio-vad', to: 'background-worker', label: '稳定转写' },
  { id: 'screen-to-bg', from: 'screen-collector', to: 'background-worker', label: 'L2 帧摘要' },
  { id: 'fg-to-bg', from: 'foreground-loop', to: 'background-worker', label: '异步委托' },
  { id: 'bg-to-fg', from: 'background-worker', to: 'foreground-loop', label: '证据回传' },
  { id: 'bg-to-tool', from: 'background-worker', to: 'tool-gateway', label: 'op=K1 / MCP' },
  { id: 'tool-to-bg', from: 'tool-gateway', to: 'background-worker', label: '回执 p1' },
  { id: 'fg-to-out', from: 'foreground-loop', to: 'output-stream', label: '24kHz TTS' },
  { id: 'tool-to-out', from: 'tool-gateway', to: 'output-stream', label: '提案卡' },
];

export const WATERFALL_LANES: Array<{ id: WaterfallLaneId; label: string; shortLabel: string }> = [
  { id: 'audio-vad', label: 'Audio / VAD', shortLabel: 'VAD' },
  { id: 'screen-collector', label: 'Screen L1/L2', shortLabel: 'Screen' },
  { id: 'foreground-loop', label: 'Foreground Voice', shortLabel: 'Fast Loop' },
  { id: 'background-worker', label: 'Background Worker', shortLabel: 'Slow Worker' },
  { id: 'tool-gateway', label: 'Tool Gateway', shortLabel: 'Gateway' },
  { id: 'output-stream', label: 'Output Stream', shortLabel: 'Output' },
];

export const FAULT_INJECTORS: FaultInjectorSpec[] = [
  {
    id: 'barge-in',
    label: '注入抢话打断',
    shortDesc: '模拟参会人播报途中插话，触发 <50ms 清队列 + 升版',
    targetNode: 'audio-vad',
  },
  {
    id: 'tool-timeout',
    label: '注入工具超时',
    shortDesc: '模拟落库成功但回执丢失，同 operation_id 安全重放',
    targetNode: 'tool-gateway',
  },
  {
    id: 'screen-number-edit',
    label: '注入屏幕改数字',
    shortDesc: '模拟表格 SLA 99.95%→99.96%，8×8 局部块穿透 L1 触发 L2',
    targetNode: 'screen-collector',
  },
  {
    id: 'subtitle-noise',
    label: '注入字幕/红圈噪音',
    shortDesc: '模拟底部字幕滚屏与红笔圈划，验证 L1 拦截省 VLM',
    targetNode: 'screen-collector',
  },
  {
    id: 'rtc-jitter',
    label: '注入网络抖动',
    shortDesc: '模拟 RTC 瞬断重连，触发 epoch 递增与游标补拉',
    targetNode: 'background-worker',
  },
  {
    id: 'permission-revoke',
    label: '注入旁听/撤权熔断',
    shortDesc: '模拟成员变更与权限收缩，permission_version 递增触发即时清队阻断',
    targetNode: 'output-stream',
  },
];

export const VOICE_ARCH_PARADIGMS: VoiceArchParadigmSpec[] = [
  {
    id: 'hybrid-dual',
    label: '混合双循环 (Fast Loop + Slow Worker)',
    badge: '默认推荐',
    ttfaMultiplier: 1.0,
    bargeInMs: 42,
    summary: '前台原生低延迟口播 + 后台异步记忆/工具网关解耦，兼顾 <50ms 停播与 Write-Once 强一致写入。',
    tradeoff: '适合复杂会议协作与多步工具调用',
  },
  {
    id: 'native-duplex',
    label: '原生全双工 S2S (Native Duplex)',
    badge: '极速口播',
    ttfaMultiplier: 0.78,
    bargeInMs: 36,
    summary: '单一端到端原生音频模型直连 WebRTC，免去 ASR/TTS 拼接摩擦，情感语调与抢话自然度最优。',
    tradeoff: '慢工具与长文档推理仍需异步委托，否则容易阻塞音轨',
  },
  {
    id: 'cascaded-pipeline',
    label: '经典级联管线 (ASR → LLM → TTS)',
    badge: '模块可控',
    ttfaMultiplier: 1.48,
    bargeInMs: 135,
    summary: '流式转写 + 推理模型 + 专用音色合成三段串行流式分块，文本审查与私有化替换最灵活。',
    tradeoff: '三段网络抖动叠加导致 TTFA 偏高，需配合语义停顿与抢跑生成补偿',
  },
];

export const VOICE_MODEL_PROFILES: VoiceModelProfileSpec[] = [
  {
    id: 'mina-local',
    label: 'Mina 生产基准 (310ms)',
    provider: 'Reference',
    baseTtfaMs: 310,
    costUsdPerHour: 1.8,
    note: '内置默认基准延迟，与 5 大剧本原始时间戳严格对齐',
  },
  {
    id: 'gemini-4-live',
    label: 'Gemini 4 Live · High (410ms)',
    provider: 'Google',
    baseTtfaMs: 410,
    costUsdPerHour: 4.15,
    note: '2026-12-27 榜单最快商业旗舰，兼顾高速首音与多模态理解',
  },
  {
    id: 'gemini-live-duplex',
    label: 'Gemini Live Duplex 1 (580ms)',
    provider: 'Google',
    baseTtfaMs: 580,
    costUsdPerHour: 8.12,
    note: '2026-12-27 综合指数与 Arena Elo 双榜领跑，支持原生全双工音视频',
  },
  {
    id: 'gpt-live-1-2',
    label: 'GPT-Live-1.2 Astra (1400ms)',
    provider: 'OpenAI',
    baseTtfaMs: 1400,
    costUsdPerHour: 7.5,
    note: '高强度推理与工具完成率领先，异步后台委托收益最显著',
  },
  {
    id: 'qwen-audio-3-1-flash',
    label: 'Qwen Audio 3.1 Flash ($0.49/h)',
    provider: 'Alibaba',
    baseTtfaMs: 1180,
    costUsdPerHour: 0.49,
    note: '高性价比中文语音方案，适合高并发会议与成本敏感场景',
  },
];
