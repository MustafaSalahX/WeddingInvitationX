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
  resolvedMusicUrl: string | null;
  isPlaying: boolean;
  isMuted: boolean;
  isVideoPlaying: boolean;
  needsTapToPlay: boolean;
  usingRealVideo: boolean;
  activeAudioSource: 'music' | 'video' | 'none';
  handleVideoLoaded: () => void;
  handleVideoError: () => void;
  handleVideoPlaying: () => void;
  handleVideoPaused: () => void;
  playOnOpenGesture: () => void;
  retryVideoPlay: () => void;
  toggleSound: () => void;
}

function ensureInlineVideoAttributes(video: HTMLVideoElement): void {
  video.playsInline = true;
  video.setAttribute('playsinline', 'true');
  video.setAttribute('webkit-playsinline', 'true');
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
  const gestureActiveRef = useRef<boolean>(false);
  const playAttemptIdRef = useRef<number>(0);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(audioMode === 'muted');
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const [needsTapToPlay, setNeedsTapToPlay] = useState(false);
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
    (el: HTMLMediaElement, targetVol = 0.85, durationMs = 750) => {
      clearFadeTimer();
      try {
        el.volume = 0.18;
      } catch {
        // iOS Safari treats HTMLMediaElement.volume as read-only
        return;
      }
      const steps = 15;
      const stepMs = durationMs / steps;
      let count = 0;
      fadeTimerRef.current = window.setInterval(() => {
        count += 1;
        const progress = count / steps;
        try {
          el.volume = Math.min(targetVol, 0.18 + progress * (targetVol - 0.18));
        } catch {
          clearFadeTimer();
          return;
        }
        if (count >= steps) {
          clearFadeTimer();
        }
      }, stepMs);
    },
    [clearFadeTimer],
  );

  // Reset or sync video tracking whenever videoUrl changes
  useEffect(() => {
    const video = heroVideoRef.current;
    setNeedsTapToPlay(false);
    if (videoUrl && video && video.readyState >= 2) {
      setUsingRealVideo(true);
    } else {
      setUsingRealVideo(false);
      setIsVideoPlaying(false);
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
      if (video) {
        video.defaultMuted = true;
        video.muted = true;
      }
      setIsPlaying(false);
      setIsMuted(true);
      return;
    }

    if (gestureActiveRef.current) return;

    if (activeAudioSource === 'video' && video) {
      if (bgAudio && !bgAudio.paused) bgAudio.pause();
      if (isPlaying) {
        video.muted = isMuted;
      }
    } else if (activeAudioSource === 'music' && video) {
      video.defaultMuted = true;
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

  // Sync play/pause whenever shouldAutoPlayVideo changes (without interrupting gesture-unlocked playback)
  useEffect(() => {
    const video = heroVideoRef.current;
    if (!video || !videoUrl) return;
    ensureInlineVideoAttributes(video);

    if (gestureActiveRef.current) {
      return;
    }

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
        // Out-of-gesture play on mobile browsers only succeeds reliably when muted
        if (activeAudioSource !== 'video' || isMuted) {
          video.defaultMuted = true;
          video.muted = true;
        }
        video.playbackRate = effectiveVideoEdit.playbackRate || 1;
        video
          .play()
          .then(() => {
            setIsVideoPlaying(true);
            setNeedsTapToPlay(false);
          })
          .catch(() => {
            // Fall back to muted autoplay if unmuted was blocked, else show tap-to-play
            if (!video.muted) {
              video.defaultMuted = true;
              video.muted = true;
              video
                .play()
                .then(() => {
                  setIsVideoPlaying(true);
                  setIsPlaying(false);
                  setIsMuted(true);
                  setNeedsTapToPlay(false);
                })
                .catch(() => {
                  setIsVideoPlaying(false);
                  setNeedsTapToPlay(true);
                });
            } else {
              setIsVideoPlaying(false);
              setNeedsTapToPlay(true);
            }
          });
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
    activeAudioSource,
    effectiveVideoEdit.playbackRate,
    getSafeStartSec,
    isMuted,
    shouldAutoPlayVideo,
    videoUrl,
  ]);

  // Resume video gracefully if iOS Safari paused it while tab was backgrounded
  useEffect(() => {
    if (typeof document === 'undefined') return;

    const handleVisibilityResume = () => {
      if (document.visibilityState !== 'visible') return;
      const video = heroVideoRef.current;
      if (
        !video ||
        !videoUrl ||
        !shouldAutoPlayVideoRef.current ||
        gestureActiveRef.current ||
        !video.paused
      ) {
        return;
      }
      ensureInlineVideoAttributes(video);
      video
        .play()
        .then(() => {
          setIsVideoPlaying(true);
          setNeedsTapToPlay(false);
        })
        .catch(() => {
          setNeedsTapToPlay(true);
        });
    };

    document.addEventListener('visibilitychange', handleVisibilityResume);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityResume);
    };
  }, [videoUrl]);

  const handleVideoLoaded = useCallback(() => {
    setUsingRealVideo(true);
    const video = heroVideoRef.current;
    if (!video) return;
    ensureInlineVideoAttributes(video);

    if (gestureActiveRef.current || !video.paused) {
      return;
    }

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
      video
        .play()
        .then(() => {
          setIsVideoPlaying(true);
          setNeedsTapToPlay(false);
        })
        .catch(() => {
          setNeedsTapToPlay(true);
        });
    } else if (!video.paused) {
      video.pause();
    }
  }, [effectiveVideoEdit.playbackRate, getSafeStartSec]);

  const handleVideoError = useCallback(() => {
    setUsingRealVideo(false);
    setIsVideoPlaying(false);
  }, []);

  const handleVideoPlaying = useCallback(() => {
    setUsingRealVideo(true);
    setIsVideoPlaying(true);
    setNeedsTapToPlay(false);
  }, []);

  const handleVideoPaused = useCallback(() => {
    const video = heroVideoRef.current;
    if (video && video.ended) return;
    setIsVideoPlaying(false);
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
    const attemptId = ++playAttemptIdRef.current;

    if (video && videoUrl) {
      ensureInlineVideoAttributes(video);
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
        gestureActiveRef.current = true;
        video.defaultMuted = true;
        video.muted = true;
        const p = video.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            if (playAttemptIdRef.current !== attemptId) return;
            gestureActiveRef.current = false;
            setIsVideoPlaying(true);
            setNeedsTapToPlay(false);
          }).catch(() => {
            if (playAttemptIdRef.current !== attemptId) return;
            gestureActiveRef.current = false;
            setIsVideoPlaying(false);
            setNeedsTapToPlay(true);
          });
        } else {
          gestureActiveRef.current = false;
        }
      }
      setIsPlaying(false);
      setIsMuted(true);
      return;
    }

    if (activeAudioSource === 'video' && video && videoUrl) {
      if (bgAudio) bgAudio.pause();
      gestureActiveRef.current = true;
      video.defaultMuted = false;
      video.muted = false;
      try {
        video.volume = 0.18;
      } catch {
        // ignore on read-only iOS volume
      }

      const playPromise = video.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            if (playAttemptIdRef.current !== attemptId) return;
            gestureActiveRef.current = false;
            setIsPlaying(true);
            setIsMuted(false);
            setIsVideoPlaying(true);
            setNeedsTapToPlay(false);
            fadeVolume(video, 0.85, 750);
          })
          .catch(() => {
            if (playAttemptIdRef.current !== attemptId) return;
            // Fallback to muted playback so video still starts visually
            video.defaultMuted = true;
            video.muted = true;
            video
              .play()
              .then(() => {
                if (playAttemptIdRef.current !== attemptId) return;
                gestureActiveRef.current = false;
                setIsPlaying(false);
                setIsMuted(true);
                setIsVideoPlaying(true);
                setNeedsTapToPlay(false);
              })
              .catch(() => {
                if (playAttemptIdRef.current !== attemptId) return;
                gestureActiveRef.current = false;
                setIsPlaying(false);
                setIsMuted(true);
                setIsVideoPlaying(false);
                setNeedsTapToPlay(true);
              });
          });
      } else {
        gestureActiveRef.current = false;
        setIsPlaying(true);
        setIsMuted(false);
        setIsVideoPlaying(true);
        setNeedsTapToPlay(false);
        fadeVolume(video, 0.85, 750);
      }
      return;
    }

    // Default: play background music & play hero video muted
    if (video && videoUrl) {
      gestureActiveRef.current = true;
      video.defaultMuted = true;
      video.muted = true;
      video
        .play()
        .then(() => {
          if (playAttemptIdRef.current !== attemptId) return;
          gestureActiveRef.current = false;
          setIsVideoPlaying(true);
          setNeedsTapToPlay(false);
        })
        .catch(() => {
          if (playAttemptIdRef.current !== attemptId) return;
          gestureActiveRef.current = false;
          setIsVideoPlaying(false);
          setNeedsTapToPlay(true);
        });
    }

    if (bgAudio && resolvedMusicUrl) {
      const currentAttr = bgAudio.getAttribute('src');
      if (currentAttr !== resolvedMusicUrl) {
        bgAudio.src = resolvedMusicUrl;
      }
      try {
        bgAudio.volume = 0.18;
      } catch {
        // ignore on read-only iOS volume
      }
      const p = bgAudio.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          setIsPlaying(true);
          setIsMuted(false);
          fadeVolume(bgAudio, 0.85, 750);
        }).catch(() => {
          setIsPlaying(false);
          setIsMuted(true);
        });
      } else {
        setIsPlaying(true);
        setIsMuted(false);
        fadeVolume(bgAudio, 0.85, 750);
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

  const retryVideoPlay = useCallback(() => {
    const video = heroVideoRef.current;
    const bgAudio = bgAudioRef.current;
    const attemptId = ++playAttemptIdRef.current;

    if (video && videoUrl) {
      ensureInlineVideoAttributes(video);
      gestureActiveRef.current = true;
      const shouldUnmuteVideo = activeAudioSource === 'video' && audioMode !== 'muted';
      video.defaultMuted = !shouldUnmuteVideo;
      video.muted = !shouldUnmuteVideo;
      if (shouldUnmuteVideo) {
        try {
          video.volume = 0.85;
        } catch {
          // ignore
        }
      }
      video.playbackRate = effectiveVideoEdit.playbackRate || 1;
      video
        .play()
        .then(() => {
          if (playAttemptIdRef.current !== attemptId) return;
          gestureActiveRef.current = false;
          setIsVideoPlaying(true);
          setNeedsTapToPlay(false);
          if (shouldUnmuteVideo) {
            setIsPlaying(true);
            setIsMuted(false);
          }
        })
        .catch(() => {
          if (playAttemptIdRef.current !== attemptId) return;
          if (shouldUnmuteVideo) {
            video.defaultMuted = true;
            video.muted = true;
            video
              .play()
              .then(() => {
                if (playAttemptIdRef.current !== attemptId) return;
                gestureActiveRef.current = false;
                setIsVideoPlaying(true);
                setNeedsTapToPlay(false);
                setIsPlaying(false);
                setIsMuted(true);
              })
              .catch(() => {
                if (playAttemptIdRef.current !== attemptId) return;
                gestureActiveRef.current = false;
                setIsVideoPlaying(false);
                setNeedsTapToPlay(true);
              });
          } else {
            gestureActiveRef.current = false;
            setIsVideoPlaying(false);
            setNeedsTapToPlay(true);
          }
        });
    }

    if (activeAudioSource === 'music' && bgAudio && resolvedMusicUrl && bgAudio.paused) {
      const currentAttr = bgAudio.getAttribute('src');
      if (currentAttr !== resolvedMusicUrl) {
        bgAudio.src = resolvedMusicUrl;
      }
      try {
        bgAudio.volume = 0.85;
      } catch {
        // ignore
      }
      bgAudio
        .play()
        .then(() => {
          setIsPlaying(true);
          setIsMuted(false);
        })
        .catch(() => {});
    }
  }, [
    activeAudioSource,
    audioMode,
    effectiveVideoEdit.playbackRate,
    resolvedMusicUrl,
    videoUrl,
  ]);

  const toggleSound = useCallback(() => {
    const bgAudio = bgAudioRef.current;
    const video = heroVideoRef.current;

    if (audioMode === 'muted') return;

    if (activeAudioSource === 'video' && video) {
      ensureInlineVideoAttributes(video);
      if (video.paused || video.muted) {
        const attemptId = ++playAttemptIdRef.current;
        gestureActiveRef.current = true;
        video.defaultMuted = false;
        video.muted = false;
        try {
          video.volume = 0.85;
        } catch {
          // ignore
        }
        video
          .play()
          .then(() => {
            if (playAttemptIdRef.current !== attemptId) return;
            gestureActiveRef.current = false;
            setIsMuted(false);
            setIsPlaying(true);
            setIsVideoPlaying(true);
            setNeedsTapToPlay(false);
          })
          .catch(() => {
            if (playAttemptIdRef.current !== attemptId) return;
            gestureActiveRef.current = false;
            video.defaultMuted = true;
            video.muted = true;
            setIsMuted(true);
            setIsPlaying(false);
          });
      } else {
        video.muted = true;
        setIsMuted(true);
        setIsPlaying(false);
      }
      return;
    }

    if (bgAudio) {
      if (bgAudio.paused) {
        if (resolvedMusicUrl && bgAudio.getAttribute('src') !== resolvedMusicUrl) {
          bgAudio.src = resolvedMusicUrl;
        }
        try {
          bgAudio.volume = 0.85;
        } catch {
          // ignore
        }
        bgAudio
          .play()
          .then(() => {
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
  }, [activeAudioSource, audioMode, resolvedMusicUrl]);

  return {
    bgAudioRef,
    heroVideoRef,
    resolvedMusicUrl,
    isPlaying,
    isMuted,
    isVideoPlaying,
    needsTapToPlay,
    usingRealVideo,
    activeAudioSource,
    handleVideoLoaded,
    handleVideoError,
    handleVideoPlaying,
    handleVideoPaused,
    playOnOpenGesture,
    retryVideoPlay,
    toggleSound,
  };
}
