'use client';

import React from 'react';
import Link from 'next/link';
import type { NameLanguage, ResolvedWeddingPayload } from '@re/shared';
import { formatWeddingDate, getCoupleLabels } from './wedding-helpers';

interface FooterSectionProps {
  wedding: ResolvedWeddingPayload;
  nameLang: NameLanguage;
  previewMode?: boolean;
}

export function FooterSection({
  wedding,
  nameLang,
  previewMode = false,
}: FooterSectionProps): React.JSX.Element | null {
  const {
    sectionVisibility,
    effectiveThemeConfig,
    effectiveFeatures,
    contentConfig,
  } = wedding;

  if (!sectionVisibility.footer) return null;

  const couple = getCoupleLabels(wedding, nameLang);
  const dateInfo = formatWeddingDate(wedding.eventDateIso);
  const shortDate =
    nameLang === 'en' ? dateInfo.shortDateEn : dateInfo.shortDateAr;
  const floralCornerUrl =
    effectiveThemeConfig.assets.floralCornerUrl ||
    '/assets/floral-corner-left.png';

  return (
    <footer className="invitation-footer">
      {floralCornerUrl && (
        <div className="footer-floral-accent">
          <img src={floralCornerUrl} alt="" aria-hidden="true" />
        </div>
      )}

      {sectionVisibility.footerMonogram && (
        <p className="footer-monogram">{couple.inline}</p>
      )}

      <p className="footer-blessing">
        {contentConfig.footerBlessing || 'نتشرف بحضوركم وتكتمل فرحتنا بكم'}
      </p>

      <p className="footer-date">{shortDate}</p>

      {!effectiveFeatures.hidePlatformBranding && !previewMode && (
        <div className="mt-5">
          <Link
            href="/gallery"
            className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-medium transition hover:opacity-80"
            style={{
              borderColor:
                'color-mix(in srgb, var(--champagne) 35%, transparent)',
              color: 'var(--taupe)',
            }}
          >
            <span>صُمّم بكل حب عبر منصة فرحنا</span>
            <span>✦</span>
          </Link>
        </div>
      )}
    </footer>
  );
}
