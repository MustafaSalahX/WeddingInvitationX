'use client';

import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import type { NameLanguage, ResolvedWeddingPayload } from '@re/shared';
import {
  GeometricArchOverlay,
  OrnateDivider,
} from '@/components/theme-engine/OrnamentSvg';
import {
  buildVideoFilterCss,
  buildVideoTransformCss,
  formatWeddingDate,
  getCoupleLabels,
  resolvePosterCropConfig,
  resolveVideoEditConfig,
} from './wedding-helpers';

interface HeroCardProps {
  wedding: ResolvedWeddingPayload;
  nameLang: NameLanguage;
  heroVideoRef: React.RefObject<HTMLVideoElement | null>;
  usingRealVideo: boolean;
  needsTapToPlay?: boolean;
  onVideoLoaded: () => void;
  onVideoError: () => void;
  onVideoPlaying?: () => void;
  onVideoPaused?: () => void;
  onRetryVideoPlay?: () => void;
  shouldAutoPlay?: boolean;
  previewMode?: boolean;
}

interface BokehParticle {
  x: number;
  y: number;
  r: number;
  speedY: number;
  drift: number;
  alpha: number;
  phase: number;
}

function getSafeTrimBounds(
  duration: number,
  trimStartSec: number,
  trimEndSec: number | null,
): { safeStart: number; safeEnd: number | null } {
  const hasDuration = Number.isFinite(duration) && duration > 0;
  const maxStart = hasDuration ? Math.max(0, duration - 0.2) : Math.max(0, trimStartSec);
  const safeStart = Math.max(0, Math.min(trimStartSec, maxStart));

  if (trimEndSec === null || !Number.isFinite(trimEndSec) || trimEndSec <= safeStart) {
    return { safeStart, safeEnd: null };
  }

  const safeEnd = hasDuration ? Math.min(trimEndSec, duration) : trimEndSec;
  return {
    safeStart,
    safeEnd: safeEnd > safeStart + 0.05 ? safeEnd : null,
  };
}

