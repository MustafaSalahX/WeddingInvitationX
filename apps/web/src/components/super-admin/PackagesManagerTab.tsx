'use client';

import React, { useState } from 'react';
import {
  DEFAULT_PACKAGES,
  type PackageFeatures,
} from '@re/shared';
import { Check, Edit3, Package, Plus, Trash2, X } from 'lucide-react';
import {
  createSuperPackage,
  deleteSuperPackage,
  setSuperPackageThemes,
  updateSuperPackage,
  type SuperAdminPackageRow,
  type SuperAdminThemeRow,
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

export const PACKAGE_BOOLEAN_FEATURE_LABELS: Array<{
  key: Exclude<keyof PackageFeatures, 'maxGuests' | 'maxGalleryPhotos'>;
  label: string;
}> = [
  { key: 'customVideo', label: 'فيديو مخصص للعروسين' },
  { key: 'customMusic', label: 'موسيقى مخصصة' },
  { key: 'allIntroStyles', label: 'كل فتحات الغلاف (ظرف + هدية + ورد)' },
  { key: 'poetrySection', label: 'قسم الأبيات الشعرية المتحركة' },
  { key: 'photoGallery', label: 'ألبوم صور العروسين' },
  { key: 'guestWishesWall', label: 'حائط تهاني الضيوف' },
  { key: 'interactiveMap', label: 'خريطة تفاعلية لموقع القاعة' },
  { key: 'fallingRosesEffect', label: 'مؤثر بتلات الورد المتساقطة' },
  { key: 'confettiEffect', label: 'مؤثر مدفع القصاصات الاحتفالية' },
  { key: 'popSoundEffect', label: 'صوت الفتح الاحتفالي (Pop Sound)' },
  { key: 'customThemeOverrides', label: 'تخصيص ألوان وخطوط الثيم' },
  { key: 'whatsappBulkTools', label: 'أدوات إرسال واتساب الجماعية' },
  { key: 'excelImportExport', label: 'استيراد وتصدير Excel / CSV' },
  { key: 'sectionReordering', label: 'إعادة ترتيب أقسام الدعوة' },
  { key: 'hidePlatformBranding', label: 'إخفاء شعار المنصة (White-Label)' },
  { key: 'prioritySupport', label: 'دعم فني وأولوية تنفيذ' },
];

interface PackageFormState {
  id: string | null;
  slug: string;
  nameAr: string;
  nameEn: string;
  descriptionAr: string;
  descriptionEn: string;
  priceEgp: number;
  billingLabelAr: string;
  badgeTextAr: string;
  isFeatured: boolean;
  isActive: boolean;
  sortOrder: number;
  features: PackageFeatures;
  allowedThemeIds: string[];
}

function emptyPackageForm(themes: SuperAdminThemeRow[]): PackageFormState {
  const baseFeatures = { ...DEFAULT_PACKAGES[1].features };
  return {
    id: null,
    slug: '',
    nameAr: '',
    nameEn: '',
    descriptionAr: '',
    descriptionEn: '',
    priceEgp: 1500,
    billingLabelAr: 'تدفع مرة واحدة لكل حفل',
    badgeTextAr: '',
    isFeatured: false,
    isActive: true,
    sortOrder: 10,
    features: baseFeatures,
    allowedThemeIds: themes.map((t) => t.id),
  };
}

export function PackagesManagerTab({
  packages,
  themes,
  onRefresh,
  onToast,
}: {
  packages: SuperAdminPackageRow[];
  themes: SuperAdminThemeRow[];
  onRefresh: () => Promise<void>;
  onToast: (type: 'success' | 'error' | 'info', msg: string) => void;
}): React.JSX.Element {
  const [editing, setEditing] = useState<PackageFormState | null>(null);
  const [saving, setSaving] = useState(false);

  const openCreate = () => {
    setEditing(emptyPackageForm(themes));
  };

  const openEdit = (pkg: SuperAdminPackageRow) => {
    setEditing({
      id: pkg.id,
      slug: pkg.slug,
      nameAr: pkg.nameAr,
      nameEn: pkg.nameEn,
      descriptionAr: pkg.descriptionAr ?? '',
      descriptionEn: pkg.descriptionEn ?? '',
      priceEgp: pkg.priceEgp,
      billingLabelAr: pkg.billingLabelAr ?? '',
      badgeTextAr: pkg.badgeTextAr ?? '',
      isFeatured: pkg.isFeatured,
      isActive: pkg.isActive,
      sortOrder: pkg.sortOrder,
      features: { ...pkg.features },
      allowedThemeIds: [...(pkg.allowedThemeIds ?? [])],
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || saving) return;
    setSaving(true);
    try {
      if (editing.id) {
        await updateSuperPackage(editing.id, {
          slug: editing.slug.trim(),
          nameAr: editing.nameAr.trim(),
          nameEn: editing.nameEn.trim(),
          descriptionAr: editing.descriptionAr.trim() || null,
          descriptionEn: editing.descriptionEn.trim() || null,
          priceEgp: Number(editing.priceEgp) || 0,
          billingLabelAr: editing.billingLabelAr.trim() || null,
          badgeTextAr: editing.badgeTextAr.trim() || null,
          isFeatured: editing.isFeatured,
          isActive: editing.isActive,
          sortOrder: editing.sortOrder,
          features: editing.features,
          allowedThemeIds: editing.allowedThemeIds,
        });
        await setSuperPackageThemes(editing.id, editing.allowedThemeIds);
        onToast('success', 'تم تحديث الباقة وصلاحياتها بنجاح');
      } else {
        await createSuperPackage({
          slug: editing.slug.trim().toLowerCase(),
          nameAr: editing.nameAr.trim(),
          nameEn: editing.nameEn.trim(),
          descriptionAr: editing.descriptionAr.trim() || null,
          descriptionEn: editing.descriptionEn.trim() || null,
          priceEgp: Number(editing.priceEgp) || 0,
          billingLabelAr: editing.billingLabelAr.trim() || null,
          badgeTextAr: editing.badgeTextAr.trim() || null,
          isFeatured: editing.isFeatured,
          isActive: editing.isActive,
          sortOrder: editing.sortOrder,
          features: editing.features,
          allowedThemeIds: editing.allowedThemeIds,
        });
        onToast('success', 'تم إنشاء الباقة الجديدة بنجاح');
      }
      setEditing(null);
      await onRefresh();
    } catch (err) {
      onToast(
        'error',
        err instanceof Error ? err.message : 'تعذر حفظ الباقة',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (pkg: SuperAdminPackageRow) => {
    try {
      await deleteSuperPackage(pkg.id);
      onToast('success', `تم حذف الباقة "${pkg.nameAr}"`);
      await onRefresh();
    } catch (err) {
      onToast(
        'error',
        err instanceof Error ? err.message : 'تعذر حذف الباقة',
      );
    }
  };

  return (
    <div className="space-y-4">
      <AdminCard
        title={`باقات المنصة (${packages.length})`}
        subtitle="إدارة الأسعار، الحدود القصوى، المزايا الـ 18، والثيمات المسموحة لكل باقة"
        action={
          <button
            type="button"
            onClick={openCreate}
            className={adminPrimaryButtonClass}
          >
            <Plus className="h-4 w-4" />
            <span>باقة جديدة</span>
          </button>
        }
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {packages.map((pkg) => {
            const enabledCount = PACKAGE_BOOLEAN_FEATURE_LABELS.filter(
              (f) => pkg.features[f.key],
            ).length;
            return (
              <div
                key={pkg.id}
                className={`flex flex-col justify-between rounded-3xl border p-4 transition ${
                  pkg.isFeatured
                    ? 'border-[#8f6d4c] bg-gradient-to-b from-[#fcfaf6] to-[#f4eadc]/50 shadow-md'
                    : 'border-[#dfd0b8] bg-white'
                }`}
              >
                <div>
                  <div className="mb-2 flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <Package className="h-4 w-4 text-[#8f6d4c]" />
                        <h3 className="text-base font-bold text-[#3b322b]">
                          {pkg.nameAr}
                        </h3>
                      </div>
                      <div className="text-xs text-[#74665a]" dir="ltr">
                        {pkg.nameEn} ({pkg.slug})
                      </div>
                    </div>
                    {pkg.badgeTextAr && (
                      <span className="rounded-full bg-[#8f6d4c] px-2.5 py-0.5 text-[10px] font-bold text-white">
                        {pkg.badgeTextAr}
                      </span>
                    )}
                  </div>

                  <div className="my-3 text-2xl font-extrabold text-[#3b322b]">
                    {new Intl.NumberFormat('ar-EG').format(pkg.priceEgp)}{' '}
                    <span className="text-xs font-semibold text-[#74665a]">
                      ج.م
                    </span>
                  </div>

                  {pkg.descriptionAr && (
                    <p className="mb-3 text-xs leading-relaxed text-[#74665a]">
                      {pkg.descriptionAr}
                    </p>
                  )}

                  <div className="space-y-1.5 rounded-2xl bg-[#f7f3ed]/80 p-3 text-xs text-[#3b322b]">
                    <div className="flex justify-between">
                      <span>الحد الأقصى للضيوف:</span>
                      <strong>{pkg.features.maxGuests}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>صور الألبوم:</span>
                      <strong>{pkg.features.maxGalleryPhotos}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>المزايا المفعّلة:</span>
                      <strong>
                        {enabledCount} / {PACKAGE_BOOLEAN_FEATURE_LABELS.length}
                      </strong>
                    </div>
                    <div className="flex justify-between">
                      <span>الثيمات المتاحة:</span>
                      <strong>{pkg.allowedThemeIds?.length ?? 0}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>الحفلات المرتبطة:</span>
                      <strong>{pkg.weddingsCount ?? 0}</strong>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEdit(pkg)}
                    className={`${adminSecondaryButtonClass} flex-1`}
                  >
                    <Edit3 className="h-4 w-4 text-[#8f6d4c]" />
                    <span>تعديل المزايا</span>
                  </button>
                  <button
                    type="button"
                    disabled={(pkg.weddingsCount ?? 0) > 0}
                    onClick={() => handleDelete(pkg)}
                    title={
                      (pkg.weddingsCount ?? 0) > 0
                        ? 'لا يمكن الحذف لوجود حفلات مرتبطة'
                        : 'حذف الباقة'
                    }
                    className="flex h-11 w-11 items-center justify-center rounded-2xl border border-rose-200 bg-rose-50 text-rose-700 disabled:opacity-40"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </AdminCard>

      {/* Edit / Create Package Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-0 sm:items-center sm:p-4">
          <form
            onSubmit={handleSave}
            className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-t-3xl bg-[#fcfaf6] p-5 shadow-2xl sm:rounded-3xl"
          >
            <div className="mb-4 flex items-center justify-between border-b border-[#dfd0b8] pb-3">
              <h3 className="text-base font-bold text-[#3b322b]">
                {editing.id ? `تعديل الباقة: ${editing.nameAr}` : 'إنشاء باقة جديدة'}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-[#f7f3ed]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <AdminField label="الاسم بالعربي">
                  <input
                    required
                    type="text"
                    value={editing.nameAr}
                    onChange={(e) =>
                      setEditing({ ...editing, nameAr: e.target.value })
                    }
                    className={adminInputClass}
                  />
                </AdminField>
                <AdminField label="الاسم بالإنجليزي">
                  <input
                    required
                    type="text"
                    dir="ltr"
                    value={editing.nameEn}
                    onChange={(e) =>
                      setEditing({ ...editing, nameEn: e.target.value })
                    }
                    className={adminInputClass}
                  />
                </AdminField>
                <AdminField label="Slug (أحرف إنجليزية وشرطة)">
                  <input
                    required
                    type="text"
                    dir="ltr"
                    value={editing.slug}
                    onChange={(e) =>
                      setEditing({ ...editing, slug: e.target.value })
                    }
                    className={adminInputClass}
                  />
                </AdminField>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <AdminField label="السعر (جنيه مصري)">
                  <input
                    required
                    type="number"
                    min={0}
                    value={editing.priceEgp}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        priceEgp: Number(e.target.value) || 0,
                      })
                    }
                    className={adminInputClass}
                  />
                </AdminField>
                <AdminField label="نص الشارة (مثال: الأكثر طلباً)">
                  <input
                    type="text"
                    value={editing.badgeTextAr}
                    onChange={(e) =>
                      setEditing({ ...editing, badgeTextAr: e.target.value })
                    }
                    className={adminInputClass}
                  />
                </AdminField>
                <AdminField label="ترتيب العرض">
                  <input
                    type="number"
                    value={editing.sortOrder}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        sortOrder: Number(e.target.value) || 0,
                      })
                    }
                    className={adminInputClass}
                  />
                </AdminField>
              </div>

              <AdminField label="الوصف بالعربي">
                <textarea
                  rows={2}
                  value={editing.descriptionAr}
                  onChange={(e) =>
                    setEditing({ ...editing, descriptionAr: e.target.value })
                  }
                  className={adminTextareaClass}
                />
              </AdminField>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <AdminToggle
                  checked={editing.isFeatured}
                  onChange={(next) =>
                    setEditing({ ...editing, isFeatured: next })
                  }
                  label="تمييز الباقة (Featured)"
                />
                <AdminToggle
                  checked={editing.isActive}
                  onChange={(next) =>
                    setEditing({ ...editing, isActive: next })
                  }
                  label="الباقة نشطة ومتاحة للبيع"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <AdminField label="الحد الأقصى للمدعوين (maxGuests)">
                  <input
                    type="number"
                    min={1}
                    value={editing.features.maxGuests}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        features: {
                          ...editing.features,
                          maxGuests: Math.max(1, Number(e.target.value) || 1),
                        },
                      })
                    }
                    className={adminInputClass}
                  />
                </AdminField>
                <AdminField label="الحد الأقصى لصور الألبوم (maxGalleryPhotos)">
                  <input
                    type="number"
                    min={0}
                    value={editing.features.maxGalleryPhotos}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        features: {
                          ...editing.features,
                          maxGalleryPhotos: Math.max(
                            0,
                            Number(e.target.value) || 0,
                          ),
                        },
                      })
                    }
                    className={adminInputClass}
                  />
                </AdminField>
              </div>

              <div>
                <div className="mb-2 text-xs font-bold text-[#3b322b]">
                  صلاحيات ومزايا الباقة (16 ميزة)
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {PACKAGE_BOOLEAN_FEATURE_LABELS.map((item) => (
                    <AdminToggle
                      key={item.key}
                      checked={editing.features[item.key]}
                      onChange={(next) =>
                        setEditing({
                          ...editing,
                          features: {
                            ...editing.features,
                            [item.key]: next,
                          },
                        })
                      }
                      label={item.label}
                    />
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-2 text-xs font-bold text-[#3b322b]">
                  الثيمات المسموحة في هذه الباقة
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {themes.map((t) => {
                    const checked = editing.allowedThemeIds.includes(t.id);
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          const next = checked
                            ? editing.allowedThemeIds.filter(
                                (id) => id !== t.id,
                              )
                            : [...editing.allowedThemeIds, t.id];
                          setEditing({ ...editing, allowedThemeIds: next });
                        }}
                        className={`flex min-h-[44px] items-center justify-between rounded-2xl border px-3 py-2 text-xs font-bold transition ${
                          checked
                            ? 'border-[#8f6d4c] bg-[#f7f3ed] text-[#3b322b]'
                            : 'border-[#dfd0b8] bg-white text-[#74665a]'
                        }`}
                      >
                        <span>{t.nameAr}</span>
                        {checked && <Check className="h-4 w-4 text-[#8f6d4c]" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-[#dfd0b8] pt-3">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className={adminSecondaryButtonClass}
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className={adminPrimaryButtonClass}
                >
                  {saving ? 'جاري الحفظ...' : 'حفظ الباقة'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
