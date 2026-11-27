'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react';
import type { ResolvedWeddingPayload } from '@re/shared';

interface GallerySectionProps {
  wedding: ResolvedWeddingPayload;
  previewMode?: boolean;
}

export function GallerySection({
  wedding,
  previewMode = false,
}: GallerySectionProps): React.JSX.Element | null {
  const { sectionVisibility, effectiveFeatures, contentConfig } = wedding;

  const photos = [...(contentConfig.gallery ?? [])].sort(
    (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0),
  );
  const limitedPhotos =
    effectiveFeatures.maxGalleryPhotos > 0
      ? photos.slice(0, effectiveFeatures.maxGalleryPhotos)
      : photos;

  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);

  useEffect(() => {
    if (activeIndex >= limitedPhotos.length && limitedPhotos.length > 0) {
      setActiveIndex(0);
    }
  }, [activeIndex, limitedPhotos.length]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
      if (e.key === 'ArrowRight') {
        setActiveIndex((prev) => (prev + 1) % limitedPhotos.length);
      }
      if (e.key === 'ArrowLeft') {
        setActiveIndex(
          (prev) => (prev - 1 + limitedPhotos.length) % limitedPhotos.length,
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxOpen, limitedPhotos.length]);

  if (
    !sectionVisibility.gallery ||
    !effectiveFeatures.photoGallery ||
    limitedPhotos.length === 0
  ) {
    return null;
  }

  const currentPhoto = limitedPhotos[activeIndex] ?? limitedPhotos[0];

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % limitedPhotos.length);
  };

  const handlePrev = () => {
    setActiveIndex(
      (prev) => (prev - 1 + limitedPhotos.length) % limitedPhotos.length,
    );
  };

  return (
    <>
      <motion.section
        initial={previewMode ? false : { opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.12 }}
        transition={{ duration: 0.55 }}
        className="silk-card"
        aria-label="ألبوم صور العروسين"
      >
        <h2 className="section-heading">
          {contentConfig.galleryHeading || 'لحظاتنا الجميلة'}
        </h2>

        <div
          className="relative overflow-hidden rounded-2xl border"
          style={{
            borderColor:
              'color-mix(in srgb, var(--champagne) 45%, transparent)',
          }}
          onTouchStart={(e) => setTouchStartX(e.touches[0]?.clientX ?? null)}
          onTouchEnd={(e) => {
            if (touchStartX === null) return;
            const endX = e.changedTouches[0]?.clientX ?? touchStartX;
            const diff = touchStartX - endX;
            if (Math.abs(diff) > 36) {
              if (diff > 0) handleNext();
              else handlePrev();
            }
            setTouchStartX(null);
          }}
        >
          <div className="relative aspect-[4/3] w-full overflow-hidden bg-black/10">
            <AnimatePresence mode="wait">
              <motion.img
                key={currentPhoto.id}
                src={currentPhoto.url}
                alt={currentPhoto.caption || 'صورة من ذكريات العروسين'}
                initial={{ opacity: 0.35, scale: 1.03 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0.35 }}
                transition={{ duration: 0.35 }}
                className="h-full w-full cursor-pointer object-cover"
                onClick={() => setLightboxOpen(true)}
              />
            </AnimatePresence>

            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              className="absolute top-2.5 left-2.5 grid h-9 w-9 cursor-pointer place-items-center rounded-full bg-black/45 text-white backdrop-blur-sm transition hover:bg-black/65"
              aria-label="تكبير الصورة"
            >
              <Expand className="h-4 w-4" />
            </button>

            {limitedPhotos.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={handlePrev}
                  className="absolute top-1/2 right-2.5 grid h-9 w-9 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-black/40 text-white backdrop-blur-sm transition hover:bg-black/65"
                  aria-label="الصورة السابقة"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  className="absolute top-1/2 left-2.5 grid h-9 w-9 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-black/40 text-white backdrop-blur-sm transition hover:bg-black/65"
                  aria-label="الصورة التالية"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
              </>
            )}
          </div>

          {sectionVisibility.galleryCaptions && currentPhoto.caption && (
            <div
              className="px-3 py-2.5 text-center text-xs font-medium"
              style={{
                backgroundColor:
                  'color-mix(in srgb, var(--bg-cream) 88%, transparent)',
                color: 'var(--espresso)',
              }}
            >
              {currentPhoto.caption}
            </div>
          )}
        </div>

        {limitedPhotos.length > 1 && (
          <div className="mt-3 flex items-center justify-center gap-1.5">
            {limitedPhotos.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={`عرض الصورة ${idx + 1}`}
                className="h-2 cursor-pointer rounded-full transition-all"
                style={{
                  width: idx === activeIndex ? '20px' : '8px',
                  backgroundColor:
                    idx === activeIndex
                      ? 'var(--caramel)'
                      : 'color-mix(in srgb, var(--champagne) 45%, transparent)',
                }}
              />
            ))}
          </div>
        )}
      </motion.section>

      {/* Full-Screen Lightbox */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-[2000] flex flex-col items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="عرض الصورة بالحجم الكامل"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            className="absolute top-4 left-4 grid h-11 w-11 cursor-pointer place-items-center rounded-full bg-white/15 text-white hover:bg-white/25"
            aria-label="إغلاق"
          >
            <X className="h-5 w-5" />
          </button>

          <div
            className="relative max-h-[82vh] max-w-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={currentPhoto.url}
              alt={currentPhoto.caption || 'صورة مكبرة'}
              className="max-h-[75vh] w-auto rounded-2xl object-contain shadow-2xl"
            />
            {sectionVisibility.galleryCaptions && currentPhoto.caption && (
              <p className="mt-3 text-center text-sm text-white/90">
                {currentPhoto.caption}
              </p>
            )}
          </div>
        </div>
      )}
    </>
  );
}
