'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, MessageSquare } from 'lucide-react';

import { GISCUS_CONFIG, isGiscusSetupError, resolveGiscusTheme } from '@/lib/giscus';

export function GiscusDiscussion({
  mapping,
  term,
  label = 'GitHub Discussions 评论区',
}: {
  mapping: 'pathname' | 'specific';
  term?: string;
  label?: string;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    setErrorText(null);
    container.innerHTML = '';

    const syncTheme = () => {
      const nextTheme = resolveGiscusTheme(document.documentElement.dataset.theme);
      const iframe = container.querySelector<HTMLIFrameElement>('iframe.giscus-frame');
      iframe?.contentWindow?.postMessage(
        { giscus: { setConfig: { theme: nextTheme } } },
        'https://giscus.app',
      );
    };

    const initialTheme = resolveGiscusTheme(document.documentElement.dataset.theme);
    const script = document.createElement('script');
    script.src = 'https://giscus.app/client.js';
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.setAttribute('data-repo', GISCUS_CONFIG.repo);
    script.setAttribute('data-repo-id', GISCUS_CONFIG.repoId);
    script.setAttribute('data-category', GISCUS_CONFIG.category);
    script.setAttribute('data-category-id', GISCUS_CONFIG.categoryId);
    script.setAttribute('data-mapping', mapping);
    if (mapping === 'specific' && term) {
      script.setAttribute('data-term', term);
    }
    script.setAttribute('data-strict', '0');
    script.setAttribute('data-reactions-enabled', '1');
    script.setAttribute('data-emit-metadata', '0');
    script.setAttribute('data-input-position', 'top');
    script.setAttribute('data-theme', initialTheme);
    script.setAttribute('data-lang', 'zh-CN');
    script.setAttribute('data-loading', 'lazy');

    container.appendChild(script);

    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });

    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== 'https://giscus.app' || typeof event.data !== 'object' || !event.data) {
        return;
      }
      const payload = (event.data as { giscus?: { error?: string; resizeHeight?: number } }).giscus;
      if (!payload) return;
      if (typeof payload.error === 'string' && payload.error.trim()) {
        if (isGiscusSetupError(payload.error)) {
          setErrorText(payload.error.trim());
          return;
        }
      }
      syncTheme();
    };

    window.addEventListener('message', handleMessage);

    return () => {
      observer.disconnect();
      window.removeEventListener('message', handleMessage);
      container.innerHTML = '';
    };
  }, [mapping, term]);

  return (
    <div className="giscus-shell" aria-label={label}>
      {errorText ? (
        <div className="giscus-fallback" role="status">
          <MessageSquare size={18} aria-hidden="true" />
          <div>
            <strong>评论组件等待授权生效</strong>
            <p>
              请先为仓库 <code>{GISCUS_CONFIG.repo}</code> 安装免费的 Giscus App，授权后刷新页面即可直接留言。
            </p>
            <div className="giscus-fallback__links">
              <a href={GISCUS_CONFIG.appInstallUrl} target="_blank" rel="noopener noreferrer">
                去安装 Giscus App <ArrowUpRight size={13} aria-hidden="true" />
              </a>
              <a href={GISCUS_CONFIG.discussionsUrl} target="_blank" rel="noopener noreferrer">
                直接去 GitHub 讨论区留言 <ArrowUpRight size={13} aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      ) : null}
      <div ref={containerRef} className={errorText ? 'giscus-mount is-hidden' : 'giscus-mount'} />
      <p className="giscus-footnote">
        基于 GitHub Discussions，支持 Markdown 与表情互动 ·{' '}
        <a href={GISCUS_CONFIG.discussionsUrl} target="_blank" rel="noopener noreferrer">
          前往 GitHub 讨论区 <ArrowUpRight size={12} aria-hidden="true" />
        </a>
      </p>
    </div>
  );
}
