'use client';

import React from 'react';
import { motion } from 'framer-motion';
import type { NameLanguage, ResolvedWeddingPayload } from '@re/shared';
import { getCoupleLabels } from './wedding-helpers';

interface FamiliesSectionProps {
  wedding: ResolvedWeddingPayload;
  nameLang: NameLanguage;
  previewMode?: boolean;
}

export function FamiliesSection({
  wedding,
  nameLang,
  previewMode = false,
}: FamiliesSectionProps): React.JSX.Element | null {
  const { sectionVisibility, contentConfig } = wedding;
  if (!sectionVisibility.families) return null;

  const couple = getCoupleLabels(wedding, nameLang);
  const isEn = nameLang === 'en';

  return (
    <motion.article
      initial={previewMode ? false : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.55, ease: 'easeOut' }}
      className="silk-card families-card"
    >
      <div className="families-inner-border">
        <h2 className="section-heading">
          {contentConfig.familiesHeading || 'دعوة كريمة'}
        </h2>

        {/* Dedicated Twin Cards for Groom's Family & Bride's Family */}
        <div
          className="mb-4 grid grid-cols-1 gap-2.5 sm:grid-cols-[1fr_auto_1fr] sm:items-center"
          dir={isEn ? 'ltr' : 'rtl'}
        >
          <div
            className="rounded-xl border px-3 py-3 text-center"
            style={{
              borderColor: 'color-mix(in srgb, var(--champagne) 42%, transparent)',
              backgroundColor: 'color-mix(in srgb, var(--bg-ivory) 70%, transparent)',
            }}
          >
            <span
              className="block text-[11px] font-semibold"
              style={{ color: 'var(--caramel)' }}
            >
              {isEn ? "Groom's Family" : 'عائلة العريس'}
            </span>
            <p
              className="mt-0.5 text-base font-bold"
              style={{
                color: 'var(--espresso)',
                fontFamily: isEn
                  ? 'var(--wedding-font-en-serif)'
                  : 'var(--wedding-font-ar-serif)',
              }}
            >
              {couple.groomFamily}
            </p>
          </div>

          <span
            className="text-center text-lg italic"
            style={{
              color: 'var(--caramel)',
              fontFamily: 'var(--wedding-font-en-serif)',
            }}
            aria-hidden="true"
          >
            &amp;
          </span>

          <div
            className="rounded-xl border px-3 py-3 text-center"
            style={{
              borderColor: 'color-mix(in srgb, var(--champagne) 42%, transparent)',
              backgroundColor: 'color-mix(in srgb, var(--bg-ivory) 70%, transparent)',
            }}
          >
            <span
              className="block text-[11px] font-semibold"
              style={{ color: 'var(--caramel)' }}
            >
              {isEn ? "Bride's Family" : 'عائلة العروسة'}
            </span>
            <p
              className="mt-0.5 text-base font-bold"
              style={{
                color: 'var(--espresso)',
                fontFamily: isEn
                  ? 'var(--wedding-font-en-serif)'
                  : 'var(--wedding-font-ar-serif)',
              }}
            >
              {couple.brideFamily}
            </p>
          </div>
        </div>

        {contentConfig.familiesText && (
          <p className="families-text">{contentConfig.familiesText}</p>
        )}

        {sectionVisibility.familiesCoupleSign && (
          <p className="families-couple-sign" dir={isEn ? 'ltr' : 'rtl'}>
            <span>{couple.groom}</span>
            <span className="sign-amp">&amp;</span>
            <span>{couple.bride}</span>
          </p>
        )}
      </div>
    </motion.article>
  );
}
