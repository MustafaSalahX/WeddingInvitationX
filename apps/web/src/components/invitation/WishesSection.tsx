'use client';

import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Heart, Send } from 'lucide-react';
import type { PublicGuest, PublicWish, ResolvedWeddingPayload } from '@re/shared';
import { submitPublicWish } from '@/lib/public-api';

interface WishesSectionProps {
  wedding: ResolvedWeddingPayload;
  guest?: PublicGuest | null;
  previewMode?: boolean;
}

export function WishesSection({
  wedding,
  guest,
  previewMode = false,
}: WishesSectionProps): React.JSX.Element | null {
  const { sectionVisibility, effectiveFeatures, contentConfig } = wedding;
  const wishesConfig = contentConfig.wishes;

  const [wishes, setWishes] = useState<PublicWish[]>(wedding.wishes ?? []);
  const [guestName, setGuestName] = useState(guest?.displayName ?? '');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setWishes(wedding.wishes ?? []);
  }, [wedding.wishes]);

  useEffect(() => {
    if (guest?.displayName && !guestName) {
      setGuestName(guest.displayName);
    }
  }, [guest?.displayName, guestName]);

  if (
    !sectionVisibility.wishes ||
    !effectiveFeatures.guestWishesWall ||
    !wishesConfig.enabled
  ) {
    return null;
  }

  const canSubmit =
    sectionVisibility.wishesSubmissionForm && wishesConfig.allowPublicSubmission;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setFeedback(null);

    const trimmedName = guestName.trim();
    const trimmedMsg = message.trim();

    if (!trimmedName) {
      setErrorMsg('من فضلك اكتب اسمك أولاً.');
      return;
    }
    if (trimmedMsg.length < 2) {
      setErrorMsg('من فضلك اكتب رسالة تهنئة قصيرة.');
      return;
    }

    if (previewMode) {
      setWishes((prev) => [
        {
          id: `preview-wish-${Date.now()}`,
          guestName: trimmedName,
          message: trimmedMsg,
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      setMessage('');
      setFeedback('تمت إضافة التهنئة في وضع المعاينة 🤍');
      return;
    }

    setSubmitting(true);
    try {
      const res = await submitPublicWish(
        wedding.slug,
        {
          guestName: trimmedName,
          message: trimmedMsg,
          inviteCode: guest?.inviteCode,
        },
        wishesConfig.requireModeration,
      );

      if (!res.ok) {
        setErrorMsg(res.message);
      } else {
        if (res.wish && !res.pendingModeration) {
          setWishes((prev) => [res.wish!, ...prev]);
        }
        setMessage('');
        setFeedback(res.message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <motion.section
      initial={previewMode ? false : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.55 }}
      className="silk-card"
      aria-label="حائط التهاني والمحبة"
    >
      <h2 className="section-heading">
        {wishesConfig.headingAr || 'حائط التهاني والمحبة'}
      </h2>
      {wishesConfig.subtitleAr && (
        <p
          className="mb-4 text-xs leading-relaxed"
          style={{ color: 'var(--taupe)' }}
        >
          {wishesConfig.subtitleAr}
        </p>
      )}

      {/* Wishes Wall Cards */}
      {wishes.length > 0 ? (
        <div className="mb-5 flex max-h-80 flex-col gap-2.5 overflow-y-auto pl-0.5 text-right">
          {wishes.map((w) => (
            <div
              key={w.id}
              className="rounded-xl border px-3.5 py-3"
              style={{
                borderColor:
                  'color-mix(in srgb, var(--champagne) 34%, transparent)',
                backgroundColor:
                  'color-mix(in srgb, var(--bg-cream) 76%, transparent)',
              }}
            >
              <div className="mb-1 flex items-center justify-between gap-2">
                <span
                  className="inline-flex items-center gap-1.5 text-xs font-bold"
                  style={{ color: 'var(--espresso)' }}
                >
                  <Heart
                    className="h-3.5 w-3.5 fill-current"
                    style={{ color: 'var(--caramel)' }}
                  />
                  {w.guestName}
                </span>
              </div>
              <p
                className="text-sm leading-relaxed"
                style={{ color: 'var(--taupe)' }}
              >
                {w.message}
              </p>
            </div>
          ))}
        </div>
      ) : (
        <p className="mb-4 text-xs" style={{ color: 'var(--taupe)' }}>
          كن أول من يترك تهنئة دافئة للعروسين 🤍
        </p>
      )}

      {/* Submission Form */}
      {canSubmit && (
        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-2.5 border-t pt-4 text-right"
          style={{
            borderColor:
              'color-mix(in srgb, var(--champagne) 30%, transparent)',
          }}
          noValidate
        >
          <input
            type="text"
            value={guestName}
            onChange={(e) => setGuestName(e.target.value)}
            placeholder="اسمك الكريم"
            className="min-h-[44px] w-full rounded-xl border px-3.5 py-2 text-sm outline-none transition"
            style={{
              borderColor:
                'color-mix(in srgb, var(--champagne) 50%, transparent)',
              backgroundColor: 'var(--bg-cream)',
              color: 'var(--espresso)',
            }}
          />

          <textarea
            rows={2}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="اكتب تهنئة أو دعوة جميلة للعروسين..."
            className="w-full rounded-xl border px-3.5 py-2 text-sm outline-none transition"
            style={{
              borderColor:
                'color-mix(in srgb, var(--champagne) 50%, transparent)',
              backgroundColor: 'var(--bg-cream)',
              color: 'var(--espresso)',
            }}
          />

          <button
            type="submit"
            disabled={submitting}
            className="champagne-btn champagne-btn-full min-h-[44px] disabled:opacity-60"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            <span>{submitting ? 'جارٍ الإرسال...' : 'أضف تهنئتك للعروسين'}</span>
          </button>

          {errorMsg && (
            <p className="rounded-xl border border-red-300 bg-red-50/90 px-3 py-2 text-center text-xs font-semibold text-red-700">
              {errorMsg}
            </p>
          )}
          {feedback && (
            <p className="rounded-xl border border-emerald-300 bg-emerald-50/90 px-3 py-2 text-center text-xs font-semibold text-emerald-800">
              {feedback}
            </p>
          )}
        </form>
      )}
    </motion.section>
  );
}
