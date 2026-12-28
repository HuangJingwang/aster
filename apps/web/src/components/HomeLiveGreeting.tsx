'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Coffee, MoonStar, RefreshCw, Sun, SunMedium, Sunset } from 'lucide-react';
import { getBeijingHour } from '@/lib/beijing-time';

interface TimeSlot {
  id: 'morning' | 'noon' | 'afternoon' | 'evening' | 'night';
  label: string;
  whisper: string;
  icon: typeof Sun;
}

const TIME_SLOTS: TimeSlot[] = [
  { id: 'morning', label: '早安', whisper: '新的一天，先泡杯咖啡再看代码', icon: Sun },
  { id: 'noon', label: '中午好', whisper: '先去吃顿好的，需求下午再聊', icon: SunMedium },
  { id: 'afternoon', label: '午后好', whisper: '喝口冰美式，继续折腾手头的小东西', icon: Coffee },
  { id: 'evening', label: '晚上好', whisper: '下班了，今晚和朋友打两把游戏', icon: Sunset },
  { id: 'night', label: '夜深了', whisper: '凌晨还在逛网页？早点睡', icon: MoonStar },
];

function getSlotIndexForHour(hour: number): number {
  if (hour >= 5 && hour < 11) return 0;
  if (hour >= 11 && hour < 14) return 1;
  if (hour >= 14 && hour < 18) return 2;
  if (hour >= 18 && hour < 23) return 3;
  return 4;
}

function formatBeijingClock(date: Date): string {
  try {
    return new Intl.DateTimeFormat('zh-CN', {
      timeZone: 'Asia/Shanghai',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(date);
  } catch {
    return '';
  }
}

export function HomeLiveGreeting() {
  const reduced = useReducedMotion();
  const [slotIndex, setSlotIndex] = useState(4);
  const [manualOffset, setManualOffset] = useState(0);
  const [clockText, setClockText] = useState('');

  useEffect(() => {
    const sync = () => {
      const now = new Date();
      setSlotIndex(getSlotIndexForHour(getBeijingHour(now)));
      setClockText(formatBeijingClock(now));
    };
    sync();
    const timer = window.setInterval(sync, 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const currentIndex = (slotIndex + manualOffset) % TIME_SLOTS.length;
  const activeSlot = TIME_SLOTS[currentIndex] ?? TIME_SLOTS[4]!;
  const Icon = activeSlot.icon;
  const isPreviewingOtherTime = manualOffset !== 0;

  return (
    <button
      type="button"
      className={`home-greeting-pill home-greeting-pill--${activeSlot.id}`}
      onClick={() => setManualOffset((prev) => (prev + 1) % TIME_SLOTS.length)}
      title="按北京时间自动更新，点一下可切换其他时段"
      aria-label={`当前问候：${activeSlot.label}，${activeSlot.whisper}。点击切换其他时段问候`}
    >
      <span className="home-greeting-pill__lead">
        <Icon size={14} className="home-greeting-pill__icon" aria-hidden="true" />
        <span className="home-greeting-pill__slot" suppressHydrationWarning>
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={activeSlot.id}
              initial={reduced ? false : { y: 10, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={reduced ? undefined : { y: -10, opacity: 0 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
            >
              {activeSlot.label}
            </motion.span>
          </AnimatePresence>
        </span>
      </span>

      <span className="home-greeting-pill__divider" aria-hidden="true" />

      <span className="home-greeting-pill__detail" suppressHydrationWarning>
        {clockText ? (
          <span className="home-greeting-clock">
            {isPreviewingOtherTime ? '预览' : clockText}
          </span>
        ) : null}
        <span className="home-greeting-whisper">{activeSlot.whisper}</span>
      </span>

      <RefreshCw size={11} className="home-greeting-pill__cue" aria-hidden="true" />
    </button>
  );
}
