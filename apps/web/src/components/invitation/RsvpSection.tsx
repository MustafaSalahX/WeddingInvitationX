'use client';

import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { MessageCircle } from 'lucide-react';
import type { PublicGuest, ResolvedWeddingPayload } from '@re/shared';
import { submitPublicRsvp } from '@/lib/public-api';
import { buildRsvpWhatsappUrl } from '@/lib/whatsapp';

interface RsvpSectionProps {
  wedding: ResolvedWeddingPayload;
  guest?: PublicGuest | null;
  previewMode?: boolean;
}

export function RsvpSection({
  wedding,
  guest,
  previewMode = false,
}: RsvpSectionProps): React.JSX.Element | null {
  const { sectionVisibility, contentConfig } = wedding;
  const rsvpConfig = contentConfig.rsvp;

  const maxAllowed = guest
    ? Math.max(1, guest.plusOnesAllowed + 1)
    : Math.max(1, rsvpConfig.maxGuestsPerInvite || 10);

  const [guestName, setGuestName] = useState(guest?.displayName ?? '');
  const [status, setStatus] = useState<'CONFIRMED' | 'DECLINED'>(
    guest?.rsvpStatus === 'DECLINED' ? 'DECLINED' : 'CONFIRMED',
  );
  const [headcount, setHeadcount] = useState<number>(
    Math.min(maxAllowed, Math.max(1, guest?.rsvpHeadcount || 1)),
  );
  const [message, setMessage] = useState(guest?.rsvpMessage ?? '');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (guest?.displayName) {
      setGuestName(guest.displayName);
    }
    if (guest?.rsvpStatus === 'DECLINED') {
      setStatus('DECLINED');
    } else if (guest?.rsvpStatus === 'CONFIRMED') {
      setStatus('CONFIRMED');
    }
    if (guest?.rsvpHeadcount) {
      setHeadcount(Math.min(maxAllowed, Math.max(1, guest.rsvpHeadcount)));
    }
  }, [
    guest?.displayName,
    guest?.rsvpHeadcount,
    guest?.rsvpStatus,
    maxAllowed,
  ]);

  if (!sectionVisibility.rsvp || !rsvpConfig.enabled) {
    return null;
  }

  const showWhatsappBtn =
    sectionVisibility.rsvpWhatsappFallback &&
    rsvpConfig.showWhatsappDirectButton;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setErrorMsg(null);

    const trimmedName = guestName.trim();
    if (!trimmedName) {
      setErrorMsg('من فضلك اكتب الاسم الكريم أولاً.');
      return;
    }

    if (previewMode) {
      setFeedback(
        status === 'DECLINED'
          ? 'شكراً لذوقك وتمنياتك الطيبة (معاينة) 🤍'
          : 'شكراً لتأكيد حضورك! ننتظركم بكل سرور (معاينة) 🤍',
      );
      return;
    }

    setSubmitting(true);
    try {
      const result = await submitPublicRsvp(wedding.slug, {
        inviteCode: guest?.inviteCode,
        guestName: trimmedName,
        status,
        headcount: status === 'DECLINED' ? 1 : headcount,
        message: message.trim() || undefined,
      });

      if (!result.ok) {
        setErrorMsg(result.message);
      } else {
        setFeedback(result.message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappUrl = buildRsvpWhatsappUrl(wedding, {
    guestName: guestName.trim() || rsvpConfig.defaultGuestFallback || 'ضيفنا الكريم',
    status,
    headcount: status === 'DECLINED' ? 0 : headcount,
    message,
  });

  return (
    <motion.section
      initial={previewMode ? false : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.55 }}
      className="silk-card"
      aria-label="تأكيد الحضور والتهنئة"
    >
      <h2 className="section-heading">
        {rsvpConfig.headingAr || 'تأكيد الحضور والتهنئة'}
      </h2>
      <p className="mb-4 text-xs leading-relaxed" style={{ color: 'var(--taupe)' }}>
        {rsvpConfig.subtitleAr ||
          'يسعدنا تأكيد حضوركم أو ترك رسالة تهنئة جميلة للعروسين'}
      </p>

      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-3.5 text-right"
        noValidate
      >
        <div>
          <label
            htmlFor="rsvpNameInput"
            className="mb-1.5 block text-xs font-bold"
            style={{ color: 'var(--espresso)' }}
          >
            الاسم الكريم
          </label>
          <input
            id="rsvpNameInput"
            type="text"
            required
            value={guestName}
            onChange={(e) => setGuestName(e.target.value)}
            placeholder="اكتب اسمك هنا"
            className="min-h-[44px] w-full rounded-xl border px-3.5 py-2 text-sm outline-none transition"
            style={{
              borderColor:
                'color-mix(in srgb, var(--champagne) 52%, transparent)',
              backgroundColor: 'var(--bg-cream)',
              color: 'var(--espresso)',
            }}
          />
        </div>

        <div>
          <span
            className="mb-1.5 block text-xs font-bold"
            style={{ color: 'var(--espresso)' }}
          >
            حالة الحضور
          </span>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setStatus('CONFIRMED')}
              className="min-h-[44px] cursor-pointer rounded-xl border px-2 py-2.5 text-xs font-semibold transition"
              style={
                status === 'CONFIRMED'
                  ? {
                      background:
                        'linear-gradient(135deg, var(--caramel), var(--champagne))',
                      color: '#fff',
                      borderColor: 'transparent',
                      boxShadow: '0 6px 16px var(--shadow-color)',
                    }
                  : {
                      backgroundColor: 'var(--bg-cream)',
                      color: 'var(--espresso)',
                      borderColor:
                        'color-mix(in srgb, var(--champagne) 50%, transparent)',
                    }
              }
            >
              سأحضر بكل سرور
            </button>

            <button
              type="button"
              onClick={() => setStatus('DECLINED')}
              className="min-h-[44px] cursor-pointer rounded-xl border px-2 py-2.5 text-xs font-semibold transition"
              style={
                status === 'DECLINED'
                  ? {
                      background:
                        'linear-gradient(135deg, var(--caramel), var(--champagne))',
                      color: '#fff',
                      borderColor: 'transparent',
                      boxShadow: '0 6px 16px var(--shadow-color)',
                    }
                  : {
                      backgroundColor: 'var(--bg-cream)',
                      color: 'var(--espresso)',
                      borderColor:
                        'color-mix(in srgb, var(--champagne) 50%, transparent)',
                    }
              }
            >
              أعتذر مع خالص التمنيات
            </button>
          </div>
        </div>

        {sectionVisibility.rsvpGuestCount && (
          <div
            className={`transition-opacity ${
              status === 'DECLINED' ? 'pointer-events-none opacity-45' : ''
            }`}
          >
            <span
              className="mb-1.5 block text-xs font-bold"
              style={{ color: 'var(--espresso)' }}
            >
              عدد الأفراد{' '}
              <span className="font-normal" style={{ color: 'var(--taupe)' }}>
                (الحد الأقصى {maxAllowed})
              </span>
            </span>
            <div
              className="inline-flex items-center overflow-hidden rounded-xl border"
              style={{
                borderColor:
                  'color-mix(in srgb, var(--champagne) 52%, transparent)',
                backgroundColor: 'var(--bg-cream)',
              }}
            >
              <button
                type="button"
                onClick={() => setHeadcount((c) => Math.max(1, c - 1))}
                className="grid h-11 w-11 cursor-pointer place-items-center text-lg font-bold"
                style={{
                  backgroundColor:
                    'color-mix(in srgb, var(--champagne) 16%, transparent)',
                  color: 'var(--espresso)',
                }}
                aria-label="تقليل العدد"
              >
                −
              </button>
              <span
                className="w-12 text-center text-lg font-semibold"
                style={{
                  color: 'var(--espresso)',
                  fontFamily: 'var(--wedding-font-en-serif)',
                }}
              >
                {headcount}
              </span>
              <button
                type="button"
                onClick={() => setHeadcount((c) => Math.min(maxAllowed, c + 1))}
                className="grid h-11 w-11 cursor-pointer place-items-center text-lg font-bold"
                style={{
                  backgroundColor:
                    'color-mix(in srgb, var(--champagne) 16%, transparent)',
                  color: 'var(--espresso)',
                }}
                aria-label="زيادة العدد"
              >
                +
              </button>
            </div>
          </div>
        )}

        {sectionVisibility.rsvpMessage && (
          <div>
            <label
              htmlFor="rsvpMessageInput"
              className="mb-1.5 block text-xs font-bold"
              style={{ color: 'var(--espresso)' }}
            >
              كلمة أو تهنئة للعروسين (اختياري)
            </label>
            <textarea
              id="rsvpMessageInput"
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="ألف مبروك وربنا يتمم لكما على خير..."
              className="w-full rounded-xl border px-3.5 py-2 text-sm outline-none transition"
              style={{
                borderColor:
                  'color-mix(in srgb, var(--champagne) 52%, transparent)',
                backgroundColor: 'var(--bg-cream)',
                color: 'var(--espresso)',
              }}
            />
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="champagne-btn champagne-btn-full min-h-[46px] disabled:opacity-60"
        >
          <span>{submitting ? 'جارٍ تسجيل الرد...' : 'تأكيد الرد الآن'}</span>
        </button>

        {showWhatsappBtn && (
          <a
            href={whatsappUrl}
            target={previewMode ? undefined : '_blank'}
            rel={previewMode ? undefined : 'noopener noreferrer'}
            onClick={(e) => {
              if (previewMode) e.preventDefault();
            }}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs font-bold text-emerald-700 transition hover:bg-emerald-500/15"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            <span>أو أرسل التأكيد والتهنئة عبر واتساب</span>
          </a>
        )}

        {errorMsg && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-xl border border-red-300 bg-red-50/90 px-3 py-2.5 text-center text-xs font-semibold text-red-700"
          >
            {errorMsg}
          </div>
        )}

        {feedback && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-xl border border-emerald-300 bg-emerald-50/90 px-3 py-2.5 text-center text-xs font-semibold text-emerald-800"
          >
            {feedback}
          </div>
        )}
      </form>
    </motion.section>
  );
}
