'use client';

import React, { useEffect, useState } from 'react';
import {
  mergeThemeConfig,
  type ResolvedWeddingPayload,
  type ThemeOrnaments,
  type ThemeOverrides,
  type ThemePalette,
} from '@re/shared';
import { Check, Lock, Palette, RotateCcw, Sparkles } from 'lucide-react';
import {
  listMyWeddingThemes,
  type WeddingAdminThemeItem,
} from '@/lib/admin-api';
import {
  AdminCard,
  AdminToggle,
  ColorField,
  UpgradeLockBadge,
  adminSecondaryButtonClass,
} from './AdminUi';

const PALETTE_LABELS: Array<{ key: keyof Omit<ThemePalette, 'isDark' | 'surfaceGlass' | 'shadowColor'>; label: string }> = [
  { key: 'bgIvory', label: 'لون الخلفية الأساسي' },
  { key: 'bgCream', label: 'لون البطاقات والكروت' },
  { key: 'champagne', label: 'لون الشمبانيا / الذهبي' },
  { key: 'champagneLight', label: 'لون الإطارات الفاتحة' },
  { key: 'caramel', label: 'لون التمييز الدافئ (Accent)' },
  { key: 'espresso', label: 'لون النصوص الأساسية' },
  { key: 'taupe', label: 'لون النصوص الثانوية' },
  { key: 'blush', label: 'لون اللمسة الرومانسية (Blush)' },
];