export function HeroCard({
  wedding,
  nameLang,
  heroVideoRef,
  usingRealVideo,
  needsTapToPlay = false,
  onVideoLoaded,
  onVideoError,
  onVideoPlaying,
  onVideoPaused,
  onRetryVideoPlay,
  shouldAutoPlay = true,
  previewMode = false,
}: HeroCardProps): React.JSX.Element | null {
  const { sectionVisibility, effectiveThemeConfig, contentConfig } = wedding;
  const demoCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const videoEdit = useMemo(
    () => resolveVideoEditConfig(contentConfig.videoEdit),
    [contentConfig.videoEdit],
  );
  const posterCrop = useMemo(
    () => resolvePosterCropConfig(contentConfig.posterCrop),
    [contentConfig.posterCrop],
  );

  const videoFilterCss = useMemo(
    () => buildVideoFilterCss(videoEdit),
    [videoEdit],
  );
  const videoTransformCss = useMemo(
    () => buildVideoTransformCss(videoEdit),
    [videoEdit],
  );

  const posterUrl = wedding.videoPosterUrl?.trim() || null;

  const shouldShowVideoElement =
    sectionVisibility.heroVideo && Boolean(wedding.videoUrl);

  const hasHeroMedia = Boolean(wedding.videoUrl) || Boolean(posterUrl);

  const hasCustomTrim =
    videoEdit.trimStartSec > 0 || videoEdit.trimEndSec !== null;

  // Initialize muted baseline before user open gesture without overriding unmuted playback afterwards
  useEffect(() => {
    const video = heroVideoRef.current;
    if (!video) return;
    video.playsInline = true;
    video.setAttribute('webkit-playsinline', 'true');
    video.setAttribute('playsinline', 'true');
    video.defaultMuted = true;
    video.muted = true;
  }, [heroVideoRef, wedding.videoUrl]);

  // Apply playbackRate & iOS inline attribute whenever video or playbackRate changes
  useEffect(() => {
    const video = heroVideoRef.current;
    if (!video) return;
    video.playsInline = true;
    video.setAttribute('webkit-playsinline', 'true');
    video.setAttribute('playsinline', 'true');
    video.playbackRate = videoEdit.playbackRate || 1;
  }, [heroVideoRef, videoEdit.playbackRate, wedding.videoUrl, usingRealVideo]);

  // Seek smoothly whenever trimStartSec / trimEndSec change (including Live Preview)
  useEffect(() => {
    const video = heroVideoRef.current;
    if (!video || video.readyState < 1) return;

    const { safeStart, safeEnd } = getSafeTrimBounds(
      video.duration,
      videoEdit.trimStartSec,
      videoEdit.trimEndSec,
    );

    if (
      video.currentTime < safeStart - 0.1 ||
      (safeEnd !== null && video.currentTime >= safeEnd)
    ) {
      try {
        video.currentTime = safeStart;
      } catch {
        // ignore seek before ready
      }
    }
  }, [
    heroVideoRef,
    videoEdit.trimStartSec,
    videoEdit.trimEndSec,
    wedding.videoUrl,
  ]);

  const handleVideoLoadedMetadata = useCallback(() => {
    const video = heroVideoRef.current;
    if (!video) return;
    const { safeStart } = getSafeTrimBounds(
      video.duration,
      videoEdit.trimStartSec,
      videoEdit.trimEndSec,
    );
    if (safeStart > 0) {
      try {
        video.currentTime = safeStart;
      } catch {
        // ignore
      }
    }
    video.playbackRate = videoEdit.playbackRate || 1;
    if (!shouldAutoPlay && !video.paused) {
      video.pause();
    }
  }, [
    heroVideoRef,
    shouldAutoPlay,
    videoEdit.playbackRate,
    videoEdit.trimEndSec,
    videoEdit.trimStartSec,
  ]);

  const handleVideoTimeUpdate = useCallback(() => {
    const video = heroVideoRef.current;
    if (!video) return;
    const { safeStart, safeEnd } = getSafeTrimBounds(
      video.duration,
      videoEdit.trimStartSec,
      videoEdit.trimEndSec,
    );

    if (safeEnd !== null && video.currentTime >= safeEnd) {
      video.currentTime = safeStart;
      if (video.paused) {
        video.play().catch(() => {});
      }
      return;
    }

    if (safeStart > 0 && video.currentTime < safeStart - 0.25) {
      video.currentTime = safeStart;
    }
  }, [heroVideoRef, videoEdit.trimEndSec, videoEdit.trimStartSec]);

  const handleVideoEnded = useCallback(() => {
    const video = heroVideoRef.current;
    if (!video) return;
    const { safeStart } = getSafeTrimBounds(
      video.duration,
      videoEdit.trimStartSec,
      videoEdit.trimEndSec,
    );
    video.currentTime = safeStart;
    video.play().catch(() => {});
  }, [heroVideoRef, videoEdit.trimEndSec, videoEdit.trimStartSec]);

  // Animated Ken Burns + golden bokeh fallback canvas with posterCrop support (only when no video and a poster exists)
  useEffect(() => {
    if (!sectionVisibility.heroVideo || shouldShowVideoElement || !posterUrl) return;
    const canvas = demoCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const particles: BokehParticle[] = Array.from({ length: 24 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 2 + Math.random() * 6.5,
      speedY: 0.00025 + Math.random() * 0.0005,
      drift: (Math.random() - 0.5) * 0.00028,
      alpha: 0.16 + Math.random() * 0.34,
      phase: Math.random() * Math.PI * 2,
    }));

    const posterImg = new Image();
    posterImg.src = posterUrl;

    const cropZoom = Math.max(1, Math.min(3, posterCrop.zoom || 1));
    const cropFocalX = Math.max(0, Math.min(100, posterCrop.focalX ?? 50)) / 100;
    const cropFocalY = Math.max(0, Math.min(100, posterCrop.focalY ?? 50)) / 100;
    const cropRotation = posterCrop.rotation || 0;
    const isQuarterTurn = cropRotation === 90 || cropRotation === 270;

    let rafId = 0;
    const renderFrame = (now: number) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const cw = Math.round(rect.width * dpr);
        const ch = Math.round(rect.height * dpr);
        if (canvas.width !== cw || canvas.height !== ch) {
          canvas.width = cw;
          canvas.height = ch;
        }

        const t = (now || 0) * 0.001;
        ctx.clearRect(0, 0, cw, ch);

        if (posterImg.complete && posterImg.naturalWidth > 0) {
          const kbZoom = 1.03 + 0.045 * (0.5 + 0.5 * Math.sin(t * 0.28));
          const totalZoom = cropZoom * kbZoom;
          const rotBoxW = isQuarterTurn ? ch : cw;
          const rotBoxH = isQuarterTurn ? cw : ch;
          const imgAspect = posterImg.naturalWidth / posterImg.naturalHeight;
          const boxAspect = rotBoxW / rotBoxH;

          let drawW: number;
          let drawH: number;
          if (imgAspect > boxAspect) {
            drawH = rotBoxH * totalZoom;
            drawW = drawH * imgAspect;
          } else {
            drawW = rotBoxW * totalZoom;
            drawH = drawW / imgAspect;
          }

          const driftFactor = 0.08 * Math.sin(t * 0.22);
          const effectiveFocalX = Math.max(0, Math.min(1, cropFocalX + driftFactor));
          const baseX = (rotBoxW - drawW) * effectiveFocalX;
          const baseY = (rotBoxH - drawH) * cropFocalY;

          const drawX = Math.min(0, Math.max(rotBoxW - drawW, baseX)) - rotBoxW / 2;
          const drawY = Math.min(0, Math.max(rotBoxH - drawH, baseY)) - rotBoxH / 2;

          ctx.save();
          ctx.translate(cw / 2, ch / 2);
          if (cropRotation !== 0) {
            ctx.rotate((cropRotation * Math.PI) / 180);
          }
          ctx.drawImage(posterImg, drawX, drawY, drawW, drawH);
          ctx.restore();

          const vignette = ctx.createRadialGradient(
            cw * 0.5,
            ch * 0.45,
            cw * 0.1,
            cw * 0.5,
            ch * 0.5,
            cw * 0.8,
          );
          vignette.addColorStop(0, 'rgba(255, 240, 220, 0.05)');
          vignette.addColorStop(1, 'rgba(42, 28, 18, 0.24)');
          ctx.fillStyle = vignette;
          ctx.fillRect(0, 0, cw, ch);
        } else {
          const bgGrad = ctx.createLinearGradient(0, 0, cw, ch);
          bgGrad.addColorStop(0, '#5a4637');
          bgGrad.addColorStop(1, '#32251c');
          ctx.fillStyle = bgGrad;
          ctx.fillRect(0, 0, cw, ch);
        }

        for (const p of particles) {
          p.y -= p.speedY;
          p.x += p.drift;
          if (p.y < -0.05) p.y = 1.05;
          if (p.x < -0.05) p.x = 1.05;
          if (p.x > 1.05) p.x = -0.05;

          const twinkle = 0.65 + 0.35 * Math.sin(t * 1.8 + p.phase);
          const px = p.x * cw;
          const py = p.y * ch;
          const rad = p.r * dpr;

          const g = ctx.createRadialGradient(px, py, 0, px, py, rad * 2.2);
          g.addColorStop(0, `rgba(255, 236, 195, ${p.alpha * twinkle})`);
          g.addColorStop(1, 'rgba(255, 236, 195, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(px, py, rad * 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [
    posterCrop.focalX,
    posterCrop.focalY,
    posterCrop.rotation,
    posterCrop.zoom,
    posterUrl,
    sectionVisibility.heroVideo,
    usingRealVideo,
  ]);

  if (!sectionVisibility.hero) {
    return null;
  }

  const couple = getCoupleLabels(wedding, nameLang);
  const dateInfo = formatWeddingDate(wedding.eventDateIso);
  const isEn = nameLang === 'en';

  const floralArchUrl =
    effectiveThemeConfig.assets.floralArchUrl || '/assets/floral-arch-left.png';
  const floralCornerUrl =
    effectiveThemeConfig.assets.floralCornerUrl ||
    '/assets/floral-corner-left.png';
  const archStyle = effectiveThemeConfig.ornaments.archStyle;
  const dividerStyle = effectiveThemeConfig.ornaments.dividerStyle;
  const archOpacity = effectiveThemeConfig.ornaments.heroArchOpacity;

  const heightModeClass = `hero-video-stage--${videoEdit.heroHeightMode || 'standard'}`;

  return (
    <section className="hero-card" aria-label="بطاقة الدعوة الرئيسية">
      {sectionVisibility.heroVideo && hasHeroMedia && (
        <div className={`hero-video-stage ${heightModeClass}`}>
          <div
            className={`hero-video-mask ${
              effectiveThemeConfig.ornaments.videoArchMaskEnabled
                ? 'has-arch-mask'
                : ''
            }`}
            style={{ background: 'var(--bg-ivory)' }}
          >
            {shouldShowVideoElement && (
              <video
                ref={heroVideoRef}
                key={wedding.videoUrl}
                src={wedding.videoUrl ?? undefined}
                poster={posterUrl ?? undefined}
                className="hero-video"
                loop={!hasCustomTrim}
                playsInline
                disablePictureInPicture
                preload="auto"
                onLoadedMetadata={handleVideoLoadedMetadata}
                onLoadedData={onVideoLoaded}
                onCanPlay={onVideoLoaded}
                onPlaying={onVideoPlaying}
                onPause={onVideoPaused}
                onTimeUpdate={handleVideoTimeUpdate}
                onEnded={handleVideoEnded}
                onError={onVideoError}
                style={{
                  opacity: 1,
                  objectPosition: `${videoEdit.focalX}% ${videoEdit.focalY}%`,
                  transformOrigin: `${videoEdit.focalX}% ${videoEdit.focalY}%`,
                  transform: `${videoTransformCss} translateZ(0)`,
                  filter: videoFilterCss,
                }}
                {...({
                  'webkit-playsinline': 'true',
                  'x-webkit-airplay': 'allow',
                } as Record<string, string>)}
              />
            )}

            {shouldShowVideoElement && shouldAutoPlay && needsTapToPlay && (
              <button
                type="button"
                onClick={onRetryVideoPlay}
                className="absolute inset-0 z-[3] flex cursor-pointer items-center justify-center bg-black/25 backdrop-blur-[1px] transition hover:bg-black/30"
                aria-label="اضغط لتشغيل الفيديو"
              >
                <span className="inline-flex items-center gap-2 rounded-full border border-white/50 bg-black/60 px-4 py-2 text-xs font-bold text-white shadow-lg backdrop-blur-md">
                  <svg
                    className="h-4 w-4 fill-current"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <polygon points="6,4 20,12 6,20" />
                  </svg>
                  <span>اضغط لتشغيل الفيديو والصوت</span>
                </span>
              </button>
            )}

            {!shouldShowVideoElement && posterUrl && (
              <canvas
                ref={demoCanvasRef}
                className="demo-video-canvas"
                aria-hidden="true"
              />
            )}
          </div>

          <div className="hero-video-arch-feather" aria-hidden="true" />

          {sectionVisibility.heroFloralArch && archStyle !== 'none' && (
            <>
              {archStyle === 'floral' && floralArchUrl && (
                <>
                  <img
                    src={floralArchUrl}
                    className="floral-arch floral-arch-left"
                    alt=""
                    aria-hidden="true"
                  />
                  <img
                    src={floralArchUrl}
                    className="floral-arch floral-arch-right"
                    alt=""
                    aria-hidden="true"
                  />
                </>
              )}
              {archStyle === 'geometric' && (
                <GeometricArchOverlay opacity={archOpacity} />
              )}
              {archStyle === 'minimal' && (
                <svg
                  className="pointer-events-none absolute inset-x-0 bottom-0 z-[4] h-16 w-full"
                  viewBox="0 0 460 64"
                  preserveAspectRatio="none"
                  fill="none"
                  style={{ opacity: archOpacity, color: 'var(--champagne)' }}
                  aria-hidden="true"
                >
                  <path
                    d="M0 60 Q230 6 460 60"
                    stroke="currentColor"
                    strokeWidth="1.2"
                  />
                </svg>
              )}
            </>
          )}
        </div>
      )}

      <div className="hero-details">
        <div className="couple-names-block">
          <div className="couple-amp-center">&amp;</div>
          <div className="couple-names-row" dir={isEn ? 'ltr' : 'rtl'}>
            <span className="couple-name couple-name-groom">{couple.groom}</span>
            <span className="couple-name-spacer" aria-hidden="true" />
            <span className="couple-name couple-name-bride">{couple.bride}</span>
          </div>
        </div>

        {sectionVisibility.heroSaveTheDate && (
          <p className="save-the-date-title" dir="ltr">
            {contentConfig.saveTheDateText || 'SAVE THE DATE.'}
          </p>
        )}

        <OrnateDivider style={dividerStyle} />

        {sectionVisibility.heroDateGrid && (
          <div className="date-columns">
            <div className="date-col date-col-side">
              <span className="date-side-primary">
                {isEn ? dateInfo.dayNameEn : dateInfo.dayNameAr}
              </span>
              <span className="date-side-sub">
                {isEn ? dateInfo.timeEn : dateInfo.timeAr}
              </span>
            </div>

            <div className="date-vline" aria-hidden="true" />

            <div className="date-col date-col-center">
              <span className="date-day-num">{dateInfo.dayNumber}</span>
              <span className="date-month-label">
                {isEn ? dateInfo.monthEn : dateInfo.monthAr}
              </span>
            </div>

            <div className="date-vline" aria-hidden="true" />

            <div className="date-col date-col-side">
              <span className="date-year-num">{dateInfo.year}</span>
            </div>
          </div>
        )}

        <OrnateDivider style={dividerStyle} inverted />

        {sectionVisibility.heroLocationPin && (
          <a
            className="hero-location-link"
            href={wedding.googleMapsUrl || '#detailsSection'}
            target={previewMode ? undefined : '_blank'}
            rel={previewMode ? undefined : 'noopener noreferrer'}
            onClick={(e) => {
              if (previewMode) e.preventDefault();
            }}
            aria-label="اضغط لفتح موقع الفرح على خرائط جوجل"
          >
            <span className="location-pin-svg" aria-hidden="true">
              <svg viewBox="0 0 44 52" fill="none">
                <path
                  d="M22 4C14.82 4 9 9.82 9 17c0 8.8 11.1 19.35 12.22 20.38a1.15 1.15 0 0 0 1.56 0C23.9 36.35 35 25.8 35 17 35 9.82 29.18 4 22 4Z"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                />
                <circle
                  cx="22"
                  cy="16.5"
                  r="4.6"
                  stroke="currentColor"
                  strokeWidth="2.3"
                />
                <ellipse
                  cx="22"
                  cy="43.5"
                  rx="12.5"
                  ry="4.5"
                  stroke="currentColor"
                  strokeWidth="2.3"
                />
              </svg>
            </span>
            <span className="hero-venue-name">{wedding.venueName}</span>
            <span className="hero-venue-area">{wedding.venueArea}</span>
            <span className="hero-map-cta">اضغط لعرض الاتجاهات على الخريطة ↗</span>
          </a>
        )}
      </div>

      {floralCornerUrl &&
        effectiveThemeConfig.ornaments.cornerFloralsOpacity > 0 && (
          <>
            <img
              src={floralCornerUrl}
              className="floral-corner floral-corner-left"
              alt=""
              aria-hidden="true"
            />
            <img
              src={floralCornerUrl}
              className="floral-corner floral-corner-right"
              alt=""
              aria-hidden="true"
            />
          </>
        )}

      {sectionVisibility.heroScrollCue && (
        <a
          href="#detailsSection"
          className="scroll-cue"
          aria-label="مرّر للأسفل لمشاهدة باقي التفاصيل"
        >
          <span>مرّر للأسفل للتفاصيل</span>
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            aria-hidden="true"
          >
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </a>
      )}
    </section>
  );
}
