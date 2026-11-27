'use client';

import React, { useEffect, useState } from 'react';
import type { PlatformSettingsPublic } from '@re/shared';
import { Globe, KeyRound, LayoutTemplate, Save } from 'lucide-react';
import {
  changeSuperAdminPassword,
  updatePlatformSettings,
  type SuperAdminWeddingRow,
} from '@/lib/admin-api';
import {
  AdminCard,
  AdminField,
  adminInputClass,
  adminPrimaryButtonClass,
  adminTextareaClass,
} from '../admin/AdminUi';

export function PlatformSettingsTab({
  settings,
  weddings,
  onSaved,
  onToast,
}: {
  settings: PlatformSettingsPublic;
  weddings: SuperAdminWeddingRow[];
  onSaved: (next: PlatformSettingsPublic) => void;
  onToast: (type: 'success' | 'error' | 'info', msg: string) => void;
}): React.JSX.Element {
  const [form, setForm] = useState<PlatformSettingsPublic>(settings);
  const [saving, setSaving] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPass, setChangingPass] = useState(false);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      const updated = await updatePlatformSettings(form);
      onSaved(updated);
      onToast('success', 'تم حفظ إعدادات المنصة بنجاح');
    } catch (err) {
      onToast(
        'error',
        err instanceof Error ? err.message : 'تعذر حفظ الإعدادات',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword || !newPassword) return;
    if (newPassword !== confirmPassword) {
      onToast('error', 'كلمة المرور الجديدة وتأكيدها غير متطابقتين');
      return;
    }
    setChangingPass(true);
    try {
      await changeSuperAdminPassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      onToast('success', 'تم تحديث كلمة مرور السوبر أدمن بنجاح');
    } catch (err) {
      onToast(
        'error',
        err instanceof Error ? err.message : 'تعذر تغيير كلمة المرور',
      );
    } finally {
      setChangingPass(false);
    }
  };

  return (
    <div className="space-y-4">
      <form onSubmit={handleSaveSettings} className="space-y-4">
        <AdminCard
          title="تجربة الصفحة الرئيسية (Home Mode)"
          subtitle="اختر ما يراه الزائر عند فتح رابط الموقع الرئيسي (/)"
          action={<LayoutTemplate className="h-4 w-4 text-[#8f6d4c]" />}
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setForm({ ...form, homeMode: 'primary_wedding' })}
              className={`min-h-[82px] rounded-2xl border p-4 text-right transition ${
                form.homeMode === 'primary_wedding'
                  ? 'border-[#8f6d4c] bg-[#f7f3ed] ring-2 ring-[#c5a37b]/30'
                  : 'border-[#dfd0b8] bg-white hover:bg-[#f7f3ed]/50'
              }`}
            >
              <div className="text-sm font-bold text-[#3b322b]">
                عرض دعوة الفرح الرئيسية مباشرة
              </div>
              <p className="mt-1 text-xs text-[#74665a]">
                يفتح الزائر الدعوة الرئيسية المختارة أدناه مباشرة (مثل دعوة أحمد وريهام).
              </p>
            </button>

            <button
              type="button"
              onClick={() => setForm({ ...form, homeMode: 'gallery' })}
              className={`min-h-[82px] rounded-2xl border p-4 text-right transition ${
                form.homeMode === 'gallery'
                  ? 'border-[#8f6d4c] bg-[#f7f3ed] ring-2 ring-[#c5a37b]/30'
                  : 'border-[#dfd0b8] bg-white hover:bg-[#f7f3ed]/50'
              }`}
            >
              <div className="text-sm font-bold text-[#3b322b]">
                عرض معرض الثيمات والباقات (Showcase)
              </div>
              <p className="mt-1 text-xs text-[#74665a]">
                يعرض صفحة تسويقية أنيقة تحتوي على الثيمات والباقات للعملاء الجدد.
              </p>
            </button>
          </div>

          <div className="mt-4">
            <AdminField
              label="الدعوة الرئيسية / الديمو الافتراضي (Primary Wedding)"
              hint="تُستخدم في الصفحة الرئيسية وفي أزرار المعاينة"
            >
              <select
                value={form.defaultDemoWeddingSlug}
                onChange={(e) =>
                  setForm({ ...form, defaultDemoWeddingSlug: e.target.value })
                }
                className={adminInputClass}
              >
                {weddings.map((w) => (
                  <option key={w.id} value={w.slug}>
                    {w.groomNameAr} & {w.brideNameAr} (/{w.slug})
                  </option>
                ))}
              </select>
            </AdminField>
          </div>
        </AdminCard>

        <AdminCard
          title="هوية المنصة وبيانات التواصل"
          subtitle="الاسم والشعار الظاهر في المعرض، الباقات، وروابط الحجز"
          action={<Globe className="h-4 w-4 text-[#8f6d4c]" />}
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <AdminField label="اسم المنصة (عربي)">
              <input
                type="text"
                value={form.brandNameAr}
                onChange={(e) =>
                  setForm({ ...form, brandNameAr: e.target.value })
                }
                className={adminInputClass}
              />
            </AdminField>
            <AdminField label="اسم المنصة (إنجليزي)">
              <input
                type="text"
                dir="ltr"
                value={form.brandNameEn}
                onChange={(e) =>
                  setForm({ ...form, brandNameEn: e.target.value })
                }
                className={adminInputClass}
              />
            </AdminField>
            <AdminField label="الشعار المختصر (عربي)">
              <input
                type="text"
                value={form.taglineAr}
                onChange={(e) =>
                  setForm({ ...form, taglineAr: e.target.value })
                }
                className={adminInputClass}
              />
            </AdminField>
            <AdminField label="الشعار المختصر (إنجليزي)">
              <input
                type="text"
                dir="ltr"
                value={form.taglineEn}
                onChange={(e) =>
                  setForm({ ...form, taglineEn: e.target.value })
                }
                className={adminInputClass}
              />
            </AdminField>
            <AdminField label="رقم واتساب الدعم والحجوزات">
              <input
                type="text"
                dir="ltr"
                value={form.supportWhatsapp}
                onChange={(e) =>
                  setForm({ ...form, supportWhatsapp: e.target.value })
                }
                className={adminInputClass}
              />
            </AdminField>
            <AdminField label="البريد الإلكتروني للدعم">
              <input
                type="email"
                dir="ltr"
                value={form.supportEmail ?? ''}
                onChange={(e) =>
                  setForm({ ...form, supportEmail: e.target.value || null })
                }
                className={adminInputClass}
              />
            </AdminField>
            <AdminField label="رابط إنستجرام">
              <input
                type="url"
                dir="ltr"
                value={form.instagramUrl ?? ''}
                onChange={(e) =>
                  setForm({ ...form, instagramUrl: e.target.value || null })
                }
                className={adminInputClass}
              />
            </AdminField>
            <AdminField label="رابط تيك توك">
              <input
                type="url"
                dir="ltr"
                value={form.tiktokUrl ?? ''}
                onChange={(e) =>
                  setForm({ ...form, tiktokUrl: e.target.value || null })
                }
                className={adminInputClass}
              />
            </AdminField>
          </div>

          <div className="mt-3 space-y-3">
            <AdminField label="العنوان الرئيسي للمعرض">
              <input
                type="text"
                value={form.heroTitleAr}
                onChange={(e) =>
                  setForm({ ...form, heroTitleAr: e.target.value })
                }
                className={adminInputClass}
              />
            </AdminField>
            <AdminField label="النص التعريفي بالمعرض">
              <textarea
                rows={2}
                value={form.heroSubtitleAr}
                onChange={(e) =>
                  setForm({ ...form, heroSubtitleAr: e.target.value })
                }
                className={adminTextareaClass}
              />
            </AdminField>
            <AdminField label="شريط الإعلانات العلوي (اختياري)">
              <input
                type="text"
                value={form.announcementAr ?? ''}
                onChange={(e) =>
                  setForm({ ...form, announcementAr: e.target.value || null })
                }
                className={adminInputClass}
              />
            </AdminField>
          </div>

          <div className="mt-4 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className={adminPrimaryButtonClass}
            >
              <Save className="h-4 w-4" />
              <span>{saving ? 'جاري الحفظ...' : 'حفظ إعدادات المنصة'}</span>
            </button>
          </div>
        </AdminCard>
      </form>

      <AdminCard
        title="تغيير كلمة مرور السوبر أدمن"
        subtitle="تأكد من اختيار كلمة مرور قوية من 8 أحرف على الأقل"
        action={<KeyRound className="h-4 w-4 text-[#8f6d4c]" />}
      >
        <form
          onSubmit={handleChangePassword}
          className="grid grid-cols-1 gap-3 sm:grid-cols-3"
        >
          <AdminField label="كلمة المرور الحالية">
            <input
              type="password"
              dir="ltr"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className={adminInputClass}
            />
          </AdminField>
          <AdminField label="كلمة المرور الجديدة">
            <input
              type="password"
              dir="ltr"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className={adminInputClass}
            />
          </AdminField>
          <AdminField label="تأكيد كلمة المرور الجديدة">
            <input
              type="password"
              dir="ltr"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className={adminInputClass}
            />
          </AdminField>
          <div className="sm:col-span-3 flex justify-end">
            <button
              type="submit"
              disabled={changingPass}
              className={adminPrimaryButtonClass}
            >
              {changingPass ? 'جاري التحديث...' : 'تحديث كلمة مرور السوبر أدمن'}
            </button>
          </div>
        </form>
      </AdminCard>
    </div>
  );
}
