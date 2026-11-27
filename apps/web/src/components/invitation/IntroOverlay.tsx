'use client';

import React from 'react';
import type { IntroStyle, NameLanguage, ResolvedWeddingPayload } from '@re/shared';
import { OrnateDivider } from '@/components/theme-engine/OrnamentSvg';
import { formatWeddingDate, getCoupleLabels } from './wedding-helpers';

interface IntroOverlayProps {
  wedding: ResolvedWeddingPayload;
  introStyle: IntroStyle;
  nameLang: NameLanguage;
  guestName: string;
  isOpening: boolean;
  isDismissed: boolean;
  onOpen: () => void;
}

export function IntroOverlay({
  wedding,
  introStyle,
  nameLang,
  guestName,
  isOpening,
  isDismissed,
  onOpen,
}: IntroOverlayProps): React.JSX.Element | null {
  const { sectionVisibility, effectiveThemeConfig } = wedding;

  if (!sectionVisibility.intro) {
    return null;
  }

  const couple = getCoupleLabels(wedding, nameLang);
  const dateInfo = formatWeddingDate(wedding.eventDateIso);
  const shortDate =
    nameLang === 'en' ? dateInfo.shortDateEn : dateInfo.shortDateAr;

  const backdropUrl = effectiveThemeConfig.assets.backdropTextureUrl;
  const floralArchUrl =
    effectiveThemeConfig.assets.floralArchUrl || '/assets/floral-arch-left.png';
  const floralCornerUrl =
    effectiveThemeConfig.assets.floralCornerUrl ||
    '/assets/floral-corner-left.png';

  const bgTextureStyle = backdropUrl
    ? { backgroundImage: `url('${backdropUrl}')` }
    : undefined;

  const overlayClass = [
    'intro-overlay',
    isOpening ? 'is-opening' : '',
    isDismissed ? 'is-dismissed' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      className={overlayClass}
      data-style={introStyle}
      style={bgTextureStyle}
      role="dialog"
      aria-modal="true"
      aria-label="غلاف الدعوة"
    >
      {/* MODE 1: LUXURY WAX-SEAL ENVELOPE */}
      {introStyle === 'envelope' && (
        <section
          className="intro-stage intro-stage-envelope"
          aria-label="ظرف الدعوة الفاخر"
        >
          {floralCornerUrl && (
            <>
              <img
                src={floralCornerUrl}
                className="intro-corner intro-corner-bl"
                alt=""
                aria-hidden="true"
              />
              <img
                src={floralCornerUrl}
                className="intro-corner intro-corner-br"
                alt=""
                aria-hidden="true"
              />
            </>
          )}

          <div className="envelope-wrapper">
            {sectionVisibility.introGuestPill && (
              <div className="intro-guest-header">
                <span className="intro-kicker">دعوة خاصة إلى</span>
                <h2 className="intro-guest-name">{guestName}</h2>
              </div>
            )}

            <div className="envelope-scene">
              <div className="envelope-3d">
                <div className="envelope-back" />

                <div className="envelope-card-peek" style={bgTextureStyle}>
                  <span className="peek-save">SAVE THE DATE.</span>
                  <span className="peek-names">{couple.inline}</span>
                </div>

                <div className="envelope-pocket-left" />
                <div className="envelope-pocket-right" />
                <div className="envelope-pocket-bottom" />

                <div className="envelope-flap">
                  <div className="envelope-flap-inner" />
                </div>

                <button
                  type="button"
                  className="wax-seal-btn"
                  onClick={onOpen}
                  aria-label="اضغط على ختم الشمع لفتح الدعوة"
                >
                  <span className="wax-seal-outer" />
                  <span className="wax-seal-ring" />
                  <span className="wax-seal-monogram">{wedding.monogram}</span>
                </button>
              </div>
            </div>

            {sectionVisibility.introSoundHint && (
              <p className="intro-tap-hint">
                <span className="pulse-dot" aria-hidden="true" />
                اضغط على الختم الذهبي لفتح الدعوة
              </p>
            )}
          </div>
        </section>
      )}

      {/* MODE 2: GIFT BOX & SATIN RIBBON */}
      {introStyle === 'giftbox' && (
        <section
          className="intro-stage intro-stage-giftbox"
          aria-label="صندوق هدية الدعوة"
        >
          <div className="gift-panel gift-panel-left" style={bgTextureStyle}>
            <div className="gift-panel-trim" />
            {floralCornerUrl && (
              <img
                src={floralCornerUrl}
                className="gift-corner gift-corner-bl"
                alt=""
                aria-hidden="true"
              />
            )}
          </div>
          <div className="gift-panel gift-panel-right" style={bgTextureStyle}>
            <div className="gift-panel-trim" />
            {floralCornerUrl && (
              <img
                src={floralCornerUrl}
                className="gift-corner gift-corner-br"
                alt=""
                aria-hidden="true"
              />
            )}
          </div>

          <div className="ribbon-vertical" aria-hidden="true" />
          <div className="ribbon-horizontal" aria-hidden="true" />

          <div className="gift-center-stage">
            <button
              type="button"
              className="gift-bow-btn"
              onClick={onOpen}
              aria-label="اضغط على الشريطة لفك الهدية"
            >
              <span className="bow-loop bow-loop-left" />
              <span className="bow-loop bow-loop-right" />
              <span className="bow-tail bow-tail-left" />
              <span className="bow-tail bow-tail-right" />
              <span className="bow-knot" />
            </button>

            <div className="gift-tag-card">
              <div className="gift-tag-hole" aria-hidden="true" />
              {sectionVisibility.introGuestPill && (
                <>
                  <span className="gift-tag-kicker">هدية ودعوة خاصة إلى</span>
                  <h2 className="gift-tag-guest">{guestName}</h2>
                  <div className="gift-tag-divider" />
                </>
              )}
              <p className="gift-tag-couple">{couple.inline}</p>
              {sectionVisibility.introDate && (
                <p className="gift-tag-date">{shortDate}</p>
              )}
              <button
                type="button"
                className="gift-open-pill"
                onClick={onOpen}
              >
                فك الشريطة وافتح الهدية
              </button>
            </div>
          </div>
        </section>
      )}

      {/* MODE 3 (DEFAULT): CHIC FLORAL COVER */}
      {introStyle === 'floral' && (
        <section
          className="intro-stage intro-stage-floral"
          aria-label="غلاف الدعوة بالورد"
        >
          <div className="floral-curtain floral-curtain-left" style={bgTextureStyle} />
          <div className="floral-curtain floral-curtain-right" style={bgTextureStyle} />

          {floralArchUrl && (
            <>
              <img
                src={floralArchUrl}
                className="floral-cover-swag floral-cover-swag-left"
                alt=""
                aria-hidden="true"
              />
              <img
                src={floralArchUrl}
                className="floral-cover-swag floral-cover-swag-right"
                alt=""
                aria-hidden="true"
              />
            </>
          )}

          {floralCornerUrl && (
            <>
              <img
                src={floralCornerUrl}
                className="floral-cover-corner floral-cover-corner-tl"
                alt=""
                aria-hidden="true"
              />
              <img
                src={floralCornerUrl}
                className="floral-cover-corner floral-cover-corner-tr"
                alt=""
                aria-hidden="true"
              />
            </>
          )}

          <div className="floral-cover-frame">
            <div className="floral-cover-inner-border" />

            <div className="floral-cover-content">
              <p className="floral-save-badge" dir="ltr">
                SAVE THE DATE
              </p>

              {sectionVisibility.introGuestPill && (
                <div className="guest-pill-badge">
                  <span className="guest-pill-label">دعوة خاصة إلى</span>
                  <strong className="guest-pill-name">{guestName}</strong>
                </div>
              )}

              <div className="floral-cover-couple">
                <span className="cover-name">{couple.groom}</span>
                <span className="cover-amp">&amp;</span>
                <span className="cover-name">{couple.bride}</span>
              </div>

              <OrnateDivider
                style={effectiveThemeConfig.ornaments.dividerStyle}
                small
              />

              {sectionVisibility.introDate && (
                <p className="floral-cover-date">{shortDate}</p>
              )}

              <button
                type="button"
                className="floral-open-btn"
                onClick={onOpen}
              >
                <svg
                  className="btn-envelope-icon"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  aria-hidden="true"
                >
                  <rect x="2" y="4" width="20" height="16" rx="2.5" />
                  <path d="M22 6l-10 7L2 6" />
                </svg>
                <span>افتح الدعوة</span>
              </button>

              {sectionVisibility.introSoundHint && (
                <p className="floral-cover-sound-hint">
                  اضغط لفتح الهدية وتشغيل الأغنية
                </p>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
