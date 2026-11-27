'use client';

import React from 'react';
import type { NameLanguage, ResolvedWeddingPayload } from '@re/shared';
import {
  AlertCircle,
  Calendar,
  Heart,
  Link2,
  Sparkles,
  Users,
  Wand2,
} from 'lucide-react';
import {
  AdminCard,
  AdminField,
  AdminToggle,
  adminInputClass,
  adminSecondaryButtonClass,
} from './AdminUi';

export interface WeddingDraftControlsProps {
  draft: ResolvedWeddingPayload;
  onPatch: (patch: Partial<ResolvedWeddingPayload>) => void;
}

const RESERVED_SLUGS = new Set([
  'admin',
  'super-admin',
  'gallery',
  'api',
  'assets',
  '_next',
]);

function validateSlug(slug: string): string | null {
  const cleaned = slug.trim().toLowerCase();
  if (cleaned.length < 2) {
    return 'يجب أن يتكون الرابط من حرفين إنجليزيين على الأقل';
  }
  if (cleaned.length > 80) {
    return 'الرابط طويل جداً (الحد الأقصى 80 حرفاً)';
  }
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(cleaned)) {
    return 'يُسمح فقط بالأحرف الإنجليزية الصغيرة (a-z) والأرقام والشرطة (-) دون مسافات أو رموز';
  }
  if (RESERVED_SLUGS.has(cleaned)) {
    return 'هذا الرابط محجوز للنظام، يرجى اختيار اسم آخر';
  }
  return null;
}

function generateSlugFromNames(groomEn: string, brideEn: string): string {
  const clean = (s: string) =>
    s
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  const g = clean(groomEn);
  const b = clean(brideEn);
  if (g && b) return `${g}-${b}`;
  if (g || b) return `${g || b}-wedding`;
  return `wedding-${new Date().getFullYear()}`;
}

