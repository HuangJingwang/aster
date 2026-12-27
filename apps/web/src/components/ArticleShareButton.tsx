'use client';

import { useState } from 'react';
import { Check, Link2 } from 'lucide-react';

export function ArticleShareButton() {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard?.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      className={`reader-share-btn${copied ? ' is-copied' : ''}`}
      onClick={handleCopy}
      aria-label={copied ? '已复制当前文章链接' : '复制当前文章链接'}
    >
      {copied ? <Check size={14} aria-hidden="true" /> : <Link2 size={14} aria-hidden="true" />}
      <span>{copied ? '已复制链接' : '复制文章链接'}</span>
    </button>
  );
}
