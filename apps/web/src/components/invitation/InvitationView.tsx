'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  DEFAULT_SECTION_ORDER,
  IntroStyleSchema,
  NameLanguageSchema,
  type IntroStyle,
  type PublicGuest,
  type ResolvedWeddingPayload,
  type SectionId,
} from '@re/shared';
import { ThemeProvider } from '@/components/theme-engine/ThemeProvider';
import { fetchLiveWeddingUpdate } from '@/lib/public-api';
import { useSmartMedia } from './useSmartMedia';
import { EffectsLayer } from './EffectsLayer';
import { IntroOverlay } from './IntroOverlay';
import { HeroCard } from './HeroCard';
import { VerseSection } from './VerseSection';
import { FamiliesSection } from './FamiliesSection';
import { PoetrySection } from './PoetrySection';
import { CountdownSection } from './CountdownSection';
import { ScheduleSection } from './ScheduleSection';
import { GallerySection } from './GallerySection';
import { NotesSection } from './NotesSection';
import { WishesSection } from './WishesSection';
import { RsvpSection } from './RsvpSection';
import { FooterSection } from './FooterSection';

export interface InvitationViewProps {
  wedding: ResolvedWeddingPayload;
  guest?: PublicGuest | null;
  previewMode?: boolean;
  forceOpened?: boolean;
  overrideIntroStyle?: IntroStyle;
}

