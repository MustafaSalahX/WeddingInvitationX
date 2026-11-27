'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import type { ResolvedWeddingPayload } from '@re/shared';
import {
  Copy,
  ExternalLink,
  Eye,
  Film,
  Heart,
  KeyRound,
  Layers,
  LogOut,
  MapPin,
  Palette,
  Save,
  ShieldAlert,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { InvitationView } from '@/components/invitation/InvitationView';
import {
  changeWeddingPassword,
  DEMO_FALLBACK_ENABLED,
  getAuthSession,
  getMyWedding,
  loginWeddingAdmin,
  logoutAll,
  stopImpersonation,
  updateMyWedding,
  type UpdateWeddingMeInput,
  type WeddingAdminMePayload,
} from '@/lib/admin-api';
import {
  AdminField,
  DemoModeBanner,
  PasswordLoginCard,
  ToastBanner,
  adminInputClass,
  adminPrimaryButtonClass,
  adminSecondaryButtonClass,
  type ToastState,
} from './AdminUi';
import { BasicsFamiliesTab } from './BasicsFamiliesTab';
import { EffectsCoverTab } from './EffectsCoverTab';
import { GuestsWhatsappTab } from './GuestsWhatsappTab';
import { LocationMapTab } from './LocationMapTab';
import { MediaAudioTab } from './MediaAudioTab';
import { SectionsStudioTab } from './SectionsStudioTab';
import { ThemePickerTab } from './ThemePickerTab';

type AdminTabId =
  | 'basics'
  | 'location'
  | 'media'
  | 'effects'
  | 'theme'
  | 'sections'
  | 'guests';

const ADMIN_TABS: Array<{
  id: AdminTabId;
  label: string;
  icon: React.ReactNode;
}> = [
  { id: 'basics', label: 'الأساسيات', icon: <Heart className="h-4 w-4" /> },
  { id: 'location', label: 'الموقع', icon: <MapPin className="h-4 w-4" /> },
  { id: 'media', label: 'الوسائط', icon: <Film className="h-4 w-4" /> },
  { id: 'effects', label: 'المؤثرات', icon: <Sparkles className="h-4 w-4" /> },
  { id: 'theme', label: 'الثيم', icon: <Palette className="h-4 w-4" /> },
  { id: 'sections', label: 'الأقسام', icon: <Layers className="h-4 w-4" /> },
  { id: 'guests', label: 'الضيوف', icon: <Users className="h-4 w-4" /> },
];

function broadcastWeddingUpdated(slug: string): void {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') {
    return;
  }
  try {
    const channel = new BroadcastChannel('re-wedding-sync');
    channel.postMessage({ type: 'wedding-updated', slug, ts: Date.now() });
    channel.close();
  } catch {
    // Ignore restricted BroadcastChannel environments
  }
}

function buildSanitizedUpdatePayload(
  source: WeddingAdminMePayload,
): UpdateWeddingMeInput {
  const f = source.effectiveFeatures;
  const sanitizedEffects = {
    ...source.effectsConfig,
    fallingRosesEnabled: f.fallingRosesEffect
      ? source.effectsConfig.fallingRosesEnabled
      : false,
    bottomConfettiEnabled: f.confettiEffect
      ? source.effectsConfig.bottomConfettiEnabled
      : false,
    popSoundEnabled: f.popSoundEffect
      ? source.effectsConfig.popSoundEnabled
      : false,
  };
  const sanitizedVisibility = {
    ...source.sectionVisibility,
    poetry: f.poetrySection ? source.sectionVisibility.poetry : false,
    gallery: f.photoGallery ? source.sectionVisibility.gallery : false,
  };
  const sanitizedContent = {
    ...source.contentConfig,
    gallery: f.photoGallery
      ? source.contentConfig.gallery.slice(0, f.maxGalleryPhotos)
      : [],
  };

  return {
    slug: source.slug.trim().toLowerCase(),
    themeId: source.theme.id,
    groomNameAr: source.groomNameAr,
    brideNameAr: source.brideNameAr,
    groomNameEn: source.groomNameEn,
    brideNameEn: source.brideNameEn,
    groomFamilyAr: source.groomFamilyAr,
    groomFamilyEn: source.groomFamilyEn,
    brideFamilyAr: source.brideFamilyAr,
    brideFamilyEn: source.brideFamilyEn,
    monogram: source.monogram,
    nameLanguage: source.nameLanguage,
    defaultIntroStyle: f.allIntroStyles ? source.defaultIntroStyle : 'floral',
    eventDateIso: source.eventDateIso,
    venueName: source.venueName,
    venueArea: source.venueArea,
    googleMapsUrl: source.googleMapsUrl,
    venueLat: source.venueLat,
    venueLng: source.venueLng,
    videoUrl: f.customVideo ? source.videoUrl : undefined,
    videoPosterUrl: source.videoPosterUrl,
    musicUrl: f.customMusic ? source.musicUrl : undefined,
    audioMode: source.audioMode,
    effectsConfig: sanitizedEffects,
    sectionOrder: f.sectionReordering ? source.sectionOrder : undefined,
    sectionVisibility: sanitizedVisibility,
    contentConfig: sanitizedContent,
    themeOverrides: f.customThemeOverrides ? source.themeOverrides : undefined,
    isPublished: source.isPublished,
  };
}