function isoToLocalDatetimeInput(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '2026-12-24T19:00';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function localDatetimeInputToIso(val: string): string {
  if (!val) return new Date().toISOString();
  const date = new Date(val);
  if (Number.isNaN(date.getTime())) return new Date().toISOString();
  return date.toISOString();
}

export function BasicsFamiliesTab({
  draft,
  onPatch,
}: WeddingDraftControlsProps): React.JSX.Element {
  const formattedArabicDate = (() => {
    const d = new Date(draft.eventDateIso);
    if (Number.isNaN(d.getTime())) return '';
    return new Intl.DateTimeFormat('ar-EG', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(d);
  })();

  const handleLanguageChange = (lang: NameLanguage) => {
    onPatch({ nameLanguage: lang });
  };

  const siteOrigin =
    typeof window !== 'undefined'
      ? window.location.origin
      : process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  const slugError = validateSlug(draft.slug);

  const handleSlugInputChange = (raw: string) => {
    const normalized = raw
      .toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9-]/g, '');
    onPatch({ slug: normalized });
  };

  return (
    <div className="space-y-4">
      <AdminCard
        title="بيانات العروسين"
        subtitle="الأسماء الرسمية للعروسين بالعربية والإنجليزية والمونوجرام الظاهر على الغلاف والختم"
      >
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <AdminField label="اسم العريس (بالعربي)">
            <input
              type="text"
              value={draft.groomNameAr}
              onChange={(e) => onPatch({ groomNameAr: e.target.value })}
              placeholder="مثال: أحمد"
              className={adminInputClass}
            />
          </AdminField>

          <AdminField label="اسم العروس (بالعربي)">
            <input
              type="text"
              value={draft.brideNameAr}
              onChange={(e) => onPatch({ brideNameAr: e.target.value })}
              placeholder="مثال: ريهام"
              className={adminInputClass}
            />
          </AdminField>

          <AdminField label="اسم العريس (بالإنجليزي)">
            <input
              type="text"
              dir="ltr"
              value={draft.groomNameEn}
              onChange={(e) => onPatch({ groomNameEn: e.target.value })}
              placeholder="Ahmed"
              className={adminInputClass}
            />
          </AdminField>

          <AdminField label="اسم العروس (بالإنجليزي)">
            <input
              type="text"
              dir="ltr"
              value={draft.brideNameEn}
              onChange={(e) => onPatch({ brideNameEn: e.target.value })}
              placeholder="Reham"
              className={adminInputClass}
            />
          </AdminField>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <AdminField
            label="حروف المونوجرام (Monogram)"
            hint="يظهر داخل ختم الشمع وعلى التذييل النهائي"
          >
            <input
              type="text"
              dir="ltr"
              maxLength={20}
              value={draft.monogram}
              onChange={(e) => onPatch({ monogram: e.target.value })}
              placeholder="A & R"
              className={`${adminInputClass} text-center font-serif font-bold tracking-wider`}
            />
          </AdminField>

          <div className="space-y-1.5">
            <span className="block text-xs font-bold text-[#3b322b] sm:text-sm">
              لغة الأسماء الرئيسية في الغلاف والهيرو
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleLanguageChange('ar')}
                className={`min-h-[44px] rounded-2xl border px-3 py-2 text-sm font-bold transition ${
                  draft.nameLanguage === 'ar'
                    ? 'border-[#8f6d4c] bg-[#8f6d4c] text-white shadow-sm'
                    : 'border-[#dfd0b8] bg-white text-[#3b322b] hover:bg-[#f7f3ed]'
                }`}
              >
                العربية ({draft.groomNameAr} & {draft.brideNameAr})
              </button>
              <button
                type="button"
                onClick={() => handleLanguageChange('en')}
                className={`min-h-[44px] rounded-2xl border px-3 py-2 text-sm font-bold transition ${
                  draft.nameLanguage === 'en'
                    ? 'border-[#8f6d4c] bg-[#8f6d4c] text-white shadow-sm'
                    : 'border-[#dfd0b8] bg-white text-[#3b322b] hover:bg-[#f7f3ed]'
                }`}
              >
                English ({draft.groomNameEn} & {draft.brideNameEn})
              </button>
            </div>
          </div>
        </div>
      </AdminCard>

      {/* Dynamic Invitation Link (slug) Editor */}
      <AdminCard
        title="رابط الدعوة المخصص (Dynamic Link)"
        subtitle="خصّص الرابط المباشر الذي يشاركه الضيوف لفتح دعوتكم"
        action={
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-[#f7f3ed] text-[#8f6d4c]">
            <Link2 className="h-4 w-4" />
          </span>
        }
      >
        <div className="space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <AdminField
              label="الاسم المختصر للرابط (Slug)"
              className="flex-1"
            >
              <input
                type="text"
                dir="ltr"
                value={draft.slug}
                onChange={(e) => handleSlugInputChange(e.target.value)}
                placeholder="ahmed-reham"
                className={`${adminInputClass} font-mono text-sm ${
                  slugError ? 'border-rose-400 focus:border-rose-500' : ''
                }`}
              />
            </AdminField>

            <button
              type="button"
              onClick={() =>
                onPatch({
                  slug: generateSlugFromNames(
                    draft.groomNameEn,
                    draft.brideNameEn,
                  ),
                })
              }
              className={`${adminSecondaryButtonClass} shrink-0`}
            >
              <Wand2 className="h-4 w-4 text-[#8f6d4c]" />
              <span>توليد تلقائي</span>
            </button>
          </div>

          {slugError && (
            <div className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{slugError}</span>
            </div>
          )}

          <div className="rounded-2xl border border-[#dfd0b8]/80 bg-[#f7f3ed]/70 px-3.5 py-2.5">
            <div className="text-[11px] font-bold text-[#74665a]">
              معاينة الرابط المباشر للدعوة:
            </div>
            <div
              dir="ltr"
              className="mt-0.5 break-all font-mono text-xs font-bold text-[#8f6d4c]"
            >
              {siteOrigin}/{draft.slug || 'your-slug'}
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-[#74665a]">
              ملاحظة: عند حفظ التغييرات، سيتحدّث رابط الدعوة المباشر وروابط
              الضيوف الشخصية تلقائياً بالرابط الجديد.
            </p>
          </div>
        </div>
      </AdminCard>

      <AdminCard
        title="العائلتان الكريمتان"
        subtitle="تظهر عائلة العريس وعائلة العروس بشكل مستقل ومتناسق داخل بطاقة الدعوة الكريمة"
        action={
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-[#f7f3ed] text-[#8f6d4c]">
            <Users className="h-4 w-4" />
          </span>
        }
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-3 rounded-2xl border border-[#dfd0b8]/70 bg-[#f7f3ed]/50 p-3.5">
            <div className="flex items-center gap-2 text-xs font-bold text-[#8f6d4c]">
              <Heart className="h-3.5 w-3.5" />
              <span>عائلة العريس</span>
            </div>
            <AdminField label="اسم عائلة العريس (بالعربي)">
              <input
                type="text"
                value={draft.groomFamilyAr}
                onChange={(e) => onPatch({ groomFamilyAr: e.target.value })}
                placeholder="آل الشرقاوي"
                className={adminInputClass}
              />
            </AdminField>
            <AdminField label="اسم عائلة العريس (بالإنجليزي)">
              <input
                type="text"
                dir="ltr"
                value={draft.groomFamilyEn}
                onChange={(e) => onPatch({ groomFamilyEn: e.target.value })}
                placeholder="El-Sharkawy Family"
                className={adminInputClass}
              />
            </AdminField>
          </div>

          <div className="space-y-3 rounded-2xl border border-[#dfd0b8]/70 bg-[#f7f3ed]/50 p-3.5">
            <div className="flex items-center gap-2 text-xs font-bold text-[#8f6d4c]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>عائلة العروس</span>
            </div>
            <AdminField label="اسم عائلة العروس (بالعربي)">
              <input
                type="text"
                value={draft.brideFamilyAr}
                onChange={(e) => onPatch({ brideFamilyAr: e.target.value })}
                placeholder="آل المنصور"
                className={adminInputClass}
              />
            </AdminField>
            <AdminField label="اسم عائلة العروس (بالإنجليزي)">
              <input
                type="text"
                dir="ltr"
                value={draft.brideFamilyEn}
                onChange={(e) => onPatch({ brideFamilyEn: e.target.value })}
                placeholder="El-Mansour Family"
                className={adminInputClass}
              />
            </AdminField>
          </div>
        </div>
      </AdminCard>

      <AdminCard
        title="موعد الحفل وحالة النشر"
        subtitle="يتم استخدام هذا الموعد تلقائياً في العد التنازلي وملف إضافة الموعد للتقويم"
        action={
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-[#f7f3ed] text-[#8f6d4c]">
            <Calendar className="h-4 w-4" />
          </span>
        }
      >
        <div className="space-y-4">
          <AdminField
            label="تاريخ وتوقيت حفل الزفاف"
            hint={formattedArabicDate ? `الموعد المعروض: ${formattedArabicDate}` : undefined}
          >
            <input
              type="datetime-local"
              dir="ltr"
              value={isoToLocalDatetimeInput(draft.eventDateIso)}
              onChange={(e) =>
                onPatch({ eventDateIso: localDatetimeInputToIso(e.target.value) })
              }
              className={adminInputClass}
            />
          </AdminField>

          <AdminToggle
            checked={draft.isPublished}
            onChange={(next) => onPatch({ isPublished: next })}
            label="نشر الدعوة وإتاحتها للمدعوين"
            description={
              draft.isPublished
                ? 'الدعوة منشورة ويمكن للضيوف فتح الروابط الخاصة والعامة'
                : 'الدعوة متوقفة مؤقتاً ولن تظهر للزوار حتى يتم تفعيل النشر'
            }
          />
        </div>
      </AdminCard>
    </div>
  );
}
