'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Heart } from 'lucide-react';

import {
  buildPublicLikeGetRequest,
  buildPublicLikePostRequest,
  parseLikeResponseText,
} from '@/lib/interaction-client';

const BURST_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315] as const;

export function SiteLikePill({
  targetType,
  targetId,
  label = '喜欢',
  initialCount = 0,
  className = '',
}: {
  targetType: string;
  targetId: string;
  label?: string;
  initialCount?: number;
  className?: string;
}) {
  const reduced = useReducedMotion();
  const [count, setCount] = useState<number | null>(initialCount > 0 ? initialCount : null);
  const [liked, setLiked] = useState(false);
  const [pending, setPending] = useState(false);
  const [burstKey, setBurstKey] = useState(0);
  const [notice, setNotice] = useState('');
  const noticeTimerRef = useRef<number | null>(null);

  const showNotice = useCallback((text: string) => {
    setNotice(text);
    if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => setNotice(''), 2400);
  }, []);

  useEffect(() => {
    let active = true;
    const req = buildPublicLikeGetRequest(targetType, targetId);
    if (!req) return undefined;

    fetch(req.url, { ...req.init, cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok) return;
        const parsed = parseLikeResponseText(await res.text());
        if (!active || !parsed) return;
        setCount(parsed.count);
        if (parsed.clicksToday > 0) setLiked(true);
      })
      .catch(() => {
        // Silent network fallback
      });

    return () => {
      active = false;
      if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    };
  }, [targetType, targetId]);

  const handleLike = useCallback(async () => {
    if (pending) return;

    const req = buildPublicLikePostRequest(targetType, targetId);
    if (!req) {
      showNotice('云端点赞服务尚未绑定，部署 Cloudflare Worker 后立即生效');
      return;
    }

    setPending(true);
    setBurstKey((prev) => prev + 1);

    try {
      const res = await fetch(req.url, req.init);
      const parsed = parseLikeResponseText(await res.text());
      if (res.ok && parsed) {
        setCount(parsed.count);
        setLiked(true);
        if (parsed.rateLimited) {
          showNotice('今天已经点满赞啦，谢谢喜欢');
        } else {
          showNotice('收到你的喜欢');
        }
      } else {
        showNotice('点赞请求失败，稍后再试');
      }
    } catch {
      showNotice('网络开小差了，稍后再试');
    } finally {
      setPending(false);
    }
  }, [pending, showNotice, targetId, targetType]);

  return (
    <span className={`site-like-wrap${className ? ` ${className}` : ''}`}>
      <motion.button
        type="button"
        className={`site-like-pill${liked ? ' is-liked' : ''}`}
        onClick={handleLike}
        disabled={pending}
        aria-pressed={liked}
        aria-label={`${label}${count !== null ? `，当前 ${count} 次喜欢` : ''}`}
        whileTap={reduced ? undefined : { scale: 0.94 }}
      >
        <span className="site-like-pill__icon-wrap" aria-hidden="true">
          <Heart
            size={15}
            className="site-like-pill__heart"
            fill={liked ? 'currentColor' : 'none'}
            strokeWidth={liked ? 1.8 : 2}
          />
          {!reduced && burstKey > 0 ? (
            <span key={burstKey} className="site-like-burst">
              {BURST_ANGLES.map((angle, index) => (
                <motion.span
                  key={angle}
                  className="site-like-burst__dot"
                  style={{ rotate: `${angle}deg` }}
                  initial={{ opacity: 0.95, y: 0, scale: 0.7 }}
                  animate={{ opacity: 0, y: index % 2 === 0 ? -18 : -13, scale: 0 }}
                  transition={{ duration: 0.45, ease: 'easeOut' }}
                />
              ))}
            </span>
          ) : null}
        </span>
        <span className="site-like-pill__label">{label}</span>
        {count !== null ? <span className="site-like-pill__count">{count}</span> : null}
      </motion.button>
      {notice ? (
        <span className="site-like-notice" role="status" aria-live="polite">
          {notice}
        </span>
      ) : null}
    </span>
  );
}