export function InvitationView({
  wedding,
  guest,
  previewMode = false,
  forceOpened = false,
  overrideIntroStyle,
}: InvitationViewProps): React.JSX.Element {
  const [liveWedding, setLiveWedding] = useState<ResolvedWeddingPayload>(wedding);
  const inFlightRefreshRef = useRef<boolean>(false);
  const lastFocusRefreshAtRef = useRef<number>(0);

  useEffect(() => {
    setLiveWedding(wedding);
  }, [wedding]);

  const effectiveGuest = useMemo<PublicGuest | null>(() => {
    if (liveWedding.guest) return liveWedding.guest;
    return guest ?? null;
  }, [guest, liveWedding.guest]);

  const refreshLiveWedding = useCallback(
    async (targetSlugOverride?: string) => {
      if (previewMode || inFlightRefreshRef.current) return;
      inFlightRefreshRef.current = true;
      try {
        const searchParams =
          typeof window !== 'undefined'
            ? new URLSearchParams(window.location.search)
            : null;
        const themeSlug = searchParams?.get('theme') || null;
        const introQuery = searchParams?.get('intro') || undefined;
        const langQuery = searchParams?.get('lang') || undefined;

        const targetSlug = targetSlugOverride || liveWedding.slug;
        const inviteCode =
          guest?.inviteCode && guest.inviteCode.toUpperCase() !== 'GUEST'
            ? guest.inviteCode
            : null;

        const fresh = await fetchLiveWeddingUpdate(targetSlug, {
          inviteCode,
          themeSlug,
        });
        if (!fresh) return;

        const parsedIntro = IntroStyleSchema.safeParse(introQuery);
        const parsedLang = NameLanguageSchema.safeParse(langQuery);

        setLiveWedding({
          ...fresh,
          defaultIntroStyle: parsedIntro.success
            ? parsedIntro.data
            : fresh.defaultIntroStyle,
          nameLanguage: parsedLang.success
            ? parsedLang.data
            : fresh.nameLanguage,
        });
      } finally {
        inFlightRefreshRef.current = false;
      }
    },
    [guest?.inviteCode, liveWedding.slug, previewMode],
  );

  // Live sync across tabs & return-from-admin focus/visibility (disabled in previewMode)
  useEffect(() => {
    if (previewMode || typeof window === 'undefined') return;

    const triggerThrottledRefresh = () => {
      const now = Date.now();
      if (now - lastFocusRefreshAtRef.current < 800) return;
      lastFocusRefreshAtRef.current = now;
      void refreshLiveWedding();
    };

    const handleFocus = () => {
      triggerThrottledRefresh();
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        triggerThrottledRefresh();
      }
    };

    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        channel = new BroadcastChannel('re-wedding-sync');
        channel.onmessage = (event: MessageEvent) => {
          const data = event.data as
            | { type?: string; slug?: string; previousSlug?: string }
            | undefined;
          if (!data || data.type !== 'wedding-updated') return;

          const incomingSlug = data.slug;
          const matchesCurrent =
            !incomingSlug ||
            incomingSlug === liveWedding.slug ||
            data.previousSlug === liveWedding.slug ||
            window.location.pathname === '/';

          if (matchesCurrent) {
            void refreshLiveWedding(incomingSlug || liveWedding.slug);
          }
        };
      } catch {
        // ignore BroadcastChannel failures in restricted webviews
      }
    }

    return () => {
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (channel) {
        channel.close();
      }
    };
  }, [liveWedding.slug, previewMode, refreshLiveWedding]);

  const introStyle: IntroStyle =
    overrideIntroStyle ?? liveWedding.defaultIntroStyle ?? 'floral';
  const showIntro = Boolean(liveWedding.sectionVisibility.intro);

  const [isOpened, setIsOpened] = useState<boolean>(
    () => forceOpened || !showIntro,
  );
  const [isOpening, setIsOpening] = useState<boolean>(false);
  const [openBurstNonce, setOpenBurstNonce] = useState<number>(0);

  // Sync with forceOpened or intro visibility toggles in Admin Live Preview
  useEffect(() => {
    if (forceOpened || !showIntro) {
      setIsOpened(true);
      setIsOpening(false);
    } else if (previewMode) {
      setIsOpened(false);
      setIsOpening(false);
    }
  }, [forceOpened, showIntro, previewMode]);

  // Lock body scroll only on real full-page invitation view (never inside previewMode)
  useEffect(() => {
    if (previewMode) return;
    if (!isOpened && showIntro) {
      document.body.classList.add('intro-locked');
    } else {
      document.body.classList.remove('intro-locked');
    }
    return () => {
      document.body.classList.remove('intro-locked');
    };
  }, [isOpened, previewMode, showIntro]);

  const shouldPlayVideo = isOpened || isOpening;

  const media = useSmartMedia({
    videoUrl: liveWedding.videoUrl,
    musicUrl: liveWedding.musicUrl,
    audioMode: liveWedding.audioMode,
    effectsConfig: liveWedding.effectsConfig,
    themeAssets: liveWedding.effectiveThemeConfig.assets,
    canPlayPopSound: liveWedding.effectiveFeatures.popSoundEffect,
    canUseCustomMusic: liveWedding.effectiveFeatures.customMusic,
    shouldAutoPlayVideo: shouldPlayVideo,
    videoEdit: liveWedding.contentConfig.videoEdit,
  });

  const handleOpenInvitation = useCallback(() => {
    if (isOpening || isOpened) return;
    setIsOpening(true);
    setOpenBurstNonce((n) => n + 1);
    media.playOnOpenGesture();

    window.setTimeout(() => {
      setIsOpened(true);
      setIsOpening(false);
    }, 880);
  }, [isOpening, isOpened, media]);

  const handleReplayIntro = useCallback(() => {
    setIsOpened(false);
    setIsOpening(false);
  }, []);

  const guestDisplayName =
    effectiveGuest?.displayName ||
    liveWedding.contentConfig.rsvp.defaultGuestFallback ||
    'ضيفنا الكريم';

  const orderedSections = useMemo(() => {
    const raw =
      liveWedding.sectionOrder && liveWedding.sectionOrder.length > 0
        ? liveWedding.sectionOrder
        : DEFAULT_SECTION_ORDER;
    const seen = new Set<SectionId>();
    const unique: SectionId[] = [];
    for (const id of raw) {
      if (!seen.has(id)) {
        seen.add(id);
        unique.push(id);
      }
    }
    for (const id of DEFAULT_SECTION_ORDER) {
      if (!seen.has(id)) {
        seen.add(id);
        unique.push(id);
      }
    }
    return unique;
  }, [liveWedding.sectionOrder]);

  const backdropUrl = liveWedding.effectiveThemeConfig.assets.backdropTextureUrl;
  const shellBgStyle = backdropUrl
    ? { backgroundImage: `url('${backdropUrl}')` }
    : undefined;

  const showMusicToggle =
    isOpened &&
    liveWedding.sectionVisibility.musicToggle &&
    liveWedding.audioMode !== 'muted' &&
    media.activeAudioSource !== 'none';

  const renderSection = (sectionId: SectionId): React.ReactNode => {
    switch (sectionId) {
      case 'verse':
        return (
          <VerseSection
            key="verse"
            wedding={liveWedding}
            previewMode={previewMode}
          />
        );
      case 'families':
        return (
          <FamiliesSection
            key="families"
            wedding={liveWedding}
            nameLang={liveWedding.nameLanguage}
            previewMode={previewMode}
          />
        );
      case 'poetry':
        return (
          <PoetrySection
            key="poetry"
            wedding={liveWedding}
            previewMode={previewMode}
          />
        );
      case 'countdown':
        return (
          <CountdownSection
            key="countdown"
            wedding={liveWedding}
            previewMode={previewMode}
          />
        );
      case 'schedule':
        return (
          <ScheduleSection
            key="schedule"
            wedding={liveWedding}
            previewMode={previewMode}
          />
        );
      case 'gallery':
        return (
          <GallerySection
            key="gallery"
            wedding={liveWedding}
            previewMode={previewMode}
          />
        );
      case 'notes':
        return (
          <NotesSection
            key="notes"
            wedding={liveWedding}
            previewMode={previewMode}
          />
        );
      case 'wishes':
        return (
          <WishesSection
            key="wishes"
            wedding={liveWedding}
            guest={effectiveGuest}
            previewMode={previewMode}
          />
        );
      case 'rsvp':
        return (
          <RsvpSection
            key="rsvp"
            wedding={liveWedding}
            guest={effectiveGuest}
            previewMode={previewMode}
          />
        );
      case 'footer':
        return (
          <FooterSection
            key="footer"
            wedding={liveWedding}
            nameLang={liveWedding.nameLanguage}
            previewMode={previewMode}
          />
        );
      default:
        return null;
    }
  };

  return (
    <ThemeProvider
      themeConfig={liveWedding.effectiveThemeConfig}
      className={[
        liveWedding.nameLanguage === 'en' ? 'lang-en' : '',
        previewMode ? 'wedding-preview-scope' : '',
        previewMode && !isOpened && showIntro ? 'is-locked' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {/* Hidden seamless background music audio element */}
      <audio
        ref={media.bgAudioRef}
        src={media.resolvedMusicUrl ?? undefined}
        loop
        preload="auto"
        playsInline
      />

      {/* Desktop blurred ambient backdrop (disabled in previewMode) */}
      {!previewMode && (
        <div
          className="desktop-backdrop"
          style={shellBgStyle}
          aria-hidden="true"
        />
      )}

      {/* Red Falling Roses + Twin Bottom Confetti Cannons */}
      <EffectsLayer
        effectsConfig={liveWedding.effectsConfig}
        canShowRoses={liveWedding.effectiveFeatures.fallingRosesEffect}
        canShowConfetti={liveWedding.effectiveFeatures.confettiEffect}
        isOpened={isOpened}
        openBurstNonce={openBurstNonce}
        previewMode={previewMode}
      />

      {/* 3-Style Intro Overlay (Floral / Wax-Seal Envelope / Ribbon Giftbox) */}
      {showIntro && (
        <IntroOverlay
          wedding={liveWedding}
          introStyle={introStyle}
          nameLang={liveWedding.nameLanguage}
          guestName={guestDisplayName}
          isOpening={isOpening}
          isDismissed={isOpened}
          onOpen={handleOpenInvitation}
        />
      )}

      {/* Main Mobile-First Luxury Silk Column */}
      <main className="invitation-shell" style={shellBgStyle}>
        {previewMode && showIntro && isOpened && !forceOpened && (
          <button
            type="button"
            onClick={handleReplayIntro}
            className="absolute top-3 right-3 z-40 inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-bold shadow-md backdrop-blur-md transition hover:scale-105"
            style={{
              borderColor:
                'color-mix(in srgb, var(--champagne) 55%, transparent)',
              backgroundColor: 'var(--surface-glass)',
              color: 'var(--espresso)',
            }}
          >
            <RotateCcw className="h-3 w-3" />
            <span>إعادة فتح الغلاف</span>
          </button>
        )}

        <HeroCard
          wedding={liveWedding}
          nameLang={liveWedding.nameLanguage}
          heroVideoRef={media.heroVideoRef}
          usingRealVideo={media.usingRealVideo}
          needsTapToPlay={media.needsTapToPlay}
          onVideoLoaded={media.handleVideoLoaded}
          onVideoError={media.handleVideoError}
          onVideoPlaying={media.handleVideoPlaying}
          onVideoPaused={media.handleVideoPaused}
          onRetryVideoPlay={media.retryVideoPlay}
          shouldAutoPlay={shouldPlayVideo}
          previewMode={previewMode}
        />

        <div id="detailsSection" className="details-flow">
          {orderedSections.map((sectionId) => renderSection(sectionId))}
        </div>
      </main>

      {/* Floating Music / Video Audio Toggle Button */}
      {showMusicToggle && (
        <button
          type="button"
          onClick={media.toggleSound}
          className={`music-toggle ${media.isMuted || !media.isPlaying ? 'is-muted' : ''}`}
          aria-label="تشغيل أو إيقاف الصوت"
          title="كتم / تشغيل الصوت"
        >
          <span className="eq-bars" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
          </span>
          <svg
            className="mute-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            aria-hidden="true"
          >
            <path d="M11 5L6 9H2v6h4l5 4V5z" />
            <line x1="22" y1="9" x2="16" y2="15" />
            <line x1="16" y1="9" x2="22" y2="15" />
          </svg>
          <span>
            {media.isMuted || !media.isPlaying ? 'مكتوم' : 'شغّال'}
          </span>
        </button>
      )}
    </ThemeProvider>
  );
}
