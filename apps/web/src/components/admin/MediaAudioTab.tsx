'use client';

import React, { useState } from 'react';
import {
  DEFAULT_VIDEO_EDIT_CONFIG,
  type AudioMode,
  type ResolvedWeddingPayload,
  type VideoEditConfig,
} from '@re/shared';
import {
  AlertTriangle,
  Film,
  ImageIcon,
  Music,
  Scissors,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { uploadAsset } from '@/lib/admin-api';
import { AdminCard, adminPrimaryButtonClass } from './AdminUi';
import { MediaUploaderBox } from './MediaUploaderBox';
import {
  HERO_HEIGHT_OPTIONS,
  VIDEO_ASPECT_OPTIONS,
  VIDEO_FILTER_PRESETS,
  VideoEditorModal,
  formatTimeMmSs,
  type VideoEditorApplyResult,
} from './VideoEditorModal';

const AUDIO_MODE_OPTIONS: Array<{
  value: AudioMode;
  title: string;
  desc: string;
  icon: React.ReactNode;
}> = [
  {
    value: 'music_priority',
    title: 'الأغنية أولاً (كتم صوت الفيديو)',
    desc: 'تعمل موسيقى الخلفية المختارة مع بقاء الفيديو صامتاً في الخلفية.',
    icon: <Music className="h-4 w-4" />,
  },
  {
    value: 'video_audio_fallback',
    title: 'صوت الفيديو احتياطياً',
    desc: 'يعمل صوت الفيديو تلقائياً في حال عدم إضافة أغنية، وعند وجود أغنية تعمل الأغنية.',
    icon: <Volume2 className="h-4 w-4" />,
  },
  {
    value: 'video_audio_only',
    title: 'صوت الفيديو فقط',
    desc: 'يتم تجاهل موسيقى الخلفية وتشغيل صوت الفيديو نفسه مع زر التحكم في الصوت.',
    icon: <Film className="h-4 w-4" />,
  },
  {
    value: 'muted',
    title: 'دعوة صامتة بالكامل',
    desc: 'إيقاف صوت الموسيقى وصوت الفيديو تلقائياً عند فتح الدعوة.',
    icon: <VolumeX className="h-4 w-4" />,
  },
];

async function detectIncompatibleVideoCodec(file: File): Promise<string | null> {
  const name = file.name.toLowerCase();
  if (name.endsWith('.webm') || file.type === 'video/webm') {
    return 'ملفات WebM لا تعمل على هواتف iPhone / Safari — يُنصح بتحويل الفيديو إلى MP4 (H.264 + AAC) لضمان التشغيل على جميع الأجهزة.';
  }

  try {
    const headLen = Math.min(file.size, 65536);
    const tailStart = Math.max(0, file.size - 131072);
    const [headBuf, tailBuf] = await Promise.all([
      file.slice(0, headLen).arrayBuffer(),
      tailStart > 0 ? file.slice(tailStart).arrayBuffer() : Promise.resolve(new ArrayBuffer(0)),
    ]);

    const decoder = new TextDecoder('latin1');
    const combined = decoder.decode(headBuf) + decoder.decode(tailBuf);

    if (combined.includes('hev1')) {
      return 'تم اكتشاف ترميز HEVC (hev1) في هذا الفيديو — لا يعمل على iPhone Safari وبعض المتصفحات. يُنصح بتصدير الفيديو بصيغة MP4 (H.264 + AAC) لضمان التشغيل على كل الأجهزة.';
    }
    if (combined.includes('av01')) {
      return 'تم اكتشاف ترميز AV1 في هذا الفيديو — قد لا يعمل على بعض هواتف iPhone القديمة. يُنصح باستخدام MP4 (H.264 + AAC).';
    }
    if (combined.includes('vp09')) {
      return 'تم اكتشاف ترميز VP9 في هذا الفيديو — لا يعمل على معظم أجهزة iOS Safari. يُنصح باستخدام MP4 (H.264 + AAC).';
    }
  } catch {
    // ignore slice/read failures on unsupported webviews
  }

  return null;
}

export function MediaAudioTab({
  draft,
  onPatch,
  onAutoSaveMedia,
}: {
  draft: ResolvedWeddingPayload;
  onPatch: (patch: Partial<ResolvedWeddingPayload>) => void;
  onAutoSaveMedia?: (
    patch: Partial<ResolvedWeddingPayload>,
    successMsg?: string,
  ) => Promise<void>;
}): React.JSX.Element {
  const canCustomVideo = draft.effectiveFeatures.customVideo;
  const canCustomMusic = draft.effectiveFeatures.customMusic;

  const [editorOpen, setEditorOpen] = useState(false);
  const [pendingVideoFile, setPendingVideoFile] = useState<File | null>(null);
  const [videoUploadProgress, setVideoUploadProgress] = useState<number | null>(
    null,
  );
  const [videoUploadError, setVideoUploadError] = useState<string | null>(null);
  const [videoCodecWarning, setVideoCodecWarning] = useState<string | null>(null);

  const activeVideoEdit: VideoEditConfig = {
    ...DEFAULT_VIDEO_EDIT_CONFIG,
    ...(draft.contentConfig.videoEdit ?? {}),
  };

  const persistPatch = async (
    patch: Partial<ResolvedWeddingPayload>,
    msg?: string,
  ) => {
    if (onAutoSaveMedia) {
      await onAutoSaveMedia(patch, msg);
    } else {
      onPatch(patch);
    }
  };

  const handleVideoFilePicked = (file: File) => {
    setVideoUploadError(null);
    setVideoCodecWarning(null);
    setPendingVideoFile(file);
    setEditorOpen(true);
    void detectIncompatibleVideoCodec(file).then((warning) => {
      if (warning) setVideoCodecWarning(warning);
    });
  };

  const handleOpenExistingEditor = () => {
    setVideoUploadError(null);
    setPendingVideoFile(null);
    setEditorOpen(true);
  };

  const handleCapturePoster = async (posterFile: File) => {
    const uploaded = await uploadAsset({
      scope: 'wedding',
      assetType: 'HERO_POSTER',
      file: posterFile,
      weddingId: draft.id,
    });
    await persistPatch(
      { videoPosterUrl: uploaded.publicUrl },
      'تم التقاط وحفظ صورة الغلاف من الفيديو بنجاح',
    );
  };

  const handleEditorApply = async (result: VideoEditorApplyResult) => {
    setVideoUploadError(null);
    let nextVideoUrl = draft.videoUrl;
    let nextPosterUrl = draft.videoPosterUrl;

    if (result.fileToUpload) {
      setEditorOpen(false);
      setVideoUploadProgress(4);
      try {
        const uploaded = await uploadAsset({
          scope: 'wedding',
          assetType: 'VIDEO',
          file: result.fileToUpload,
          weddingId: draft.id,
          onProgress: (pct) => setVideoUploadProgress(pct),
        });
        nextVideoUrl = uploaded.publicUrl;
        setTimeout(() => setVideoUploadProgress(null), 900);
      } catch (err) {
        setVideoUploadProgress(null);
        setVideoUploadError(
          err instanceof Error ? err.message : 'تعذر رفع الفيديو',
        );
        return;
      }
    } else {
      setEditorOpen(false);
    }

    if (result.capturedPosterFile && !nextPosterUrl) {
      try {
        const posterUp = await uploadAsset({
          scope: 'wedding',
          assetType: 'HERO_POSTER',
          file: result.capturedPosterFile,
          weddingId: draft.id,
        });
        nextPosterUrl = posterUp.publicUrl;
      } catch {
        // optional fallback
      }
    }

    setPendingVideoFile(null);
    await persistPatch(
      {
        videoUrl: nextVideoUrl,
        videoPosterUrl: nextPosterUrl,
        contentConfig: {
          ...draft.contentConfig,
          videoEdit: result.videoEdit,
        },
      },
      'تم رفع وحفظ الفيديو وإعدادات القص والتوقيت تلقائياً',
    );
  };

  const aspectLabel =
    VIDEO_ASPECT_OPTIONS.find((a) => a.key === activeVideoEdit.aspectRatio)
      ?.label ?? 'قوس الهيرو';
  const heightLabel =
    HERO_HEIGHT_OPTIONS.find((h) => h.key === activeVideoEdit.heroHeightMode)
      ?.label ?? 'قياسي';
  const filterLabel =
    VIDEO_FILTER_PRESETS.find((f) => f.key === activeVideoEdit.filterPreset)
      ?.label ?? 'أصلي';

  return (
    <div className="space-y-4">
      <AdminCard
        title="فيديو وصورة الغلاف الرئيسي"
        subtitle="ارفع فيديو العروسين بأي مدة وقُم بقصه وضبط إطاره وتوقيته وألوانه مباشرة داخل المحرر"
        action={
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-[#f7f3ed] text-[#8f6d4c]">
            <ImageIcon className="h-4 w-4" />
          </span>
        }
      >
        <div className="space-y-4">
          <MediaUploaderBox
            label="فيديو العروسين (MP4 / WebM / MOV)"
            description="يدعم أي مدة فيديو (10 ثوانٍ، دقيقة، أو أكثر) مع محرر قص وضبط إطار وتقليم مدمج"
            scope="wedding"
            assetType="VIDEO"
            accept="video/*,.mp4,.mov,.webm,.m4v,.3gp"
            value={draft.videoUrl}
            weddingId={draft.id}
            disabled={!canCustomVideo}
            lockedLabel="متاح في الباقة الملكية والماسية"
            previewKind="video"
            customPickButtonLabel={
              draft.videoUrl ? 'رفع فيديو جديد' : 'اختيار فيديو وفتح المحرر'
            }
            onFileSelectedIntercept={handleVideoFilePicked}
            externalProgress={videoUploadProgress}
            externalError={videoUploadError}
            onUploaded={(url) =>
              void persistPatch(
                { videoUrl: url },
                url ? 'تم تحديث الفيديو وحفظه' : 'تمت إزالة الفيديو وحفظ التغيير',
              )
            }
          />

          {videoCodecWarning && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <p className="leading-relaxed">{videoCodecWarning}</p>
            </div>
          )}

          {/* Prominent Video Editor Button + Active VideoEdit Summary Badges */}
          {canCustomVideo && draft.videoUrl && (
            <div className="space-y-3 rounded-2xl border border-[#c5a37b]/50 bg-gradient-to-l from-[#f7f3ed] to-[#fcfaf6] p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div>
                  <div className="flex items-center gap-1.5 text-sm font-bold text-[#3b322b]">
                    <Sparkles className="h-4 w-4 text-[#8f6d4c]" />
                    <span>تعديل القص والتوقيت والفلاتر</span>
                  </div>
                  <p className="mt-0.5 text-xs text-[#74665a]">
                    عدّل التقريب، التدوير، بداية ونهاية التشغيل، ألوان الفيديو، أو
                    التقط صورة غلاف بضغطة زر
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleOpenExistingEditor}
                  className={`${adminPrimaryButtonClass} w-full sm:w-auto`}
                >
                  <Scissors className="h-4 w-4" />
                  <span>✂️ فتح محرر الفيديو والقص والضبط</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-[#3b322b]">
                <span className="rounded-full border border-[#dfd0b8] bg-white px-2.5 py-1">
                  الإطار: {aspectLabel}
                </span>
                <span className="rounded-full border border-[#dfd0b8] bg-white px-2.5 py-1">
                  الارتفاع: {heightLabel}
                </span>
                <span className="rounded-full border border-[#dfd0b8] bg-white px-2.5 py-1">
                  التقريب: {activeVideoEdit.zoom.toFixed(1)}x
                </span>
                {(activeVideoEdit.trimStartSec > 0 ||
                  activeVideoEdit.trimEndSec !== null) && (
                  <span className="rounded-full border border-[#c5a37b]/60 bg-[#f7f3ed] px-2.5 py-1 text-[#8f6d4c]">
                    التوقيت: {formatTimeMmSs(activeVideoEdit.trimStartSec)} →{' '}
                    {activeVideoEdit.trimEndSec !== null
                      ? formatTimeMmSs(activeVideoEdit.trimEndSec)
                      : 'النهاية'}
                  </span>
                )}
                {activeVideoEdit.rotation !== 0 && (
                  <span className="rounded-full border border-[#dfd0b8] bg-white px-2.5 py-1">
                    تدوير: {activeVideoEdit.rotation}°
                  </span>
                )}
                {activeVideoEdit.flipX && (
                  <span className="rounded-full border border-[#dfd0b8] bg-white px-2.5 py-1">
                    معكوس أفقياً
                  </span>
                )}
                {activeVideoEdit.filterPreset !== 'none' && (
                  <span className="rounded-full border border-[#c5a37b]/60 bg-[#f7f3ed] px-2.5 py-1 text-[#8f6d4c]">
                    فلتر: {filterLabel}
                  </span>
                )}
                {activeVideoEdit.playbackRate !== 1 && (
                  <span className="rounded-full border border-[#dfd0b8] bg-white px-2.5 py-1">
                    السرعة: {activeVideoEdit.playbackRate}x
                  </span>
                )}
              </div>
            </div>
          )}

          <MediaUploaderBox
            label="صورة الهيرو الثابتة / غلاف الفيديو"
            description="اختياري تماماً — اتركه فارغاً لعرض الفيديو فقط بدون أي صورة ثابتة (مع أداة قص مدمجة)"
            scope="wedding"
            assetType="HERO_POSTER"
            accept="image/*,.jpg,.jpeg,.png,.webp,.avif,.heic"
            value={draft.videoPosterUrl}
            weddingId={draft.id}
            previewKind="image"
            enableImageCrop
            cropDefaultAspect="4:5"
            onUploaded={(url) =>
              void persistPatch(
                { videoPosterUrl: url },
                url
                  ? 'تم حفظ صورة الغلاف تلقائياً'
                  : 'تمت إزالة صورة الغلاف — سيُعرض الفيديو فقط',
              )
            }
          />
        </div>
      </AdminCard>

      <AdminCard
        title="الموسيقى ونظام الصوت الذكي"
        subtitle="تحكم كامل في الأولوية بين الأغنية وصوت الفيديو الأصلي"
        action={
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-[#f7f3ed] text-[#8f6d4c]">
            <Music className="h-4 w-4" />
          </span>
        }
      >
        <div className="space-y-4">
          <MediaUploaderBox
            label="موسيقى / أغنية الخلفية (MP3 / WAV / AAC)"
            description="تعمل بسلاسة فور لمس الضيف لفتح الدعوة بما يتوافق مع متصفحات iOS Safari"
            scope="wedding"
            assetType="AUDIO"
            accept="audio/*,.mp3,.wav,.m4a,.aac,.ogg"
            value={draft.musicUrl}
            weddingId={draft.id}
            disabled={!canCustomMusic}
            lockedLabel="موسيقى مخصصة في باقة أعلى"
            defaultResetUrl="/assets/demo-music.wav"
            previewKind="audio"
            onUploaded={(url) =>
              void persistPatch(
                { musicUrl: url },
                'تم حفظ موسيقى الخلفية تلقائياً',
              )
            }
          />

          <div className="space-y-2">
            <span className="block text-xs font-bold text-[#3b322b] sm:text-sm">
              وضع تشغيل الصوت الذكي
            </span>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {AUDIO_MODE_OPTIONS.map((opt) => {
                const active = draft.audioMode === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onPatch({ audioMode: opt.value })}
                    className={`flex min-h-[68px] flex-col items-start justify-center rounded-2xl border p-3.5 text-right transition ${
                      active
                        ? 'border-[#8f6d4c] bg-[#f7f3ed] ring-2 ring-[#c5a37b]/30'
                        : 'border-[#dfd0b8] bg-white hover:bg-[#f7f3ed]/50'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-sm font-bold text-[#3b322b]">
                      <span className="text-[#8f6d4c]">{opt.icon}</span>
                      <span>{opt.title}</span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#74665a]">
                      {opt.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </AdminCard>

      <VideoEditorModal
        open={editorOpen}
        file={pendingVideoFile}
        videoUrl={pendingVideoFile ? null : draft.videoUrl}
        initialEdit={activeVideoEdit}
        floralArchUrl={draft.effectiveThemeConfig.assets.floralArchUrl}
        onClose={() => {
          setEditorOpen(false);
          setPendingVideoFile(null);
        }}
        onApply={handleEditorApply}
        onCapturePoster={handleCapturePoster}
      />
    </div>
  );
}
