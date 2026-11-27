'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_VIDEO_EDIT_CONFIG,
  type HeroHeightMode,
  type VideoAspectRatio,
  type VideoEditConfig,
  type VideoFilterPreset,
} from '@re/shared';
import {
  AlertTriangle,
  Camera,
  Check,
  Crop,
  FlipHorizontal2,
  Grid3x3,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Scissors,
  SlidersHorizontal,
  Sparkles,
  X,
  ZoomIn,
} from 'lucide-react';

export interface VideoEditorApplyResult {
  fileToUpload?: File;
  videoEdit: VideoEditConfig;
  capturedPosterFile?: File;
}

export interface VideoEditorModalProps {
  open: boolean;
  file?: File | null;
  videoUrl?: string | null;
  initialEdit?: Partial<VideoEditConfig> | null;
  floralArchUrl?: string | null;
  onClose: () => void;
  onApply: (result: VideoEditorApplyResult) => Promise<void> | void;
  onCapturePoster?: (posterFile: File) => Promise<void> | void;
}

export const VIDEO_FILTER_PRESETS: Array<{
  key: VideoFilterPreset;
  label: string;
  css: string;
}> = [
  { key: 'none', label: 'أصلي', css: '' },
  {
    key: 'warm_boho',
    label: 'بوهو دافئ',
    css: 'sepia(0.18) saturate(1.08) brightness(1.03) contrast(0.98)',
  },
  {
    key: 'soft_romance',
    label: 'رومانسي ناعم',
    css: 'brightness(1.06) contrast(0.93) saturate(1.12) sepia(0.08)',
  },
  {
    key: 'golden_hour',
    label: 'الساعة الذهبية',
    css: 'sepia(0.28) saturate(1.32) brightness(1.04) contrast(1.04)',
  },
  {
    key: 'vintage_film',
    label: 'فيلم كلاسيك',
    css: 'sepia(0.35) contrast(1.12) brightness(0.95) saturate(0.85)',
  },
  {
    key: 'bw_classic',
    label: 'أبيض وأسود',
    css: 'grayscale(1) contrast(1.12) brightness(1.02)',
  },
];

export const VIDEO_ASPECT_OPTIONS: Array<{
  key: VideoAspectRatio;
  label: string;
  ratio: number;
}> = [
  { key: 'hero_arch', label: 'قوس الهيرو', ratio: 3 / 4 },
  { key: '9:16', label: '9:16', ratio: 9 / 16 },
  { key: '4:5', label: '4:5', ratio: 4 / 5 },
  { key: '1:1', label: '1:1', ratio: 1 },
  { key: '16:9', label: '16:9', ratio: 16 / 9 },
  { key: 'free', label: 'حر', ratio: 4 / 5 },
];

export const HERO_HEIGHT_OPTIONS: Array<{
  key: HeroHeightMode;
  label: string;
}> = [
  { key: 'compact', label: 'مضغوط' },
  { key: 'standard', label: 'قياسي' },
  { key: 'tall', label: 'طويل' },
  { key: 'cinema', label: 'سينمائي' },
];

export function buildVideoFilterCss(edit: VideoEditConfig): string {
  const preset = VIDEO_FILTER_PRESETS.find((p) => p.key === edit.filterPreset);
  const parts: string[] = [];
  if (preset?.css) parts.push(preset.css);
  if (edit.brightness !== 100) parts.push(`brightness(${edit.brightness}%)`);
  if (edit.contrast !== 100) parts.push(`contrast(${edit.contrast}%)`);
  if (edit.saturation !== 100) parts.push(`saturate(${edit.saturation}%)`);
  return parts.join(' ') || 'none';
}

export function formatTimeMmSs(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const totalSec = Math.floor(seconds);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function getTargetExportSize(
  aspectRatio: VideoAspectRatio,
  videoW: number,
  videoH: number,
): { w: number; h: number } {
  const opt = VIDEO_ASPECT_OPTIONS.find((o) => o.key === aspectRatio);
  const ratio =
    aspectRatio === 'free' && videoW > 0 && videoH > 0
      ? Math.max(0.5, Math.min(1.85, videoW / videoH))
      : (opt?.ratio ?? 3 / 4);

  let w = 720;
  let h = Math.round(w / ratio);
  if (h > 960) {
    h = 960;
    w = Math.round(h * ratio);
  }
  // Ensure even dimensions for video encoders
  w = Math.max(320, w - (w % 2));
  h = Math.max(320, h - (h % 2));
  return { w, h };
}

function drawTransformedVideoFrame(
  ctx: CanvasRenderingContext2D,
  video: HTMLVideoElement,
  outW: number,
  outH: number,
  edit: VideoEditConfig,
): void {
  const vidW = video.videoWidth || 720;
  const vidH = video.videoHeight || 1280;
  const isSwapped = edit.rotation === 90 || edit.rotation === 270;
  const effW = isSwapped ? vidH : vidW;
  const effH = isSwapped ? vidW : vidH;

  const coverScale = Math.max(outW / effW, outH / effH);
  const baseW = effW * coverScale;
  const baseH = effH * coverScale;
  const drawW = baseW * edit.zoom;
  const drawH = baseH * edit.zoom;

  const bx = (outW - baseW) * (edit.focalX / 100);
  const by = (outH - baseH) * (edit.focalY / 100);
  const ox = outW * (edit.focalX / 100);
  const oy = outH * (edit.focalY / 100);

  const finalLeft = ox + (bx - ox) * edit.zoom;
  const finalTop = oy + (by - oy) * edit.zoom;
  const centerX = finalLeft + drawW / 2;
  const centerY = finalTop + drawH / 2;

  ctx.save();
  ctx.fillStyle = '#0e0b09';
  ctx.fillRect(0, 0, outW, outH);
  ctx.filter = buildVideoFilterCss(edit);
  ctx.translate(centerX, centerY);
  ctx.rotate((edit.rotation * Math.PI) / 180);
  if (edit.flipX) {
    ctx.scale(-1, 1);
  }
  const unrotW = vidW * coverScale * edit.zoom;
  const unrotH = vidH * coverScale * edit.zoom;
  ctx.drawImage(video, -unrotW / 2, -unrotH / 2, unrotW, unrotH);
  ctx.restore();
}

function pickSupportedRecorderMime(): { mimeType: string; ext: string } | null {
  if (typeof window === 'undefined' || typeof MediaRecorder === 'undefined') {
    return null;
  }
  const candidates: Array<{ mimeType: string; ext: string }> = [
    { mimeType: 'video/webm;codecs=vp8,opus', ext: 'webm' },
    { mimeType: 'video/webm;codecs=vp9,opus', ext: 'webm' },
    { mimeType: 'video/webm;codecs=vp8', ext: 'webm' },
    { mimeType: 'video/webm', ext: 'webm' },
    { mimeType: 'video/mp4', ext: 'mp4' },
  ];
  for (const cand of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(cand.mimeType)) {
        return cand;
      }
    } catch {
      // continue
    }
  }
  return null;
}

