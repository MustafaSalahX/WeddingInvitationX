'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  type PackageFeatures,
  type PaymentStatus,
  type PlatformSettingsPublic,
} from '@re/shared';
import {
  CheckCircle2,
  Edit3,
  ExternalLink,
  KeyRound,
  LogIn,
  Plus,
  RefreshCw,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import {
  createSuperWedding,
  deleteSuperWedding,
  impersonateSuperWedding,
  resetSuperWeddingPassword,
  updatePlatformSettings,
  updateSuperWedding,
  type SuperAdminPackageRow,
  type SuperAdminThemeRow,
  type SuperAdminWeddingRow,
} from '@/lib/admin-api';
import {
  AdminCard,
  AdminField,
  AdminToggle,
  adminInputClass,
  adminPrimaryButtonClass,
  adminSecondaryButtonClass,
  adminTextareaClass,
} from '../admin/AdminUi';
import { PACKAGE_BOOLEAN_FEATURE_LABELS } from './PackagesManagerTab';

const PAYMENT_OPTIONS: Array<{ value: PaymentStatus; label: string }> = [
  { value: 'PENDING', label: 'بانتظار الدفع' },
  { value: 'PARTIAL', label: 'دفع جزئي' },
  { value: 'PAID', label: 'مدفوع بالكامل' },
  { value: 'COMPED', label: 'دعوة مجانية (هدية)' },
  { value: 'REFUNDED', label: 'مسترد' },
];

function generateStrongPassword(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$';
  let out = '';
  for (let i = 0; i < 12; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function toLocalDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '2026-12-24T19:00';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function toDateInput(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
}

interface WeddingFormState {
  id: string | null;
  slug: string;
  packageId: string;
  themeId: string;
  password: string;
  groomNameAr: string;
  brideNameAr: string;
  groomNameEn: string;
  brideNameEn: string;
  groomFamilyAr: string;
  groomFamilyEn: string;
  brideFamilyAr: string;
  brideFamilyEn: string;
  eventDateIso: string;
  venueName: string;
  venueArea: string;
  googleMapsUrl: string;
  clientName: string;
  clientPhone: string;
  clientEmail: string;
  paymentStatus: PaymentStatus;
  agreedPriceEgp: number;
  amountPaidEgp: number;
  expiresAt: string;
  internalNotes: string;
  isPublished: boolean;
  isDemoShowcase: boolean;
  featureOverrides: Partial<PackageFeatures>;
}

export function WeddingsManagerTab({
  weddings,
  packages,
  themes,
  settings,
  onRefresh,
  onSettingsChange,
  onToast,
}: {
  weddings: SuperAdminWeddingRow[];
  packages: SuperAdminPackageRow[];
  themes: SuperAdminThemeRow[];
  settings: PlatformSettingsPublic;
  onRefresh: () => Promise<void>;
  onSettingsChange: (next: PlatformSettingsPublic) => void;
  onToast: (type: 'success' | 'error' | 'info', msg: string) => void;
}): React.JSX.Element {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [form, setForm] = useState<WeddingFormState | null>(null);
  const [saving, setSaving] = useState(false);

  const [resetTarget, setResetTarget] = useState<SuperAdminWeddingRow | null>(
    null,
  );
  const [resetPasswordVal, setResetPasswordVal] = useState('');

  const filteredWeddings = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return weddings;
    return weddings.filter(
      (w) =>
        w.slug.toLowerCase().includes(q) ||
        w.groomNameAr.toLowerCase().includes(q) ||
        w.brideNameAr.toLowerCase().includes(q) ||
        w.groomNameEn.toLowerCase().includes(q) ||
        w.brideNameEn.toLowerCase().includes(q) ||
        (w.clientName ?? '').toLowerCase().includes(q),
    );
  }, [weddings, search]);

  const openCreateModal = () => {
    const defaultPkg = packages[1] ?? packages[0];
    const defaultTheme = themes[0];
    setForm({
      id: null,
      slug: '',
      packageId: defaultPkg?.id ?? '',
      themeId: defaultTheme?.id ?? '',
      password: generateStrongPassword(),
      groomNameAr: '',
      brideNameAr: '',
      groomNameEn: '',
      brideNameEn: '',
      groomFamilyAr: 'آل العريس',
      groomFamilyEn: "Groom's Family",
      brideFamilyAr: 'آل العروس',
      brideFamilyEn: "Bride's Family",
      eventDateIso: '2026-12-24T19:00:00.000Z',
      venueName: 'قاعة اللؤلؤة الملكية',
      venueArea: 'القاهرة الجديدة',
      googleMapsUrl: 'https://maps.google.com/?q=30.0074,31.4913',
      clientName: '',
      clientPhone: '',
      clientEmail: '',
      paymentStatus: 'PENDING',
      agreedPriceEgp: defaultPkg?.priceEgp ?? 1950,
      amountPaidEgp: 0,
      expiresAt: '',
      internalNotes: '',
      isPublished: true,
      isDemoShowcase: false,
      featureOverrides: {},
    });
  };

  const openEditModal = (w: SuperAdminWeddingRow) => {
    setForm({
      id: w.id,
      slug: w.slug,
      packageId: w.packageInfo?.id ?? packages[0]?.id ?? '',
      themeId: w.theme.id,
      password: '',
      groomNameAr: w.groomNameAr,
      brideNameAr: w.brideNameAr,
      groomNameEn: w.groomNameEn,
      brideNameEn: w.brideNameEn,
      groomFamilyAr: w.groomFamilyAr,
      groomFamilyEn: w.groomFamilyEn,
      brideFamilyAr: w.brideFamilyAr,
      brideFamilyEn: w.brideFamilyEn,
      eventDateIso: w.eventDateIso,
      venueName: w.venueName,
      venueArea: w.venueArea,
      googleMapsUrl: w.googleMapsUrl,
      clientName: w.clientName ?? '',
      clientPhone: w.clientPhone ?? '',
      clientEmail: w.clientEmail ?? '',
      paymentStatus: w.paymentStatus,
      agreedPriceEgp: w.agreedPriceEgp,
      amountPaidEgp: w.amountPaidEgp,
      expiresAt: toDateInput(w.expiresAt),
      internalNotes: w.internalNotes ?? '',
      isPublished: w.isPublished,
      isDemoShowcase: w.isDemoShowcase,
      featureOverrides: { ...(w.featureOverrides ?? {}) },
    });
  };

  const handlePackageChangeInForm = (pkgId: string) => {
    if (!form) return;
    const pkg = packages.find((p) => p.id === pkgId);
    setForm({
      ...form,
      packageId: pkgId,
      agreedPriceEgp: pkg ? pkg.priceEgp : form.agreedPriceEgp,
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form || saving) return;
    setSaving(true);
    try {
      const cleanedOverrides =
        Object.keys(form.featureOverrides).length > 0
          ? form.featureOverrides
          : null;

      if (form.id) {
        await updateSuperWedding(form.id, {
          slug: form.slug.trim().toLowerCase(),
          packageId: form.packageId,
          themeId: form.themeId,
          groomNameAr: form.groomNameAr.trim(),
          brideNameAr: form.brideNameAr.trim(),
          groomNameEn: form.groomNameEn.trim(),
          brideNameEn: form.brideNameEn.trim(),
          groomFamilyAr: form.groomFamilyAr.trim(),
          groomFamilyEn: form.groomFamilyEn.trim(),
          brideFamilyAr: form.brideFamilyAr.trim(),
          brideFamilyEn: form.brideFamilyEn.trim(),
          eventDateIso: form.eventDateIso,
          venueName: form.venueName.trim(),
          venueArea: form.venueArea.trim(),
          googleMapsUrl: form.googleMapsUrl.trim(),
          clientName: form.clientName.trim() || null,
          clientPhone: form.clientPhone.trim() || null,
          clientEmail: form.clientEmail.trim() || null,
          paymentStatus: form.paymentStatus,
          agreedPriceEgp: Number(form.agreedPriceEgp) || 0,
          amountPaidEgp: Number(form.amountPaidEgp) || 0,
          expiresAt: form.expiresAt
            ? new Date(`${form.expiresAt}T23:59:59.000Z`).toISOString()
            : null,
          internalNotes: form.internalNotes.trim() || null,
          isPublished: form.isPublished,
          isDemoShowcase: form.isDemoShowcase,
          featureOverrides: cleanedOverrides,
        });
        onToast('success', 'تم تحديث بيانات الحفل والمدفوعات بنجاح');
      } else {
        await createSuperWedding({
          slug: form.slug.trim().toLowerCase(),
          packageId: form.packageId,
          themeId: form.themeId,
          password: form.password,
          groomNameAr: form.groomNameAr.trim(),
          brideNameAr: form.brideNameAr.trim(),
          groomNameEn: form.groomNameEn.trim(),
          brideNameEn: form.brideNameEn.trim(),
          groomFamilyAr: form.groomFamilyAr.trim(),
          groomFamilyEn: form.groomFamilyEn.trim(),
          brideFamilyAr: form.brideFamilyAr.trim(),
          brideFamilyEn: form.brideFamilyEn.trim(),
          eventDateIso: form.eventDateIso,
          venueName: form.venueName.trim(),
          venueArea: form.venueArea.trim(),
          googleMapsUrl: form.googleMapsUrl.trim(),
          clientName: form.clientName.trim() || null,
          clientPhone: form.clientPhone.trim() || null,
          clientEmail: form.clientEmail.trim() || null,
          paymentStatus: form.paymentStatus,
          agreedPriceEgp: Number(form.agreedPriceEgp) || 0,
          amountPaidEgp: Number(form.amountPaidEgp) || 0,
          expiresAt: form.expiresAt
            ? new Date(`${form.expiresAt}T23:59:59.000Z`).toISOString()
            : null,
          internalNotes: form.internalNotes.trim() || null,
          isPublished: form.isPublished,
          isDemoShowcase: form.isDemoShowcase,
          featureOverrides: cleanedOverrides,
        });
        onToast('success', 'تم إنشاء دعوة الزفاف الجديدة بنجاح');
      }
      setForm(null);
      await onRefresh();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'تعذر الحفظ');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublished = async (w: SuperAdminWeddingRow) => {
    try {
      await updateSuperWedding(w.id, { isPublished: !w.isPublished });
      onToast(
        'success',
        !w.isPublished ? 'تم تفعيل ونشر الدعوة' : 'تم إيقاف نشر الدعوة مؤقتاً',
      );
      await onRefresh();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'فشل التحديث');
    }
  };

  const handleSetPrimary = async (slug: string) => {
    try {
      const updated = await updatePlatformSettings({
        defaultDemoWeddingSlug: slug,
      });
      onSettingsChange(updated);
      onToast('success', `تم تعيين (/${slug}) كالدعوة الرئيسية للمنصة`);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'فشل التعيين');
    }
  };

  const handleImpersonate = async (w: SuperAdminWeddingRow) => {
    try {
      await impersonateSuperWedding(w.id);
      router.push(`/${w.slug}/admin`);
    } catch (err) {
      onToast(
        'error',
        err instanceof Error ? err.message : 'تعذر الدخول إلى لوحة العروسين',
      );
    }
  };

  const handleDelete = async (w: SuperAdminWeddingRow) => {
    try {
      await deleteSuperWedding(w.id);
      onToast('success', `تم حذف دعوة ${w.groomNameAr} و${w.brideNameAr}`);
      await onRefresh();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'تعذر الحذف');
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget || resetPasswordVal.length < 6) return;
    try {
      await resetSuperWeddingPassword(resetTarget.id, resetPasswordVal);
      onToast('success', 'تم تحديث كلمة مرور الحفل بنجاح');
      setResetTarget(null);
      setResetPasswordVal('');
    } catch (err) {
      onToast(
        'error',
        err instanceof Error ? err.message : 'تعذر تحديث كلمة المرور',
      );
    }
  };

  const selectedPackageForForm = packages.find(
    (p) => p.id === form?.packageId,
  );

  return (
    <div className="space-y-4">
      <AdminCard
        title={`إدارة حفلات الزفاف (${filteredWeddings.length})`}
        subtitle="إنشاء دعوات جديدة، متابعة المدفوعات، تخصيص المزايا، والدخول المباشر كأدمن الفرح"
        action={
          <button
            type="button"
            onClick={openCreateModal}
            className={adminPrimaryButtonClass}
          >
            <Plus className="h-4 w-4" />
            <span>حفل زفاف جديد</span>
          </button>
        }
      >
        <div className="mb-4 relative">
          <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#74665a]" />
          <input
            type="text"
            placeholder="ابحث باسم العريس أو العروس أو الرابط أو اسم العميل..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={`${adminInputClass} pr-10`}
          />
        </div>

        <div className="space-y-3">
          {filteredWeddings.map((w) => {
            const isPrimary = settings.defaultDemoWeddingSlug === w.slug;
            const remaining = Math.max(0, w.agreedPriceEgp - w.amountPaidEgp);
            return (
              <div
                key={w.id}
                className="rounded-3xl border border-[#dfd0b8] bg-white p-4 shadow-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-extrabold text-[#3b322b]">
                        {w.groomNameAr} & {w.brideNameAr}
                      </h3>
                      <span className="rounded-full bg-[#f7f3ed] px-2.5 py-0.5 text-[11px] font-bold text-[#8f6d4c]">
                        {w.packageInfo?.nameAr ?? 'الباقة'}
                      </span>
                      <span className="rounded-full border border-[#dfd0b8] px-2.5 py-0.5 text-[11px] font-semibold text-[#74665a]">
                        {w.theme.nameAr}
                      </span>
                      {isPrimary && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
                          <Star className="h-3 w-3 fill-amber-500 text-amber-600" />
                          الرئيسية
                        </span>
                      )}
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#74665a]">
                      <span dir="ltr" className="font-mono font-semibold">
                        /{w.slug}
                      </span>
                      <span>•</span>
                      <span>
                        {w.groomFamilyAr} × {w.brideFamilyAr}
                      </span>
                      <span>•</span>
                      <span>الضيوف: {w.counts?.guests ?? 0}</span>
                      <span>•</span>
                      <span>
                        المتفق عليه:{' '}
                        <strong>{w.agreedPriceEgp} ج.م</strong> | المدفوع:{' '}
                        <strong className="text-emerald-700">
                          {w.amountPaidEgp} ج.م
                        </strong>
                        {remaining > 0 && (
                          <span className="text-amber-700">
                            {' '}
                            (متبقي {remaining} ج.م)
                          </span>
                        )}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleImpersonate(w)}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#8f6d4c] px-3.5 text-xs font-bold text-white shadow-xs transition hover:brightness-105"
                    >
                      <LogIn className="h-3.5 w-3.5" />
                      <span>دخول كأدمن الفرح</span>
                    </button>

                    <a
                      href={`/${w.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`${adminSecondaryButtonClass} min-h-[40px] px-3 text-xs`}
                      title="فتح الدعوة"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>

                    <button
                      type="button"
                      onClick={() => handleTogglePublished(w)}
                      className={`inline-flex min-h-[40px] items-center gap-1 rounded-xl border px-3 text-xs font-bold ${
                        w.isPublished
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                          : 'border-stone-300 bg-stone-100 text-stone-700'
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>{w.isPublished ? 'منشور' : 'متوقف'}</span>
                    </button>

                    {!isPrimary && (
                      <button
                        type="button"
                        onClick={() => handleSetPrimary(w.slug)}
                        className={`${adminSecondaryButtonClass} min-h-[40px] px-3 text-xs`}
                        title="تعيين كدعوة رئيسية"
                      >
                        <Star className="h-3.5 w-3.5 text-[#c5a37b]" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => openEditModal(w)}
                      className={`${adminSecondaryButtonClass} min-h-[40px] px-3 text-xs`}
                      title="تعديل"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setResetTarget(w);
                        setResetPasswordVal(generateStrongPassword());
                      }}
                      className={`${adminSecondaryButtonClass} min-h-[40px] px-3 text-xs`}
                      title="إعادة تعيين كلمة المرور"
                    >
                      <KeyRound className="h-3.5 w-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(w)}
                      className="flex h-10 w-10 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-700"
                      title="حذف الدعوة"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </AdminCard>

      {/* Create / Edit Wedding Modal */}
      {form && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-0 sm:items-center sm:p-4">
          <form
            onSubmit={handleSave}
            className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-t-3xl bg-[#fcfaf6] p-5 shadow-2xl sm:rounded-3xl"
          >
            <div className="mb-4 flex items-center justify-between border-b border-[#dfd0b8] pb-3">
              <h3 className="text-base font-bold text-[#3b322b]">
                {form.id
                  ? `تعديل حفل: ${form.groomNameAr} & ${form.brideNameAr}`
                  : 'إنشاء حفل زفاف جديد'}
              </h3>
              <button
                type="button"
                onClick={() => setForm(null)}
                className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-[#f7f3ed]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <AdminField label="اسم العريس (عربي)">
                  <input
                    required
                    type="text"
                    value={form.groomNameAr}
                    onChange={(e) =>
                      setForm({ ...form, groomNameAr: e.target.value })
                    }
                    className={adminInputClass}
                  />
                </AdminField>
                <AdminField label="اسم العروس (عربي)">
                  <input
                    required
                    type="text"
                    value={form.brideNameAr}
                    onChange={(e) =>
                      setForm({ ...form, brideNameAr: e.target.value })
                    }
                    className={adminInputClass}
                  />
                </AdminField>
                <AdminField label="اسم العريس (إنجليزي)">
                  <input
                    required
                    type="text"
                    dir="ltr"
                    value={form.groomNameEn}
                    onChange={(e) => {
                      const nextEn = e.target.value;
                      const autoSlug =
                        !form.id && form.brideNameEn
                          ? `${nextEn}-${form.brideNameEn}`
                              .toLowerCase()
                              .replace(/[^a-z0-9]+/g, '-')
                              .replace(/^-|-$/g, '')
                          : form.slug;
                      setForm({
                        ...form,
                        groomNameEn: nextEn,
                        slug: form.id ? form.slug : autoSlug,
                      });
                    }}
                    className={adminInputClass}
                  />
                </AdminField>
                <AdminField label="اسم العروس (إنجليزي)">
                  <input
                    required
                    type="text"
                    dir="ltr"
                    value={form.brideNameEn}
                    onChange={(e) => {
                      const nextEn = e.target.value;
                      const autoSlug =
                        !form.id && form.groomNameEn
                          ? `${form.groomNameEn}-${nextEn}`
                              .toLowerCase()
                              .replace(/[^a-z0-9]+/g, '-')
                              .replace(/^-|-$/g, '')
                          : form.slug;
                      setForm({
                        ...form,
                        brideNameEn: nextEn,
                        slug: form.id ? form.slug : autoSlug,
                      });
                    }}
                    className={adminInputClass}
                  />
                </AdminField>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <AdminField label="عائلة العريس (عربي)">
                  <input
                    type="text"
                    value={form.groomFamilyAr}
                    onChange={(e) =>
                      setForm({ ...form, groomFamilyAr: e.target.value })
                    }
                    className={adminInputClass}
                  />
                </AdminField>
                <AdminField label="عائلة العروس (عربي)">
                  <input
                    type="text"
                    value={form.brideFamilyAr}
                    onChange={(e) =>
                      setForm({ ...form, brideFamilyAr: e.target.value })
                    }
                    className={adminInputClass}
                  />
                </AdminField>
                <AdminField label="عائلة العريس (إنجليزي)">
                  <input
                    type="text"
                    dir="ltr"
                    value={form.groomFamilyEn}
                    onChange={(e) =>
                      setForm({ ...form, groomFamilyEn: e.target.value })
                    }
                    className={adminInputClass}
                  />
                </AdminField>
                <AdminField label="عائلة العروس (إنجليزي)">
                  <input
                    type="text"
                    dir="ltr"
                    value={form.brideFamilyEn}
                    onChange={(e) =>
                      setForm({ ...form, brideFamilyEn: e.target.value })
                    }
                    className={adminInputClass}
                  />
                </AdminField>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <AdminField label="رابط الدعوة (Slug)">
                  <input
                    required
                    type="text"
                    dir="ltr"
                    value={form.slug}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        slug: e.target.value.toLowerCase(),
                      })
                    }
                    placeholder="ahmed-reham"
                    className={adminInputClass}
                  />
                </AdminField>

                <AdminField label="الباقة">
                  <select
                    value={form.packageId}
                    onChange={(e) => handlePackageChangeInForm(e.target.value)}
                    className={adminInputClass}
                  >
                    {packages.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nameAr} ({p.priceEgp} ج.م)
                      </option>
                    ))}
                  </select>
                </AdminField>

                <AdminField label="الثيم">
                  <select
                    value={form.themeId}
                    onChange={(e) =>
                      setForm({ ...form, themeId: e.target.value })
                    }
                    className={adminInputClass}
                  >
                    {themes.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.nameAr}
                      </option>
                    ))}
                  </select>
                </AdminField>
              </div>

              {!form.id && (
                <AdminField label="كلمة مرور أدمن الفرح (تُستخدم للدخول المباشر)">
                  <div className="flex gap-2">
                    <input
                      required
                      minLength={6}
                      type="text"
                      dir="ltr"
                      value={form.password}
                      onChange={(e) =>
                        setForm({ ...form, password: e.target.value })
                      }
                      className={`${adminInputClass} font-mono`}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setForm({
                          ...form,
                          password: generateStrongPassword(),
                        })
                      }
                      className={`${adminSecondaryButtonClass} shrink-0`}
                    >
                      <RefreshCw className="h-4 w-4" />
                      <span>توليد</span>
                    </button>
                  </div>
                </AdminField>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <AdminField label="موعد الحفل">
                  <input
                    type="datetime-local"
                    dir="ltr"
                    value={toLocalDateTime(form.eventDateIso)}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        eventDateIso: new Date(e.target.value).toISOString(),
                      })
                    }
                    className={adminInputClass}
                  />
                </AdminField>
                <AdminField label="اسم القاعة">
                  <input
                    required
                    type="text"
                    value={form.venueName}
                    onChange={(e) =>
                      setForm({ ...form, venueName: e.target.value })
                    }
                    className={adminInputClass}
                  />
                </AdminField>
                <AdminField label="المنطقة">
                  <input
                    required
                    type="text"
                    value={form.venueArea}
                    onChange={(e) =>
                      setForm({ ...form, venueArea: e.target.value })
                    }
                    className={adminInputClass}
                  />
                </AdminField>
              </div>

              <AdminField label="رابط خرائط جوجل">
                <input
                  required
                  type="url"
                  dir="ltr"
                  value={form.googleMapsUrl}
                  onChange={(e) =>
                    setForm({ ...form, googleMapsUrl: e.target.value })
                  }
                  className={adminInputClass}
                />
              </AdminField>

              {/* Financial & Client Details */}
              <div className="grid grid-cols-1 gap-3 rounded-2xl border border-[#dfd0b8] bg-[#f7f3ed]/60 p-3.5 sm:grid-cols-4">
                <AdminField label="حالة الدفع">
                  <select
                    value={form.paymentStatus}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        paymentStatus: e.target.value as PaymentStatus,
                      })
                    }
                    className={adminInputClass}
                  >
                    {PAYMENT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </AdminField>

                <AdminField label="السعر المتفق عليه (ج.م)">
                  <input
                    type="number"
                    min={0}
                    value={form.agreedPriceEgp}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        agreedPriceEgp: Number(e.target.value) || 0,
                      })
                    }
                    className={adminInputClass}
                  />
                </AdminField>

                <AdminField label="المدفوع (ج.م)">
                  <input
                    type="number"
                    min={0}
                    value={form.amountPaidEgp}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        amountPaidEgp: Number(e.target.value) || 0,
                      })
                    }
                    className={adminInputClass}
                  />
                </AdminField>

                <AdminField label="تاريخ انتهاء الصلاحية (اختياري)">
                  <input
                    type="date"
                    dir="ltr"
                    value={form.expiresAt}
                    onChange={(e) =>
                      setForm({ ...form, expiresAt: e.target.value })
                    }
                    className={adminInputClass}
                  />
                </AdminField>

                <AdminField label="اسم العميل">
                  <input
                    type="text"
                    value={form.clientName}
                    onChange={(e) =>
                      setForm({ ...form, clientName: e.target.value })
                    }
                    className={adminInputClass}
                  />
                </AdminField>
                <AdminField label="هاتف العميل">
                  <input
                    type="text"
                    dir="ltr"
                    value={form.clientPhone}
                    onChange={(e) =>
                      setForm({ ...form, clientPhone: e.target.value })
                    }
                    className={adminInputClass}
                  />
                </AdminField>
                <AdminField label="بريد العميل" className="sm:col-span-2">
                  <input
                    type="email"
                    dir="ltr"
                    value={form.clientEmail}
                    onChange={(e) =>
                      setForm({ ...form, clientEmail: e.target.value })
                    }
                    className={adminInputClass}
                  />
                </AdminField>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <AdminToggle
                  checked={form.isPublished}
                  onChange={(next) => setForm({ ...form, isPublished: next })}
                  label="الدعوة منشورة ونشطة"
                />
                <AdminToggle
                  checked={form.isDemoShowcase}
                  onChange={(next) =>
                    setForm({ ...form, isDemoShowcase: next })
                  }
                  label="إظهار في معرض النماذج (Demo Showcase)"
                />
              </div>

              {/* Per-Wedding Feature Overrides */}
              <div className="rounded-2xl border border-[#dfd0b8] bg-white p-3.5">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-bold text-[#3b322b]">
                    استثناءات مخصصة لهذا الحفل (تتجاوز حدود الباقة الافتراضية)
                  </span>
                  {Object.keys(form.featureOverrides).length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setForm({ ...form, featureOverrides: {} })
                      }
                      className="text-xs font-bold text-rose-700"
                    >
                      إلغاء الاستثناءات
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {PACKAGE_BOOLEAN_FEATURE_LABELS.map((item) => {
                    const effectiveVal =
                      form.featureOverrides[item.key] ??
                      selectedPackageForForm?.features[item.key] ??
                      false;
                    return (
                      <AdminToggle
                        key={item.key}
                        checked={effectiveVal}
                        onChange={(next) =>
                          setForm({
                            ...form,
                            featureOverrides: {
                              ...form.featureOverrides,
                              [item.key]: next,
                            },
                          })
                        }
                        label={item.label}
                      />
                    );
                  })}
                </div>
              </div>

              <AdminField label="ملاحظات داخلية">
                <textarea
                  rows={2}
                  value={form.internalNotes}
                  onChange={(e) =>
                    setForm({ ...form, internalNotes: e.target.value })
                  }
                  className={adminTextareaClass}
                />
              </AdminField>

              <div className="flex justify-end gap-2 border-t border-[#dfd0b8] pt-3">
                <button
                  type="button"
                  onClick={() => setForm(null)}
                  className={adminSecondaryButtonClass}
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className={adminPrimaryButtonClass}
                >
                  {saving ? 'جاري الحفظ...' : 'حفظ الحفل'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Reset Wedding Password Modal */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-0 sm:items-center sm:p-4">
          <form
            onSubmit={handleResetPassword}
            className="w-full max-w-md rounded-t-3xl bg-[#fcfaf6] p-5 shadow-2xl sm:rounded-3xl"
          >
            <div className="mb-4 flex items-center justify-between border-b border-[#dfd0b8] pb-3">
              <h3 className="text-base font-bold text-[#3b322b]">
                إعادة تعيين كلمة مرور: {resetTarget.groomNameAr} &{' '}
                {resetTarget.brideNameAr}
              </h3>
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-[#f7f3ed]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4">
              <AdminField label="كلمة المرور الجديدة (6 أحرف على الأقل)">
                <div className="flex gap-2">
                  <input
                    required
                    minLength={6}
                    type="text"
                    dir="ltr"
                    value={resetPasswordVal}
                    onChange={(e) => setResetPasswordVal(e.target.value)}
                    className={`${adminInputClass} font-mono`}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setResetPasswordVal(generateStrongPassword())
                    }
                    className={adminSecondaryButtonClass}
                  >
                    <RefreshCw className="h-4 w-4" />
                  </button>
                </div>
              </AdminField>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setResetTarget(null)}
                  className={adminSecondaryButtonClass}
                >
                  إلغاء
                </button>
                <button type="submit" className={adminPrimaryButtonClass}>
                  تأكيد التحديث
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