export function ThemePickerTab({
  draft,
  onPatch,
}: {
  draft: ResolvedWeddingPayload;
  onPatch: (patch: Partial<ResolvedWeddingPayload>) => void;
}): React.JSX.Element {
  const [themes, setThemes] = useState<WeddingAdminThemeItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    listMyWeddingThemes()
      .then((rows) => {
        if (active) setThemes(rows);
      })
      .catch(() => {
        if (active) {
          setThemes([
            {
              ...draft.theme,
              isAllowed: true,
              isCurrent: true,
            },
          ]);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [draft.theme]);

  const canOverride = draft.effectiveFeatures.customThemeOverrides;
  const effectiveTheme = draft.effectiveThemeConfig;

  const selectTheme = (item: WeddingAdminThemeItem) => {
    if (!item.isAllowed) return;
    onPatch({
      theme: item,
      effectiveThemeConfig: mergeThemeConfig(item.config, draft.themeOverrides),
    });
  };

  const updateOverride = (nextOverrides: ThemeOverrides | null) => {
    onPatch({
      themeOverrides: nextOverrides,
      effectiveThemeConfig: mergeThemeConfig(draft.theme.config, nextOverrides),
    });
  };

  const updatePaletteToken = <K extends keyof ThemePalette>(
    key: K,
    value: ThemePalette[K],
  ) => {
    const current: ThemeOverrides = draft.themeOverrides ?? {};
    const next: ThemeOverrides = {
      ...current,
      palette: {
        ...current.palette,
        [key]: value,
      },
    };
    updateOverride(next);
  };

  const updateOrnament = <K extends keyof ThemeOrnaments>(
    key: K,
    value: ThemeOrnaments[K],
  ) => {
    const current: ThemeOverrides = draft.themeOverrides ?? {};
    const next: ThemeOverrides = {
      ...current,
      ornaments: {
        ...current.ornaments,
        [key]: value,
      },
    };
    updateOverride(next);
  };

  return (
    <div className="space-y-4">
      <AdminCard
        title="معرض الثيمات الفاخرة"
        subtitle="اختر ثيم الدعوة بضغطة واحدة وشاهد النتيجة فوراً في المعاينة الحية"
        action={
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-[#f7f3ed] text-[#8f6d4c]">
            <Sparkles className="h-4 w-4" />
          </span>
        }
      >
        {loading ? (
          <div className="py-8 text-center text-sm text-[#74665a]">
            جاري تحميل الثيمات المتاحة...
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {themes.map((item) => {
              const selected = draft.theme.id === item.id;
              const p = item.config.palette;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={!item.isAllowed}
                  onClick={() => selectTheme(item)}
                  className={`flex flex-col justify-between rounded-2xl border p-3.5 text-right transition ${
                    selected
                      ? 'border-[#8f6d4c] bg-[#f7f3ed] ring-2 ring-[#c5a37b]/40'
                      : 'border-[#dfd0b8] bg-white hover:bg-[#f7f3ed]/50'
                  } ${!item.isAllowed ? 'cursor-not-allowed opacity-65' : ''}`}
                >
                  <div>
                    <div className="mb-2.5 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        {[p.bgIvory, p.bgCream, p.champagne, p.caramel, p.espresso].map(
                          (color, i) => (
                            <span
                              key={`${item.id}-${i}`}
                              className="h-5 w-5 rounded-full border border-black/10 shadow-xs"
                              style={{ backgroundColor: color }}
                            />
                          ),
                        )}
                      </div>

                      {!item.isAllowed ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                          <Lock className="h-3 w-3" />
                          باقة أعلى
                        </span>
                      ) : selected ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#8f6d4c] px-2.5 py-0.5 text-[11px] font-bold text-white">
                          <Check className="h-3 w-3" />
                          مُستخدم حالياً
                        </span>
                      ) : (
                        <span className="rounded-full bg-[#f7f3ed] px-2.5 py-0.5 text-[11px] font-semibold text-[#8f6d4c]">
                          متاح
                        </span>
                      )}
                    </div>

                    <div className="text-sm font-bold text-[#3b322b]">
                      {item.nameAr}
                    </div>
                    <div className="text-[11px] font-medium text-[#74665a]" dir="ltr">
                      {item.nameEn}
                    </div>
                    {item.descriptionAr && (
                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#74665a]">
                        {item.descriptionAr}
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </AdminCard>

      <AdminCard
        title="تخصيص ألوان وزخارف هذا الحفل"
        subtitle="عدّل الألوان والزوايا والإطارات فوق الثيم المختار دون التأثير على بقية المنصة"
        action={
          !canOverride ? (
            <UpgradeLockBadge label="الباقة الملكية والماسية" />
          ) : draft.themeOverrides ? (
            <button
              type="button"
              onClick={() => updateOverride(null)}
              className={`${adminSecondaryButtonClass} min-h-[38px] px-3 text-xs`}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>استعادة ألوان الثيم</span>
            </button>
          ) : (
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-[#f7f3ed] text-[#8f6d4c]">
              <Palette className="h-4 w-4" />
            </span>
          )
        }
      >
        <div
          className={`space-y-4 ${!canOverride ? 'pointer-events-none opacity-60' : ''}`}
        >
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {PALETTE_LABELS.map((item) => (
              <ColorField
                key={item.key}
                label={item.label}
                disabled={!canOverride}
                value={effectiveTheme.palette[item.key]}
                onChange={(next) => updatePaletteToken(item.key, next)}
              />
            ))}
          </div>

          <AdminToggle
            checked={effectiveTheme.palette.isDark}
            disabled={!canOverride}
            onChange={(next) => updatePaletteToken('isDark', next)}
            label="الوضع الليلي الداكن (Dark Luxury Mode)"
            description="يضبط التباين والإضاءة الخلفية تلقائياً للثيمات الليلية"
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="block space-y-1.5">
              <span className="block text-xs font-bold text-[#3b322b]">
                شكل القوس العلوي
              </span>
              <select
                disabled={!canOverride}
                value={effectiveTheme.ornaments.archStyle}
                onChange={(e) =>
                  updateOrnament(
                    'archStyle',
                    e.target.value as ThemeOrnaments['archStyle'],
                  )
                }
                className="min-h-[44px] w-full rounded-2xl border border-[#dfd0b8] bg-white px-3 text-xs font-semibold text-[#3b322b]"
              >
                <option value="floral">زهور بوهيمية</option>
                <option value="geometric">هندسي ذهبي</option>
                <option value="minimal">خطوط ناعمة</option>
                <option value="none">بدون قوس</option>
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="block text-xs font-bold text-[#3b322b]">
                شكل الفواصل
              </span>
              <select
                disabled={!canOverride}
                value={effectiveTheme.ornaments.dividerStyle}
                onChange={(e) =>
                  updateOrnament(
                    'dividerStyle',
                    e.target.value as ThemeOrnaments['dividerStyle'],
                  )
                }
                className="min-h-[44px] w-full rounded-2xl border border-[#dfd0b8] bg-white px-3 text-xs font-semibold text-[#3b322b]"
              >
                <option value="flourish">زخرفة ملكية</option>
                <option value="diamond">معيّن ذهبي</option>
                <option value="minimal">خط ناعم</option>
                <option value="line">خط مستقيم</option>
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="block text-xs font-bold text-[#3b322b]">
                إطار البطاقات
              </span>
              <select
                disabled={!canOverride}
                value={effectiveTheme.ornaments.cardBorderStyle}
                onChange={(e) =>
                  updateOrnament(
                    'cardBorderStyle',
                    e.target.value as ThemeOrnaments['cardBorderStyle'],
                  )
                }
                className="min-h-[44px] w-full rounded-2xl border border-[#dfd0b8] bg-white px-3 text-xs font-semibold text-[#3b322b]"
              >
                <option value="double-gold">إطار ذهبي مزدوج</option>
                <option value="ornate">زخرفي فاخر</option>
                <option value="glass">زجاجي شفاف</option>
                <option value="soft-shadow">ظل ناعم</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-[#dfd0b8] bg-white p-3">
              <div className="mb-1 flex justify-between text-xs font-bold text-[#3b322b]">
                <span>استدارة البطاقات</span>
                <span>{effectiveTheme.ornaments.cardRadiusPx}px</span>
              </div>
              <input
                type="range"
                min={0}
                max={40}
                disabled={!canOverride}
                value={effectiveTheme.ornaments.cardRadiusPx}
                onChange={(e) =>
                  updateOrnament('cardRadiusPx', Number(e.target.value))
                }
                className="w-full accent-[#8f6d4c]"
              />
            </div>

            <div className="rounded-2xl border border-[#dfd0b8] bg-white p-3">
              <div className="mb-1 flex justify-between text-xs font-bold text-[#3b322b]">
                <span>شفافية قوس الزهور</span>
                <span>
                  {Math.round(effectiveTheme.ornaments.heroArchOpacity * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                disabled={!canOverride}
                value={effectiveTheme.ornaments.heroArchOpacity}
                onChange={(e) =>
                  updateOrnament(
                    'heroArchOpacity',
                    Number.parseFloat(e.target.value),
                  )
                }
                className="w-full accent-[#8f6d4c]"
              />
            </div>

            <div className="rounded-2xl border border-[#dfd0b8] bg-white p-3">
              <div className="mb-1 flex justify-between text-xs font-bold text-[#3b322b]">
                <span>شفافية زهور الزوايا</span>
                <span>
                  {Math.round(
                    effectiveTheme.ornaments.cornerFloralsOpacity * 100,
                  )}
                  %
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                disabled={!canOverride}
                value={effectiveTheme.ornaments.cornerFloralsOpacity}
                onChange={(e) =>
                  updateOrnament(
                    'cornerFloralsOpacity',
                    Number.parseFloat(e.target.value),
                  )
                }
                className="w-full accent-[#8f6d4c]"
              />
            </div>
          </div>

          <AdminToggle
            checked={effectiveTheme.ornaments.videoArchMaskEnabled}
            disabled={!canOverride}
            onChange={(next) => updateOrnament('videoArchMaskEnabled', next)}
            label="قناع القوس الإسلامي على فيديو وصورة الهيرو"
            description="يُظهر الفيديو داخل إطار مقوّس أنيق من الأعلى"
          />
        </div>
      </AdminCard>
    </div>
  );
}
