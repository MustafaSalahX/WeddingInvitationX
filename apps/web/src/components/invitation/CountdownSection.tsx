'use client';

import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { CalendarPlus, Download } from 'lucide-react';
import type { ResolvedWeddingPayload } from '@re/shared';
import {
  buildGoogleCalendarUrl,
  getApiCalendarUrl,
  triggerClientIcsDownload,
} from '@/lib/calendar';

interface CountdownSectionProps {
  wedding: ResolvedWeddingPayload;
  previewMode?: boolean;
}

interface TimeParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isPast: boolean;
}

function computeRemaining(targetIso: string): TimeParts {
  const targetMs = Date.parse(targetIso);
  if (Number.isNaN(targetMs)) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isPast: false };
  }
  const diff = targetMs - Date.now();
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isPast: true };
  }
  const totalSec = Math.floor(diff / 1000);
  return {
    days: Math.floor(totalSec / 86400),
    hours: Math.floor((totalSec % 86400) / 3600),
    minutes: Math.floor((totalSec % 3600) / 60),
    seconds: totalSec % 60,
    isPast: false,
  };
}

function pad2(val: number): string {
  return String(Math.max(0, Math.floor(val))).padStart(2, '0');
}

export function CountdownSection({
  wedding,
  previewMode = false,
}: CountdownSectionProps): React.JSX.Element | null {
  const { sectionVisibility, contentConfig } = wedding;

  const [timeLeft, setTimeLeft] = useState<TimeParts>(() => ({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    isPast: false,
  }));

  useEffect(() => {
    setTimeLeft(computeRemaining(wedding.eventDateIso));
    const timer = window.setInterval(() => {
      setTimeLeft(computeRemaining(wedding.eventDateIso));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [wedding.eventDateIso]);

  if (!sectionVisibility.countdown) return null;

  const showSeconds = sectionVisibility.countdownSeconds;
  const googleCalUrl = buildGoogleCalendarUrl(wedding);

  const handleIcsDownload = async () => {
    if (previewMode) return;
    if (wedding.isDemoFallback) {
      triggerClientIcsDownload(wedding);
      return;
    }
    try {
      const res = await fetch(getApiCalendarUrl(wedding.slug));
      if (res.ok) {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${wedding.slug}-wedding.ics`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        return;
      }
    } catch {
      // fallback to client generator
    }
    triggerClientIcsDownload(wedding);
  };

  return (
    <motion.section
      initial={previewMode ? false : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.55 }}
      className="silk-card countdown-card"
      aria-label="العدّاد التنازلي للفرح"
    >
      <h2 className="section-heading">
        {contentConfig.countdownHeading || 'باقي على ليلة العمر'}
      </h2>

      <div
        className="countdown-grid"
        style={{
          gridTemplateColumns: showSeconds ? 'repeat(4, 1fr)' : 'repeat(3, 1fr)',
        }}
      >
        <div className="countdown-tile">
          <span className="cd-num">{pad2(timeLeft.days)}</span>
          <span className="cd-label">يوم</span>
        </div>
        <div className="countdown-tile">
          <span className="cd-num">{pad2(timeLeft.hours)}</span>
          <span className="cd-label">ساعة</span>
        </div>
        <div className="countdown-tile">
          <span className="cd-num">{pad2(timeLeft.minutes)}</span>
          <span className="cd-label">دقيقة</span>
        </div>
        {showSeconds && (
          <div className="countdown-tile">
            <span className="cd-num">{pad2(timeLeft.seconds)}</span>
            <span className="cd-label">ثانية</span>
          </div>
        )}
      </div>

      {timeLeft.isPast && (
        <p className="countdown-status">
          ألف مبروك للعروسين! حان موعد الفرح 🤍
        </p>
      )}

      {sectionVisibility.addToCalendar && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <a
            href={googleCalUrl}
            target={previewMode ? undefined : '_blank'}
            rel={previewMode ? undefined : 'noopener noreferrer'}
            onClick={(e) => {
              if (previewMode) e.preventDefault();
            }}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition hover:opacity-90"
            style={{
              borderColor:
                'color-mix(in srgb, var(--champagne) 52%, transparent)',
              backgroundColor:
                'color-mix(in srgb, var(--bg-cream) 82%, transparent)',
              color: 'var(--espresso)',
            }}
          >
            <CalendarPlus className="h-3.5 w-3.5" style={{ color: 'var(--caramel)' }} />
            <span>أضف لتقويم جوجل</span>
          </a>

          <button
            type="button"
            onClick={handleIcsDownload}
            className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition hover:opacity-90"
            style={{
              borderColor:
                'color-mix(in srgb, var(--champagne) 52%, transparent)',
              backgroundColor:
                'color-mix(in srgb, var(--bg-cream) 82%, transparent)',
              color: 'var(--espresso)',
            }}
          >
            <Download className="h-3.5 w-3.5" style={{ color: 'var(--caramel)' }} />
            <span>حفظ في Apple / Outlook (.ics)</span>
          </button>
        </div>
      )}
    </motion.section>
  );
}
