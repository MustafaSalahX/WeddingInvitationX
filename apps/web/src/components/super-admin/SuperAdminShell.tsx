'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  DEFAULT_PLATFORM_SETTINGS,
  type PlatformSettingsPublic,
} from '@re/shared';
import {
  BarChart3,
  CalendarHeart,
  LogOut,
  Package,
  Palette,
  Settings,
  ShieldCheck,
} from 'lucide-react';
import {
  DEMO_FALLBACK_ENABLED,
  getAuthSession,
  getPlatformSettings,
  getSuperAnalytics,
  listSuperPackages,
  listSuperThemes,
  listSuperWeddings,
  loginSuperAdmin,
  logoutAll,
  type SuperAdminAnalytics,
  type SuperAdminPackageRow,
  type SuperAdminThemeRow,
  type SuperAdminWeddingRow,
} from '@/lib/admin-api';
import {
  DemoModeBanner,
  PasswordLoginCard,
  ToastBanner,
  type ToastState,
} from '../admin/AdminUi';
import { AnalyticsTab } from './AnalyticsTab';
import { PackagesManagerTab } from './PackagesManagerTab';
import { PlatformSettingsTab } from './PlatformSettingsTab';
import { ThemeEngineBuilderTab } from './ThemeEngineBuilderTab';
import { WeddingsManagerTab } from './WeddingsManagerTab';

type SuperTabId =
  | 'analytics'
  | 'weddings'
  | 'packages'
  | 'themes'
  | 'settings';

const SUPER_TABS: Array<{
  id: SuperTabId;
  label: string;
  icon: React.ReactNode;
}> = [
  { id: 'analytics', label: 'التحليلات', icon: <BarChart3 className="h-4 w-4" /> },
  {
    id: 'weddings',
    label: 'الحفلات',
    icon: <CalendarHeart className="h-4 w-4" />,
  },
  { id: 'packages', label: 'الباقات', icon: <Package className="h-4 w-4" /> },
  {
    id: 'themes',
    label: 'محرك الثيمات',
    icon: <Palette className="h-4 w-4" />,
  },
  { id: 'settings', label: 'الإعدادات', icon: <Settings className="h-4 w-4" /> },
];

