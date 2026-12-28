'use client';

import { useEffect, useState } from 'react';

interface BonusCountdownProps {
  deadlineISO: string;
  hostFirstName: string;
}

export function BonusCountdown({ deadlineISO, hostFirstName }: BonusCountdownProps) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const deadline = new Date(deadlineISO).getTime();
  const remaining = now === null ? null : Math.max(0, deadline - now);

  if (remaining !== null && remaining <= 0) {
    return (
      <div className="mt-10">
        <p className="font-serif text-3xl md:text-4xl leading-tight">
          Your 48-hour window has ended
        </p>
        <p className="mt-3 text-base md:text-lg text-[#070707]/70">
          Text {hostFirstName} and we will take care of you.
        </p>
      </div>
    );
  }

  const totalSeconds = remaining === null ? null : Math.floor(remaining / 1000);
  const hours = totalSeconds === null ? 48 : Math.floor(totalSeconds / 3600);
  const minutes = totalSeconds === null ? 0 : Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds === null ? 0 : totalSeconds % 60;

  return (
    <div className="mt-6">
      <p style={{ fontFamily: 'Roboto, system-ui, Arial, sans-serif' }} className="text-4xl md:text-6xl font-normal tabular-nums leading-tight">
        <span aria-label={`${hours} hours ${minutes} minutes ${seconds} seconds left`}>
          {[hours, minutes, seconds].map(value => String(value).padStart(2, '0')).join(':')}
        </span>
        <span className="block mt-2 text-sm tracking-wide">Hours · Minutes · Seconds</span>
      </p>
    </div>
  );
}
