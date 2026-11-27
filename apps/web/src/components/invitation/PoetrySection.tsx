'use client';

import React from 'react';
import { motion } from 'framer-motion';
import type { PoetryVerse, ResolvedWeddingPayload } from '@re/shared';
import { OrnateDivider } from '@/components/theme-engine/OrnamentSvg';

interface PoetrySectionProps {
  wedding: ResolvedWeddingPayload;
  previewMode?: boolean;
}

type PoetryVerseWithVisibility = PoetryVerse & { visible?: boolean };

function TypewriterText({
  text,
  delay = 0,
  previewMode = false,
}: {
  text: string;
  delay?: number;
  previewMode?: boolean;
}): React.JSX.Element {
  if (previewMode) {
    return <span>{text}</span>;
  }
  const words = text.split(' ');
  return (
    <span>
      {words.map((word, idx) => (
        <motion.span
          key={`${idx}-${word}`}
          initial={{ opacity: 0, y: 4 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.1 }}
          transition={{
            duration: 0.25,
            delay: delay + idx * 0.08,
            ease: 'easeOut',
          }}
          className="inline-block"
        >
          {word}
          {idx < words.length - 1 ? '\u00A0' : ''}
        </motion.span>
      ))}
    </span>
  );
}

export function PoetrySection({
  wedding,
  previewMode = false,
}: PoetrySectionProps): React.JSX.Element | null {
  const { sectionVisibility, effectiveFeatures, contentConfig, effectiveThemeConfig } =
    wedding;

  if (!sectionVisibility.poetry || !effectiveFeatures.poetrySection) {
    return null;
  }

  const poetry = contentConfig.poetry;
  const visibleVerses = (poetry?.verses ?? []).filter(
    (v) => (v as PoetryVerseWithVisibility).visible !== false,
  );

  if (visibleVerses.length === 0) {
    return null;
  }

  const animationStyle = poetry.animationStyle || 'cascade';

  return (
    <motion.section
      initial={previewMode ? false : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.55 }}
      className="silk-card relative overflow-hidden"
      aria-label="أبيات شعرية للعروسين"
    >
      {/* Ornate Gold Calligraphy Frame */}
      <div
        className="rounded-2xl border px-3.5 py-5 sm:px-5"
        style={{
          borderColor: 'color-mix(in srgb, var(--champagne) 52%, transparent)',
          background:
            'linear-gradient(180deg, color-mix(in srgb, var(--bg-cream) 72%, transparent), color-mix(in srgb, var(--champagne-light) 22%, transparent))',
        }}
      >
        <div
          className="mb-1 text-xs font-semibold tracking-widest"
          style={{ color: 'var(--caramel)' }}
        >
          ✦ همسة شعرية ✦
        </div>

        <h2
          className="section-heading mb-1"
          style={{ fontFamily: 'var(--wedding-font-ar-calligraphy)' }}
        >
          {poetry.title || 'أبيات في ليلة العمر'}
        </h2>

        <OrnateDivider
          style={effectiveThemeConfig.ornaments.dividerStyle}
          small
        />

        <div className="mt-4 flex flex-col gap-4">
          {visibleVerses.map((verse, idx) => {
            if (animationStyle === 'typewriter') {
              const baseDelay = idx * 0.45;
              return (
                <div
                  key={verse.id}
                  className="rounded-xl border px-3 py-3 text-center"
                  style={{
                    borderColor:
                      'color-mix(in srgb, var(--champagne) 30%, transparent)',
                    backgroundColor:
                      'color-mix(in srgb, var(--bg-cream) 64%, transparent)',
                    fontFamily: 'var(--wedding-font-ar-serif)',
                  }}
                >
                  <p
                    className="text-base leading-loose sm:text-[1.08rem]"
                    style={{ color: 'var(--espresso)' }}
                  >
                    <TypewriterText
                      text={verse.firstHemistich}
                      delay={baseDelay}
                      previewMode={previewMode}
                    />
                  </p>
                  <p
                    className="mt-1 text-base leading-loose sm:text-[1.08rem]"
                    style={{ color: 'var(--caramel)' }}
                  >
                    <TypewriterText
                      text={verse.secondHemistich}
                      delay={baseDelay + 0.25}
                      previewMode={previewMode}
                    />
                  </p>
                </div>
              );
            }

            if (animationStyle === 'poetic_fade') {
              return (
                <motion.div
                  key={verse.id}
                  initial={
                    previewMode
                      ? false
                      : { opacity: 0, filter: 'blur(6px)', scale: 0.98 }
                  }
                  whileInView={{ opacity: 1, filter: 'blur(0px)', scale: 1 }}
                  viewport={{ once: true, amount: 0.1 }}
                  transition={{ duration: 0.85, delay: idx * 0.22 }}
                  className="rounded-xl border px-3 py-3 text-center"
                  style={{
                    borderColor:
                      'color-mix(in srgb, var(--champagne) 30%, transparent)',
                    backgroundColor:
                      'color-mix(in srgb, var(--bg-cream) 64%, transparent)',
                    fontFamily: 'var(--wedding-font-ar-serif)',
                  }}
                >
                  <p
                    className="text-base leading-loose sm:text-[1.08rem]"
                    style={{ color: 'var(--espresso)' }}
                  >
                    {verse.firstHemistich}
                  </p>
                  <p
                    className="mt-1 text-base leading-loose sm:text-[1.08rem]"
                    style={{ color: 'var(--caramel)' }}
                  >
                    {verse.secondHemistich}
                  </p>
                </motion.div>
              );
            }

            // Default: 'cascade'
            return (
              <motion.div
                key={verse.id}
                initial={previewMode ? false : { opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.1 }}
                transition={{
                  duration: 0.5,
                  delay: idx * 0.14,
                  ease: 'easeOut',
                }}
                className="rounded-xl border px-3 py-3 text-center"
                style={{
                  borderColor:
                    'color-mix(in srgb, var(--champagne) 30%, transparent)',
                  backgroundColor:
                    'color-mix(in srgb, var(--bg-cream) 64%, transparent)',
                  fontFamily: 'var(--wedding-font-ar-serif)',
                }}
              >
                <p
                  className="text-base leading-loose sm:text-[1.08rem]"
                  style={{ color: 'var(--espresso)' }}
                >
                  {verse.firstHemistich}
                </p>
                <p
                  className="mt-1 text-base leading-loose sm:text-[1.08rem]"
                  style={{ color: 'var(--caramel)' }}
                >
                  {verse.secondHemistich}
                </p>
              </motion.div>
            );
          })}
        </div>

        {sectionVisibility.poetryAuthor && poetry.author && (
          <p
            className="mt-4 text-xs font-semibold"
            style={{ color: 'var(--taupe)' }}
          >
            — {poetry.author}
          </p>
        )}
      </div>
    </motion.section>
  );
}
