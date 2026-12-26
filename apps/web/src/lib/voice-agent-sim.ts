export type LabNodeId =
  | 'audio-vad'
  | 'screen-collector'
  | 'foreground-loop'
  | 'background-worker'
  | 'tool-gateway'
  | 'output-stream';

export type WaterfallLaneId =
  | 'audio-vad'
  | 'screen-collector'
  | 'foreground-loop'
  | 'background-worker'
  | 'tool-gateway';

export type NodeRuntimeState =
  | 'idle'
  | 'active'
  | 'buffering'
  | 'retrying'
  | 'interrupted'
  | 'recovered';

export type SimPresetId =
  | 'normal-turn'
  | 'barge-in'
  | 'tool-timeout-idempotent'
  | 'screen-collector-dedup'
  | 'rtc-jitter-recovery';

export type FaultInjectionId =
  | 'barge-in'
  | 'tool-timeout'
  | 'screen-number-edit'
  | 'subtitle-noise'
  | 'rtc-jitter';

export interface LabNodeSpec {
  id: LabNodeId;
  title: string;
  shortLabel: string;
  subtitle: string;
  tier: 'input' | 'core' | 'execution';
  x: number;
  y: number;
  designSummary: string;
  keyMechanisms: string[];
  articleSlug: string;
  articleTitle: string;
}

export interface LabEdgeSpec {
  id: string;
  from: LabNodeId;
  to: LabNodeId;
  label: string;
}

export interface SimMetricsDelta {
  ttfaMs?: number;
  bargeInRecoveryMs?: number;
  logicalWritesDelta?: number;
  duplicateWritesDelta?: number;
  vlmTriggeredDelta?: number;
  vlmSavedDelta?: number;
  requestVersionSet?: number;
  cursorSeqDelta?: number;
}

export interface SimEventStep {
  id: string;
  atMs: number;
  durationMs: number;
  lane: WaterfallLaneId;
  nodeId: LabNodeId;
  edgeId?: string;
  title: string;
  detail: string;
  severity: 'info' | 'success' | 'warning' | 'interrupt' | 'recovery';
  nodeStates: Partial<Record<LabNodeId, NodeRuntimeState>>;
  tags: string[];
  payload?: Record<string, string | number | boolean>;
  metricsDelta?: SimMetricsDelta;
  injectedFault?: FaultInjectionId;
}

export interface SimPresetSpec {
  id: SimPresetId;
  title: string;
  badge: string;
  summary: string;
  learningGoal: string;
  steps: SimEventStep[];
}

export interface FaultInjectorSpec {
  id: FaultInjectionId;
  label: string;
  shortDesc: string;
  targetNode: LabNodeId;
}

export interface SimMetrics {
  ttfaMs: number | null;
  bargeInRecoveryMs: number | null;
  logicalWrites: number;
  duplicateWrites: number;
  vlmCallsTriggered: number;
  vlmCallsSaved: number;
  vlmDedupRatePct: number | null;
  estimatedSavedUsd: number;
  eventsProcessed: number;
  requestVersion: number;
  cursorSeq: number;
  activeOperationKey: string | null;
}

export interface SimState {
  presetId: SimPresetId;
  steps: SimEventStep[];
  stepIndex: number; // number of executed steps (0 = initial idle before step 1)
  currentMs: number;
  nodeStates: Record<LabNodeId, NodeRuntimeState>;
  activeEdgeIds: string[];
  nodeLastPayload: Partial<Record<LabNodeId, Record<string, string | number | boolean>>>;
  faultCount: number;
  completed: boolean;
  metrics: SimMetrics;
}

const ESTIMATED_VLM_CALL_USD = 0.0042;

