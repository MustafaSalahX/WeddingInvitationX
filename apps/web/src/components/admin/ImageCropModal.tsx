'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Crop,
  Grid3x3,
  Loader2,
  RotateCcw,
  RotateCw,
  X,
  ZoomIn,
} from 'lucide-react';

export type ImageCropAspectKey = '4:5' | '1:1' | '16:9' | '9:16' | 'free';

export interface ImageCropModalProps {
  open: boolean;
  file: File | null;
  title?: string;
  defaultAspect?: ImageCropAspectKey;
  onClose: () => void;
  onConfirm: (croppedFile: File) => void;
  onUseOriginal: (originalFile: File) => void;
}

const ASPECT_OPTIONS: Array<{
  key: ImageCropAspectKey;
  label: string;
  ratio: number | null;
}> = [
  { key: '4:5', label: '4:5', ratio: 4 / 5 },
  { key: '1:1', label: '1:1', ratio: 1 },
  { key: '16:9', label: '16:9', ratio: 16 / 9 },
  { key: '9:16', label: '9:16', ratio: 9 / 16 },
  { key: 'free', label: 'حر', ratio: null },
];

export function ImageCropModal({
  open,
  file,
  title = 'قص وضبط الصورة',
  defaultAspect = '4:5',
  onClose,
  onConfirm,
  onUseOriginal,
}: ImageCropModalProps): React.JSX.Element | null {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number }>({
    w: 1000,
    h: 1250,
  });
  const [aspectKey, setAspectKey] = useState<ImageCropAspectKey>(defaultAspect);
  const [focalX, setFocalX] = useState(50);
  const [focalY, setFocalY] = useState(50);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState<0 | 90 | 180 | 270>(0);
  const [showGrid, setShowGrid] = useState(true);
  const [exporting, setExporting] = useState(false);

  const frameRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStartDistRef = useRef<number | null>(null);
  const pinchStartZoomRef = useRef<number>(1);
  const dragPrevRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (!open || !file) {
      setObjectUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setObjectUrl(url);
    setAspectKey(defaultAspect);
    setFocalX(50);
    setFocalY(50);
    setZoom(1);
    setRotation(0);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [open, file, defaultAspect]);

  const effectiveAspect = useMemo(() => {
    const preset = ASPECT_OPTIONS.find((a) => a.key === aspectKey);
    if (preset?.ratio) return preset.ratio;
    const isSwapped = rotation === 90 || rotation === 270;
    const w = isSwapped ? naturalSize.h : naturalSize.w;
    const h = isSwapped ? naturalSize.w : naturalSize.h;
    return w > 0 && h > 0 ? Math.max(0.45, Math.min(2.2, w / h)) : 4 / 5;
  }, [aspectKey, naturalSize, rotation]);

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
      pinchStartZoomRef.current = zoom;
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
        Math.min(3, pinchStartZoomRef.current * (dist / pinchStartDistRef.current)),
      );
      setZoom(Number(nextZoom.toFixed(2)));
      return;
    }

    if (pointersRef.current.size === 1 && dragPrevRef.current) {
      const box = frameRef.current?.getBoundingClientRect();
      const dx = e.clientX - dragPrevRef.current.x;
      const dy = e.clientY - dragPrevRef.current.y;
      dragPrevRef.current = { x: e.clientX, y: e.clientY };
      if (!box || box.width === 0 || box.height === 0) return;

      const sensitivity = 100 / Math.max(1, zoom);
      setFocalX((prev) =>
        Math.max(0, Math.min(100, prev - (dx / box.width) * sensitivity)),
      );
      setFocalY((prev) =>
        Math.max(0, Math.min(100, prev - (dy / box.height) * sensitivity)),
      );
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

  const handleRotate = () => {
    setRotation((prev) => ((prev + 90) % 360) as 0 | 90 | 180 | 270);
  };

  const handleReset = () => {
    setFocalX(50);
    setFocalY(50);
    setZoom(1);
    setRotation(0);
    setAspectKey(defaultAspect);
  };

  const handleConfirmCrop = async () => {
    const img = imgRef.current;
    if (!img || !file || exporting) return;
    setExporting(true);

    try {
      const imgW = img.naturalWidth || naturalSize.w;
      const imgH = img.naturalHeight || naturalSize.h;
      const isSwapped = rotation === 90 || rotation === 270;
      const effW = isSwapped ? imgH : imgW;
      const effH = isSwapped ? imgW : imgH;

      const maxDim = 1600;
      let outW = maxDim;
      let outH = Math.round(maxDim / effectiveAspect);
      if (outH > maxDim) {
        outH = maxDim;
        outW = Math.round(maxDim * effectiveAspect);
      }

      const canvas = document.createElement('canvas');
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');

      const coverScale = Math.max(outW / effW, outH / effH);
      const baseW = effW * coverScale;
      const baseH = effH * coverScale;
      const drawW = baseW * zoom;
      const drawH = baseH * zoom;

      const bx = (outW - baseW) * (focalX / 100);
      const by = (outH - baseH) * (focalY / 100);
      const ox = outW * (focalX / 100);
      const oy = outH * (focalY / 100);

      const finalLeft = ox + (bx - ox) * zoom;
      const finalTop = oy + (by - oy) * zoom;
      const centerX = finalLeft + drawW / 2;
      const centerY = finalTop + drawH / 2;

      ctx.fillStyle = '#f7f3ed';
      ctx.fillRect(0, 0, outW, outH);

      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate((rotation * Math.PI) / 180);
      const unrotatedDrawW = imgW * coverScale * zoom;
      const unrotatedDrawH = imgH * coverScale * zoom;
      ctx.drawImage(
        img,
        -unrotatedDrawW / 2,
        -unrotatedDrawH / 2,
        unrotatedDrawW,
        unrotatedDrawH,
      );
      ctx.restore();

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/jpeg', 0.9),
      );
      if (!blob) throw new Error('تعذر تصدير الصورة المقصوصة');

      const baseName = file.name.replace(/\.[^.]+$/, '') || 'photo';
      const croppedFile = new File([blob], `${baseName}-cropped.jpg`, {
        type: 'image/jpeg',
      });
      onConfirm(croppedFile);
    } catch {
      onUseOriginal(file);
    } finally {
      setExporting(false);
    }
  };

  if (!open || !file || !objectUrl) return null;

  const isSwapped = rotation === 90 || rotation === 270;
  const rotationCompensationScale = isSwapped
    ? Math.max(effectiveAspect, 1 / effectiveAspect)
    : 1;

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 flex h-[100dvh] flex-col bg-[#1a1512] text-[#fcfaf6] sm:items-center sm:justify-center sm:bg-black/75 sm:p-4"
    >
      <div className="flex h-full w-full flex-col overflow-hidden bg-[#1a1512] sm:h-[90dvh] sm:max-h-[820px] sm:max-w-2xl sm:rounded-3xl sm:border sm:border-[#c5a37b]/30 sm:shadow-2xl">
        {/* Top Bar */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-white/10 px-4 py-3">
          <div className="flex items-center gap-2">
            <Crop className="h-4 w-4 text-[#c5a37b]" />
            <h3 className="text-sm font-bold">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق محرر الصور"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Interactive Crop Canvas */}
        <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-[#100d0b] p-4">
          <div
            ref={frameRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUpOrCancel}
            onPointerCancel={handlePointerUpOrCancel}
            style={{
              aspectRatio: String(effectiveAspect),
              touchAction: 'none',
            }}
            className="relative max-h-full max-w-full cursor-grab overflow-hidden rounded-2xl border-2 border-[#c5a37b] bg-black shadow-2xl active:cursor-grabbing"
          >
            <img
              ref={imgRef}
              src={objectUrl}
              alt="معاينة القص"
              draggable={false}
              onLoad={(e) => {
                const el = e.currentTarget;
                setNaturalSize({
                  w: el.naturalWidth || 1000,
                  h: el.naturalHeight || 1250,
                });
              }}
              style={{
                objectPosition: `${focalX}% ${focalY}%`,
                transformOrigin: `${focalX}% ${focalY}%`,
                transform: `scale(${zoom * rotationCompensationScale}) rotate(${rotation}deg)`,
              }}
              className="h-full w-full select-none object-cover transition-transform duration-75"
            />

            {showGrid && (
              <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
                {Array.from({ length: 9 }).map((_, i) => (
                  <div key={i} className="border border-white/25" />
                ))}
              </div>
            )}
          </div>

          <div className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-black/60 px-3 py-1 text-[11px] text-white/80">
            اسحب بإصبع لتحريك الصورة • قرّب بإصبعين للتكبير
          </div>
        </div>

        {/* Controls Panel */}
        <div className="shrink-0 space-y-3 border-t border-white/10 bg-[#221c18] px-4 py-3">
          {/* Aspect Ratio Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {ASPECT_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setAspectKey(opt.key)}
                className={`min-h-[40px] shrink-0 rounded-xl border px-3.5 text-xs font-bold transition ${
                  aspectKey === opt.key
                    ? 'border-[#c5a37b] bg-[#c5a37b] text-[#1a1512]'
                    : 'border-white/15 bg-white/5 text-white/80 hover:bg-white/10'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Zoom Slider & Quick Actions */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex min-w-[180px] flex-1 items-center gap-2">
              <ZoomIn className="h-4 w-4 shrink-0 text-[#c5a37b]" />
              <input
                type="range"
                min={1}
                max={3}
                step={0.05}
                value={zoom}
                onChange={(e) => setZoom(Number.parseFloat(e.target.value))}
                className="w-full accent-[#c5a37b]"
              />
              <span className="w-10 text-left font-mono text-xs text-white/80">
                {zoom.toFixed(1)}x
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleRotate}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 text-xs font-bold text-white hover:bg-white/10"
              >
                <RotateCw className="h-4 w-4 text-[#c5a37b]" />
                <span>تدوير 90°</span>
              </button>

              <button
                type="button"
                onClick={() => setShowGrid((g) => !g)}
                className={`flex h-11 w-11 items-center justify-center rounded-xl border transition ${
                  showGrid
                    ? 'border-[#c5a37b] bg-[#c5a37b]/20 text-[#c5a37b]'
                    : 'border-white/15 bg-white/5 text-white/70'
                }`}
                title="إظهار / إخفاء الشبكة"
              >
                <Grid3x3 className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={handleReset}
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-white/80 hover:bg-white/10"
                title="إعادة ضبط"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-2">
            <button
              type="button"
              disabled={exporting}
              onClick={() => onUseOriginal(file)}
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-2xl border border-white/20 bg-white/5 px-4 text-xs font-bold text-white transition hover:bg-white/10 disabled:opacity-50"
            >
              <span>استخدام بدون قص</span>
            </button>

            <button
              type="button"
              disabled={exporting}
              onClick={handleConfirmCrop}
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#8f6d4c] to-[#c5a37b] px-4 text-xs font-bold text-white shadow-lg transition hover:brightness-105 disabled:opacity-50"
            >
              {exporting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Check className="h-4 w-4" />
              )}
              <span>{exporting ? 'جاري القص...' : 'اعتماد القص والرفع'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
