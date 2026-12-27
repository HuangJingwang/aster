import type { ContentAuthorship, ContentSourceType } from '@starry-summer/shared';

export type ContentAuthorshipFilter = 'all' | 'human' | 'ai';

export interface AuthorshipDisplay {
  tone: 'assisted' | 'generated';
  label: string;
  title: string;
  detailNote: string;
}

export function normalizeContentAuthorship(value: unknown): ContentAuthorship | undefined {
  return value === 'human' || value === 'ai-assisted' || value === 'ai-generated' ? value : undefined;
}

export function normalizeAuthorshipFilter(value: unknown): ContentAuthorshipFilter {
  if (value === 'human' || value === 'ai') {
    return value;
  }

  return 'all';
}

export function isAiAuthorship(authorship?: ContentAuthorship): boolean {
  return authorship === 'ai-assisted' || authorship === 'ai-generated';
}

export function getAuthorshipDisplay(
  authorship?: ContentAuthorship,
  sourceType?: ContentSourceType,
): AuthorshipDisplay | null {
  if (authorship === 'ai-generated') {
    return {
      tone: 'generated',
      label: 'AI 撰写',
      title: '本文由 AI 基于作者的实践、代码与思路执笔整理',
      detailNote: '本文由 AI 基于作者的实践、代码与思路执笔整理；站内未标注的文章均为作者亲手所写。',
    };
  }

  if (authorship === 'ai-assisted') {
    if (sourceType === 'repost') {
      return {
        tone: 'assisted',
        label: 'AI 译制',
        title: '本文基于公开原文由 AI 辅助翻译与校对整理',
        detailNote: '本文基于公开原文由 AI 辅助翻译与校对整理；站内未标注的文章均为作者亲手所写。',
      };
    }

    return {
      tone: 'assisted',
      label: 'AI 润色',
      title: '本文核心调研、经历与观点由作者完成，AI 参与了结构与文字润色',
      detailNote: '本文核心调研、经历与观点由作者完成，AI 参与了结构整理与文字润色；站内未标注的文章均为作者亲手所写。',
    };
  }

  return null;
}
