'use client';

import React, { useMemo, useState } from 'react';
import {
  DEFAULT_AHMED_REHAM_WEDDING,
  DEFAULT_THEMES,
  ThemeExportPayloadSchema,
  type IntroStyle,
  type ResolvedWeddingPayload,
  type ThemeConfig,
  type ThemeOrnaments,
  type ThemePalette,
} from '@re/shared';
import {
  Check,
  Copy,
  Download,
  Eye,
  FileJson,
  Package,
  Palette,
  Plus,
  Save,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { InvitationView } from '@/components/invitation/InvitationView';
import {
  cloneSuperTheme,
  createSuperTheme,
  deleteSuperTheme,
  exportSuperThemeJson,
  importSuperThemeJson,
  setSuperPackageThemes,
  updateSuperTheme,
  type SuperAdminPackageRow,
  type SuperAdminThemeRow,
} from '@/lib/admin-api';
import {
  AdminCard,
  AdminField,
  AdminToggle,
  ColorField,
  adminInputClass,
  adminPrimaryButtonClass,
  adminSecondaryButtonClass,
  adminTextareaClass,
} from '../admin/AdminUi';
import { MediaUploaderBox } from '../admin/MediaUploaderBox';

const AR_SANS_FONTS = ['Cairo', 'Tajawal', 'Changa', 'Almarai', 'IBM Plex Sans Arabic'];
const AR_SERIF_FONTS = ['Amiri', 'Scheherazade New', 'Noto Naskh Arabic'];
const AR_CALLIGRAPHY_FONTS = ['Aref Ruqaa', 'Reem Kufi', 'Amiri', 'Marhey'];
const EN_SERIF_FONTS = ['Cormorant Garamond', 'Playfair Display', 'Cinzel', 'Lora'];
const EN_SCRIPT_FONTS = ['Great Vibes', 'Alex Brush', 'Parisienne', 'Sacramento'];

const PALETTE_COLOR_FIELDS: Array<{
  key: 'bgIvory' | 'bgCream' | 'champagne' | 'champagneLight' | 'caramel' | 'espresso' | 'taupe' | 'blush';
  label: string;
}> = [
  { key: 'bgIvory', label: 'الخلفية الأساسية (bgIvory)' },
  { key: 'bgCream', label: 'لون البطاقات (bgCream)' },
  { key: 'champagne', label: 'الذهبي الرئيسي (champagne)' },
  { key: 'champagneLight', label: 'الحدود الفاتحة (champagneLight)' },
  { key: 'caramel', label: 'لون التمييز (caramel)' },
  { key: 'espresso', label: 'النص الأساسي (espresso)' },
  { key: 'taupe', label: 'النص الثانوي (taupe)' },
  { key: 'blush', label: 'اللمسة الناعمة (blush)' },
];

function ColorListEditor({
  label,
  colors,
  onChange,
}: {
  label: string;
  colors: string[];
  onChange: (next: string[]) => void;
}) {
  return (
    <div className="space-y-2 rounded-2xl border border-[#dfd0b8] bg-white p-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-[#3b322b]">{label}</span>
        <button
          type="button"
          onClick={() => onChange([...colors, '#c5a37b'])}
          className="inline-flex items-center gap-1 rounded-xl border border-[#dfd0b8] bg-[#f7f3ed] px-2.5 py-1 text-[11px] font-bold text-[#8f6d4c]"
        >
          <Plus className="h-3 w-3" />
          <span>إضافة لون</span>
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {colors.map((c, idx) => (
          <div
            key={`${idx}-${c}`}
            className="flex items-center gap-1 rounded-xl border border-[#dfd0b8] bg-[#f7f3ed] p-1"
          >
            <input
              type="color"
              value={/^#[0-9a-fA-F]{6}$/.test(c) ? c : '#c5a37b'}
              onChange={(e) => {
                const next = [...colors];
                next[idx] = e.target.value;
                onChange(next);
              }}
              className="h-7 w-7 cursor-pointer rounded-lg border-0 bg-transparent p-0"
            />
            <input
              type="text"
              dir="ltr"
              value={c}
              onChange={(e) => {
                const next = [...colors];
                next[idx] = e.target.value;
                onChange(next);
              }}
              className="w-16 bg-transparent font-mono text-[11px] text-[#3b322b] focus:outline-none"
            />
            {colors.length > 1 && (
              <button
                type="button"
                onClick={() => onChange(colors.filter((_, i) => i !== idx))}
                className="flex h-6 w-6 items-center justify-center rounded-lg text-rose-600 hover:bg-rose-50"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export function ThemeEngineBuilderTab({
  themes,
  packages,
  onRefresh,
  onToast,
}: {
  themes: SuperAdminThemeRow[];
  packages: SuperAdminPackageRow[];
  onRefresh: () => Promise<void>;
  onToast: (type: 'success' | 'error' | 'info', msg: string) => void;
}): React.JSX.Element {
  const [selectedId, setSelectedId] = useState<string | null>(
    themes[0]?.id ?? null,
  );
  const [draft, setDraft] = useState<SuperAdminThemeRow>(() =>
    structuredClone(themes[0] ?? DEFAULT_THEMES[0]),
  );
  const [assignedPackageIds, setAssignedPackageIds] = useState<string[]>(() =>
    packages
      .filter((p) => (p.allowedThemeIds ?? []).includes(themes[0]?.id ?? ''))
      .map((p) => p.id),
  );
  const [saving, setSaving] = useState(false);
  const [previewOpened, setPreviewOpened] = useState(true);
  const [mobilePreviewOpen, setMobilePreviewOpen] = useState(false);

  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importJsonText, setImportJsonText] = useState('');
  const [renameOnConflict, setRenameOnConflict] = useState(true);

  const selectThemeForEdit = (t: SuperAdminThemeRow) => {
    setSelectedId(t.id);
    setDraft(structuredClone(t));
    setAssignedPackageIds(
      packages
        .filter((p) => (p.allowedThemeIds ?? []).includes(t.id))
        .map((p) => p.id),
    );
  };

  const handleCreateNewDraft = () => {
    const base = structuredClone(DEFAULT_THEMES[0]);
    const ts = Date.now().toString().slice(-4);
    const fresh: SuperAdminThemeRow = {
      ...base,
      id: '',
      slug: `custom-theme-${ts}`,
      nameAr: `ثيم مخصص ${ts}`,
      nameEn: `Custom Theme ${ts}`,
      descriptionAr: 'تصميم مخصص عبر استوديو الثيمات',
      descriptionEn: 'Custom crafted wedding theme',
      isBuiltIn: false,
      isActive: true,
      sortOrder: themes.length + 1,
    };
    setSelectedId(null);
    setDraft(fresh);
    setAssignedPackageIds(packages.map((p) => p.id));
  };

  const patchConfig = (patch: Partial<ThemeConfig>) => {
    setDraft((prev) => ({
      ...prev,
      config: {
        ...prev.config,
        ...patch,
      },
    }));
  };

  const patchPalette = (patch: Partial<ThemePalette>) => {
    patchConfig({
      palette: {
        ...draft.config.palette,
        ...patch,
      },
    });
  };

  const patchOrnaments = (patch: Partial<ThemeOrnaments>) => {
    patchConfig({
      ornaments: {
        ...draft.config.ornaments,
        ...patch,
      },
    });
  };

  const handleSaveTheme = async () => {
    if (saving) return;
    setSaving(true);
    try {
      let savedTheme: SuperAdminThemeRow;
      if (selectedId) {
        savedTheme = await updateSuperTheme(selectedId, {
          slug: draft.slug.trim().toLowerCase(),
          nameAr: draft.nameAr.trim(),
          nameEn: draft.nameEn.trim(),
          descriptionAr: draft.descriptionAr?.trim() || null,
          descriptionEn: draft.descriptionEn?.trim() || null,
          previewImageUrl: draft.previewImageUrl || null,
          isActive: draft.isActive,
          sortOrder: draft.sortOrder,
          config: draft.config,
        });
      } else {
        savedTheme = await createSuperTheme({
          slug: draft.slug.trim().toLowerCase(),
          nameAr: draft.nameAr.trim(),
          nameEn: draft.nameEn.trim(),
          descriptionAr: draft.descriptionAr?.trim() || null,
          descriptionEn: draft.descriptionEn?.trim() || null,
          previewImageUrl: draft.previewImageUrl || null,
          isActive: draft.isActive,
          sortOrder: draft.sortOrder,
          config: draft.config,
        });
      }

      // Sync package assignments for this theme
      const themeId = savedTheme.id;
      await Promise.all(
        packages.map(async (pkg) => {
          const currentIds = pkg.allowedThemeIds ?? [];
          const hasTheme = currentIds.includes(themeId);
          const shouldHave = assignedPackageIds.includes(pkg.id);
          if (hasTheme === shouldHave) return;
          const nextIds = shouldHave
            ? [...currentIds, themeId]
            : currentIds.filter((id) => id !== themeId);
          await setSuperPackageThemes(pkg.id, nextIds);
        }),
      );

      setSelectedId(savedTheme.id);
      setDraft(savedTheme);
      await onRefresh();
      onToast('success', 'تم حفظ الثيم وتحديث ارتباطاته بالباقات بنجاح');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'تعذر حفظ الثيم');
    } finally {
      setSaving(false);
    }
  };

  const handleClone = async (t: SuperAdminThemeRow) => {
    try {
      const cloned = await cloneSuperTheme(t.id);
      await onRefresh();
      selectThemeForEdit(cloned);
      onToast('success', `تم نسخ الثيم إلى "${cloned.nameAr}"`);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'فشل النسخ');
    }
  };

  const handleExport = async (t: SuperAdminThemeRow) => {
    try {
      const payload = await exportSuperThemeJson(t.id);
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${t.slug}.theme.json`;
      a.click();
      URL.revokeObjectURL(url);
      onToast('success', 'تم تصدير ملف الثيم بصيغة JSON');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'فشل التصدير');
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const text = await file.text();
    setImportJsonText(text);
  };

  const handleImportSubmit = async () => {
    try {
      const raw = JSON.parse(importJsonText);
      const parsed = ThemeExportPayloadSchema.safeParse(raw);
      if (!parsed.success) {
        onToast('error', 'بنية ملف JSON غير متوافقة مع مواصفات محرك الثيمات');
        return;
      }
      const created = await importSuperThemeJson({
        ...parsed.data,
        renameOnConflict,
      });
      setImportModalOpen(false);
      setImportJsonText('');
      await onRefresh();
      selectThemeForEdit(created);
      onToast('success', `تم استيراد الثيم "${created.nameAr}" بنجاح`);
    } catch (err) {
      onToast(
        'error',
        err instanceof Error ? err.message : 'تأكد من صحة كود JSON المستورد',
      );
    }
  };

  const handleToggleActive = async (t: SuperAdminThemeRow) => {
    try {
      await updateSuperTheme(t.id, { isActive: !t.isActive });
      await onRefresh();
      if (selectedId === t.id) {
        setDraft((prev) => ({ ...prev, isActive: !t.isActive }));
      }
      onToast('success', 'تم تحديث حالة تفعيل الثيم');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'فشل التحديث');
    }
  };

  const handleDelete = async (t: SuperAdminThemeRow) => {
    try {
      await deleteSuperTheme(t.id);
      await onRefresh();
      if (selectedId === t.id && themes[0]) {
        selectThemeForEdit(themes[0]);
      }
      onToast('success', 'تم حذف الثيم بنجاح');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'تعذر حذف الثيم');
    }
  };

  const previewWedding: ResolvedWeddingPayload = useMemo(
    () => ({
      ...DEFAULT_AHMED_REHAM_WEDDING,
      defaultIntroStyle: draft.config.intro.defaultStyle,
      theme: draft,
      effectiveThemeConfig: draft.config,
      themeOverrides: null,
      effectsConfig: {
        ...DEFAULT_AHMED_REHAM_WEDDING.effectsConfig,
        fallingRosesColors: draft.config.intro.petalColors,
        bottomConfettiColors: draft.config.intro.confettiColors,
        popSoundUrl:
          draft.config.assets.popSoundUrl || '/assets/pop-sound.wav',
      },
    }),
    [draft],
  );

  const renderLivePhone = (heightCls: string) => (
    <div className="flex flex-col items-center">
      <div className="mb-3 flex w-full max-w-[390px] items-center gap-2 rounded-2xl border border-[#dfd0b8] bg-[#fcfaf6] p-1.5">
        <button
          type="button"
          onClick={() => setPreviewOpened(false)}
          className={`min-h-[36px] flex-1 rounded-xl text-xs font-bold ${
            !previewOpened ? 'bg-[#8f6d4c] text-white' : 'text-[#74665a]'
          }`}
        >
          الغلاف
        </button>
        <button
          type="button"
          onClick={() => setPreviewOpened(true)}
          className={`min-h-[36px] flex-1 rounded-xl text-xs font-bold ${
            previewOpened ? 'bg-[#8f6d4c] text-white' : 'text-[#74665a]'
          }`}
        >
          داخل الدعوة
        </button>
      </div>

      <div
        className={`relative w-full max-w-[390px] overflow-hidden rounded-[36px] border-[6px] border-[#3b322b] shadow-2xl ${heightCls}`}
      >
        <div className="h-full overflow-y-auto">
          <InvitationView
            wedding={previewWedding}
            previewMode
            forceOpened={previewOpened}
            overrideIntroStyle={draft.config.intro.defaultStyle}
          />
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Themes Library Strip */}
      <AdminCard
        title={`مكتبة الثيمات (${themes.length})`}
        subtitle="اختر ثيماً لتعديله أو انسخه أو صدّر واستورد ثيمات JSON بالكامل"
        action={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setImportModalOpen(true)}
              className={`${adminSecondaryButtonClass} min-h-[40px] px-3 text-xs`}
            >
              <FileJson className="h-4 w-4 text-[#8f6d4c]" />
              <span>استيراد JSON</span>
            </button>
            <button
              type="button"
              onClick={handleCreateNewDraft}
              className={`${adminPrimaryButtonClass} min-h-[40px] px-4 text-xs`}
            >
              <Plus className="h-4 w-4" />
              <span>ثيم جديد</span>
            </button>
          </div>
        }
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {themes.map((t) => {
            const isSelected = selectedId === t.id;
            const p = t.config.palette;
            return (
              <div
                key={t.id}
                className={`flex flex-col justify-between rounded-2xl border p-3 transition ${
                  isSelected
                    ? 'border-[#8f6d4c] bg-[#f7f3ed] ring-2 ring-[#c5a37b]/35'
                    : 'border-[#dfd0b8] bg-white'
                }`}
              >
                <button
                  type="button"
                  onClick={() => selectThemeForEdit(t)}
                  className="text-right"
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      {[p.bgIvory, p.champagne, p.caramel, p.espresso].map(
                        (col, i) => (
                          <span
                            key={`${t.id}-c-${i}`}
                            className="h-4 w-4 rounded-full border border-black/15"
                            style={{ backgroundColor: col }}
                          />
                        ),
                      )}
                    </div>
                    {t.isBuiltIn && (
                      <span className="rounded-full bg-[#f7f3ed] px-2 py-0.5 text-[10px] font-bold text-[#8f6d4c]">
                        أساسي
                      </span>
                    )}
                  </div>
                  <div className="truncate text-sm font-bold text-[#3b322b]">
                    {t.nameAr}
                  </div>
                  <div className="truncate text-[11px] text-[#74665a]" dir="ltr">
                    {t.slug} • {t.weddingsCount ?? 0} حفل
                  </div>
                </button>

                <div className="mt-3 flex items-center justify-between gap-1 border-t border-[#dfd0b8]/50 pt-2">
                  <button
                    type="button"
                    onClick={() => handleToggleActive(t)}
                    className={`rounded-lg px-2 py-1 text-[10px] font-bold ${
                      t.isActive
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-stone-200 text-stone-700'
                    }`}
                  >
                    {t.isActive ? 'نشط' : 'مخفي'}
                  </button>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleClone(t)}
                      title="استنساخ الثيم"
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#dfd0b8] bg-white text-[#8f6d4c] hover:bg-[#f7f3ed]"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleExport(t)}
                      title="تصدير JSON"
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#dfd0b8] bg-white text-[#8f6d4c] hover:bg-[#f7f3ed]"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={t.isBuiltIn || (t.weddingsCount ?? 0) > 0}
                      onClick={() => handleDelete(t)}
                      title="حذف الثيم"
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-700 disabled:opacity-35"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </AdminCard>

      {/* Builder + Live Preview Split */}
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_390px] lg:items-start lg:gap-6">
        <div className="space-y-4">
          {/* Save Header */}
          <AdminCard
            title={
              selectedId
                ? `تعديل الثيم: ${draft.nameAr}`
                : 'إنشاء ثيم جديد في المحرك'
            }
            action={
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveTheme}
                className={adminPrimaryButtonClass}
              >
                <Save className="h-4 w-4" />
                <span>{saving ? 'جاري الحفظ...' : 'حفظ الثيم'}</span>
              </button>
            }
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <AdminField label="اسم الثيم (عربي)">
                <input
                  type="text"
                  value={draft.nameAr}
                  onChange={(e) =>
                    setDraft({ ...draft, nameAr: e.target.value })
                  }
                  className={adminInputClass}
                />
              </AdminField>
              <AdminField label="اسم الثيم (إنجليزي)">
                <input
                  type="text"
                  dir="ltr"
                  value={draft.nameEn}
                  onChange={(e) =>
                    setDraft({ ...draft, nameEn: e.target.value })
                  }
                  className={adminInputClass}
                />
              </AdminField>
              <AdminField label="الرابط المميز (Slug)">
                <input
                  type="text"
                  dir="ltr"
                  value={draft.slug}
                  onChange={(e) =>
                    setDraft({ ...draft, slug: e.target.value.toLowerCase() })
                  }
                  className={adminInputClass}
                />
              </AdminField>
            </div>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <AdminField label="وصف مختصر (عربي)">
                <input
                  type="text"
                  value={draft.descriptionAr ?? ''}
                  onChange={(e) =>
                    setDraft({ ...draft, descriptionAr: e.target.value })
                  }
                  className={adminInputClass}
                />
              </AdminField>
              <AdminToggle
                checked={draft.isActive}
                onChange={(next) => setDraft({ ...draft, isActive: next })}
                label="إتاحة الثيم في المعرض"
              />
            </div>
          </AdminCard>

          {/* 1. Palette & Dark Mode */}
          <AdminCard
            title="لوحة الألوان والوضع الليلي (Palette)"
            action={<Palette className="h-4 w-4 text-[#8f6d4c]" />}
          >
            <div className="space-y-3">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {PALETTE_COLOR_FIELDS.map((f) => (
                  <ColorField
                    key={f.key}
                    label={f.label}
                    value={draft.config.palette[f.key]}
                    onChange={(next) => patchPalette({ [f.key]: next })}
                  />
                ))}
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <AdminField label="لون الزجاج الشفاف (surfaceGlass)">
                  <input
                    type="text"
                    dir="ltr"
                    value={draft.config.palette.surfaceGlass}
                    onChange={(e) =>
                      patchPalette({ surfaceGlass: e.target.value })
                    }
                    className={`${adminInputClass} font-mono text-xs`}
                  />
                </AdminField>
                <AdminField label="لون الظلال (shadowColor)">
                  <input
                    type="text"
                    dir="ltr"
                    value={draft.config.palette.shadowColor}
                    onChange={(e) =>
                      patchPalette({ shadowColor: e.target.value })
                    }
                    className={`${adminInputClass} font-mono text-xs`}
                  />
                </AdminField>
              </div>
              <AdminToggle
                checked={draft.config.palette.isDark}
                onChange={(next) => patchPalette({ isDark: next })}
                label="تفعيل الوضع الداكن (isDark)"
              />
            </div>
          </AdminCard>

          {/* 2. Typography */}
          <AdminCard title="الخطوط والطباعة (Typography)">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <AdminField label="الخط العربي الرئيسي (Sans)">
                <select
                  value={draft.config.typography.fontArSans}
                  onChange={(e) =>
                    patchConfig({
                      typography: {
                        ...draft.config.typography,
                        fontArSans: e.target.value,
                      },
                    })
                  }
                  className={adminInputClass}
                >
                  {AR_SANS_FONTS.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </AdminField>
              <AdminField label="الخط العربي الكلاسيكي (Serif)">
                <select
                  value={draft.config.typography.fontArSerif}
                  onChange={(e) =>
                    patchConfig({
                      typography: {
                        ...draft.config.typography,
                        fontArSerif: e.target.value,
                      },
                    })
                  }
                  className={adminInputClass}
                >
                  {AR_SERIF_FONTS.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </AdminField>
              <AdminField label="خط العناوين والشعر (Calligraphy)">
                <select
                  value={draft.config.typography.fontArCalligraphy}
                  onChange={(e) =>
                    patchConfig({
                      typography: {
                        ...draft.config.typography,
                        fontArCalligraphy: e.target.value,
                      },
                    })
                  }
                  className={adminInputClass}
                >
                  {AR_CALLIGRAPHY_FONTS.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </AdminField>
              <AdminField label="الخط الإنجليزي الكلاسيكي">
                <select
                  value={draft.config.typography.fontEnSerif}
                  onChange={(e) =>
                    patchConfig({
                      typography: {
                        ...draft.config.typography,
                        fontEnSerif: e.target.value,
                      },
                    })
                  }
                  className={adminInputClass}
                >
                  {EN_SERIF_FONTS.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </AdminField>
              <AdminField label="خط الأسماء الإنجليزي (Script)">
                <select
                  value={draft.config.typography.fontEnScript}
                  onChange={(e) =>
                    patchConfig({
                      typography: {
                        ...draft.config.typography,
                        fontEnScript: e.target.value,
                      },
                    })
                  }
                  className={adminInputClass}
                >
                  {EN_SCRIPT_FONTS.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </AdminField>
              <AdminField label="تباعد حروف العناوين (Letter Spacing)">
                <input
                  type="text"
                  dir="ltr"
                  value={draft.config.typography.headingLetterSpacing}
                  onChange={(e) =>
                    patchConfig({
                      typography: {
                        ...draft.config.typography,
                        headingLetterSpacing: e.target.value,
                      },
                    })
                  }
                  className={adminInputClass}
                />
              </AdminField>
            </div>
            <div className="mt-3 rounded-2xl border border-[#dfd0b8] bg-white p-3">
              <div className="mb-1 flex justify-between text-xs font-bold">
                <span>حجم أسماء العروسين في الهيرو (heroNameScale)</span>
                <span>{draft.config.typography.heroNameScale}x</span>
              </div>
              <input
                type="range"
                min={0.6}
                max={1.6}
                step={0.05}
                value={draft.config.typography.heroNameScale}
                onChange={(e) =>
                  patchConfig({
                    typography: {
                      ...draft.config.typography,
                      heroNameScale: Number.parseFloat(e.target.value),
                    },
                  })
                }
                className="w-full accent-[#8f6d4c]"
              />
            </div>
          </AdminCard>

          {/* 3. Ornaments & Card Shape */}
          <AdminCard title="الزخارف وشكل البطاقات (Ornaments)">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <AdminField label="القوس العلوي (archStyle)">
                <select
                  value={draft.config.ornaments.archStyle}
                  onChange={(e) =>
                    patchOrnaments({
                      archStyle: e.target.value as ThemeOrnaments['archStyle'],
                    })
                  }
                  className={adminInputClass}
                >
                  <option value="floral">زهور بوهيمية</option>
                  <option value="geometric">هندسي</option>
                  <option value="minimal">خطوط ناعمة</option>
                  <option value="none">بدون قوس</option>
                </select>
              </AdminField>
              <AdminField label="الفاصل (dividerStyle)">
                <select
                  value={draft.config.ornaments.dividerStyle}
                  onChange={(e) =>
                    patchOrnaments({
                      dividerStyle: e.target
                        .value as ThemeOrnaments['dividerStyle'],
                    })
                  }
                  className={adminInputClass}
                >
                  <option value="flourish">زخرفة ملكية</option>
                  <option value="diamond">معيّن ذهبي</option>
                  <option value="minimal">ناعم</option>
                  <option value="line">خط مستقيم</option>
                </select>
              </AdminField>
              <AdminField label="إطار البطاقة (cardBorderStyle)">
                <select
                  value={draft.config.ornaments.cardBorderStyle}
                  onChange={(e) =>
                    patchOrnaments({
                      cardBorderStyle: e.target
                        .value as ThemeOrnaments['cardBorderStyle'],
                    })
                  }
                  className={adminInputClass}
                >
                  <option value="double-gold">إطار ذهبي مزدوج</option>
                  <option value="ornate">زخرفي فاخر</option>
                  <option value="glass">زجاجي شفاف</option>
                  <option value="soft-shadow">ظل ناعم</option>
                </select>
              </AdminField>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-[#dfd0b8] bg-white p-3">
                <div className="mb-1 flex justify-between text-xs font-bold">
                  <span>استدارة الحواف</span>
                  <span>{draft.config.ornaments.cardRadiusPx}px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={48}
                  value={draft.config.ornaments.cardRadiusPx}
                  onChange={(e) =>
                    patchOrnaments({ cardRadiusPx: Number(e.target.value) })
                  }
                  className="w-full accent-[#8f6d4c]"
                />
              </div>

              <div className="rounded-2xl border border-[#dfd0b8] bg-white p-3">
                <div className="mb-1 flex justify-between text-xs font-bold">
                  <span>شفافية القوس</span>
                  <span>
                    {Math.round(draft.config.ornaments.heroArchOpacity * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={draft.config.ornaments.heroArchOpacity}
                  onChange={(e) =>
                    patchOrnaments({
                      heroArchOpacity: Number.parseFloat(e.target.value),
                    })
                  }
                  className="w-full accent-[#8f6d4c]"
                />
              </div>

              <div className="rounded-2xl border border-[#dfd0b8] bg-white p-3">
                <div className="mb-1 flex justify-between text-xs font-bold">
                  <span>شفافية زهور الزوايا</span>
                  <span>
                    {Math.round(
                      draft.config.ornaments.cornerFloralsOpacity * 100,
                    )}
                    %
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={draft.config.ornaments.cornerFloralsOpacity}
                  onChange={(e) =>
                    patchOrnaments({
                      cornerFloralsOpacity: Number.parseFloat(e.target.value),
                    })
                  }
                  className="w-full accent-[#8f6d4c]"
                />
              </div>
            </div>

            <div className="mt-3">
              <AdminToggle
                checked={draft.config.ornaments.videoArchMaskEnabled}
                onChange={(next) =>
                  patchOrnaments({ videoArchMaskEnabled: next })
                }
                label="قناع القوس الإسلامي على فيديو وصورة الهيرو"
              />
            </div>
          </AdminCard>

          {/* 4. Theme Assets */}
          <AdminCard title="ملفات وعناصر الثيم (Theme Assets)">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <MediaUploaderBox
                label="خلفية القماش / الحرير (backdropTextureUrl)"
                scope="super-admin"
                assetType="THEME_ASSET"
                accept="image/*"
                value={draft.config.assets.backdropTextureUrl}
                defaultResetUrl="/assets/silk-bg.jpg"
                previewKind="image"
                onUploaded={(url) =>
                  patchConfig({
                    assets: { ...draft.config.assets, backdropTextureUrl: url },
                  })
                }
              />
              <MediaUploaderBox
                label="صورة قوس الزهور (floralArchUrl)"
                scope="super-admin"
                assetType="THEME_ASSET"
                accept="image/*"
                value={draft.config.assets.floralArchUrl}
                defaultResetUrl="/assets/floral-arch-left.png"
                previewKind="image"
                onUploaded={(url) =>
                  patchConfig({
                    assets: { ...draft.config.assets, floralArchUrl: url },
                  })
                }
              />
              <MediaUploaderBox
                label="صورة زهور الزوايا (floralCornerUrl)"
                scope="super-admin"
                assetType="THEME_ASSET"
                accept="image/*"
                value={draft.config.assets.floralCornerUrl}
                defaultResetUrl="/assets/floral-corner-left.png"
                previewKind="image"
                onUploaded={(url) =>
                  patchConfig({
                    assets: { ...draft.config.assets, floralCornerUrl: url },
                  })
                }
              />
              <MediaUploaderBox
                label="صورة الهيرو الافتراضية (defaultHeroPosterUrl)"
                scope="super-admin"
                assetType="HERO_POSTER"
                accept="image/*"
                value={draft.config.assets.defaultHeroPosterUrl}
                defaultResetUrl="/assets/demo-couple-bg.jpg"
                previewKind="image"
                onUploaded={(url) =>
                  patchConfig({
                    assets: {
                      ...draft.config.assets,
                      defaultHeroPosterUrl: url,
                    },
                  })
                }
              />
              <MediaUploaderBox
                label="صورة معاينة الثيم بالمعرض (previewImageUrl)"
                scope="super-admin"
                assetType="THEME_ASSET"
                accept="image/*"
                value={draft.previewImageUrl}
                defaultResetUrl="/assets/demo-couple-bg.jpg"
                previewKind="image"
                onUploaded={(url) =>
                  setDraft({ ...draft, previewImageUrl: url })
                }
              />
              <MediaUploaderBox
                label="الموسيقى الافتراضية (defaultMusicUrl)"
                scope="super-admin"
                assetType="AUDIO"
                accept="audio/*"
                value={draft.config.assets.defaultMusicUrl}
                defaultResetUrl="/assets/demo-music.wav"
                previewKind="audio"
                onUploaded={(url) =>
                  patchConfig({
                    assets: { ...draft.config.assets, defaultMusicUrl: url },
                  })
                }
              />
              <MediaUploaderBox
                label="صوت البوب الافتراضي (popSoundUrl)"
                scope="super-admin"
                assetType="AUDIO"
                accept="audio/*"
                value={draft.config.assets.popSoundUrl}
                defaultResetUrl="/assets/pop-sound.wav"
                previewKind="audio"
                onUploaded={(url) =>
                  patchConfig({
                    assets: { ...draft.config.assets, popSoundUrl: url },
                  })
                }
              />
            </div>
          </AdminCard>

          {/* 5. Intro Styles & Confetti/Petal Palettes */}
          <AdminCard
            title="ألوان الظرف، الصندوق، البتلات والكونفيتي"
            action={<Sparkles className="h-4 w-4 text-[#8f6d4c]" />}
          >
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-2 rounded-2xl border border-[#dfd0b8] bg-white p-3">
                  <span className="block text-xs font-bold text-[#3b322b]">
                    الفتحات المتاحة في الثيم
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {(['floral', 'envelope', 'giftbox'] as IntroStyle[]).map(
                      (st) => {
                        const active =
                          draft.config.intro.allowedStyles.includes(st);
                        return (
                          <button
                            key={st}
                            type="button"
                            onClick={() => {
                              const next = active
                                ? draft.config.intro.allowedStyles.filter(
                                    (s) => s !== st,
                                  )
                                : [...draft.config.intro.allowedStyles, st];
                              if (next.length === 0) return;
                              patchConfig({
                                intro: {
                                  ...draft.config.intro,
                                  allowedStyles: next,
                                },
                              });
                            }}
                            className={`min-h-[38px] rounded-xl border px-3 text-xs font-bold ${
                              active
                                ? 'border-[#8f6d4c] bg-[#8f6d4c] text-white'
                                : 'border-[#dfd0b8] bg-[#f7f3ed] text-[#3b322b]'
                            }`}
                          >
                            {st === 'floral'
                              ? 'ستارة الورد'
                              : st === 'envelope'
                                ? 'الظرف'
                                : 'صندوق الهدية'}
                          </button>
                        );
                      },
                    )}
                  </div>
                </div>

                <AdminField label="الفتحة الافتراضية للثيم (defaultStyle)">
                  <select
                    value={draft.config.intro.defaultStyle}
                    onChange={(e) =>
                      patchConfig({
                        intro: {
                          ...draft.config.intro,
                          defaultStyle: e.target.value as IntroStyle,
                        },
                      })
                    }
                    className={adminInputClass}
                  >
                    <option value="floral">ستارة الورد</option>
                    <option value="envelope">الظرف بختم الشمع</option>
                    <option value="giftbox">صندوق الهدية</option>
                  </select>
                </AdminField>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <ColorField
                  label="ورق الظرف"
                  value={draft.config.intro.envelopePaperColor}
                  onChange={(v) =>
                    patchConfig({
                      intro: { ...draft.config.intro, envelopePaperColor: v },
                    })
                  }
                />
                <ColorField
                  label="بطانة الظرف"
                  value={draft.config.intro.envelopeLinerColor}
                  onChange={(v) =>
                    patchConfig({
                      intro: { ...draft.config.intro, envelopeLinerColor: v },
                    })
                  }
                />
                <ColorField
                  label="ختم الشمع"
                  value={draft.config.intro.waxSealColor}
                  onChange={(v) =>
                    patchConfig({
                      intro: { ...draft.config.intro, waxSealColor: v },
                    })
                  }
                />
                <ColorField
                  label="حافة ختم الشمع"
                  value={draft.config.intro.waxSealAccentColor}
                  onChange={(v) =>
                    patchConfig({
                      intro: { ...draft.config.intro, waxSealAccentColor: v },
                    })
                  }
                />
                <ColorField
                  label="لون صندوق الهدية"
                  value={draft.config.intro.giftBoxColor}
                  onChange={(v) =>
                    patchConfig({
                      intro: { ...draft.config.intro, giftBoxColor: v },
                    })
                  }
                />
                <ColorField
                  label="لون الشريط والفيونكة"
                  value={draft.config.intro.ribbonColor}
                  onChange={(v) =>
                    patchConfig({
                      intro: { ...draft.config.intro, ribbonColor: v },
                    })
                  }
                />
              </div>

              <ColorListEditor
                label="ألوان بتلات الورد (petalColors)"
                colors={draft.config.intro.petalColors}
                onChange={(colors) =>
                  patchConfig({
                    intro: { ...draft.config.intro, petalColors: colors },
                  })
                }
              />

              <ColorListEditor
                label="ألوان القصاصات الاحتفالية (confettiColors)"
                colors={draft.config.intro.confettiColors}
                onChange={(colors) =>
                  patchConfig({
                    intro: { ...draft.config.intro, confettiColors: colors },
                  })
                }
              />
            </div>
          </AdminCard>

          {/* 6. Package Assignment */}
          <AdminCard
            title="الباقات المتاح بها هذا الثيم"
            subtitle="حدّد الباقات التي يمكن للعروسين اختيار هذا الثيم ضمنها"
            action={<Package className="h-4 w-4 text-[#8f6d4c]" />}
          >
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {packages.map((pkg) => {
                const checked = assignedPackageIds.includes(pkg.id);
                return (
                  <button
                    key={pkg.id}
                    type="button"
                    onClick={() => {
                      setAssignedPackageIds((prev) =>
                        checked
                          ? prev.filter((id) => id !== pkg.id)
                          : [...prev, pkg.id],
                      );
                    }}
                    className={`flex min-h-[46px] items-center justify-between rounded-2xl border px-3.5 py-2 text-xs font-bold transition ${
                      checked
                        ? 'border-[#8f6d4c] bg-[#f7f3ed] text-[#3b322b]'
                        : 'border-[#dfd0b8] bg-white text-[#74665a]'
                    }`}
                  >
                    <span>{pkg.nameAr}</span>
                    {checked && <Check className="h-4 w-4 text-[#8f6d4c]" />}
                  </button>
                );
              })}
            </div>
          </AdminCard>
        </div>

        {/* Desktop Live Phone Preview */}
        <aside className="hidden lg:sticky lg:top-[128px] lg:block">
          {renderLivePhone('h-[740px]')}
        </aside>
      </div>

      {/* Mobile Preview Trigger */}
      <button
        type="button"
        onClick={() => setMobilePreviewOpen(true)}
        className="fixed bottom-20 left-4 z-30 inline-flex min-h-[46px] items-center gap-2 rounded-full border border-[#c5a37b] bg-[#3b322b] px-4 py-2.5 text-xs font-bold text-[#fcfaf6] shadow-xl lg:hidden"
      >
        <Eye className="h-4 w-4 text-[#c5a37b]" />
        <span>👁️ معاينة الثيم</span>
      </button>

      {mobilePreviewOpen && (
        <div className="fixed inset-0 z-50 flex flex-col bg-black/75 p-3 lg:hidden">
          <div className="mb-2 flex items-center justify-between text-white">
            <span className="text-sm font-bold">معاينة حية للثيم</span>
            <button
              type="button"
              onClick={() => setMobilePreviewOpen(false)}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {renderLivePhone('h-[calc(100svh-130px)]')}
          </div>
        </div>
      )}

      {/* Import JSON Modal */}
      {importModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-0 sm:items-center sm:p-4">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-t-3xl bg-[#fcfaf6] p-5 shadow-2xl sm:rounded-3xl">
            <div className="mb-4 flex items-center justify-between border-b border-[#dfd0b8] pb-3">
              <h3 className="text-base font-bold text-[#3b322b]">
                استيراد ثيم بصيغة JSON
              </h3>
              <button
                type="button"
                onClick={() => setImportModalOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-[#f7f3ed]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3">
              <label className="flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#c5a37b] bg-[#f7f3ed] px-4 py-2 text-xs font-bold text-[#8f6d4c]">
                <Upload className="h-4 w-4" />
                <span>اختر ملف .json</span>
                <input
                  type="file"
                  accept="application/json,.json"
                  onChange={handleImportFile}
                  className="hidden"
                />
              </label>

              <AdminField label="أو الصق محتوى JSON مباشرة">
                <textarea
                  rows={8}
                  dir="ltr"
                  value={importJsonText}
                  onChange={(e) => setImportJsonText(e.target.value)}
                  className={`${adminTextareaClass} font-mono text-xs`}
                />
              </AdminField>

              <AdminToggle
                checked={renameOnConflict}
                onChange={setRenameOnConflict}
                label="إعادة تسمية الـ slug تلقائياً عند وجود تعارض"
              />

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setImportModalOpen(false)}
                  className={adminSecondaryButtonClass}
                >
                  إلغاء
                </button>
                <button
                  type="button"
                  disabled={!importJsonText.trim()}
                  onClick={handleImportSubmit}
                  className={adminPrimaryButtonClass}
                >
                  استيراد واعتماد الثيم
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
