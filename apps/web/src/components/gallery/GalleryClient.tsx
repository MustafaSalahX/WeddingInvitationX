'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Check,
  Crown,
  Eye,
  ExternalLink,
  MessageCircle,
  Sparkles,
  X,
  Lock,
} from 'lucide-react';
import {
  DEFAULT_AHMED_REHAM_WEDDING,
  mergeThemeConfig,
  type GalleryPayload,
  type IntroStyle,
  type PackageEntity,
  type ResolvedWeddingPayload,
  type ThemeEntity,
} from '@re/shared';
import { InvitationView } from '@/components/invitation/InvitationView';
import { buildGalleryOrderWhatsappUrl } from '@/lib/whatsapp';

interface GalleryClientProps {
  gallery: GalleryPayload;
}

const FEATURE_ROWS: Array<{
  key: keyof PackageEntity['features'];
  label: string;
  format?: (val: number | boolean) => string;
}> = [
  {
    key: 'maxGuests',
    label: 'حد الضيوف المدعوين',
    format: (v) => `حتى ${v} ضيف`,
  },
  {
    key: 'allIntroStyles',
    label: 'الـ 3 فتحات التفاعلية (ورد، ظرف شمع، هدية)',
  },
  { key: 'customVideo', label: 'فيديو العروسين في الواجهة' },
  { key: 'customMusic', label: 'أغنية وموسيقى خاصة' },
  { key: 'poetrySection', label: 'قسم الشعر العربي المتحرك' },
  {
    key: 'maxGalleryPhotos',
    label: 'ألبوم صور العروسين',
    format: (v) => (Number(v) > 0 ? `حتى ${v} صورة` : 'غير متاح'),
  },
  { key: 'guestWishesWall', label: 'حائط التهاني والمحبة' },
  { key: 'interactiveMap', label: 'خريطة تفاعلية لمكان الحفل' },
  { key: 'fallingRosesEffect', label: 'تساقط بتلات الورد الحمراء' },
  { key: 'confettiEffect', label: 'مدافع الكونفيتي الاحتفالية' },
  { key: 'popSoundEffect', label: 'صوت احتفالي عند فتح الدعوة' },
  { key: 'customThemeOverrides', label: 'تخصيص ألوان وزخارف الثيم' },
  { key: 'whatsappBulkTools', label: 'أداة إرسال الواتساب الجماعي' },
  { key: 'excelImportExport', label: 'استيراد وتصدير قائمة الضيوف (Excel)' },
  { key: 'sectionReordering', label: 'إعادة ترتيب أقسام الدعوة' },
  { key: 'hidePlatformBranding', label: 'إزالة شعار المنصة (VIP)' },
];