export function SuperAdminShell(): React.JSX.Element {
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const [activeTab, setActiveTab] = useState<SuperTabId>('analytics');
  const [loadingData, setLoadingData] = useState(false);
  const [analytics, setAnalytics] = useState<SuperAdminAnalytics | null>(null);
  const [weddings, setWeddings] = useState<SuperAdminWeddingRow[]>([]);
  const [packages, setPackages] = useState<SuperAdminPackageRow[]>([]);
  const [themes, setThemes] = useState<SuperAdminThemeRow[]>([]);
  const [settings, setSettings] = useState<PlatformSettingsPublic>(
    DEFAULT_PLATFORM_SETTINGS,
  );
  const [toast, setToast] = useState<ToastState | null>(null);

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

  const refreshAll = useCallback(async () => {
    setLoadingData(true);
    try {
      const [an, wed, pkg, thm, set] = await Promise.all([
        getSuperAnalytics(),
        listSuperWeddings(),
        listSuperPackages(),
        listSuperThemes(),
        getPlatformSettings(),
      ]);
      setAnalytics(an);
      setWeddings(wed);
      setPackages(pkg);
      setThemes(thm);
      setSettings(set);
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'تعذر تحميل بيانات السوبر أدمن',
      );
    } finally {
      setLoadingData(false);
    }
  }, [showToast]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const sess = await getAuthSession();
        if (!active) return;
        if (sess.isDemoMode) setIsDemoMode(true);
        if (sess.superAdmin) {
          setAuthenticated(true);
          await refreshAll();
        }
      } catch {
        // show login
      } finally {
        if (active) setCheckingAuth(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [refreshAll]);

  const handleLogin = async (password: string) => {
    setLoggingIn(true);
    setLoginError(null);
    try {
      const res = await loginSuperAdmin(password);
      if (res.isDemoMode) setIsDemoMode(true);
      setAuthenticated(true);
      await refreshAll();
    } catch (err) {
      setLoginError(
        err instanceof Error ? err.message : 'كلمة مرور السوبر أدمن غير صحيحة',
      );
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await logoutAll();
    setAuthenticated(false);
  };

  if (checkingAuth) {
    return (
      <div
        dir="rtl"
        className="flex min-h-screen items-center justify-center bg-[#f7f3ed] text-sm font-semibold text-[#8f6d4c]"
      >
        جاري التحقق من جلسة السوبر أدمن...
      </div>
    );
  }

  if (!authenticated) {
    return (
      <PasswordLoginCard
        title="لوحة السوبر أدمن — منصة فرحنا"
        subtitle="إدارة الحفلات، الباقات، محرك الثيمات الشامل، والتحليلات المالية"
        badgeText="صلاحية مالك المنصة"
        demoHint={
          DEMO_FALLBACK_ENABLED
            ? 'في وضع المعاينة التجريبي بدون قاعدة بيانات، جرّب كلمة المرور: SuperAdmin@2026'
            : undefined
        }
        error={loginError}
        loading={loggingIn}
        onSubmit={handleLogin}
      />
    );
  }

  return (
    <div dir="rtl" className="min-h-screen bg-[#f7f3ed] pb-24 text-[#3b322b] lg:pb-10">
      <DemoModeBanner visible={isDemoMode} />

      <header className="sticky top-0 z-30 border-b border-[#dfd0b8]/80 bg-[#fcfaf6]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-3 py-2.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#3b322b] to-[#8f6d4c] text-[#fcfaf6] shadow-sm">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-sm font-extrabold text-[#3b322b] sm:text-base">
                إدارة منصة {settings.brandNameAr}
              </h1>
              <div className="text-[11px] text-[#74665a]">
                Super Admin Studio & Theme Engine
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <a
              href="/gallery"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden min-h-[40px] items-center rounded-2xl border border-[#dfd0b8] bg-white px-3.5 text-xs font-bold text-[#3b322b] hover:bg-[#f7f3ed] sm:inline-flex"
            >
              معرض الثيمات العام
            </a>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-2xl border border-[#dfd0b8] bg-white px-3.5 text-xs font-bold text-[#74665a] hover:bg-rose-50 hover:text-rose-700"
            >
              <LogOut className="h-4 w-4" />
              <span>خروج</span>
            </button>
          </div>
        </div>

        {/* Desktop 5-Tab Bar */}
        <div className="hidden border-t border-[#dfd0b8]/50 bg-[#fcfaf6] lg:block">
          <div className="mx-auto flex max-w-7xl items-center gap-2 px-6 py-2">
            {SUPER_TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex min-h-[42px] items-center gap-2 rounded-2xl px-4 text-xs font-bold transition ${
                    active
                      ? 'bg-[#3b322b] text-[#fcfaf6] shadow-sm'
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

      <main className="mx-auto max-w-7xl px-3 py-5 sm:px-6">
        {activeTab === 'analytics' && (
          <AnalyticsTab analytics={analytics} loading={loadingData} />
        )}
        {activeTab === 'weddings' && (
          <WeddingsManagerTab
            weddings={weddings}
            packages={packages}
            themes={themes}
            settings={settings}
            onRefresh={refreshAll}
            onSettingsChange={setSettings}
            onToast={showToast}
          />
        )}
        {activeTab === 'packages' && (
          <PackagesManagerTab
            packages={packages}
            themes={themes}
            onRefresh={refreshAll}
            onToast={showToast}
          />
        )}
        {activeTab === 'themes' && (
          <ThemeEngineBuilderTab
            themes={themes}
            packages={packages}
            onRefresh={refreshAll}
            onToast={showToast}
          />
        )}
        {activeTab === 'settings' && (
          <PlatformSettingsTab
            settings={settings}
            weddings={weddings}
            onSaved={setSettings}
            onToast={showToast}
          />
        )}
      </main>

      {/* Mobile Bottom 5-Tab Navigation */}
      <nav
        aria-label="أقسام السوبر أدمن"
        className="fixed bottom-0 left-0 right-0 z-30 border-t border-[#dfd0b8] bg-[#fcfaf6]/95 px-2 py-1.5 backdrop-blur-md lg:hidden"
      >
        <div className="flex items-center justify-around gap-1 overflow-x-auto">
          {SUPER_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex min-h-[48px] min-w-[66px] flex-1 flex-col items-center justify-center gap-1 rounded-2xl px-2 py-1 text-[11px] font-bold transition ${
                  active
                    ? 'bg-[#3b322b] text-[#fcfaf6] shadow-xs'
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

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
