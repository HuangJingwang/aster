import { Archive, Bookmark, BookOpen, Code2, Layers, type LucideIcon } from 'lucide-react';
import type { HomeShowcaseWork } from '@/components/HomeShowcaseStage';

export interface HomeBenchmarkSummary {
  editionCount: number;
  spanLabel: string;
}

export interface HomeEntryItem {
  href: string;
  label: string;
  description: string;
  icon: LucideIcon;
}

export function buildHomeEntries(hasNotes: boolean): HomeEntryItem[] {
  return [
    { href: '/moments', label: '推荐分享', description: '常用工具、开源仓库和循环的歌', icon: Bookmark },
    hasNotes
      ? { href: '/notes', label: '笔记', description: '零碎想法和随手记的片段', icon: Layers }
      : { href: '/series', label: '专题', description: '同一个坑连续写下来的系列', icon: Layers },
    { href: '/wiki', label: '个人知识库', description: '离线整理的双向技术卡片', icon: BookOpen },
    { href: '/leetcode', label: '刷题日记', description: '偶尔练手保持手感的解题记录', icon: Code2 },
    { href: '/archives', label: '全部归档', description: '按时间倒着翻站里的全部内容', icon: Archive },
  ];
}

export function buildShowcaseWorks(
  benchmarkSummary: HomeBenchmarkSummary,
  wikiCardCount: number,
): HomeShowcaseWork[] {
  return [
    {
      id: 'voice-benchmark',
      index: '01',
      href: '/voice-benchmark',
      displayUrl: 'asterh.me/voice-benchmark',
      tabLabel: 'Voice AI 评测站',
      title: '中文 Voice AI 评测基准站',
      note: `${benchmarkSummary.editionCount} 期快照 · 速度 × 成本`,
      summary: '每隔两周测一次市面上的语音模型，把 67 款模型的延迟和价格做成能筛选、能算账的活表，选型前直接对照着看。',
      highlights: [
        '收录 67 款实时语音与多模态模型，能按期对比变化',
        '支持对数/线性散点图切换、折中边界连线与多模型并排',
        '内置月度通话分钟成本估算，也能直接导出 CSV',
      ],
      ctaLabel: '进入评测站',
      emblemSrc: '/images/projects/voice-benchmark-cover.jpg',
      emblemAlt: '中文 Voice AI 评测基准站作品封面缩略图',
      previewSrc: '/images/projects/voice-benchmark-cover.jpg',
      previewAlt: '中文 Voice AI 评测基准站夜空声波星轨插画封面',
    },
    {
      id: 'voice-lab',
      index: '02',
      href: '/voice-lab',
      displayUrl: 'asterh.me/voice-lab',
      tabLabel: 'Mina 推演沙箱',
      title: 'Mina / Voice Agent 推演沙箱',
      note: '6 节点交互手记',
      summary: '做实时语音会议助手时踩过不少并发坑，干脆把前后台解耦、抢话停播和超时重试做成能一步步点着看的沙箱。',
      highlights: [
        '6 模块拓扑实时联动，直观看到前后台解耦和共享屏幕采集',
        '支持手动注入抢话打断、工具超时、屏幕改数字等 6 类故障',
        '键盘就能单步推进或回退，看清 Write-Once 幂等怎么兜底',
      ],
      ctaLabel: '打开推演沙箱',
      emblemSrc: '/images/projects/voice-lab-cover.jpg',
      emblemAlt: 'Mina Voice Agent 推演沙箱作品封面缩略图',
      previewSrc: '/images/projects/voice-lab-cover.jpg',
      previewAlt: 'Mina Voice Agent 推演沙箱双轨麦克风与后台卡片插画封面',
    },
    {
      id: 'personal-wiki',
      index: '03',
      href: '/wiki',
      displayUrl: 'asterh.me/wiki',
      tabLabel: '个人知识库',
      title: '编译型个人知识库',
      note: wikiCardCount > 0 ? `已沉淀 ${wikiCardCount} 张卡片` : '思源风三栏工作台',
      summary: '平时踩过的坑、读过的文章太散，按 OKF 0.2 整理成双向链接卡片，本机脱敏后同步到站里，方便自己随时翻。',
      highlights: [
        `已有 ${wikiCardCount > 0 ? wikiCardCount : 35} 张卡片，分概念、工程模式和架构决策`,
        '思源笔记风三栏布局，支持图谱漫游、反链跳转和搜索过滤',
        '人机分区维护：机器负责整理索引，人工备注只留自己的判断',
      ],
      ctaLabel: '逛逛知识库',
      emblemSrc: '/images/projects/personal-llm-wiki-cover.jpg',
      emblemAlt: '个人知识库作品封面缩略图',
      previewSrc: '/images/projects/personal-llm-wiki-cover.jpg',
      previewAlt: '编译型个人知识库深夜书房暖灯与星图卡片水彩插画封面',
    },
    {
      id: 'self-heal-harness',
      index: '04',
      href: '/projects/agentic-self-heal-harness',
      displayUrl: 'asterh.me/projects/agentic-self-heal-harness',
      tabLabel: 'Agent 自愈护栏',
      title: 'Agentic Self-Heal Harness',
      note: '隔离分支 · 四层熔断',
      summary: '让 Coding Agent 自己修 Bug 最怕死循环或乱删测试，给它套了层本地护栏：隔离分支跑、超限就熔断、修完人审批。',
      highlights: [
        '每次修复都在独立 Git Worktree 里跑，不碰主工作区',
        '4 层熔断账本 + 脱敏证据留存，连败自动停手交给人看',
        '防作弊守卫专门盯着 Agent，防止它删断言凑绿灯',
      ],
      ctaLabel: '查看架构详情',
      emblemSrc: '/images/projects/agentic-self-heal-harness-cover.jpg',
      emblemAlt: 'Agentic Self-Heal Harness 作品封面缩略图',
      previewSrc: '/images/projects/agentic-self-heal-harness-cover.jpg',
      previewAlt: 'Agentic Self-Heal Harness 玻璃隔离舱机械臂与四层断路闸门插画封面',
    },
  ];
}
