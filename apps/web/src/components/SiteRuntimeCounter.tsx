'use client';

import { useEffect, useState } from 'react';

const SITE_LAUNCH_MS = Date.UTC(2026, 3, 1); // 2026-04-01

function computeRunningDays(nowMs: number): number {
  return Math.max(1, Math.floor((nowMs - SITE_LAUNCH_MS) / 86_400_000));
}

export function SiteRuntimeCounter() {
  const [days, setDays] = useState(() => computeRunningDays(Date.UTC(2026, 11, 28)));

  useEffect(() => {
    setDays(computeRunningDays(Date.now()));
  }, []);

  return (
    <span className="journal-footer__runtime" suppressHydrationWarning>
      小站已运行 {days} 天
    </span>
  );
}