export function WeddingAdminShell({
  expectedSlug,
}: {
  expectedSlug?: string;
}): React.JSX.Element {
  const router = useRouter();
  const pathname = usePathname();
  const [activeExpectedSlug, setActiveExpectedSlug] = useState<
    string | undefined
  >(expectedSlug);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const [serverData, setServerData] = useState<WeddingAdminMePayload | null>(
    null,
  );
  const [draft, setDraft] = useState<WeddingAdminMePayload | null>(null);
  const [isDirty, setIsDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTabId>('basics');
  const [previewOpened, setPreviewOpened] = useState(false);
  const [mobilePreviewOpen, setMobilePreviewOpen] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  // Change password modal
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [changingPass, setChangingPass] = useState(false);

  const showToast = useCallback(
    (type: 'success' | 'error' | 'info', message: string) => {
      const id = `${Date.now()}`;
      setToast({ id, type, message });
      window.setTimeout(() => {
        setToast((curr) => (curr?.id === id ? null : curr));
      }, 3600);
    },
    [],
  );

  const loadWorkspace = useCallback(async () => {
    const me = await getMyWedding();
    setServerData(me);
    setDraft(me);
    setIsDirty(false);
    setAuthenticated(true);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const sess = await getAuthSession();
        if (!active) return;
        if (sess.weddingAdmin) {
          await loadWorkspace();
        }
      } catch {
        // show login card
      } finally {
        if (active) setCheckingAuth(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [loadWorkspace]);

  const handleLogin = async (password: string) => {
    setLoggingIn(true);
    setLoginError(null);
    try {
      await loginWeddingAdmin(password);
      await loadWorkspace();
    } catch (err) {
      setLoginError(
        err instanceof Error ? err.message : 'كلمة المرور غير صحيحة',
      );
    } finally {
      setLoggingIn(false);
    }
  };

  useEffect(() => {
    setActiveExpectedSlug(expectedSlug);
  }, [expectedSlug]);

  const patchDraft = useCallback((patch: Partial<ResolvedWeddingPayload>) => {
    setDraft((prev) => (prev ? { ...prev, ...patch } : prev));
    setIsDirty(true);
  }, []);

  const persistDraft = useCallback(
    async (nextDraft: WeddingAdminMePayload, successMsg: string) => {
      const previousSlug = serverData?.slug ?? nextDraft.slug;
      setSaving(true);
      try {
        const updated = await updateMyWedding(
          buildSanitizedUpdatePayload(nextDraft),
        );
        setServerData(updated);
        setDraft(updated);
        setIsDirty(false);
        broadcastWeddingUpdated(updated.slug);
        if (updated.slug !== previousSlug) {
          broadcastWeddingUpdated(previousSlug);
          if (
            activeExpectedSlug ||
            (pathname && pathname !== '/admin' && pathname.endsWith('/admin'))
          ) {
            setActiveExpectedSlug(updated.slug);
            router.replace(`/${updated.slug}/admin`);
          }
        }
        showToast('success', successMsg);
      } catch (err) {
        showToast(
          'error',
          err instanceof Error ? err.message : 'تعذر حفظ التعديلات',
        );
      } finally {
        setSaving(false);
      }
    },
    [activeExpectedSlug, pathname, router, serverData?.slug, showToast],
  );

  const handleSave = async () => {
    if (!draft || saving) return;
    await persistDraft(draft, 'تم حفظ كافة التعديلات ونشرها على الدعوة بنجاح');
  };

  const autoSaveMediaPatch = useCallback(
    async (
      patch: Partial<ResolvedWeddingPayload>,
      successMsg = 'تم رفع الملف وحفظ التعديلات سحابياً تلقائياً',
    ) => {
      if (!draft) return;
      const merged: WeddingAdminMePayload = {
        ...draft,
        ...patch,
        contentConfig: patch.contentConfig
          ? {
              ...draft.contentConfig,
              ...patch.contentConfig,
            }
          : draft.contentConfig,
      };
      setDraft(merged);
      await persistDraft(merged, successMsg);
    },
    [draft, persistDraft],
  );

  const handleCopyPublicLink = async () => {
    if (!draft) return;
    const liveSlug = serverData?.slug ?? draft.slug;
    const url = `${window.location.origin}/${liveSlug}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast('success', `تم نسخ رابط الدعوة: ${url}`);
    } catch {
      showToast('info', url);
    }
  };

  const handleLogout = async () => {
    await logoutAll();
    setAuthenticated(false);
    setServerData(null);
    setDraft(null);
  };

  const handleExitImpersonation = async () => {
    await stopImpersonation();
    router.push('/super-admin');
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword || newPassword.length < 6) {
      showToast('error', 'يجب أن تتكون كلمة المرور الجديدة من 6 أحرف على الأقل');
      return;
    }
    setChangingPass(true);
    try {
      await changeWeddingPassword({
        currentPassword: draft?.impersonatedBySuperAdmin
          ? undefined
          : currentPassword,
        newPassword,
      });
      setPasswordModalOpen(false);
      setCurrentPassword('');
      setNewPassword('');
      showToast('success', 'تم تحديث كلمة مرور لوحة العروسين بنجاح');
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'تعذر تغيير كلمة المرور',
      );
    } finally {
      setChangingPass(false);
    }
  };

  if (checkingAuth) {
    return (
      <div
        dir="rtl"
        className="flex min-h-screen items-center justify-center bg-[#f7f3ed] text-sm font-semibold text-[#8f6d4c]"
      >
        جاري التحقق من الجلسة...
      </div>
    );
  }

  if (!authenticated || !draft) {
    return (
      <PasswordLoginCard
        title="لوحة تحكم العروسين"
        subtitle={
          expectedSlug
            ? `أدخل كلمة المرور الخاصة بإدارة دعوة (${expectedSlug}) لتعديل التصميم وإدارة الضيوف`
            : 'أدخل كلمة المرور الخاصة بدعوتك لإدارة تفاصيل الزفاف، الثيم، والمدعوين'
        }
        badgeText="دخول آمن بكلمة المرور فقط"
        demoHint={
          DEMO_FALLBACK_ENABLED
            ? 'في وضع المعاينة التجريبي بدون قاعدة بيانات، جرّب كلمة المرور: AhmedReham2026'
            : undefined
        }
        error={loginError}
        loading={loggingIn}
        onSubmit={handleLogin}
      />
    );
  }

  const isDemo = Boolean(draft.isDemoMode || draft.isDemoFallback);
  const activeSavedSlug = serverData?.slug ?? draft.slug;
  const slugMismatch =
    activeExpectedSlug &&
    activeExpectedSlug.toLowerCase() !== activeSavedSlug.toLowerCase();

  const renderPreviewFrame = (maxHeightCls: string) => (
    <div className="flex flex-col items-center">
      <div className="mb-3 flex w-full max-w-[390px] items-center justify-between gap-2 rounded-2xl border border-[#dfd0b8] bg-[#fcfaf6] p-1.5 shadow-xs">
        <button
          type="button"
          onClick={() => setPreviewOpened(false)}
          className={`min-h-[38px] flex-1 rounded-xl text-xs font-bold transition ${
            !previewOpened
              ? 'bg-[#8f6d4c] text-white shadow-xs'
              : 'text-[#74665a] hover:text-[#3b322b]'
          }`}
        >
          شاشة الغلاف
        </button>
        <button
          type="button"
          onClick={() => setPreviewOpened(true)}
          className={`min-h-[38px] flex-1 rounded-xl text-xs font-bold transition ${
            previewOpened
              ? 'bg-[#8f6d4c] text-white shadow-xs'
              : 'text-[#74665a] hover:text-[#3b322b]'
          }`}
        >
          داخل الدعوة
        </button>
      </div>

      <div
        className={`relative w-full max-w-[390px] overflow-hidden rounded-[36px] border-[6px] border-[#3b322b] bg-[#f7f3ed] shadow-2xl ${maxHeightCls}`}
      >
        <div className="h-full overflow-y-auto">
          <InvitationView
            wedding={draft}
            previewMode
            forceOpened={previewOpened}
            overrideIntroStyle={draft.defaultIntroStyle}
          />
        </div>
      </div>
    </div>
  );

  return (
    <div dir="rtl" className="min-h-screen overflow-x-clip bg-[#f7f3ed] pb-24 text-[#3b322b] lg:pb-10">
      <DemoModeBanner visible={isDemo} />

      {/* Super Admin Impersonation Banner */}
      {draft.impersonatedBySuperAdmin && (
        <div className="border-b border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-bold text-amber-950">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5">
              <ShieldAlert className="h-4 w-4 text-amber-700" />
              أنت تدير هذه الدعوة حالياً بصلاحية السوبر أدمن (وضع انتحال الصلاحية)
            </span>
            <button
              type="button"
              onClick={handleExitImpersonation}
              className="rounded-xl bg-amber-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-950"
            >
              العودة إلى لوحة السوبر أدمن
            </button>
          </div>
        </div>
      )}

      {slugMismatch && (
        <div className="border-b border-rose-200 bg-rose-50 px-4 py-2 text-center text-xs font-bold text-rose-800">
          تنبيه: الجلسة النشطة حالياً مرتبطة بدعوة ({activeSavedSlug}) وليس (
          {activeExpectedSlug}).
        </div>
      )}

      {/* Sticky Top Header */}
      <header className="sticky top-0 z-30 border-b border-[#dfd0b8]/80 bg-[#fcfaf6]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-3 py-2.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-10 min-w-10 w-auto shrink-0 items-center justify-center whitespace-nowrap rounded-2xl bg-gradient-to-br from-[#8f6d4c] to-[#c5a37b] px-2.5 font-serif text-xs font-bold tracking-tight text-white shadow-sm">
              {draft.monogram}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-sm font-extrabold text-[#3b322b] sm:text-base">
                  {draft.groomNameAr} & {draft.brideNameAr}
                </h1>
                {draft.packageInfo && (
                  <span className="hidden rounded-full bg-[#f7f3ed] px-2.5 py-0.5 text-[11px] font-bold text-[#8f6d4c] sm:inline-block">
                    {draft.packageInfo.nameAr}
                  </span>
                )}
                {isDirty && (
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                    غير محفوظ
                  </span>
                )}
              </div>
              <div className="truncate text-[11px] text-[#74665a]" dir="ltr">
                /{activeSavedSlug}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <a
              href={`/${activeSavedSlug}`}
              target="_blank"
              rel="noopener noreferrer"
              className={`${adminSecondaryButtonClass} min-h-[44px] px-3 text-xs`}
              title="فتح الدعوة المباشرة في نافذة جديدة"
            >
              <ExternalLink className="h-4 w-4 text-[#8f6d4c]" />
              <span className="hidden sm:inline">افتح الدعوة ↗</span>
              <span className="sm:hidden">الدعوة ↗</span>
            </a>

            <button
              type="button"
              onClick={handleCopyPublicLink}
              className={`${adminSecondaryButtonClass} min-h-[44px] px-3 text-xs`}
              title="نسخ رابط الدعوة العام"
            >
              <Copy className="h-4 w-4 text-[#8f6d4c]" />
              <span className="hidden sm:inline">نسخ الرابط</span>
            </button>

            <button
              type="button"
              onClick={() => setPasswordModalOpen(true)}
              className={`${adminSecondaryButtonClass} min-h-[44px] px-3 text-xs`}
              title="تغيير كلمة المرور"
            >
              <KeyRound className="h-4 w-4 text-[#8f6d4c]" />
              <span className="hidden md:inline">كلمة المرور</span>
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className={`${adminPrimaryButtonClass} min-h-[44px] px-3.5 text-xs sm:px-4 sm:text-sm`}
            >
              <Save className="h-4 w-4" />
              <span>{saving ? 'جاري الحفظ...' : 'حفظ التغييرات'}</span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              title="تسجيل الخروج"
              className="flex h-[44px] w-[44px] items-center justify-center rounded-2xl border border-[#dfd0b8] bg-white text-[#74665a] transition hover:bg-rose-50 hover:text-rose-700"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Desktop 7-Tab Bar */}
        <div className="hidden border-t border-[#dfd0b8]/50 bg-[#fcfaf6] lg:block">
          <div className="mx-auto flex max-w-7xl items-center gap-1.5 overflow-x-auto px-6 py-2">
            {ADMIN_TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-2xl px-4 text-xs font-bold transition ${
                    active
                      ? 'bg-[#8f6d4c] text-white shadow-sm'
                      : 'text-[#74665a] hover:bg-[#f7f3ed] hover:text-[#3b322b]'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main Content + Desktop Live Mobile Preview */}
      <main className="mx-auto max-w-7xl px-3 py-5 sm:px-6 lg:grid lg:grid-cols-[minmax(0,1fr)_390px] lg:items-start lg:gap-6">
        <div className="min-w-0">
          {activeTab === 'basics' && (
            <BasicsFamiliesTab draft={draft} onPatch={patchDraft} />
          )}
          {activeTab === 'location' && (
            <LocationMapTab draft={draft} onPatch={patchDraft} />
          )}
          {activeTab === 'media' && (
            <MediaAudioTab
              draft={draft}
              onPatch={patchDraft}
              onAutoSaveMedia={autoSaveMediaPatch}
            />
          )}
          {activeTab === 'effects' && (
            <EffectsCoverTab draft={draft} onPatch={patchDraft} />
          )}
          {activeTab === 'theme' && (
            <ThemePickerTab draft={draft} onPatch={patchDraft} />
          )}
          {activeTab === 'sections' && (
            <SectionsStudioTab
              draft={draft}
              onPatch={patchDraft}
              onAutoSaveMedia={autoSaveMediaPatch}
            />
          )}
          {activeTab === 'guests' && (
            <GuestsWhatsappTab draft={draft} onToast={showToast} />
          )}
        </div>

        {/* Desktop Live Interactive Phone Preview */}
        <aside className="hidden lg:sticky lg:top-[128px] lg:block">
          {renderPreviewFrame('h-[740px]')}
        </aside>
      </main>

      {/* Mobile Floating Live Preview Trigger */}
      <button
        type="button"
        onClick={() => setMobilePreviewOpen(true)}
        className="fixed bottom-20 left-4 z-30 inline-flex min-h-[46px] items-center gap-2 rounded-full border border-[#c5a37b] bg-[#3b322b] px-4 py-2.5 text-xs font-bold text-[#fcfaf6] shadow-xl transition active:scale-95 lg:hidden"
      >
        <Eye className="h-4 w-4 text-[#c5a37b]" />
        <span>👁️ معاينة حية</span>
      </button>

      {/* Mobile Scrollable Bottom 7-Tab Navigation */}
      <nav
        aria-label="أقسام لوحة التحكم"
        className="fixed bottom-0 left-0 right-0 z-30 border-t border-[#dfd0b8] bg-[#fcfaf6]/95 px-2 py-1.5 backdrop-blur-md lg:hidden"
      >
        <div className="flex items-center gap-1 overflow-x-auto">
          {ADMIN_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex min-h-[48px] min-w-[74px] shrink-0 flex-col items-center justify-center gap-1 rounded-2xl px-2.5 py-1 text-[11px] font-bold transition ${
                  active
                    ? 'bg-[#8f6d4c] text-white shadow-xs'
                    : 'text-[#74665a] hover:bg-[#f7f3ed]'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Mobile Full-Height Live Preview Drawer */}
      {mobilePreviewOpen && (
        <div className="fixed inset-0 z-50 flex flex-col bg-black/75 p-3 backdrop-blur-xs lg:hidden">
          <div className="mb-2 flex items-center justify-between text-white">
            <span className="text-sm font-bold">معاينة الدعوة التفاعلية</span>
            <button
              type="button"
              onClick={() => setMobilePreviewOpen(false)}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {renderPreviewFrame('h-[calc(100svh-130px)]')}
          </div>
        </div>
      )}

      {/* Change Password Modal */}
      {passwordModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-0 sm:items-center sm:p-4">
          <form
            onSubmit={handleChangePassword}
            className="w-full max-w-md rounded-t-3xl bg-[#fcfaf6] p-5 shadow-2xl sm:rounded-3xl"
          >
            <div className="mb-4 flex items-center justify-between border-b border-[#dfd0b8] pb-3">
              <h3 className="text-base font-bold text-[#3b322b]">
                تغيير كلمة مرور لوحة العروسين
              </h3>
              <button
                type="button"
                onClick={() => setPasswordModalOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-[#f7f3ed]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3">
              {!serverData?.impersonatedBySuperAdmin && (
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
              )}
              <AdminField label="كلمة المرور الجديدة (6 أحرف على الأقل)">
                <input
                  type="password"
                  dir="ltr"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className={adminInputClass}
                />
              </AdminField>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPasswordModalOpen(false)}
                  className={adminSecondaryButtonClass}
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={changingPass}
                  className={adminPrimaryButtonClass}
                >
                  {changingPass ? 'جاري التحديث...' : 'تحديث كلمة المرور'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
