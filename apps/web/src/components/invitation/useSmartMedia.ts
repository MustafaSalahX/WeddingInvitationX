'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  DEFAULT_VIDEO_EDIT_CONFIG,
  type AudioMode,
  type EffectsConfig,
  type ThemeAssets,
  type VideoEditConfig,
} from '@re/shared';

interface UseSmartMediaOptions {
  videoUrl: string | null;
  musicUrl: string | null;
  audioMode: AudioMode;
  effectsConfig: EffectsConfig;
  themeAssets: ThemeAssets;
  canPlayPopSound: boolean;
  canUseCustomMusic: boolean;
  shouldAutoPlayVideo?: boolean;
  videoEdit?: Partial<VideoEditConfig> | null;
}

export interface SmartMediaController {
  bgAudioRef: React.RefObject<HTMLAudioElement | null>;
  heroVideoRef: React.RefObject<HTMLVideoElement | null>;
  isPlaying: boolean;
  isMuted: boolean;
  usingRealVideo: boolean;
  activeAudioSource: 'music' | 'video' | 'none';
  handleVideoLoaded: () => void;
  handleVideoError: () => void;
  playOnOpenGesture: () => void;
  toggleSound: () => void;
}

export function useSmartMedia({
  videoUrl,
  musicUrl,
  audioMode,
  effectsConfig,
  themeAssets,
  canPlayPopSound,
  canUseCustomMusic,
  shouldAutoPlayVideo = true,
  videoEdit,
}: UseSmartMediaOptions): SmartMediaController {
  const effectiveVideoEdit: VideoEditConfig = {
    ...DEFAULT_VIDEO_EDIT_CONFIG,
    ...(videoEdit ?? {}),
  };
  const bgAudioRef = useRef<HTMLAudioElement | null>(null);
  const heroVideoRef = useRef<HTMLVideoElement | null>(null);
  const fadeTimerRef = useRef<number | null>(null);
  const popAudioRef = useRef<HTMLAudioElement | null>(null);
  const shouldAutoPlayVideoRef = useRef<boolean>(shouldAutoPlayVideo);
  shouldAutoPlayVideoRef.current = shouldAutoPlayVideo;

  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(audioMode === 'muted');
  const [usingRealVideo, setUsingRealVideo] = useState(false);

  const resolvedMusicUrl = (() => {
    if (!canUseCustomMusic) {
      return themeAssets.defaultMusicUrl || null;
    }
    if (musicUrl && musicUrl.trim().length > 0) {
      return musicUrl.trim();
    }
    if (audioMode === 'music_priority') {
      return themeAssets.defaultMusicUrl || null;
    }
    return null;
  })();

  const activeAudioSource: 'music' | 'video' | 'none' = (() => {
    if (audioMode === 'muted') return 'none';
    if (
      audioMode === 'video_audio_only' ||
      (audioMode === 'video_audio_fallback' && !resolvedMusicUrl)
    ) {
      return videoUrl ? 'video' : resolvedMusicUrl ? 'music' : 'none';
    }
    return resolvedMusicUrl ? 'music' : 'none';
  })();

  const clearFadeTimer = useCallback(() => {
    if (fadeTimerRef.current !== null) {
      window.clearInterval(fadeTimerRef.current);
      fadeTimerRef.current = null;
    }
  }, []);

  const fadeVolume = useCallback(
    (el: HTMLMediaElement, targetVol = 0.85, durationMs = 1100) => {
      clearFadeTimer();
      el.volume = 0.02;
      const steps = 22;
      const stepMs = durationMs / steps;
      let count = 0;
      fadeTimerRef.current = window.setInterval(() => {
        count += 1;
        el.volume = Math.min(targetVol, (count / steps) * targetVol);
        if (count >= steps) {
          clearFadeTimer();
        }
      }, stepMs);
    },
    [clearFadeTimer],
  );

  // Reset or sync video tracking whenever videoUrl changes (handles cached/SSR-ready videos)
  useEffect(() => {
    const video = heroVideoRef.current;
    if (videoUrl && video && video.readyState >= 2) {
      setUsingRealVideo(true);
    } else {
      setUsingRealVideo(false);
    }
  }, [videoUrl]);

  // Preload pop sound URL cleanly
  useEffect(() => {
    const src =
      effectsConfig.popSoundUrl ||
      themeAssets.popSoundUrl ||
      '/assets/pop-sound.wav';
    if (!src) return;
    const audio = new Audio(src);
    audio.preload = 'auto';
    popAudioRef.current = audio;
    return () => {
      audio.pause();
      popAudioRef.current = null;
    };
  }, [effectsConfig.popSoundUrl, themeAssets.popSoundUrl]);

  // Keep audio/video routing aligned if mode or source changes after opening
  useEffect(() => {
    const bgAudio = bgAudioRef.current;
    const video = heroVideoRef.current;

    if (audioMode === 'muted') {
      if (bgAudio) bgAudio.pause();
      if (video) video.muted = true;
      setIsPlaying(false);
      setIsMuted(true);
      return;
    }

    if (activeAudioSource === 'video' && video) {
      if (bgAudio && !bgAudio.paused) bgAudio.pause();
      if (isPlaying) {
        video.muted = isMuted;
      }
    } else if (activeAudioSource === 'music' && video) {
      video.muted = true;
    }
  }, [audioMode, activeAudioSource, isMuted, isPlaying]);

  // Cleanup on unmount (e.g. closing Theme Preview modal)
  useEffect(() => {
    return () => {
      clearFadeTimer();
      if (bgAudioRef.current) {
        bgAudioRef.current.pause();
      }
      if (popAudioRef.current) {
        popAudioRef.current.pause();
      }
    };
  }, [clearFadeTimer]);

  const getSafeStartSec = useCallback(
    (video: HTMLVideoElement): number => {
      const duration = video.duration;
      return Number.isFinite(duration) && duration > 0
        ? Math.max(
            0,
            Math.min(
              effectiveVideoEdit.trimStartSec,
              Math.max(0, duration - 0.2),
            ),
          )
        : Math.max(0, effectiveVideoEdit.trimStartSec);
    },
    [effectiveVideoEdit.trimStartSec],
  );

  // Sync play/pause whenever shouldAutoPlayVideo changes (e.g. intro dismissed/replayed or forceOpened)
  useEffect(() => {
    const video = heroVideoRef.current;
    if (!video || !videoUrl) return;
    const safeStart = getSafeStartSec(video);
    if (shouldAutoPlayVideo) {
      if (video.paused) {
        if (Math.abs(video.currentTime - safeStart) > 0.25 && video.readyState >= 1) {
          try {
            video.currentTime = safeStart;
          } catch {
            // ignore seek errors before metadata ready
          }
        }
        video.playbackRate = effectiveVideoEdit.playbackRate || 1;
        video.play().catch(() => {});
      }
    } else {
      if (!video.paused) {
        video.pause();
      }
      if (video.readyState >= 1) {
        try {
          video.currentTime = safeStart;
        } catch {
          // ignore
        }
      }
    }
  }, [
    effectiveVideoEdit.playbackRate,
    getSafeStartSec,
    shouldAutoPlayVideo,
    videoUrl,
  ]);

  const handleVideoLoaded = useCallback(() => {
    setUsingRealVideo(true);
    const video = heroVideoRef.current;
    if (!video) return;
    const safeStart = getSafeStartSec(video);
    if (safeStart > 0 && video.currentTime < safeStart - 0.1) {
      try {
        video.currentTime = safeStart;
      } catch {
        // ignore seek errors before metadata is fully seekable
      }
    }
    video.playbackRate = effectiveVideoEdit.playbackRate || 1;
    if (shouldAutoPlayVideoRef.current) {
      video.play().catch(() => {});
    } else if (!video.paused) {
      video.pause();
    }
  }, [effectiveVideoEdit.playbackRate, getSafeStartSec]);

  const handleVideoError = useCallback(() => {
    setUsingRealVideo(false);
  }, []);

  const playOnOpenGesture = useCallback(() => {
    // 1. Play celebratory pop sound inside user gesture
    if (canPlayPopSound && effectsConfig.popSoundEnabled) {
      const popSrc =
        effectsConfig.popSoundUrl ||
        themeAssets.popSoundUrl ||
        '/assets/pop-sound.wav';
      try {
        const player = popAudioRef.current || new Audio(popSrc);
        player.currentTime = 0;
        player.volume = Math.max(0, Math.min(1, effectsConfig.popSoundVolume));
        player.play().catch(() => {});
      } catch {
        // ignore audio errors
      }
    }

    const bgAudio = bgAudioRef.current;
    const video = heroVideoRef.current;

    // Reset video to safeStart and apply playbackRate synchronously on open click
    if (video && videoUrl) {
      const safeStart = getSafeStartSec(video);
      if (video.readyState >= 1) {
        try {
          video.currentTime = safeStart;
        } catch {
          // ignore seek errors before metadata ready
        }
      }
      video.playbackRate = effectiveVideoEdit.playbackRate || 1;
    }

    // 2. Route audio & video according to audioMode
    if (audioMode === 'muted' || activeAudioSource === 'none') {
      if (bgAudio) bgAudio.pause();
      if (video && videoUrl) {
        video.muted = true;
        video.play().catch(() => {});
      }
      setIsPlaying(false);
      setIsMuted(true);
      return;
    }

    if (activeAudioSource === 'video' && video && videoUrl) {
      if (bgAudio) bgAudio.pause();
      video.muted = false;
      video.volume = 0.05;
      const playPromise = video.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            setIsPlaying(true);
            setIsMuted(false);
            fadeVolume(video, 0.85, 1100);
          })
          .catch(() => {
            // Fall back to muted playback so video still starts visually
            video.muted = true;
            video.play().catch(() => {});
            setIsPlaying(false);
            setIsMuted(true);
          });
      } else {
        setIsPlaying(true);
        setIsMuted(false);
        fadeVolume(video, 0.85, 1100);
      }
      return;
    }

    // Default: play background music & play hero video muted
    if (video && videoUrl) {
      video.muted = true;
      video.play().catch(() => {});
    }

    if (bgAudio && resolvedMusicUrl) {
      if (bgAudio.src !== resolvedMusicUrl && !bgAudio.src.endsWith(resolvedMusicUrl)) {
        bgAudio.src = resolvedMusicUrl;
      }
      bgAudio.volume = 0.02;
      const p = bgAudio.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          setIsPlaying(true);
          setIsMuted(false);
          fadeVolume(bgAudio, 0.85, 1100);
        }).catch(() => {
          setIsPlaying(false);
          setIsMuted(true);
        });
      } else {
        setIsPlaying(true);
        setIsMuted(false);
        fadeVolume(bgAudio, 0.85, 1100);
      }
    }
  }, [
    activeAudioSource,
    audioMode,
    canPlayPopSound,
    effectsConfig.popSoundEnabled,
    effectsConfig.popSoundUrl,
    effectsConfig.popSoundVolume,
    effectiveVideoEdit.playbackRate,
    fadeVolume,
    getSafeStartSec,
    resolvedMusicUrl,
    themeAssets.popSoundUrl,
    videoUrl,
  ]);

  const toggleSound = useCallback(() => {
    const bgAudio = bgAudioRef.current;
    const video = heroVideoRef.current;

    if (audioMode === 'muted') return;

    if (activeAudioSource === 'video' && video) {
      const nextMuted = !video.muted;
      video.muted = nextMuted;
      if (!nextMuted) {
        video.volume = 0.85;
        video.play().catch(() => {});
      }
      setIsMuted(nextMuted);
      setIsPlaying(!nextMuted);
      return;
    }

    if (bgAudio) {
      if (bgAudio.paused) {
        bgAudio
          .play()
          .then(() => {
            bgAudio.volume = 0.85;
            setIsPlaying(true);
            setIsMuted(false);
          })
          .catch(() => {});
      } else {
        bgAudio.pause();
        setIsPlaying(false);
        setIsMuted(true);
      }
    }
  }, [activeAudioSource, audioMode]);

  return {
    bgAudioRef,
    heroVideoRef,
    isPlaying,
    isMuted,
    usingRealVideo,
    activeAudioSource,
    handleVideoLoaded,
    handleVideoError,
    playOnOpenGesture,
    toggleSound,
  };
}
