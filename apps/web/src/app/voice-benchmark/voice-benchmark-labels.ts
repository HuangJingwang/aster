import type { ComparableMetricKey, VoiceBenchmarkEntry, VoiceModelTrack } from '@/lib/voice-benchmark';

export const TRACK_LABELS: Record<'all' | VoiceModelTrack, string> = {
  all: '全部赛道',
  realtime: 'Realtime 端到端',
  asr: 'ASR 语音识别',
  tts: 'TTS 与语音表达',
};

export const DEPLOYMENT_LABELS: Record<VoiceBenchmarkEntry['deployment'], string> = {
  'closed-api': '商业 API',
  'managed-agent': '级联/托管 Agent',
  'open-weights': '开源/开放权重',
};

export const EVIDENCE_LABELS: Record<VoiceBenchmarkEntry['evidenceTier'], string> = {
  'third-party-aa': 'AA 第三方主榜',
  'arena-human': 'Arena 真人盲测',
  'vendor-self-test': '厂商自测 / 公告',
  'academic-bench': '学术研究基准',
};

export const COMPARABLE_METRIC_LABELS: Record<ComparableMetricKey, string> = {
  compositeIndex: 'AA 综合指数',
  reasoningBba: 'BBA 语音推理',
  agenticTask: 'τ-Voice 任务完成',
  arenaElo: 'Arena 偏好 Elo',
  ttfaSec: '首音 TTFA',
  costUsdPerHour: '测试成本',
};
