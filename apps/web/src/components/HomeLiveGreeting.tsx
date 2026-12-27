'use client';

import { useEffect, useState } from 'react';
import { getBeijingHour } from '@/lib/beijing-time';

function getWarmChineseGreeting(hour: number): string {
  if (hour >= 5 && hour < 11) return '早安';
  if (hour >= 11 && hour < 14) return '中午好';
  if (hour >= 14 && hour < 18) return '午后好';
  if (hour >= 18 && hour < 23) return '晚上好';
  return '夜深了';
}

export function HomeLiveGreeting() {
  const [greeting, setGreeting] = useState('你好');

  useEffect(() => {
    setGreeting(getWarmChineseGreeting(getBeijingHour(new Date())));
  }, []);

  return <span className="home-greeting-word" suppressHydrationWarning>{greeting}</span>;
}