export function GalleryClient({
  gallery,
}: GalleryClientProps): React.JSX.Element {
  const { themes, packages, demoWeddings, platformSettings } = gallery;

  const [previewTheme, setPreviewTheme] = useState<ThemeEntity | null>(null);
  const [previewIntro, setPreviewIntro] = useState<IntroStyle>('floral');
  const [previewForceOpened, setPreviewForceOpened] = useState(false);

  const activeThemes = useMemo(
    () =>
      [...themes]
        .filter((t) => t.isActive)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [themes],
  );

  const activePackages = useMemo(
    () =>
      [...packages]
        .filter((p) => p.isActive)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [packages],
  );

  const previewWedding: ResolvedWeddingPayload | null = useMemo(() => {
    if (!previewTheme) return null;
    return {
      ...DEFAULT_AHMED_REHAM_WEDDING,
      theme: previewTheme,
      effectiveThemeConfig: mergeThemeConfig(previewTheme.config, null),
      defaultIntroStyle: previewIntro,
    };
  }, [previewTheme, previewIntro]);

  const openThemePreview = (theme: ThemeEntity) => {
    setPreviewTheme(theme);
    setPreviewIntro(theme.config.intro.defaultStyle || 'floral');
    setPreviewForceOpened(false);
  };

  const whatsappContactUrl = buildGalleryOrderWhatsappUrl(
    platformSettings.supportWhatsapp,
  );

  return (
    <div
      dir="rtl"
      className="min-h-svh bg-[#f7f3ed] text-[#3b322b]"
      style={{
        backgroundImage:
          'radial-gradient(circle at top right, rgba(197,163,123,0.16), transparent 52%), radial-gradient(circle at bottom left, rgba(232,207,196,0.22), transparent 48%)',
      }}
    >
      {/* Top Announcement Banner */}
      {platformSettings.announcementAr && (
        <div className="bg-[#3b322b] px-4 py-2 text-center text-xs font-medium text-[#f7f3ed]">
          {platformSettings.announcementAr}
        </div>
      )}

      {/* Navigation Header */}
      <header className="sticky top-0 z-30 border-b border-[#c5a37b]/25 bg-[#fcfaf6]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-[#8f6d4c] to-[#c5a37b] text-sm font-bold text-white shadow-sm">
              ✦
            </div>
            <div>
              <span className="block font-[var(--font-ar-serif)] text-lg font-bold leading-none text-[#3b322b]">
                {platformSettings.brandNameAr}
              </span>
              <span className="block text-[11px] text-[#74665a]">
                {platformSettings.brandNameEn}
              </span>
            </div>
          </div>

          <nav className="flex flex-wrap items-center gap-2">
            <Link
              href={`/${platformSettings.defaultDemoWeddingSlug || 'ahmed-reham'}`}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#c5a37b]/50 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#3b322b] transition hover:bg-[#f7f3ed]"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#8f6d4c]" />
              <span>جرّب الدعوة الحية</span>
            </Link>

            <a
              href={whatsappContactUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-gradient-to-l from-[#8f6d4c] to-[#c5a37b] px-4 py-1.5 text-xs font-bold text-white shadow-sm transition hover:opacity-95"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              <span>احجز باقتك</span>
            </a>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section className="mx-auto max-w-5xl px-4 pt-10 pb-8 text-center sm:pt-14">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#c5a37b]/45 bg-[#fcfaf6] px-4 py-1 text-xs font-semibold text-[#8f6d4c] shadow-xs">
          <span>✦</span>
          <span>{platformSettings.taglineAr}</span>
        </span>

        <h1 className="mt-4 font-[var(--font-ar-serif)] text-3xl font-bold leading-snug text-[#3b322b] sm:text-5xl">
          {platformSettings.heroTitleAr}
        </h1>

        <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-[#74665a] sm:text-base">
          {platformSettings.heroSubtitleAr}
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <a
            href="#themes"
            className="inline-flex min-h-[46px] items-center justify-center rounded-full bg-gradient-to-l from-[#8f6d4c] to-[#c5a37b] px-7 py-2.5 text-sm font-bold text-white shadow-md transition hover:scale-[1.02]"
          >
            تصفّح الثيمات الفاخرة
          </a>
          <a
            href="#packages"
            className="inline-flex min-h-[46px] items-center justify-center rounded-full border border-[#c5a37b]/60 bg-[#fcfaf6] px-7 py-2.5 text-sm font-bold text-[#3b322b] transition hover:bg-white"
          >
            قارن الباقات والأسعار
          </a>
        </div>
      </section>

      {/* Themes Showcase */}
      <section id="themes" className="mx-auto max-w-6xl px-4 py-8">
        <div className="mb-6 flex flex-col gap-1 text-center sm:text-right">
          <h2 className="font-[var(--font-ar-serif)] text-2xl font-bold text-[#3b322b] sm:text-3xl">
            مكتبة الثيمات والتصاميم
          </h2>
          <p className="text-sm text-[#74665a]">
            اختر التصميم الأقرب لذوقك وجرّب فتحة الهدية والتفاصيل مباشرة في المعاينة الحية
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {activeThemes.map((theme) => {
            const p = theme.config.palette;
            return (
              <article
                key={theme.id}
                className="flex flex-col overflow-hidden rounded-3xl border border-[#c5a37b]/40 bg-[#fcfaf6] shadow-sm transition hover:-translate-y-1 hover:shadow-md"
              >
                {/* Mini Visual Card Preview */}
                <div
                  className="relative flex h-44 flex-col items-center justify-center overflow-hidden p-4 text-center"
                  style={{
                    backgroundColor: p.bgIvory,
                    color: p.espresso,
                  }}
                >
                  {theme.config.assets.floralCornerUrl && (
                    <img
                      src={theme.config.assets.floralCornerUrl}
                      alt=""
                      aria-hidden="true"
                      className="pointer-events-none absolute -bottom-3 -left-3 w-20 opacity-80"
                    />
                  )}
                  <span
                    className="mb-1 text-[10px] font-semibold tracking-[0.26em]"
                    style={{ color: p.caramel }}
                    dir="ltr"
                  >
                    SAVE THE DATE
                  </span>
                  <h3
                    className="text-2xl leading-tight"
                    style={{
                      fontFamily: 'var(--font-ar-calligraphy)',
                      color: p.espresso,
                    }}
                  >
                    أحمد &amp; ريهام
                  </h3>
                  <div className="mt-3 flex items-center gap-1.5">
                    {[p.bgIvory, p.champagne, p.caramel, p.espresso, p.blush].map(
                      (swatch, idx) => (
                        <span
                          key={idx}
                          className="h-4 w-4 rounded-full border border-black/15 shadow-2xs"
                          style={{ backgroundColor: swatch }}
                          title={swatch}
                        />
                      ),
                    )}
                  </div>
                  {p.isDark && (
                    <span className="absolute top-3 right-3 rounded-full bg-black/50 px-2.5 py-0.5 text-[10px] font-semibold text-[#d4af7a]">
                      ليلي فاخر
                    </span>
                  )}
                </div>

                {/* Theme Info & Actions */}
                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <h3 className="font-[var(--font-ar-serif)] text-lg font-bold text-[#3b322b]">
                      {theme.nameAr}
                    </h3>
                    <p className="text-[11px] font-medium text-[#8f6d4c]" dir="ltr">
                      {theme.nameEn}
                    </p>
                    {theme.descriptionAr && (
                      <p className="mt-2 text-xs leading-relaxed text-[#74665a]">
                        {theme.descriptionAr}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={() => openThemePreview(theme)}
                      className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-gradient-to-l from-[#8f6d4c] to-[#c5a37b] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:opacity-95"
                    >
                      <Eye className="h-4 w-4" />
                      <span>معاينة حية تفاعلية</span>
                    </button>

                    <Link
                      href={`/${platformSettings.defaultDemoWeddingSlug || 'ahmed-reham'}?theme=${encodeURIComponent(theme.slug)}`}
                      className="inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-full border border-[#c5a37b]/45 bg-white px-4 py-2 text-xs font-semibold text-[#3b322b] transition hover:bg-[#f7f3ed]"
                    >
                      <span>فتح كصفحة كاملة</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Packages & Feature Matrix */}
      <section id="packages" className="mx-auto max-w-6xl px-4 py-10">
        <div className="mb-8 text-center">
          <h2 className="font-[var(--font-ar-serif)] text-2xl font-bold text-[#3b322b] sm:text-3xl">
            الباقات والمميزات
          </h2>
          <p className="mt-1 text-sm text-[#74665a]">
            دفع مرة واحدة لكل حفل بدون أي رسوم شهرية — شاملة الاستضافة والرابط الخاص
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {activePackages.map((pkg) => {
            const orderUrl = buildGalleryOrderWhatsappUrl(
              platformSettings.supportWhatsapp,
              { packageName: pkg.nameAr },
            );

            return (
              <article
                key={pkg.id}
                className={`relative flex flex-col rounded-3xl border p-6 transition ${
                  pkg.isFeatured
                    ? 'border-[#8f6d4c] bg-white shadow-lg ring-2 ring-[#c5a37b]/30'
                    : 'border-[#c5a37b]/40 bg-[#fcfaf6] shadow-sm'
                }`}
              >
                {pkg.badgeTextAr && (
                  <span className="absolute -top-3 right-6 inline-flex items-center gap-1 rounded-full bg-gradient-to-l from-[#8f6d4c] to-[#c5a37b] px-3.5 py-1 text-xs font-bold text-white shadow-sm">
                    <Crown className="h-3.5 w-3.5" />
                    {pkg.badgeTextAr}
                  </span>
                )}

                <div className="border-b border-[#c5a37b]/25 pb-5">
                  <h3 className="font-[var(--font-ar-serif)] text-2xl font-bold text-[#3b322b]">
                    {pkg.nameAr}
                  </h3>
                  <p className="text-xs font-medium text-[#8f6d4c]" dir="ltr">
                    {pkg.nameEn}
                  </p>

                  <div className="mt-4 flex items-baseline gap-1.5">
                    <span className="font-[var(--font-en-serif)] text-4xl font-bold text-[#3b322b]">
                      {pkg.priceEgp.toLocaleString('en-US')}
                    </span>
                    <span className="text-sm font-bold text-[#8f6d4c]">ج.م</span>
                  </div>
                  {pkg.billingLabelAr && (
                    <p className="mt-1 text-xs text-[#74665a]">
                      {pkg.billingLabelAr}
                    </p>
                  )}
                  {pkg.descriptionAr && (
                    <p className="mt-3 text-xs leading-relaxed text-[#74665a]">
                      {pkg.descriptionAr}
                    </p>
                  )}
                </div>

                <ul className="my-5 flex flex-1 flex-col gap-2.5 text-xs">
                  {FEATURE_ROWS.map((row) => {
                    const rawVal = pkg.features[row.key];
                    const enabled =
                      typeof rawVal === 'boolean' ? rawVal : Number(rawVal) > 0;
                    const formatted = row.format ? row.format(rawVal) : null;

                    return (
                      <li
                        key={String(row.key)}
                        className={`flex items-center justify-between gap-2 ${
                          enabled ? 'text-[#3b322b]' : 'text-[#74665a]/55 line-through'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          {enabled ? (
                            <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-500/15 text-emerald-700">
                              <Check className="h-3 w-3" />
                            </span>
                          ) : (
                            <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-stone-200/70 text-stone-400">
                              <Lock className="h-3 w-3" />
                            </span>
                          )}
                          <span>{row.label}</span>
                        </span>
                        {formatted && (
                          <span className="shrink-0 font-bold text-[#8f6d4c]">
                            {formatted}
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>

                <a
                  href={orderUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold transition ${
                    pkg.isFeatured
                      ? 'bg-gradient-to-l from-[#8f6d4c] to-[#c5a37b] text-white shadow-md hover:opacity-95'
                      : 'border border-[#8f6d4c]/50 bg-white text-[#3b322b] hover:bg-[#f7f3ed]'
                  }`}
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>اطلب {pkg.nameAr} عبر واتساب</span>
                </a>
              </article>
            );
          })}
        </div>
      </section>

      {/* Demo Showcases Strip */}
      {demoWeddings.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-8">
          <h2 className="mb-4 font-[var(--font-ar-serif)] text-xl font-bold text-[#3b322b]">
            نماذج دعوات حية
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {demoWeddings.map((demo) => (
              <Link
                key={demo.id}
                href={`/${demo.slug}`}
                className="flex items-center justify-between rounded-2xl border border-[#c5a37b]/40 bg-[#fcfaf6] p-4 transition hover:border-[#8f6d4c] hover:shadow-sm"
              >
                <div>
                  <p className="font-[var(--font-ar-serif)] text-base font-bold text-[#3b322b]">
                    {demo.groomNameAr} &amp; {demo.brideNameAr}
                  </p>
                  <p className="text-xs text-[#74665a]">{demo.theme.nameAr}</p>
                </div>
                <span className="rounded-full bg-[#c5a37b]/15 px-3 py-1 text-xs font-bold text-[#8f6d4c]">
                  معاينة ↗
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Footer with subtle Admin Portal Links */}
      <footer className="border-t border-[#c5a37b]/25 bg-[#fcfaf6] px-4 py-8 text-center">
        <p className="font-[var(--font-ar-serif)] text-lg font-bold text-[#3b322b]">
          {platformSettings.brandNameAr} — {platformSettings.brandNameEn}
        </p>
        <p className="mt-1 text-xs text-[#74665a]">
          {platformSettings.taglineAr}
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-xs text-[#8f6d4c]">
          <Link href="/admin" className="hover:underline">
            لوحة تحكم العروسين
          </Link>
          <span>•</span>
          <Link href="/super-admin" className="hover:underline">
            إدارة المنصة
          </Link>
        </div>
      </footer>

      {/* Live Interactive Theme Preview Modal */}
      {previewTheme && previewWedding && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-label={`معاينة ثيم ${previewTheme.nameAr}`}
          onClick={() => setPreviewTheme(null)}
        >
          <div
            className="flex max-h-[94svh] w-full max-w-md flex-col overflow-hidden rounded-3xl border border-[#c5a37b]/40 bg-[#fcfaf6] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#c5a37b]/25 px-4 py-3">
              <div>
                <h3 className="text-sm font-bold text-[#3b322b]">
                  معاينة: {previewTheme.nameAr}
                </h3>
                <p className="text-[11px] text-[#74665a]">
                  جرّب الفتحة أو تصفّح داخل الدعوة
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewTheme(null)}
                className="grid h-9 w-9 cursor-pointer place-items-center rounded-full bg-[#c5a37b]/15 text-[#3b322b] hover:bg-[#c5a37b]/25"
                aria-label="إغلاق المعاينة"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#c5a37b]/20 bg-[#f7f3ed] px-3 py-2">
              <div className="flex items-center gap-1">
                {(['floral', 'envelope', 'giftbox'] as IntroStyle[]).map(
                  (style) => (
                    <button
                      key={style}
                      type="button"
                      onClick={() => {
                        setPreviewIntro(style);
                        setPreviewForceOpened(false);
                      }}
                      className={`min-h-[34px] cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                        previewIntro === style
                          ? 'bg-[#8f6d4c] text-white'
                          : 'bg-white text-[#3b322b] hover:bg-[#efe6d8]'
                      }`}
                    >
                      {style === 'floral'
                        ? 'غلاف الورد'
                        : style === 'envelope'
                        ? 'ظرف الشمع'
                        : 'صندوق هدية'}
                    </button>
                  ),
                )}
              </div>

              <button
                type="button"
                onClick={() => setPreviewForceOpened((prev) => !prev)}
                className="min-h-[34px] cursor-pointer rounded-full border border-[#c5a37b]/50 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#8f6d4c]"
              >
                {previewForceOpened ? 'عرض الغلاف' : 'الدخول مباشرة'}
              </button>
            </div>

            {/* Mobile Frame Container */}
            <div className="relative h-[68svh] min-h-[480px] w-full overflow-hidden bg-black/5">
              <InvitationView
                wedding={previewWedding}
                previewMode
                forceOpened={previewForceOpened}
                overrideIntroStyle={previewIntro}
              />
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-[#c5a37b]/25 px-4 py-2.5">
              <Link
                href={`/${platformSettings.defaultDemoWeddingSlug || 'ahmed-reham'}?theme=${encodeURIComponent(previewTheme.slug)}&intro=${previewIntro}`}
                className="inline-flex min-h-[38px] items-center gap-1 text-xs font-bold text-[#8f6d4c] hover:underline"
              >
                <span>فتح في صفحة مستقلة</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>

              <a
                href={buildGalleryOrderWhatsappUrl(
                  platformSettings.supportWhatsapp,
                  { themeName: previewTheme.nameAr },
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-gradient-to-l from-[#8f6d4c] to-[#c5a37b] px-4 py-1.5 text-xs font-bold text-white"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>احجز بهذا الثيم</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
