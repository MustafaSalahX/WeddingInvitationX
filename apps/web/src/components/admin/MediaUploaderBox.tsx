'use client';

import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  Loader2,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  uploadAsset,
  type UploadAssetType,
  type UploadScope,
} from '@/lib/admin-api';
import { UpgradeLockBadge, adminSecondaryButtonClass } from './AdminUi';
import { ImageCropModal, type ImageCropAspectKey } from './ImageCropModal';

export interface MediaUploaderBoxProps {
  label: string;
  description?: string;
  scope: UploadScope;
  assetType: UploadAssetType;
  accept: string;
  value: string | null;
  weddingId?: string;
  disabled?: boolean;
  lockedLabel?: string;
  defaultResetUrl?: string | null;
  previewKind: 'image' | 'video' | 'audio';
  enableImageCrop?: boolean;
  cropDefaultAspect?: ImageCropAspectKey;
  customPickButtonLabel?: string;
  onFileSelectedIntercept?: (file: File) => void;
  extraActions?: React.ReactNode;
  externalProgress?: number | null;
  externalError?: string | null;
  onUploaded: (url: string | null) => void;
}

export function MediaUploaderBox({
  label,
  description,
  scope,
  assetType,
  accept,
  value,
  weddingId,
  disabled = false,
  lockedLabel,
  defaultResetUrl,
  previewKind,
  enableImageCrop = false,
  cropDefaultAspect = '4:5',
  customPickButtonLabel,
  onFileSelectedIntercept,
  extraActions,
  externalProgress = null,
  externalError = null,
  onUploaded,
}: MediaUploaderBoxProps): React.JSX.Element {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pendingCropFile, setPendingCropFile] = useState<File | null>(null);

  const effectiveProgress = externalProgress ?? progress;
  const effectiveError = externalError ?? error;
  const isUploading = effectiveProgress !== null && effectiveProgress < 100;

  const effectiveAccept =
    previewKind === 'video' && !accept.includes('video/*')
      ? `video/*,${accept}`
      : accept;

  const performUpload = async (file: File) => {
    setError(null);
    setProgress(2);

    try {
      const result = await uploadAsset({
        scope,
        assetType,
        file,
        weddingId,
        onProgress: (pct) => setProgress(pct),
      });
      onUploaded(result.publicUrl);
      setTimeout(() => setProgress(null), 900);
    } catch (err) {
      setProgress(null);
      setError(err instanceof Error ? err.message : 'تعذر رفع الملف');
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || disabled) return;

    if (onFileSelectedIntercept) {
      onFileSelectedIntercept(file);
      return;
    }

    if (enableImageCrop && previewKind === 'image') {
      setPendingCropFile(file);
      return;
    }

    await performUpload(file);
  };

  return (
    <div className="space-y-3 rounded-2xl border border-[#dfd0b8]/80 bg-[#f7f3ed]/55 p-3.5 sm:p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-bold text-[#3b322b]">{label}</h3>
            {disabled && <UpgradeLockBadge label={lockedLabel} />}
          </div>
          {description && (
            <p className="mt-0.5 text-xs leading-relaxed text-[#74665a]">
              {description}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={inputRef}
            type="file"
            accept={effectiveAccept}
            disabled={disabled || isUploading}
            onChange={handleFileChange}
            className="hidden"
          />

          <button
            type="button"
            disabled={disabled || isUploading}
            onClick={() => inputRef.current?.click()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-[#8f6d4c] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isUploading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Upload className="h-4 w-4" />
            )}
            <span>
              {customPickButtonLabel || (value ? 'تغيير الملف' : 'رفع ملف')}
            </span>
          </button>

          {extraActions}

          {defaultResetUrl && value !== defaultResetUrl && !disabled && (
            <button
              type="button"
              onClick={() => onUploaded(defaultResetUrl)}
              className={`${adminSecondaryButtonClass} min-h-[44px] px-3 text-xs`}
              title="استعادة الافتراضي"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>الافتراضي</span>
            </button>
          )}

          {value && !disabled && (
            <button
              type="button"
              onClick={() => onUploaded(null)}
              aria-label={`إزالة ${label}`}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-2xl border border-rose-200 bg-rose-50 px-3 text-xs font-bold text-rose-700 transition hover:bg-rose-100"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {effectiveProgress !== null && (
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px] font-semibold text-[#8f6d4c]">
            <span>
              {effectiveProgress < 100 ? 'جاري الرفع...' : 'تم الرفع بنجاح'}
            </span>
            <span>{effectiveProgress}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#dfd0b8]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#8f6d4c] to-[#c5a37b] transition-all duration-200"
              style={{ width: `${effectiveProgress}%` }}
            />
          </div>
        </div>
      )}

      {effectiveError && (
        <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
          {effectiveError}
        </p>
      )}

      {value ? (
        <div className="overflow-hidden rounded-2xl border border-[#dfd0b8] bg-white p-2">
          {previewKind === 'image' && (
            <img
              src={value}
              alt={label}
              className="max-h-44 w-full rounded-xl object-cover"
            />
          )}
          {previewKind === 'video' && (
            <video
              src={value}
              controls
              playsInline
              className="max-h-52 w-full rounded-xl bg-black/90"
            />
          )}
          {previewKind === 'audio' && (
            <div className="flex items-center gap-2 p-1">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              <audio src={value} controls className="h-10 w-full" />
            </div>
          )}
        </div>
      ) : (
        <p className="text-xs text-[#74665a]">لم يتم رفع ملف بعد.</p>
      )}

      {enableImageCrop && previewKind === 'image' && (
        <ImageCropModal
          open={pendingCropFile !== null}
          file={pendingCropFile}
          title={`قص وضبط: ${label}`}
          defaultAspect={cropDefaultAspect}
          onClose={() => setPendingCropFile(null)}
          onConfirm={(cropped) => {
            setPendingCropFile(null);
            void performUpload(cropped);
          }}
          onUseOriginal={(orig) => {
            setPendingCropFile(null);
            void performUpload(orig);
          }}
        />
      )}
    </div>
  );
}
