'use client';

import React from 'react';
import { motion } from 'framer-motion';
import type { ResolvedWeddingPayload } from '@re/shared';

interface VerseSectionProps {
  wedding: ResolvedWeddingPayload;
  previewMode?: boolean;
}

export function VerseSection({
  wedding,
  previewMode = false,
}: VerseSectionProps): React.JSX.Element | null {
  const { sectionVisibility, contentConfig } = wedding;
  if (!sectionVisibility.verse) return null;

  return (
    <motion.article
      initial={previewMode ? false : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.55, ease: 'easeOut' }}
      className="silk-card verse-card"
    >
      {sectionVisibility.verseBismillah && (
        <div className="card-top-ornament" aria-hidden="true">
          ✦ &nbsp; ﷽ &nbsp; ✦
        </div>
      )}

      {contentConfig.quranVerse && (
        <blockquote className="quran-verse">
          {contentConfig.quranVerse}
        </blockquote>
      )}

      {contentConfig.quranSurah && (
        <cite className="quran-surah">{contentConfig.quranSurah}</cite>
      )}

      {sectionVisibility.verseWelcomeQuote && contentConfig.welcomeQuote && (
        <>
          <div className="thin-gold-divider" />
          <p className="welcome-quote">{contentConfig.welcomeQuote}</p>
        </>
      )}
    </motion.article>
  );
}