export const LAB_NODES: LabNodeSpec[] = [
  {
    id: 'audio-vad',
    title: 'Audio / VAD 输入与轮次检测',
    shortLabel: 'Audio / VAD',
    subtitle: 'KWS 唤醒缓存 · 16kHz PCM · Smart Turn / TEN',
    tier: 'input',
    x: 38,
    y: 56,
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
    x: 38,
    y: 264,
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
    x: 382,
    y: 56,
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
    x: 382,
    y: 264,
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
    x: 726,
    y: 264,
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
    x: 726,
    y: 56,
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
];

export const SIM_PRESETS: SimPresetSpec[] = [
  {
    id: 'normal-turn',
    title: '正常唤醒与多路融合',
    badge: '基础全链路',
    summary: '唤醒词防丢字 → Smart Turn 等补全后半句 → 关联共享屏幕可见帧 → 工具写入 → 流式回复。',
    learningGoal: '观察音频、共享屏幕与前后台如何沿着统一时间线协同，首音不等待后台全链路完成。',
    steps: [
      {
        id: 'nt-1',
        atMs: 0,
        durationMs: 180,
        lane: 'audio-vad',
        nodeId: 'audio-vad',
        title: 'KWS 唤醒命中并补送前置缓冲',
        detail: '检测到唤醒词“小助手”，补送缓存中“查一下这行延迟……”音频块，防止首句截断丢字。',
        severity: 'info',
        nodeStates: { 'audio-vad': 'active', 'foreground-loop': 'buffering' },
        tags: ['KWS', '16kHz PCM', '前置缓存'],
        payload: { speaker: 'Alice', wakeWord: '小助手', preBufferMs: 320 },
        metricsDelta: { cursorSeqDelta: 1 },
      },
      {
        id: 'nt-2',
        atMs: 180,
        durationMs: 220,
        lane: 'audio-vad',
        nodeId: 'audio-vad',
        edgeId: 'vad-to-fg',
        title: 'Smart Turn 识别短暂停顿并放行完整轮次',
        detail: '用户在“查一下今天的报表”后短暂停顿 260ms，轮次模型等待其补完“给这行建个排查待办”再提交。',
        severity: 'info',
        nodeStates: { 'audio-vad': 'active', 'foreground-loop': 'active' },
        tags: ['Smart Turn', '轮次确认'],
        payload: { pauseMs: 260, turnState: 'finished', confidence: 0.94 },
        metricsDelta: { cursorSeqDelta: 1 },
      },
      {
        id: 'nt-3',
        atMs: 240,
        durationMs: 210,
        lane: 'screen-collector',
        nodeId: 'screen-collector',
        edgeId: 'screen-to-bg',
        title: '共享屏幕按可见区间回查明细页 B',
        detail: '依据发言 event_time=240ms 匹配到共享屏幕可见段 [100ms, 1800ms] 的接口耗时明细表 B 摘要。',
        severity: 'success',
        nodeStates: { 'screen-collector': 'active', 'background-worker': 'active' },
        tags: ['visible_from_ms', '缓存命中'],
        payload: { pageId: 'slide-B-latency', cacheHit: true, vlmCalled: false },
        metricsDelta: { vlmSavedDelta: 1, cursorSeqDelta: 1 },
      },
      {
        id: 'nt-4',
        atMs: 400,
        durationMs: 260,
        lane: 'foreground-loop',
        nodeId: 'foreground-loop',
        edgeId: 'fg-to-bg',
        title: '前台立即受理并异步委托后台',
        detail: '前台核验发言人与权限后向 Slow Worker 派发任务（req v1），不等数据库落库即准备首句受理播报。',
        severity: 'success',
        nodeStates: { 'audio-vad': 'idle', 'foreground-loop': 'active', 'background-worker': 'active' },
        tags: ['前后台解耦', 'req v1'],
        payload: { requestVersion: 1, delegated: true, taskId: 'task-401' },
        metricsDelta: { requestVersionSet: 1, cursorSeqDelta: 1 },
      },
      {
        id: 'nt-5',
        atMs: 420,
        durationMs: 360,
        lane: 'foreground-loop',
        nodeId: 'output-stream',
        edgeId: 'fg-to-out',
        title: '首音输出（TTFA 420ms）：流式播报“收到，我来建”',
        detail: '24kHz PCM 流式到达扬声器，同时保持麦克风监听窗口开放。',
        severity: 'success',
        nodeStates: { 'foreground-loop': 'active', 'output-stream': 'active' },
        tags: ['TTFA 420ms', '24kHz PCM'],
        payload: { ttfaMs: 420, utterance: '收到，我来给接口明细这一行建排查待办。' },
        metricsDelta: { ttfaMs: 420 },
      },
      {
        id: 'nt-6',
        atMs: 480,
        durationMs: 320,
        lane: 'background-worker',
        nodeId: 'background-worker',
        edgeId: 'bg-to-tool',
        title: '后台拼装多路证据并签发幂等操作键',
        detail: 'Slow Worker 合并转写与屏幕指标（login-api P99=840ms），生成 commitment_id 与 operation_id=K101 调用工具网关。',
        severity: 'info',
        nodeStates: { 'screen-collector': 'idle', 'background-worker': 'active', 'tool-gateway': 'active' },
        tags: ['op=K101', 'MCP Tool'],
        payload: { commitmentId: 'cmt-88', operationId: 'K101', targetApi: '/api/login' },
        metricsDelta: { cursorSeqDelta: 1 },
      },
      {
        id: 'nt-7',
        atMs: 800,
        durationMs: 220,
        lane: 'tool-gateway',
        nodeId: 'tool-gateway',
        edgeId: 'tool-to-out',
        title: 'Write-Once 事务落库并推送待审提案卡 p1',
        detail: '业务服务在同一事务内写入提案 p1（rev=1）与幂等回执，输出端同步渲染可确认的任务提案卡。',
        severity: 'success',
        nodeStates: { 'tool-gateway': 'active', 'output-stream': 'active', 'background-worker': 'idle' },
        tags: ['proposal=p1', '写入=1', '重复=0'],
        payload: { proposalId: 'p1', revision: 1, operationId: 'K101', writes: 1 },
        metricsDelta: { logicalWritesDelta: 1, cursorSeqDelta: 1 },
      },
      {
        id: 'nt-8',
        atMs: 1020,
        durationMs: 160,
        lane: 'foreground-loop',
        nodeId: 'output-stream',
        edgeId: 'fg-to-out',
        title: '本轮交付闭环，状态回落空闲监听',
        detail: '提案卡已展示待人工确认，播报终态写入对话引用，全链路无阻塞、0 重复写入。',
        severity: 'success',
        nodeStates: {
          'audio-vad': 'idle',
          'screen-collector': 'idle',
          'foreground-loop': 'idle',
          'background-worker': 'idle',
          'tool-gateway': 'idle',
          'output-stream': 'recovered',
        },
        tags: ['delivered', '闭环完成'],
        payload: { playbackStatus: 'delivered', proposalStatus: 'pending_confirm' },
      },
    ],
  },
  {
    id: 'barge-in',
    title: '抢话打断与无缝接续',
    badge: '<50ms 停播',
    summary: 'TTS 播报途中参会人抢话改截止时间 → VAD 音频直连 38ms 清队停播 → 升版 v2 安全改期接续。',
    learningGoal: '验证“音频直连停播 + 要求版本 superseded 拦截 + 业务与播报双状态机分离”如何防止旧回复覆盖新意图。',
    steps: [
      {
        id: 'bi-1',
        atMs: 0,
        durationMs: 360,
        lane: 'foreground-loop',
        nodeId: 'output-stream',
        edgeId: 'fg-to-out',
        title: '前台正流式播报 v1 提案结果',
        detail: 'Mina 正在播报：“已生成检查任务提案，默认截止时间是后天上午……”（req v1，已发出 2 块 PCM）。',
        severity: 'info',
        nodeStates: { 'foreground-loop': 'active', 'output-stream': 'active' },
        tags: ['TTS 播报中', 'req v1'],
        payload: { requestVersion: 1, pcmChunksSent: 2, proposalId: 'p1' },
        metricsDelta: { ttfaMs: 390, requestVersionSet: 1, logicalWritesDelta: 1, cursorSeqDelta: 1 },
      },
      {
        id: 'bi-2',
        atMs: 380,
        durationMs: 120,
        lane: 'audio-vad',
        nodeId: 'audio-vad',
        edgeId: 'vad-to-fg',
        title: '参会人抢话插话！VAD 音频直连触发 Barge-in',
        detail: '参会人未等播完直接打断：“等等，截止时间改成明天下午五点。”网关不等转写定稿直接下发打断事件。',
        severity: 'interrupt',
        nodeStates: { 'audio-vad': 'interrupted', 'foreground-loop': 'interrupted', 'output-stream': 'interrupted' },
        tags: ['Barge-in', '音频直连'],
        payload: { bargeInAtMs: 380, speaker: 'Alice', rawInterrupt: true },
        metricsDelta: { cursorSeqDelta: 1 },
      },
      {
        id: 'bi-3',
        atMs: 418,
        durationMs: 80,
        lane: 'foreground-loop',
        nodeId: 'output-stream',
        edgeId: 'fg-to-out',
        title: '38ms 内清空待播队列并标记 v1 播报 superseded',
        detail: '取消旧模型生成流，清空未发 PCM 队列，保留“已播到默认截止时间前”的截断上下文，业务提案 p1 保持 completed 不误撤。',
        severity: 'recovery',
        nodeStates: { 'audio-vad': 'active', 'foreground-loop': 'active', 'output-stream': 'interrupted' },
        tags: ['停播 38ms', 'superseded', '清队列'],
        payload: { stopLatencyMs: 38, droppedPcmChunks: 9, oldUtteranceStatus: 'superseded' },
        metricsDelta: { bargeInRecoveryMs: 38 },
      },
      {
        id: 'bi-4',
        atMs: 520,
        durationMs: 200,
        lane: 'foreground-loop',
        nodeId: 'foreground-loop',
        edgeId: 'fg-to-bg',
        title: '_amend() 立即受理修改，要求版本升至 v2',
        detail: '识别为修改同一任务而非新建，要求版本由 v1 → v2，前台即刻口播确认“收到，改成明天下午五点”。',
        severity: 'success',
        nodeStates: { 'foreground-loop': 'active', 'background-worker': 'active', 'output-stream': 'active' },
        tags: ['_amend()', 'req v2'],
        payload: { requestVersion: 2, mode: 'amend_existing', targetProposal: 'p1' },
        metricsDelta: { requestVersionSet: 2, cursorSeqDelta: 1 },
      },
      {
        id: 'bi-5',
        atMs: 640,
        durationMs: 260,
        lane: 'background-worker',
        nodeId: 'background-worker',
        edgeId: 'bg-to-tool',
        title: '后台先读 p1 最新版本 rev=7 再提交修改',
        detail: 'Slow Worker 通过 _replace() 沿已有提案 p1 读取最新 rev=7，分配新操作键 K202 提交截止时间变更。',
        severity: 'info',
        nodeStates: { 'background-worker': 'active', 'tool-gateway': 'active' },
        tags: ['expectedRevision=7', 'op=K202'],
        payload: { proposalId: 'p1', expectedRevision: 7, operationId: 'K202', dueAt: '明天 17:00' },
        metricsDelta: { cursorSeqDelta: 1 },
      },
      {
        id: 'bi-6',
        atMs: 900,
        durationMs: 180,
        lane: 'tool-gateway',
        nodeId: 'tool-gateway',
        edgeId: 'tool-to-out',
        title: '乐观锁校验通过，p1 更新至 rev=8 并同步播报',
        detail: '仅修改既有提案 p1 而不新建第二份，输出流核对 req=v2 有效后平滑接续回复并刷新提案卡。',
        severity: 'success',
        nodeStates: {
          'audio-vad': 'idle',
          'foreground-loop': 'recovered',
          'background-worker': 'idle',
          'tool-gateway': 'recovered',
          'output-stream': 'recovered',
        },
        tags: ['rev=8', '单提案更新', '无缝接续'],
        payload: { proposalId: 'p1', revision: 8, duplicateWrites: 0 },
        metricsDelta: { logicalWritesDelta: 1, cursorSeqDelta: 1 },
      },
    ],
  },
  {
    id: 'tool-timeout-idempotent',
    title: '工具超时与 Write-Once 幂等重试',
    badge: '重复写入 = 0',
    summary: '创建提案已落库但回执超时丢失 → 前台平滑过渡不卡顿 → 后台坚持原键 K1 安全重放 → 写入=1、重复=0。',
    learningGoal: '复现最苛刻的“写成功但丢响应”故障，直观理解为什么按原键查空后仍绝不能换新键 K2。',
    steps: [
      {
        id: 'tt-1',
        atMs: 0,
        durationMs: 200,
        lane: 'audio-vad',
        nodeId: 'audio-vad',
        edgeId: 'vad-to-fg',
        title: '收到指令：“创建登录接口检查提案”',
        detail: '语音入口完成发言人归属核验，交由前台 Fast Loop 受理并派发给后台 Slow Worker。',
        severity: 'info',
        nodeStates: { 'audio-vad': 'active', 'foreground-loop': 'active' },
        tags: ['req v1', '写操作意图'],
        payload: { intent: 'create_proposal', title: '登录接口延迟检查' },
        metricsDelta: { requestVersionSet: 1, cursorSeqDelta: 1 },
      },
      {
        id: 'tt-2',
        atMs: 200,
        durationMs: 260,
        lane: 'foreground-loop',
        nodeId: 'output-stream',
        edgeId: 'fg-to-out',
        title: '前台 310ms 平滑口播过渡，不卡音频循环',
        detail: '前台立即回复“好的，我先在后台把提案建起来”，随后继续保持对话响应能力。',
        severity: 'success',
        nodeStates: { 'audio-vad': 'idle', 'foreground-loop': 'active', 'output-stream': 'active', 'background-worker': 'active' },
        tags: ['TTFA 310ms', '非阻塞受理'],
        payload: { ttfaMs: 310, spoken: '好的，我先在后台把提案建起来。' },
        metricsDelta: { ttfaMs: 310 },
      },
      {
        id: 'tt-3',
        atMs: 260,
        durationMs: 340,
        lane: 'background-worker',
        nodeId: 'background-worker',
        edgeId: 'bg-to-tool',
        title: '发送前预分配幂等键 operation_id = K1',
        detail: '在发出 MCP 写请求前持久化保存 K1 与请求参数摘要，并随请求头提交至工具网关。',
        severity: 'info',
        nodeStates: { 'background-worker': 'active', 'tool-gateway': 'active', 'output-stream': 'idle' },
        tags: ['op=K1', '发送前落键'],
        payload: { operationId: 'K1', payloadHash: 'sha256:9f4c...1a' },
        metricsDelta: { cursorSeqDelta: 1 },
      },
      {
        id: 'tt-4',
        atMs: 600,
        durationMs: 420,
        lane: 'tool-gateway',
        nodeId: 'tool-gateway',
        edgeId: 'tool-to-bg',
        title: '故障注入：DB 事务已提交 p1，但回执在路上超时丢失！',
        detail: '业务库已将提案 p1 与 K1 回执同事务提交；网络抖动导致 HTTP 响应超时，调用方侧结果未知。',
        severity: 'warning',
        nodeStates: { 'tool-gateway': 'retrying', 'background-worker': 'buffering' },
        tags: ['DB 已落库 p1', '回执丢失超时'],
        payload: { operationId: 'K1', dbCommitted: true, clientObserved: 'ETIMEDOUT', proposalId: 'p1' },
        metricsDelta: { logicalWritesDelta: 1, cursorSeqDelta: 1 },
      },
      {
        id: 'tt-5',
        atMs: 1020,
        durationMs: 260,
        lane: 'foreground-loop',
        nodeId: 'foreground-loop',
        edgeId: 'fg-to-out',
        title: '前台安抚话术过渡：“系统响应稍慢，我正在核对回执”',
        detail: '前台感知后台进入 retrying 状态，给出自然过渡提示，避免长时间死寂或让用户误以为需要重说。',
        severity: 'info',
        nodeStates: { 'foreground-loop': 'active', 'output-stream': 'active', 'tool-gateway': 'retrying' },
        tags: ['平滑过渡', '不卡口播'],
        payload: { spoken: '业务系统回执稍慢，我按原单号核对一下。' },
      },
      {
        id: 'tt-6',
        atMs: 1120,
        durationMs: 300,
        lane: 'background-worker',
        nodeId: 'tool-gateway',
        edgeId: 'bg-to-tool',
        title: '严禁换键 K2！沿用原键 K1 + 原参数安全重放',
        detail: '后台拒绝重新生成新键，携带同一 operation_id=K1 发起幂等重放，触发服务端唯一约束查重。',
        severity: 'recovery',
        nodeStates: { 'background-worker': 'retrying', 'tool-gateway': 'retrying' },
        tags: ['同键重放 K1', '禁止换键'],
        payload: { operationId: 'K1', attempt: 2, newKeyForbidden: true },
        metricsDelta: { cursorSeqDelta: 1 },
      },
      {
        id: 'tt-7',
        atMs: 1420,
        durationMs: 220,
        lane: 'tool-gateway',
        nodeId: 'tool-gateway',
        edgeId: 'tool-to-out',
        title: '命中幂等记录！返回原提案 p1（写入=1，重复写入=0）',
        detail: '网关校验 K1 参数摘要一致，直接返回首次落库的提案 p1 回执，数据库记录数严格等于 1。',
        severity: 'success',
        nodeStates: {
          'foreground-loop': 'recovered',
          'background-worker': 'recovered',
          'tool-gateway': 'recovered',
          'output-stream': 'recovered',
        },
        tags: ['Write-Once 验证', '重复写入=0'],
        payload: { operationId: 'K1', proposalId: 'p1', idempotentReplay: true, totalWrites: 1, duplicateWrites: 0 },
        metricsDelta: { duplicateWritesDelta: 0, cursorSeqDelta: 1 },
      },
    ],
  },
  {
    id: 'screen-collector-dedup',
    title: '共享屏幕 L1/L2 去重漏斗',
    badge: '省 67% VLM',
    summary: '字幕抖动 → 三个红圈 → 翻页切表 B → 单数字 99.95%→99.96% → 滚动停稳切回 A，全景演示 L1 门控。',
    learningGoal: '复现文章中反直觉的两组样本：420 个像素点变化的红圈被 L1 拦截复用，而仅 6 个点变化的改数字却精准放行给 L2 VLM。',
    steps: [
      {
        id: 'sc-1',
        atMs: 0,
        durationMs: 220,
        lane: 'screen-collector',
        nodeId: 'screen-collector',
        edgeId: 'screen-to-bg',
        title: '帧 #1：总览页 A 稳定 500ms → 首次 L2 VLM 识图',
        detail: 'VisualObserverSession 仅订阅共享轨（跳过摄像头），计算 9×8 dHash 与 320×144 灰度图，未命中缓存，调用第 1 次 VLM 并缓存。',
        severity: 'info',
        nodeStates: { 'screen-collector': 'active', 'background-worker': 'active' },
        tags: ['页面 A', 'L2 VLM #1', '写入缓存'],
        payload: { frame: 1, page: 'overview-A', dHashDelta: 64, vlmCalled: true },
        metricsDelta: { vlmTriggeredDelta: 1, cursorSeqDelta: 1 },
      },
      {
        id: 'sc-2',
        atMs: 260,
        durationMs: 180,
        lane: 'screen-collector',
        nodeId: 'screen-collector',
        title: '帧 #2：底部实时字幕持续滚动抖动 → 裁掉底部 20% 拦截',
        detail: '字幕每说一句都在跳动；L1 预处理裁掉底部 20% 字幕区后，主内容 dHash=0、亮度差 < 3，直接拦截不调 VLM。',
        severity: 'success',
        nodeStates: { 'screen-collector': 'recovered', 'background-worker': 'idle' },
        tags: ['底部 20% 裁剪', 'L1 拦截'],
        payload: { frame: 2, reason: 'subtitle_crop_zero_diff', dHashDelta: 0, vlmCalled: false },
        metricsDelta: { vlmSavedDelta: 1 },
      },
      {
        id: 'sc-3',
        atMs: 500,
        durationMs: 220,
        lane: 'screen-collector',
        nodeId: 'screen-collector',
        title: '帧 #3：画三个红圈 + 移鼠标（420 变化点）→ 复用原页摘要！',
        detail: '与最初原页比对：420 个缩略图点变化但 dHash=0、Pearson=0.99475，且所有 8×8 网格均无双向擦写，L1 判定复用，省下 1 次 VLM。',
        severity: 'success',
        nodeStates: { 'screen-collector': 'recovered' },
        tags: ['420 点红圈', 'Pearson 0.99475', 'L1 拦截'],
        payload: { frame: 3, changedPixels: 420, dHashDelta: 0, pearson: 0.99475, vlmCalled: false },
        metricsDelta: { vlmSavedDelta: 1 },
      },
      {
        id: 'sc-4',
        atMs: 780,
        durationMs: 260,
        lane: 'screen-collector',
        nodeId: 'screen-collector',
        edgeId: 'screen-to-bg',
        title: '帧 #4：翻页切到接口耗时明细表 B → 触发第 2 次 L2 VLM',
        detail: 'dHash 距离跃升至 29 位且平均亮度差 > 12，稳定 500ms 后调用 L2 VLM 生成表格摘要，并记录独立可见区间 visible_from_ms=780。',
        severity: 'info',
        nodeStates: { 'screen-collector': 'active', 'background-worker': 'active' },
        tags: ['翻页 B', 'dHash=29', 'L2 VLM #2'],
        payload: { frame: 4, page: 'detail-B', dHashDelta: 29, visibleFromMs: 780, vlmCalled: true },
        metricsDelta: { vlmTriggeredDelta: 1, cursorSeqDelta: 1 },
      },
      {
        id: 'sc-5',
        atMs: 1100,
        durationMs: 280,
        lane: 'screen-collector',
        nodeId: 'screen-collector',
        edgeId: 'screen-to-bg',
        title: '帧 #5：单行 SLA 从 99.95% 改成 99.96%（仅 6 点变化）→ 精准穿透！',
        detail: '虽仅占全图 0.013% 且 dHash=0，但 8×8 局部块（含半格平移四次扫描）捕获 4 点集中双向变化，L1 精准放行触发第 3 次 L2 VLM！',
        severity: 'warning',
        nodeStates: { 'screen-collector': 'active', 'background-worker': 'active', 'output-stream': 'active' },
        tags: ['6 点改数字', '8×8 局部块命中', 'L2 VLM #3'],
        payload: { frame: 5, edit: '99.95% -> 99.96%', changedPixels: 6, localBlockHit: '4/7 pts', vlmCalled: true },
        metricsDelta: { vlmTriggeredDelta: 1, cursorSeqDelta: 1 },
      },
      {
        id: 'sc-6',
        atMs: 1440,
        durationMs: 220,
        lane: 'screen-collector',
        nodeId: 'screen-collector',
        edgeId: 'screen-to-bg',
        title: '帧 #6：持续滚动后切回原总览页 A → 命中 120 页指纹缓存',
        detail: '原始帧 Hash 直接命中缓存复用页 A 摘要（0 次 VLM），并新增独立第二段可见区间 [1440ms, ∞] 供后续按发言时间精准反查！',
        severity: 'success',
        nodeStates: {
          'screen-collector': 'recovered',
          'background-worker': 'recovered',
          'output-stream': 'idle',
        },
        tags: ['120页缓存命中', '两段独立可见区间', 'L1 拦截'],
        payload: { frame: 6, page: 'overview-A', cacheHit: true, timelineSegments: 3, vlmCalled: false },
        metricsDelta: { vlmSavedDelta: 1, cursorSeqDelta: 1 },
      },
    ],
  },
  {
    id: 'rtc-jitter-recovery',
    title: 'RTC 网络抖动与游标续传恢复',
    badge: '保序零丢数',
    summary: 'RTC 瞬断与帧积压风险 → 单槽最新帧 + epoch 递增防脏帧 → 重连后按服务端 cursor 补拉去重恢复。',
    learningGoal: '展示 Mina 如何靠单槽缓冲 + 版本号防止事件循环积压 10 帧，并用 arrival_seq 游标补齐漏收通知。',
    steps: [
      {
        id: 'rj-1',
        atMs: 0,
        durationMs: 240,
        lane: 'audio-vad',
        nodeId: 'audio-vad',
        edgeId: 'vad-to-bg',
        title: '正常接收会议音频与共享轨（epoch=1, seq #10）',
        detail: '音频稳定转写与共享画面持续写入公共时间线，后台游标稳定推进至 seq #10。',
        severity: 'info',
        nodeStates: { 'audio-vad': 'active', 'screen-collector': 'active', 'background-worker': 'active' },
        tags: ['epoch=1', 'seq #10'],
        payload: { epoch: 1, cursorSeq: 10, rtcRttMs: 34 },
        metricsDelta: { ttfaMs: 410, cursorSeqDelta: 10 },
      },
      {
        id: 'rj-2',
        atMs: 300,
        durationMs: 280,
        lane: 'screen-collector',
        nodeId: 'screen-collector',
        title: '故障：RTC 瞬断抖动！SDK 连续压入 10 帧回调',
        detail: '网络抖动叠加事件循环短暂繁忙；单槽最新帧容器覆盖中间 9 帧冗余旧图，内存恒定仅占 1 帧，杜绝 OOM 与陈旧帧延迟。',
        severity: 'warning',
        nodeStates: { 'audio-vad': 'buffering', 'screen-collector': 'buffering', 'background-worker': 'buffering' },
        tags: ['RTC 抖动', '单槽覆盖 9 帧'],
        payload: { droppedStaleFrames: 9, bufferedFrames: 1, rtcState: 'reconnecting' },
        metricsDelta: { vlmSavedDelta: 2 },
      },
      {
        id: 'rj-3',
        atMs: 600,
        durationMs: 200,
        lane: 'screen-collector',
        nodeId: 'screen-collector',
        title: '断流重连：版本号 epoch 升至 2，作废旧回调',
        detail: '加锁清空暂存槽位并将 epoch 递增至 2；滞后的旧线程回调检测到 epoch 不匹配直接返回，避免把旧轨帧错写进新会话。',
        severity: 'interrupt',
        nodeStates: { 'screen-collector': 'retrying', 'audio-vad': 'retrying' },
        tags: ['epoch=2', '拒绝脏回调'],
        payload: { epoch: 2, rejectedStaleCallbacks: 2 },
      },
      {
        id: 'rj-4',
        atMs: 840,
        durationMs: 300,
        lane: 'background-worker',
        nodeId: 'background-worker',
        edgeId: 'vad-to-bg',
        title: '重连成功：凭服务端 cursor=#10 补拉缺失区间 [#11..#14]',
        detail: '即使最后一条事件通知在抖动期丢失，后台仍凭持久化游标向服务端对账补拉 4 条记录，并按 event_id 幂等去重。',
        severity: 'recovery',
        nodeStates: { 'audio-vad': 'recovered', 'screen-collector': 'recovered', 'background-worker': 'active' },
        tags: ['cursor 补拉', 'event_id 去重'],
        payload: { fromSeq: 10, fetchedCount: 4, deduplicatedEvents: 1 },
        metricsDelta: { cursorSeqDelta: 4 },
      },
      {
        id: 'rj-5',
        atMs: 1180,
        durationMs: 220,
        lane: 'foreground-loop',
        nodeId: 'output-stream',
        edgeId: 'fg-to-out',
        title: '时间线完整对齐，前台与输出流恢复常态',
        detail: '总结与提案上下文无缝衔接，若存在无法恢复的采集静默窗口则在摘要中诚实注明缺口时间段。',
        severity: 'success',
        nodeStates: {
          'audio-vad': 'recovered',
          'screen-collector': 'recovered',
          'foreground-loop': 'recovered',
          'background-worker': 'recovered',
          'tool-gateway': 'idle',
          'output-stream': 'recovered',
        },
        tags: ['保序恢复', '零丢数'],
        payload: { cursorSeq: 14, gapsReported: 0, state: 'healthy' },
      },
    ],
  },
];

function createInitialNodeStates(): Record<LabNodeId, NodeRuntimeState> {
  return {
    'audio-vad': 'idle',
    'screen-collector': 'idle',
    'foreground-loop': 'idle',
    'background-worker': 'idle',
    'tool-gateway': 'idle',
    'output-stream': 'idle',
  };
}

export function getPresetById(presetId: SimPresetId): SimPresetSpec {
  return SIM_PRESETS.find((preset) => preset.id === presetId) ?? SIM_PRESETS[0]!;
}

export function createSimState(presetId: SimPresetId = 'normal-turn'): SimState {
  const preset = getPresetById(presetId);
  return {
    presetId: preset.id,
    steps: preset.steps.map((s) => ({ ...s })),
    stepIndex: 0,
    currentMs: 0,
    nodeStates: createInitialNodeStates(),
    activeEdgeIds: [],
    nodeLastPayload: {},
    faultCount: 0,
    completed: false,
    metrics: {
      ttfaMs: null,
      bargeInRecoveryMs: null,
      logicalWrites: 0,
      duplicateWrites: 0,
      vlmCallsTriggered: 0,
      vlmCallsSaved: 0,
      vlmDedupRatePct: null,
      estimatedSavedUsd: 0,
      eventsProcessed: 0,
      requestVersion: 1,
      cursorSeq: 0,
      activeOperationKey: null,
    },
  };
}

export function resetSim(presetId: SimPresetId): SimState {
  return createSimState(presetId);
}

export function stepSim(state: SimState): SimState {
  const step = state.steps[state.stepIndex];
  if (!step) {
    return { ...state, completed: true };
  }
  const nextNodeStates: Record<LabNodeId, NodeRuntimeState> = {
    ...state.nodeStates,
    ...step.nodeStates,
  };

  const nextPayloads = { ...state.nodeLastPayload };
  if (step.payload) {
    nextPayloads[step.nodeId] = step.payload;
  }

  const d = step.metricsDelta ?? {};
  const vlmCallsTriggered = state.metrics.vlmCallsTriggered + (d.vlmTriggeredDelta ?? 0);
  const vlmCallsSaved = state.metrics.vlmCallsSaved + (d.vlmSavedDelta ?? 0);
  const totalVisualChecks = vlmCallsTriggered + vlmCallsSaved;
  const vlmDedupRatePct =
    totalVisualChecks > 0 ? Number(((vlmCallsSaved / totalVisualChecks) * 100).toFixed(1)) : null;

  const opKey =
    typeof step.payload?.operationId === 'string'
      ? step.payload.operationId
      : state.metrics.activeOperationKey;

  const nextStepIndex = state.stepIndex + 1;
  const nextMs = Math.max(state.currentMs, step.atMs + step.durationMs);

  return {
    ...state,
    stepIndex: nextStepIndex,
    currentMs: nextMs,
    nodeStates: nextNodeStates,
    activeEdgeIds: step.edgeId ? [step.edgeId] : [],
    nodeLastPayload: nextPayloads,
    completed: nextStepIndex >= state.steps.length,
    metrics: {
      ttfaMs: d.ttfaMs !== undefined ? d.ttfaMs : state.metrics.ttfaMs,
      bargeInRecoveryMs:
        d.bargeInRecoveryMs !== undefined ? d.bargeInRecoveryMs : state.metrics.bargeInRecoveryMs,
      logicalWrites: state.metrics.logicalWrites + (d.logicalWritesDelta ?? 0),
      duplicateWrites: state.metrics.duplicateWrites + (d.duplicateWritesDelta ?? 0),
      vlmCallsTriggered,
      vlmCallsSaved,
      vlmDedupRatePct,
      estimatedSavedUsd: Number((vlmCallsSaved * ESTIMATED_VLM_CALL_USD).toFixed(4)),
      eventsProcessed: state.metrics.eventsProcessed + 1,
      requestVersion: d.requestVersionSet ?? state.metrics.requestVersion,
      cursorSeq: state.metrics.cursorSeq + (d.cursorSeqDelta ?? 0),
      activeOperationKey: opKey,
    },
  };
}

function buildInjectedSteps(state: SimState, faultId: FaultInjectionId): SimEventStep[] {
  const seqNum = state.faultCount + 1;
  const baseMs = state.currentMs + 60;
  const nextVersion = state.metrics.requestVersion + 1;
  const opKey = state.metrics.activeOperationKey ?? `K-INJ-${seqNum}`;

  if (faultId === 'barge-in') {
    return [
      {
        id: `inj-barge-${seqNum}-1`,
        atMs: baseMs,
        durationMs: 42,
        lane: 'audio-vad',
        nodeId: 'audio-vad',
        edgeId: 'vad-to-fg',
        title: `[实时注入] 抢话打断！42ms 内清队列并截断旧播报`,
        detail: `手动注入参会人插话，音频直连信号中断当前输出流，旧任务播报标记 superseded，要求版本升至 v${nextVersion}。`,
        severity: 'interrupt',
        nodeStates: { 'audio-vad': 'interrupted', 'foreground-loop': 'interrupted', 'output-stream': 'interrupted' },
        tags: ['手动注入', 'Barge-in 42ms', `req v${nextVersion}`],
        payload: { injected: true, stopLatencyMs: 42, requestVersion: nextVersion },
        metricsDelta: { bargeInRecoveryMs: 42, requestVersionSet: nextVersion, cursorSeqDelta: 1 },
        injectedFault: faultId,
      },
      {
        id: `inj-barge-${seqNum}-2`,
        atMs: baseMs + 60,
        durationMs: 180,
        lane: 'foreground-loop',
        nodeId: 'output-stream',
        edgeId: 'fg-to-out',
        title: `[恢复] 保留已播截断上下文，平滑接续 v${nextVersion} 新意图`,
        detail: `前台完成新意图受理并向后台派发修订，业务库已有提交不受停播影响。`,
        severity: 'recovery',
        nodeStates: { 'audio-vad': 'idle', 'foreground-loop': 'recovered', 'output-stream': 'recovered' },
        tags: ['接续恢复', `req v${nextVersion}`],
        payload: { recovered: true, requestVersion: nextVersion },
        injectedFault: faultId,
      },
    ];
  }

  if (faultId === 'tool-timeout') {
    return [
      {
        id: `inj-timeout-${seqNum}-1`,
        atMs: baseMs,
        durationMs: 240,
        lane: 'tool-gateway',
        nodeId: 'tool-gateway',
        edgeId: 'bg-to-tool',
        title: `[实时注入] 工具回执超时！保持原键 ${opKey} 禁止换键`,
        detail: `模拟写入超时回执丢失；前台不阻塞继续对话，后台锁定原操作键 ${opKey} 发起幂等重放。`,
        severity: 'warning',
        nodeStates: { 'background-worker': 'retrying', 'tool-gateway': 'retrying', 'foreground-loop': 'active' },
        tags: ['手动注入', `op=${opKey}`, '同键重试'],
        payload: { injected: true, operationId: opKey, retryMode: 'same-key-replay' },
        metricsDelta: { cursorSeqDelta: 1 },
        injectedFault: faultId,
      },
      {
        id: `inj-timeout-${seqNum}-2`,
        atMs: baseMs + 260,
        durationMs: 160,
        lane: 'tool-gateway',
        nodeId: 'tool-gateway',
        edgeId: 'tool-to-out',
        title: `[幂等闭环] ${opKey} 命中唯一约束回执，重复写入严格 = 0`,
        detail: `服务端识别同一操作键并直接返回原提案回执，写入幂等不变量保持成立。`,
        severity: 'success',
        nodeStates: { 'background-worker': 'recovered', 'tool-gateway': 'recovered', 'output-stream': 'recovered' },
        tags: ['Write-Once', '重复写入=0'],
        payload: { operationId: opKey, duplicateWrites: 0, idempotentHit: true },
        metricsDelta: { duplicateWritesDelta: 0, cursorSeqDelta: 1 },
        injectedFault: faultId,
      },
    ];
  }

  if (faultId === 'screen-number-edit') {
    return [
      {
        id: `inj-num-${seqNum}-1`,
        atMs: baseMs,
        durationMs: 200,
        lane: 'screen-collector',
        nodeId: 'screen-collector',
        edgeId: 'screen-to-bg',
        title: `[实时注入] 表格单元格改数字（仅 6 点变化）→ 8×8 局部块穿透 L1`,
        detail: `模拟报表局部微改单个数字，8×8 网格检测到 4 个集中双向亮度变化点，精准放行至 L2 VLM 重新识别并刷新时间线。`,
        severity: 'warning',
        nodeStates: { 'screen-collector': 'active', 'background-worker': 'active' },
        tags: ['手动注入', '8×8 局部块', 'L2 VLM +1'],
        payload: { injected: true, changedPixels: 6, dHashDelta: 0, vlmCalled: true },
        metricsDelta: { vlmTriggeredDelta: 1, cursorSeqDelta: 1 },
        injectedFault: faultId,
      },
    ];
  }

  if (faultId === 'subtitle-noise') {
    return [
      {
        id: `inj-noise-${seqNum}-1`,
        atMs: baseMs,
        durationMs: 140,
        lane: 'screen-collector',
        nodeId: 'screen-collector',
        title: `[实时注入] 字幕滚动 + 红圈批注噪音 → L1 门控拦截复用`,
        detail: `裁掉底部 20% 字幕区并与原页比对（Pearson=0.995、无局部改字），成功省下 1 次视觉模型调用。`,
        severity: 'success',
        nodeStates: { 'screen-collector': 'recovered' },
        tags: ['手动注入', 'L1 拦截', '省 VLM +1'],
        payload: { injected: true, reason: 'l1_dedup_blocked', vlmCalled: false },
        metricsDelta: { vlmSavedDelta: 1 },
        injectedFault: faultId,
      },
    ];
  }

  // rtc-jitter
  return [
    {
      id: `inj-jitter-${seqNum}-1`,
      atMs: baseMs,
      durationMs: 220,
      lane: 'background-worker',
      nodeId: 'background-worker',
      edgeId: 'vad-to-bg',
      title: `[实时注入] RTC 网络抖动！单槽保序 + cursor 补拉恢复`,
      detail: `媒体轨瞬断重连后 epoch 递增作废脏帧，后台沿游标 seq #${state.metrics.cursorSeq} 补齐漏收事件并去重恢复。`,
      severity: 'recovery',
      nodeStates: { 'audio-vad': 'recovered', 'screen-collector': 'recovered', 'background-worker': 'recovered' },
      tags: ['手动注入', 'epoch 递增', '游标续传'],
      payload: { injected: true, cursorFrom: state.metrics.cursorSeq, recoveredEvents: 2 },
      metricsDelta: { cursorSeqDelta: 2, vlmSavedDelta: 1 },
      injectedFault: faultId,
    },
  ];
}

export function injectFault(state: SimState, faultId: FaultInjectionId): SimState {
  const injected = buildInjectedSteps(state, faultId);
  const executedSteps = state.steps.slice(0, state.stepIndex);
  const remainingSteps = state.steps.slice(state.stepIndex);
  const injectedDuration = injected.reduce((acc, s) => Math.max(acc, s.atMs + s.durationMs), state.currentMs) - state.currentMs;

  const shiftedRemaining = remainingSteps.map((step) => ({
    ...step,
    atMs: Math.max(step.atMs + injectedDuration, state.currentMs + injectedDuration + 40),
  }));

  return {
    ...state,
    steps: [...executedSteps, ...injected, ...shiftedRemaining],
    faultCount: state.faultCount + 1,
    completed: false,
  };
}

export function runPresetToCompletion(presetId: SimPresetId): SimState {
  let state = createSimState(presetId);
  while (!state.completed) {
    state = stepSim(state);
  }
  return state;
}

export function getExecutedSteps(state: SimState): SimEventStep[] {
  return state.steps.slice(0, state.stepIndex);
}
