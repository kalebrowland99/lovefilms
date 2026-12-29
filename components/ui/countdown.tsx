'use client';

import { useEffect, useState } from 'react';

interface BonusCountdownProps {
  deadlineISO: string;
  hostFirstName: string;
}

export function BonusCountdown({ deadlineISO }: BonusCountdownProps) {
  const [total, setTotal] = useState<number | null>(null);

  useEffect(() => {
    const end = Date.parse(deadlineISO);
    let timer: ReturnType<typeof setTimeout>;
    function tick() {
      const ms = Number.isFinite(end) ? Math.max(0, end - Date.now()) : 0;
      setTotal(Math.ceil(ms / 1000));
      if (ms > 0) timer = setTimeout(tick, ms % 1000 || 1000);
    }
    tick();
    return () => clearTimeout(timer);
  }, [deadlineISO]);

  const t = total ?? 0;
  const digits = [Math.floor(t / 3600), Math.floor(t / 60) % 60, t % 60];
  return (
    <div role="timer" style={{ fontFamily: 'Roboto, system-ui, Arial, sans-serif' }}
      className="mx-auto mt-6 grid max-w-sm grid-cols-3 text-center">
      {['Hours', 'Minutes', 'Seconds'].map((label, i) => (
        <div key={label} className="relative">
          <span className="block text-4xl md:text-6xl font-normal tabular-nums leading-none">
            {total === null ? '––' : String(digits[i]).padStart(2, '0')}
          </span>
          {i < 2 && <span aria-hidden="true" className="absolute top-0 right-0 translate-x-1/2 text-4xl md:text-6xl leading-none">:</span>}
          <span className="mt-2 block text-xs md:text-sm tracking-wide">{label}</span>
        </div>
      ))}
    </div>
  );
}
