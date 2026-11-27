'use client';

import React, { useState } from 'react';
import dynamic from 'next/dynamic';
import { parseGoogleMapsCoords, type ResolvedWeddingPayload } from '@re/shared';
import { ExternalLink, MapPin, Navigation } from 'lucide-react';
import {
  AdminCard,
  AdminField,
  AdminToggle,
  UpgradeLockBadge,
  adminInputClass,
  adminSecondaryButtonClass,
} from './AdminUi';

const MapPicker = dynamic(() => import('./MapPicker'), {
  ssr: false,
  loading: () => (
    <div className="flex h-[260px] items-center justify-center rounded-2xl border border-[#dfd0b8] bg-[#f7f3ed] text-sm font-medium text-[#74665a]">
      جاري تحميل الخريطة التفاعلية...
    </div>
  ),
});

export function LocationMapTab({
  draft,
  onPatch,
}: {
  draft: ResolvedWeddingPayload;
  onPatch: (patch: Partial<ResolvedWeddingPayload>) => void;
}): React.JSX.Element {
  const [extractNotice, setExtractNotice] = useState<string | null>(null);
  const canInteractiveMap = draft.effectiveFeatures.interactiveMap;

  const handleMapsUrlChange = (url: string) => {
    const coords = parseGoogleMapsCoords(url);
    if (coords) {
      setExtractNotice(
        `تم استخراج الإحداثيات تلقائياً (${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)})`,
      );
      onPatch({
        googleMapsUrl: url,
        venueLat: coords.lat,
        venueLng: coords.lng,
      });
    } else {
      setExtractNotice(null);
      onPatch({ googleMapsUrl: url });
    }
  };

  const handleMapPick = (lat: number, lng: number) => {
    const generatedUrl = `https://maps.google.com/?q=${lat.toFixed(6)},${lng.toFixed(6)}`;
    setExtractNotice(
      `تم تحديث الدبوس (${lat.toFixed(4)}, ${lng.toFixed(4)}) وتحديث رابط الخريطة`,
    );
    onPatch({
      venueLat: lat,
      venueLng: lng,
      googleMapsUrl: generatedUrl,
    });
  };

  const resetCairoCenter = () => {
    handleMapPick(30.0074, 31.4913);
  };

  return (
    <div className="space-y-4">
      <AdminCard
        title="تفاصيل القاعة والموقع"
        subtitle="تظهر هذه البيانات في الهيرو وبطاقة المكان وأزرار الاتجاهات"
        action={
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-[#f7f3ed] text-[#8f6d4c]">
            <MapPin className="h-4 w-4" />
          </span>
        }
      >
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <AdminField label="اسم القاعة أو الفندق">
            <input
              type="text"
              value={draft.venueName}
              onChange={(e) => onPatch({ venueName: e.target.value })}
              placeholder="قاعة اللؤلؤة الملكية"
              className={adminInputClass}
            />
          </AdminField>

          <AdminField label="المنطقة / المدينة">
            <input
              type="text"
              value={draft.venueArea}
              onChange={(e) => onPatch({ venueArea: e.target.value })}
              placeholder="التجمع الخامس — القاهرة"
              className={adminInputClass}
            />
          </AdminField>
        </div>

        <div className="mt-4 space-y-2">
          <AdminField
            label="رابط خرائط جوجل (Google Maps URL)"
            hint="الصق رابط خرائط جوجل ليتم استخراج خط الطول والعرض تلقائياً"
          >
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="url"
                dir="ltr"
                value={draft.googleMapsUrl}
                onChange={(e) => handleMapsUrlChange(e.target.value)}
                placeholder="https://maps.google.com/?q=30.0074,31.4913"
                className={adminInputClass}
              />
              {draft.googleMapsUrl && (
                <a
                  href={draft.googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${adminSecondaryButtonClass} shrink-0`}
                >
                  <ExternalLink className="h-4 w-4" />
                  <span>فتح الرابط</span>
                </a>
              )}
            </div>
          </AdminField>

          {extractNotice && (
            <p className="rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
              {extractNotice}
            </p>
          )}
        </div>
      </AdminCard>

      <AdminCard
        title="تحديد الموقع على الخريطة التفاعلية"
        subtitle="اضغط على الخريطة أو اسحب الدبوس لتحديد مكان القاعة بدقة"
        action={
          !canInteractiveMap ? (
            <UpgradeLockBadge />
          ) : (
            <button
              type="button"
              onClick={resetCairoCenter}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#dfd0b8] bg-white px-3 text-xs font-bold text-[#8f6d4c] hover:bg-[#f7f3ed]"
            >
              <Navigation className="h-3.5 w-3.5" />
              <span>مركز القاهرة</span>
            </button>
          )
        }
      >
        <div className="space-y-4">
          <MapPicker
            lat={draft.venueLat}
            lng={draft.venueLng}
            venueName={draft.venueName}
            onChangeCoords={handleMapPick}
          />

          <div className="grid grid-cols-2 gap-3">
            <AdminField label="خط العرض (Latitude)">
              <input
                type="number"
                step="0.000001"
                dir="ltr"
                value={draft.venueLat ?? ''}
                onChange={(e) => {
                  const v = Number.parseFloat(e.target.value);
                  onPatch({ venueLat: Number.isFinite(v) ? v : null });
                }}
                placeholder="30.0074"
                className={`${adminInputClass} font-mono text-xs`}
              />
            </AdminField>

            <AdminField label="خط الطول (Longitude)">
              <input
                type="number"
                step="0.000001"
                dir="ltr"
                value={draft.venueLng ?? ''}
                onChange={(e) => {
                  const v = Number.parseFloat(e.target.value);
                  onPatch({ venueLng: Number.isFinite(v) ? v : null });
                }}
                placeholder="31.4913"
                className={`${adminInputClass} font-mono text-xs`}
              />
            </AdminField>
          </div>

          <AdminToggle
            checked={draft.sectionVisibility.scheduleMapEmbed}
            disabled={!canInteractiveMap}
            badge={!canInteractiveMap ? <UpgradeLockBadge /> : undefined}
            onChange={(next) =>
              onPatch({
                sectionVisibility: {
                  ...draft.sectionVisibility,
                  scheduleMapEmbed: next,
                },
              })
            }
            label="إظهار الخريطة المصغرة داخل قسم الموقع والبرنامج"
            description="يعرض خريطة تفاعلية مباشرة لضيوفك مع زر فتح الاتجاهات"
          />
        </div>
      </AdminCard>
    </div>
  );
}