type EditorTabId = 'crop' | 'trim' | 'color';

export function VideoEditorModal({
  open,
  file,
  videoUrl,
  initialEdit,
  floralArchUrl = '/assets/floral-arch-left.png',
  onClose,
  onApply,
  onCapturePoster,
}: VideoEditorModalProps): React.JSX.Element | null {
  const [srcUrl, setSrcUrl] = useState<string | null>(null);
  const [edit, setEdit] = useState<VideoEditConfig>({
    ...DEFAULT_VIDEO_EDIT_CONFIG,
    ...(initialEdit ?? {}),
  });
  const [activeTab, setActiveTab] = useState<EditorTabId>('crop');
  const [showGrid, setShowGrid] = useState(true);
  const [showArchOverlay, setShowArchOverlay] = useState(true);

  const [duration, setDuration] = useState<number>(0);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [videoDims, setVideoDims] = useState<{ w: number; h: number }>({
    w: 720,
    h: 1280,
  });

  const [thumbnails, setThumbnails] = useState<string[]>([]);
  const [loadingThumbs, setLoadingThumbs] = useState(false);

  const [capturingPoster, setCapturingPoster] = useState(false);
  const [posterNotice, setPosterNotice] = useState<string | null>(null);
  const [capturedPosterFile, setCapturedPosterFile] = useState<
    File | undefined
  >(undefined);

  const [applying, setApplying] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [editorError, setEditorError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStartDistRef = useRef<number | null>(null);
  const pinchStartZoomRef = useRef<number>(1);
  const dragPrevRef = useRef<{ x: number; y: number } | null>(null);
  const cancelExportRef = useRef<boolean>(false);

  // Sync object URL & initial config when modal opens
  useEffect(() => {
    if (!open) {
      setSrcUrl(null);
      return;
    }

    setEdit({
      ...DEFAULT_VIDEO_EDIT_CONFIG,
      ...(initialEdit ?? {}),
    });
    setActiveTab('crop');
    setEditorError(null);
    setPosterNotice(null);
    setCapturedPosterFile(undefined);
    setDuration(0);
    setCurrentTime(0);
    setIsPlaying(false);
    setThumbnails([]);

    if (file) {
      const objUrl = URL.createObjectURL(file);
      setSrcUrl(objUrl);
      return () => {
        URL.revokeObjectURL(objUrl);
      };
    }

    setSrcUrl(videoUrl || null);
    return undefined;
  }, [open, file, videoUrl, initialEdit]);

  // Sync playbackRate onto preview <video>
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.playbackRate = edit.playbackRate;
  }, [edit.playbackRate, srcUrl]);

  // Extract 8 visual timeline frames whenever srcUrl & duration become available
  useEffect(() => {
    if (!open || !srcUrl || duration <= 0) return;

    let cancelled = false;
    setLoadingThumbs(true);

    const extractFrames = async () => {
      const probe = document.createElement('video');
      probe.crossOrigin = 'anonymous';
      probe.muted = true;
      probe.playsInline = true;
      probe.preload = 'auto';
      probe.src = srcUrl;

      const waitEvent = (ev: string) =>
        new Promise<void>((resolve, reject) => {
          const onOk = () => {
            cleanup();
            resolve();
          };
          const onErr = () => {
            cleanup();
            reject(new Error('probe failed'));
          };
          const timer = window.setTimeout(() => {
            cleanup();
            resolve();
          }, 2500);
          const cleanup = () => {
            window.clearTimeout(timer);
            probe.removeEventListener(ev, onOk);
            probe.removeEventListener('error', onErr);
          };
          probe.addEventListener(ev, onOk, { once: true });
          probe.addEventListener('error', onErr, { once: true });
        });

      try {
        await waitEvent('loadedmetadata');
        const totalDur = Number.isFinite(probe.duration)
          ? probe.duration
          : duration;
        if (totalDur <= 0 || cancelled) return;

        const canvas = document.createElement('canvas');
        canvas.width = 96;
        canvas.height = 72;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const frames: string[] = [];
        const count = 8;
        for (let i = 0; i < count; i++) {
          if (cancelled) return;
          const targetT = Math.min(
            Math.max(0.05, (i / (count - 1)) * Math.max(0.1, totalDur - 0.1)),
            Math.max(0.05, totalDur - 0.05),
          );
          probe.currentTime = targetT;
          await waitEvent('seeked');
          if (cancelled) return;
          ctx.drawImage(probe, 0, 0, canvas.width, canvas.height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.65);
          frames.push(dataUrl);
        }

        if (!cancelled) {
          setThumbnails(frames);
        }
      } catch {
        // Cross-origin or unsupported codec: fallback gradient strip renders gracefully
      } finally {
        probe.src = '';
        if (!cancelled) setLoadingThumbs(false);
      }
    };

    void extractFrames();

    return () => {
      cancelled = true;
    };
  }, [open, srcUrl, duration]);

  const effectiveEndSec = useMemo(() => {
    if (duration <= 0) return 0;
    if (edit.trimEndSec !== null && edit.trimEndSec > edit.trimStartSec) {
      return Math.min(duration, edit.trimEndSec);
    }
    return duration;
  }, [duration, edit.trimStartSec, edit.trimEndSec]);

  const trimmedDurationSec = Math.max(0, effectiveEndSec - edit.trimStartSec);

  const patchEdit = useCallback((patch: Partial<VideoEditConfig>) => {
    setEdit((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleVideoLoadedMetadata = (
    e: React.SyntheticEvent<HTMLVideoElement>,
  ) => {
    const v = e.currentTarget;
    const dur = Number.isFinite(v.duration) ? v.duration : 0;
    setDuration(dur);
    if (v.videoWidth && v.videoHeight) {
      setVideoDims({ w: v.videoWidth, h: v.videoHeight });
    }
    v.playbackRate = edit.playbackRate;
    const safeStart = dur > 0 ? Math.min(edit.trimStartSec, Math.max(0, dur - 0.2)) : 0;
    if (safeStart > 0) {
      v.currentTime = safeStart;
      setCurrentTime(safeStart);
    }
  };

  const handleVideoTimeUpdate = (e: React.SyntheticEvent<HTMLVideoElement>) => {
    const v = e.currentTarget;
    const t = v.currentTime;
    setCurrentTime(t);
    if (duration > 0) {
      if (t >= effectiveEndSec - 0.05 && effectiveEndSec > edit.trimStartSec) {
        v.currentTime = edit.trimStartSec;
      } else if (t < edit.trimStartSec - 0.25) {
        v.currentTime = edit.trimStartSec;
      }
    }
  };

  const togglePlay = async () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      if (v.currentTime < edit.trimStartSec || v.currentTime >= effectiveEndSec) {
        v.currentTime = edit.trimStartSec;
      }
      try {
        await v.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
      }
    } else {
      v.pause();
      setIsPlaying(false);
    }
  };

  const seekTo = (sec: number) => {
    const v = videoRef.current;
    const clamped = Math.max(0, Math.min(duration || sec, sec));
    if (v) v.currentTime = clamped;
    setCurrentTime(clamped);
  };

  // Touch drag & pinch handlers on preview canvas
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointersRef.current.size === 1) {
      dragPrevRef.current = { x: e.clientX, y: e.clientY };
      pinchStartDistRef.current = null;
    } else if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      pinchStartDistRef.current = Math.hypot(
        pts[1].x - pts[0].x,
        pts[1].y - pts[0].y,
      );
      pinchStartZoomRef.current = edit.zoom;
      dragPrevRef.current = null;
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size === 2 && pinchStartDistRef.current) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const nextZoom = Math.max(
        1,
        Math.min(
          3,
          pinchStartZoomRef.current * (dist / pinchStartDistRef.current),
        ),
      );
      patchEdit({ zoom: Number(nextZoom.toFixed(2)) });
      return;
    }

    if (pointersRef.current.size === 1 && dragPrevRef.current) {
      const box = frameRef.current?.getBoundingClientRect();
      const dx = e.clientX - dragPrevRef.current.x;
      const dy = e.clientY - dragPrevRef.current.y;
      dragPrevRef.current = { x: e.clientX, y: e.clientY };
      if (!box || box.width === 0 || box.height === 0) return;

      const sensitivity = 100 / Math.max(1, edit.zoom);
      setEdit((prev) => ({
        ...prev,
        focalX: Number(
          Math.max(
            0,
            Math.min(100, prev.focalX - (dx / box.width) * sensitivity),
          ).toFixed(1),
        ),
        focalY: Number(
          Math.max(
            0,
            Math.min(100, prev.focalY - (dy / box.height) * sensitivity),
          ).toFixed(1),
        ),
      }));
    }
  };

  const handlePointerUpOrCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) {
      pinchStartDistRef.current = null;
    }
    if (pointersRef.current.size === 1) {
      const [remaining] = Array.from(pointersRef.current.values());
      dragPrevRef.current = remaining;
    } else {
      dragPrevRef.current = null;
    }
  };

  // 1-Tap Poster Capture
  const handleCapturePoster = async () => {
    const video = videoRef.current;
    if (!video || capturingPoster) return;
    setCapturingPoster(true);
    setEditorError(null);
    setPosterNotice(null);

    try {
      const { w, h } = getTargetExportSize(
        edit.aspectRatio,
        videoDims.w,
        videoDims.h,
      );
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('المتصفح لا يدعم التقاط اللقطات');

      drawTransformedVideoFrame(ctx, video, w, h, edit);

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/jpeg', 0.92),
      );
      if (!blob) {
        throw new Error('تعذر استخراج صورة الغلاف من الفيديو');
      }
      const posterFile = new File([blob], `video-poster-${Date.now()}.jpg`, {
        type: 'image/jpeg',
      });
      setCapturedPosterFile(posterFile);
      if (onCapturePoster) {
        await onCapturePoster(posterFile);
      }
      setPosterNotice('تم التقاط وحفظ صورة الغلاف من اللقطة الحالية ✓');
    } catch {
      setEditorError(
        'تعذر التقاط لقطة مباشرة من هذا الرابط (قيود المتصفح على الروابط الخارجية) — يمكنك رفع صورة الغلاف يدوياً.',
      );
    } finally {
      setCapturingPoster(false);
    }
  };

  // Mode A: Fast Lossless Apply
  const handleFastApply = async () => {
    if (applying || exporting) return;
    setEditorError(null);

    if (file && file.size > 48 * 1024 * 1024) {
      setEditorError(
        `حجم الملف الأصلي (${(file.size / (1024 * 1024)).toFixed(1)} ميجابايت) أكبر من 48 ميجابايت. استخدم زر «قص وضغط وتصدير ثم رفع» لضغطه وتجهيزه للرفع السحابي.`,
      );
      return;
    }

    setApplying(true);
    try {
      await onApply({
        fileToUpload: file ?? undefined,
        videoEdit: edit,
        capturedPosterFile,
      });
    } catch (err) {
      setEditorError(
        err instanceof Error ? err.message : 'تعذر حفظ تعديلات الفيديو',
      );
    } finally {
      setApplying(false);
    }
  };

  // Mode B: Client-side Trim + Crop + Filter + Compress via Canvas + MediaRecorder
  const handleCompressAndExport = async () => {
    if (!srcUrl || exporting || applying) return;
    setEditorError(null);

    const supported = pickSupportedRecorderMime();
    if (
      !supported ||
      typeof HTMLCanvasElement === 'undefined' ||
      !HTMLCanvasElement.prototype.captureStream
    ) {
      setEditorError(
        'متصفحك الحالي لا يدعم الضغط والتصدير المحلي للفيديو. استخدم زر «حفظ وتطبيق فوري» بدلاً من ذلك.',
      );
      return;
    }

    cancelExportRef.current = false;
    setExporting(true);
    setExportProgress(2);

    // Pause preview playback during export
    videoRef.current?.pause();
    setIsPlaying(false);

    const exportVideo = document.createElement('video');
    exportVideo.crossOrigin = 'anonymous';
    exportVideo.playsInline = true;
    exportVideo.muted = false;
    exportVideo.preload = 'auto';
    exportVideo.src = srcUrl;

    let audioCtx: AudioContext | null = null;
    let rafId: number | null = null;

    try {
      await new Promise<void>((resolve, reject) => {
        const onOk = () => resolve();
        const onErr = () => reject(new Error('تعذر تحميل الفيديو للتصدير'));
        exportVideo.addEventListener('loadedmetadata', onOk, { once: true });
        exportVideo.addEventListener('error', onErr, { once: true });
      });

      const totalDur = Number.isFinite(exportVideo.duration)
        ? exportVideo.duration
        : duration;
      const startSec = Math.max(
        0,
        Math.min(edit.trimStartSec, Math.max(0, totalDur - 0.1)),
      );
      const endSec =
        edit.trimEndSec !== null && edit.trimEndSec > startSec
          ? Math.min(totalDur, edit.trimEndSec)
          : totalDur;
      const segDur = Math.max(0.3, endSec - startSec);

      const { w, h } = getTargetExportSize(
        edit.aspectRatio,
        exportVideo.videoWidth || videoDims.w,
        exportVideo.videoHeight || videoDims.h,
      );

      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('تعذر تهيئة لوحة تصدير الفيديو');

      const canvasStream = canvas.captureStream(30);
      const combinedTracks: MediaStreamTrack[] = [
        ...canvasStream.getVideoTracks(),
      ];

      // Forward audio silently into MediaRecorder stream when available
      try {
        const AudioCtxCtor =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        if (AudioCtxCtor) {
          audioCtx = new AudioCtxCtor();
          const source = audioCtx.createMediaElementSource(exportVideo);
          const dest = audioCtx.createMediaStreamDestination();
          source.connect(dest);
          dest.stream.getAudioTracks().forEach((t) => combinedTracks.push(t));
        }
      } catch {
        // Proceed with video-only stream if audio capture fails
      }

      const combinedStream = new MediaStream(combinedTracks);
      const effectiveOutSeconds = Math.max(1, segDur / edit.playbackRate);
      // Aim safely under 42MB while keeping sharp quality
      const bitrate = Math.max(
        450_000,
        Math.min(
          2_400_000,
          Math.floor((38 * 1024 * 1024 * 8) / effectiveOutSeconds),
        ),
      );

      const chunks: BlobPart[] = [];
      const recorder = new MediaRecorder(combinedStream, {
        mimeType: supported.mimeType,
        videoBitsPerSecond: bitrate,
      });

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };

      const stoppedPromise = new Promise<Blob>((resolve, reject) => {
        recorder.onstop = () => {
          resolve(new Blob(chunks, { type: supported.mimeType }));
        };
        recorder.onerror = () =>
          reject(new Error('حدث خطأ أثناء ضغط وتصدير الفيديو'));
      });

      exportVideo.currentTime = startSec;
      await new Promise<void>((resolve) => {
        exportVideo.addEventListener('seeked', () => resolve(), { once: true });
      });

      exportVideo.playbackRate = edit.playbackRate;
      recorder.start(250);
      await exportVideo.play();

      await new Promise<void>((resolve) => {
        const tick = () => {
          if (
            cancelExportRef.current ||
            exportVideo.ended ||
            exportVideo.currentTime >= endSec - 0.04
          ) {
            exportVideo.pause();
            if (recorder.state !== 'inactive') recorder.stop();
            resolve();
            return;
          }

          drawTransformedVideoFrame(ctx, exportVideo, w, h, edit);
          const pct = Math.min(
            98,
            Math.max(
              5,
              Math.round(((exportVideo.currentTime - startSec) / segDur) * 100),
            ),
          );
          setExportProgress(pct);
          rafId = window.requestAnimationFrame(tick);
        };
        rafId = window.requestAnimationFrame(tick);
      });

      const blob = await stoppedPromise;

      if (cancelExportRef.current) {
        setExporting(false);
        setExportProgress(0);
        return;
      }

      setExportProgress(100);
      const baseName =
        file?.name.replace(/\.[^.]+$/, '') || `wedding-video-${Date.now()}`;
      const exportedFile = new File(
        [blob],
        `${baseName}-edited.${supported.ext}`,
        { type: supported.mimeType.split(';')[0] },
      );

      // Reset baked visual/trim edits so HeroCard does not double-apply crop/rotation/filter
      const postExportEdit: VideoEditConfig = {
        ...DEFAULT_VIDEO_EDIT_CONFIG,
        aspectRatio: edit.aspectRatio,
        heroHeightMode: edit.heroHeightMode,
      };

      await onApply({
        fileToUpload: exportedFile,
        videoEdit: postExportEdit,
        capturedPosterFile,
      });
    } catch (err) {
      if (!cancelExportRef.current) {
        setEditorError(
          err instanceof Error
            ? err.message
            : 'تعذر ضغط وتصدير الفيديو، يمكنك تجربة «حفظ وتطبيق فوري».',
        );
      }
    } finally {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      exportVideo.pause();
      exportVideo.src = '';
      if (audioCtx) {
        void audioCtx.close().catch(() => {});
      }
      setExporting(false);
    }
  };

  if (!open || !srcUrl) return null;

  const fileSizeMb = file ? file.size / (1024 * 1024) : 0;
  const isOversizeFile = Boolean(file && fileSizeMb > 45);

  const selectedAspectRatio =
    VIDEO_ASPECT_OPTIONS.find((a) => a.key === edit.aspectRatio)?.ratio ?? 3 / 4;
  const displayAspect =
    edit.aspectRatio === 'free' && videoDims.w > 0 && videoDims.h > 0
      ? Math.max(0.5, Math.min(1.8, videoDims.w / videoDims.h))
      : selectedAspectRatio;

  const startPct = duration > 0 ? (edit.trimStartSec / duration) * 100 : 0;
  const endPct = duration > 0 ? (effectiveEndSec / duration) * 100 : 100;
  const playheadPct = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 flex h-[100dvh] flex-col bg-[#161210] text-[#fcfaf6] sm:items-center sm:justify-center sm:bg-black/80 sm:p-4"
    >
      <div className="flex h-full w-full flex-col overflow-hidden bg-[#161210] sm:h-[94dvh] sm:max-h-[880px] sm:max-w-4xl sm:rounded-3xl sm:border sm:border-[#c5a37b]/35 sm:shadow-2xl">
        {/* Top Studio Bar */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#1e1815] px-3 py-2.5 sm:px-5">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#c5a37b]/20 text-[#c5a37b]">
              <Scissors className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <h3 className="truncate text-sm font-bold">
                محرر الفيديو والقص والضبط
              </h3>
              <div className="flex items-center gap-2 text-[11px] text-white/65">
                {duration > 0 && (
                  <span>
                    المدة: {formatTimeMmSs(trimmedDurationSec)} /{' '}
                    {formatTimeMmSs(duration)}
                  </span>
                )}
                {file && <span>• {fileSizeMb.toFixed(1)} ميجابايت</span>}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={capturingPoster || exporting}
              onClick={handleCapturePoster}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border border-[#c5a37b]/50 bg-[#c5a37b]/15 px-3 text-xs font-bold text-[#f3dfc4] transition hover:bg-[#c5a37b]/25 disabled:opacity-50"
            >
              {capturingPoster ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Camera className="h-4 w-4" />
              )}
              <span className="hidden sm:inline">📸 التقاط صورة الغلاف</span>
              <span className="sm:hidden">📸 غلاف</span>
            </button>

            <button
              type="button"
              onClick={() => {
                cancelExportRef.current = true;
                onClose();
              }}
              aria-label="إغلاق محرر الفيديو"
              className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Auto-Recommended Compression Banner when > 45MB */}
        {isOversizeFile && (
          <div className="flex shrink-0 items-center gap-2 border-b border-amber-400/30 bg-amber-500/15 px-4 py-2 text-xs font-semibold text-amber-200">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-300" />
            <span>
              حجم الفيديو ({fileSizeMb.toFixed(1)} ميجابايت) يتجاوز/يقترب من حد
              التخزين (50 ميجابايت) — يُنصح بقص الجزء الأجمل والضغط عبر زر «قص
              وضغط وتصدير ثم رفع».
            </span>
          </div>
        )}

        {posterNotice && (
          <div className="shrink-0 bg-emerald-500/20 px-4 py-1.5 text-center text-xs font-bold text-emerald-200">
            {posterNotice}
          </div>
        )}

        {editorError && (
          <div className="shrink-0 bg-rose-500/20 px-4 py-2 text-center text-xs font-bold text-rose-200">
            {editorError}
          </div>
        )}

        {/* Interactive Video Preview Canvas */}
        <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-[#0e0b09] p-3 sm:p-4">
          <div
            ref={frameRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUpOrCancel}
            onPointerCancel={handlePointerUpOrCancel}
            style={{
              aspectRatio: String(displayAspect),
              touchAction: 'none',
            }}
            className={`relative max-h-full max-w-full cursor-grab overflow-hidden border-2 border-[#c5a37b]/80 bg-black shadow-2xl active:cursor-grabbing ${
              edit.aspectRatio === 'hero_arch'
                ? 'rounded-t-[999px] rounded-b-2xl'
                : 'rounded-2xl'
            }`}
          >
            <video
              ref={videoRef}
              src={srcUrl}
              crossOrigin="anonymous"
              playsInline
              loop
              onLoadedMetadata={handleVideoLoadedMetadata}
              onTimeUpdate={handleVideoTimeUpdate}
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              style={{
                objectPosition: `${edit.focalX}% ${edit.focalY}%`,
                transformOrigin: `${edit.focalX}% ${edit.focalY}%`,
                transform: `scale(${edit.zoom}) rotate(${edit.rotation}deg) scaleX(${edit.flipX ? -1 : 1})`,
                filter: buildVideoFilterCss(edit),
              }}
              className="h-full w-full select-none object-cover"
            />

            {/* Rule-of-Thirds Grid */}
            {showGrid && (
              <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
                {Array.from({ length: 9 }).map((_, idx) => (
                  <div key={idx} className="border border-white/20" />
                ))}
              </div>
            )}

            {/* Hero Floral Arch Preview Overlay */}
            {showArchOverlay && (
              <>
                <div
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3"
                  style={{
                    background:
                      'linear-gradient(to top, rgba(247,243,237,0.88) 0%, rgba(247,243,237,0.35) 55%, transparent 100%)',
                  }}
                />
                {floralArchUrl && (
                  <>
                    <img
                      src={floralArchUrl}
                      alt=""
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-2 left-0 w-[42%] max-w-[140px] opacity-85 select-none"
                    />
                    <img
                      src={floralArchUrl}
                      alt=""
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-2 right-0 w-[42%] max-w-[140px] -scale-x-100 opacity-85 select-none"
                    />
                  </>
                )}
              </>
            )}

            {/* Play / Pause Floating Trigger */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                void togglePlay();
              }}
              aria-label={isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}
              className="absolute bottom-3 left-3 flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-black/60 text-white backdrop-blur-sm transition hover:bg-black/80"
            >
              {isPlaying ? (
                <Pause className="h-5 w-5" />
              ) : (
                <Play className="h-5 w-5 translate-x-0.5" />
              )}
            </button>

            <div className="pointer-events-none absolute bottom-3 right-3 rounded-full bg-black/65 px-2.5 py-1 font-mono text-[11px] font-semibold text-white">
              {formatTimeMmSs(currentTime)} / {formatTimeMmSs(effectiveEndSec)}
            </div>
          </div>
        </div>

        {/* 3 Touch-Friendly Editor Tabs */}
        <div className="shrink-0 border-t border-white/10 bg-[#1e1815]">
          <div className="grid grid-cols-3 gap-1 border-b border-white/10 p-1.5">
            {(
              [
                ['crop', 'القص والإطار', <Crop key="c" className="h-4 w-4" />],
                ['trim', 'التوقيت', <Scissors key="t" className="h-4 w-4" />],
                [
                  'color',
                  'الألوان والسرعة',
                  <SlidersHorizontal key="s" className="h-4 w-4" />,
                ],
              ] as const
            ).map(([id, label, icon]) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl text-xs font-bold transition ${
                  activeTab === id
                    ? 'bg-[#c5a37b] text-[#1a1512]'
                    : 'text-white/75 hover:bg-white/10'
                }`}
              >
                {icon}
                <span>{label}</span>
              </button>
            ))}
          </div>

          {/* Active Tab Controls */}
          <div className="max-h-[215px] overflow-y-auto px-3 py-3 sm:max-h-[230px] sm:px-5">
            {activeTab === 'crop' && (
              <div className="space-y-3">
                {/* Aspect Ratios */}
                <div className="space-y-1.5">
                  <span className="block text-[11px] font-bold text-white/70">
                    نسبة أبعاد الإطار
                  </span>
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                    {VIDEO_ASPECT_OPTIONS.map((opt) => (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => patchEdit({ aspectRatio: opt.key })}
                        className={`min-h-[40px] shrink-0 rounded-xl border px-3 text-xs font-bold transition ${
                          edit.aspectRatio === opt.key
                            ? 'border-[#c5a37b] bg-[#c5a37b] text-[#1a1512]'
                            : 'border-white/15 bg-white/5 text-white/80'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Hero Height Mode */}
                <div className="space-y-1.5">
                  <span className="block text-[11px] font-bold text-white/70">
                    ارتفاع إطار الفيديو داخل الدعوة
                  </span>
                  <div className="grid grid-cols-4 gap-1.5">
                    {HERO_HEIGHT_OPTIONS.map((opt) => (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => patchEdit({ heroHeightMode: opt.key })}
                        className={`min-h-[40px] rounded-xl border text-xs font-bold transition ${
                          edit.heroHeightMode === opt.key
                            ? 'border-[#c5a37b] bg-[#c5a37b] text-[#1a1512]'
                            : 'border-white/15 bg-white/5 text-white/80'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Zoom + Transform Controls */}
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="flex min-w-[170px] flex-1 items-center gap-2">
                    <ZoomIn className="h-4 w-4 shrink-0 text-[#c5a37b]" />
                    <input
                      type="range"
                      min={1}
                      max={3}
                      step={0.05}
                      value={edit.zoom}
                      onChange={(e) =>
                        patchEdit({ zoom: Number.parseFloat(e.target.value) })
                      }
                      className="w-full accent-[#c5a37b]"
                    />
                    <span className="w-10 text-left font-mono text-xs text-white/80">
                      {edit.zoom.toFixed(1)}x
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        patchEdit({
                          rotation: ((edit.rotation + 90) % 360) as
                            | 0
                            | 90
                            | 180
                            | 270,
                        })
                      }
                      className="inline-flex min-h-[42px] items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-2.5 text-xs font-bold"
                    >
                      <RotateCw className="h-3.5 w-3.5 text-[#c5a37b]" />
                      <span>90°</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => patchEdit({ flipX: !edit.flipX })}
                      className={`inline-flex min-h-[42px] items-center gap-1 rounded-xl border px-2.5 text-xs font-bold ${
                        edit.flipX
                          ? 'border-[#c5a37b] bg-[#c5a37b]/25 text-[#f3dfc4]'
                          : 'border-white/15 bg-white/5 text-white/80'
                      }`}
                    >
                      <FlipHorizontal2 className="h-3.5 w-3.5" />
                      <span>عكس</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowArchOverlay((v) => !v)}
                      className={`inline-flex min-h-[42px] items-center gap-1 rounded-xl border px-2.5 text-xs font-bold ${
                        showArchOverlay
                          ? 'border-[#c5a37b] bg-[#c5a37b]/25 text-[#f3dfc4]'
                          : 'border-white/15 bg-white/5 text-white/80'
                      }`}
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>قوس الزهور</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowGrid((g) => !g)}
                      className={`flex h-[42px] w-[42px] items-center justify-center rounded-xl border ${
                        showGrid
                          ? 'border-[#c5a37b] bg-[#c5a37b]/25 text-[#c5a37b]'
                          : 'border-white/15 bg-white/5 text-white/75'
                      }`}
                      title="شبكة التثليث"
                    >
                      <Grid3x3 className="h-4 w-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        patchEdit({
                          focalX: 50,
                          focalY: 50,
                          zoom: 1,
                          rotation: 0,
                          flipX: false,
                        })
                      }
                      className="flex h-[42px] w-[42px] items-center justify-center rounded-xl border border-white/15 bg-white/5 text-white/75"
                      title="إعادة ضبط الإطار"
                    >
                      <RotateCcw className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'trim' && (
              <div className="space-y-3">
                {/* 8-Frame Visual Thumbnail Filmstrip */}
                <div className="relative h-14 w-full overflow-hidden rounded-xl border border-white/15 bg-gradient-to-r from-[#2c231c] via-[#413226] to-[#2c231c]">
                  {thumbnails.length > 0 ? (
                    <div className="grid h-full w-full grid-cols-8">
                      {thumbnails.map((thumb, idx) => (
                        <img
                          key={idx}
                          src={thumb}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="flex h-full items-center justify-center text-[11px] text-white/60">
                      {loadingThumbs
                        ? 'جاري تجهيز شريط اللقطات...'
                        : 'شريط التوقيت التفاعلي'}
                    </div>
                  )}

                  {/* Shaded Trim-Out Masks (LTR timeline) */}
                  <div
                    dir="ltr"
                    className="pointer-events-none absolute inset-0"
                  >
                    <div
                      className="absolute inset-y-0 left-0 bg-black/65"
                      style={{ width: `${startPct}%` }}
                    />
                    <div
                      className="absolute inset-y-0 right-0 bg-black/65"
                      style={{ width: `${Math.max(0, 100 - endPct)}%` }}
                    />
                    <div
                      className="absolute inset-y-0 border-y-2 border-x-4 border-[#c5a37b]"
                      style={{
                        left: `${startPct}%`,
                        width: `${Math.max(2, endPct - startPct)}%`,
                      }}
                    />
                    <div
                      className="absolute inset-y-0 w-0.5 bg-white shadow"
                      style={{ left: `${playheadPct}%` }}
                    />
                  </div>
                </div>

                {/* Playhead Scrubber */}
                <div className="flex items-center gap-2" dir="ltr">
                  <span className="w-11 font-mono text-[11px] text-white/75">
                    {formatTimeMmSs(currentTime)}
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={Math.max(0.1, duration)}
                    step={0.05}
                    value={currentTime}
                    onChange={(e) => seekTo(Number.parseFloat(e.target.value))}
                    className="w-full accent-white"
                  />
                  <span className="w-11 text-right font-mono text-[11px] text-white/75">
                    {formatTimeMmSs(duration)}
                  </span>
                </div>

                {/* Dual Start & End Sliders */}
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                    <div className="mb-1 flex justify-between text-[11px] font-bold">
                      <span>البداية</span>
                      <span className="font-mono text-[#c5a37b]">
                        {formatTimeMmSs(edit.trimStartSec)}
                      </span>
                    </div>
                    <input
                      type="range"
                      dir="ltr"
                      min={0}
                      max={Math.max(0, effectiveEndSec - 0.5)}
                      step={0.1}
                      value={edit.trimStartSec}
                      onChange={(e) => {
                        const nextStart = Number.parseFloat(e.target.value);
                        patchEdit({ trimStartSec: nextStart });
                        seekTo(nextStart);
                      }}
                      className="w-full accent-[#c5a37b]"
                    />
                  </div>

                  <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                    <div className="mb-1 flex justify-between text-[11px] font-bold">
                      <span>النهاية</span>
                      <span className="font-mono text-[#c5a37b]">
                        {formatTimeMmSs(effectiveEndSec)}
                      </span>
                    </div>
                    <input
                      type="range"
                      dir="ltr"
                      min={Math.min(duration, edit.trimStartSec + 0.5)}
                      max={Math.max(0.5, duration)}
                      step={0.1}
                      value={effectiveEndSec}
                      onChange={(e) => {
                        const nextEnd = Number.parseFloat(e.target.value);
                        patchEdit({
                          trimEndSec:
                            duration > 0 && nextEnd >= duration - 0.15
                              ? null
                              : Number(nextEnd.toFixed(2)),
                        });
                      }}
                      className="w-full accent-[#c5a37b]"
                    />
                  </div>
                </div>

                {/* Quick Trim Action Buttons */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const nextStart = Number(
                        Math.min(
                          currentTime,
                          Math.max(0, effectiveEndSec - 0.5),
                        ).toFixed(2),
                      );
                      patchEdit({ trimStartSec: nextStart });
                    }}
                    className="min-h-[40px] rounded-xl border border-white/15 bg-white/5 px-3 text-xs font-bold text-white hover:bg-white/10"
                  >
                    البداية هنا
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const nextEnd = Number(
                        Math.max(currentTime, edit.trimStartSec + 0.5).toFixed(
                          2,
                        ),
                      );
                      patchEdit({
                        trimEndSec:
                          duration > 0 && nextEnd >= duration - 0.1
                            ? null
                            : nextEnd,
                      });
                    }}
                    className="min-h-[40px] rounded-xl border border-white/15 bg-white/5 px-3 text-xs font-bold text-white hover:bg-white/10"
                  >
                    النهاية هنا
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      patchEdit({ trimStartSec: 0, trimEndSec: null });
                      seekTo(0);
                    }}
                    className="min-h-[40px] rounded-xl border border-[#c5a37b]/40 bg-[#c5a37b]/15 px-3 text-xs font-bold text-[#f3dfc4]"
                  >
                    كامل الفيديو
                  </button>
                  <button
                    type="button"
                    onClick={() => void togglePlay()}
                    className="mr-auto inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-white/15 px-3 text-xs font-bold text-white"
                  >
                    {isPlaying ? (
                      <Pause className="h-3.5 w-3.5" />
                    ) : (
                      <Play className="h-3.5 w-3.5" />
                    )}
                    <span>{isPlaying ? 'إيقاف' : 'تشغيل المقطع'}</span>
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'color' && (
              <div className="space-y-3">
                {/* 6 Filter Presets */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  {VIDEO_FILTER_PRESETS.map((preset) => (
                    <button
                      key={preset.key}
                      type="button"
                      onClick={() => patchEdit({ filterPreset: preset.key })}
                      className={`min-h-[40px] shrink-0 rounded-xl border px-3 text-xs font-bold transition ${
                        edit.filterPreset === preset.key
                          ? 'border-[#c5a37b] bg-[#c5a37b] text-[#1a1512]'
                          : 'border-white/15 bg-white/5 text-white/80'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                {/* Brightness, Contrast, Saturation Sliders */}
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                    <div className="mb-1 flex justify-between text-[11px] font-bold">
                      <span>الإضاءة</span>
                      <span>{edit.brightness}%</span>
                    </div>
                    <input
                      type="range"
                      min={50}
                      max={150}
                      value={edit.brightness}
                      onChange={(e) =>
                        patchEdit({ brightness: Number(e.target.value) })
                      }
                      className="w-full accent-[#c5a37b]"
                    />
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                    <div className="mb-1 flex justify-between text-[11px] font-bold">
                      <span>التباين</span>
                      <span>{edit.contrast}%</span>
                    </div>
                    <input
                      type="range"
                      min={50}
                      max={150}
                      value={edit.contrast}
                      onChange={(e) =>
                        patchEdit({ contrast: Number(e.target.value) })
                      }
                      className="w-full accent-[#c5a37b]"
                    />
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                    <div className="mb-1 flex justify-between text-[11px] font-bold">
                      <span>التشبع</span>
                      <span>{edit.saturation}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={180}
                      value={edit.saturation}
                      onChange={(e) =>
                        patchEdit({ saturation: Number(e.target.value) })
                      }
                      className="w-full accent-[#c5a37b]"
                    />
                  </div>
                </div>

                {/* Playback Rate + Reset */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-bold text-white/70">
                      السرعة:
                    </span>
                    {[0.5, 0.75, 1, 1.25, 1.5].map((rate) => (
                      <button
                        key={rate}
                        type="button"
                        onClick={() => patchEdit({ playbackRate: rate })}
                        className={`min-h-[38px] rounded-xl border px-2.5 font-mono text-xs font-bold ${
                          edit.playbackRate === rate
                            ? 'border-[#c5a37b] bg-[#c5a37b] text-[#1a1512]'
                            : 'border-white/15 bg-white/5 text-white/80'
                        }`}
                      >
                        {rate}x
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      patchEdit({
                        filterPreset: 'none',
                        brightness: 100,
                        contrast: 100,
                        saturation: 100,
                        playbackRate: 1,
                      })
                    }
                    className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-3 text-xs font-bold text-white/80"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>إعادة ضبط الألوان</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Export Progress Bar OR Two Apply Mode Buttons */}
          <div className="border-t border-white/10 bg-[#161210] px-3 py-3 sm:px-5">
            {exporting ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-[#f3dfc4]">
                  <span className="inline-flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin text-[#c5a37b]" />
                    <span>جاري قص وضغط وتجهيز الفيديو ({exportProgress}%)...</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      cancelExportRef.current = true;
                    }}
                    className="rounded-xl border border-rose-400/40 bg-rose-500/20 px-3 py-1.5 text-xs font-bold text-rose-200"
                  >
                    إلغاء
                  </button>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#8f6d4c] to-[#c5a37b] transition-all duration-150"
                    style={{ width: `${exportProgress}%` }}
                  />
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  disabled={applying}
                  onClick={() => void handleCompressAndExport()}
                  className={`inline-flex min-h-[46px] items-center justify-center gap-2 rounded-2xl border px-4 text-xs font-bold transition disabled:opacity-50 ${
                    isOversizeFile
                      ? 'border-amber-400 bg-amber-500/25 text-amber-100 hover:bg-amber-500/35'
                      : 'border-white/20 bg-white/5 text-white hover:bg-white/10'
                  }`}
                >
                  <Scissors className="h-4 w-4 text-[#c5a37b]" />
                  <span>قص وضغط وتصدير ثم رفع</span>
                </button>

                <button
                  type="button"
                  disabled={applying}
                  onClick={() => void handleFastApply()}
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#8f6d4c] to-[#c5a37b] px-4 text-xs font-bold text-white shadow-lg transition hover:brightness-105 disabled:opacity-50"
                >
                  {applying ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Check className="h-4 w-4" />
                  )}
                  <span>
                    {applying ? 'جاري الرفع والحفظ...' : 'حفظ وتطبيق فوري'}
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
