'use client';

import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Sparkles,
  X,
} from 'lucide-react';

export const ADMIN_THEME = {
  ivory: '#f7f3ed',
  cream: '#fcfaf6',
  champagne: '#c5a37b',
  champagneLight: '#dfd0b8',
  caramel: '#8f6d4c',
  espresso: '#3b322b',
  taupe: '#74665a',
  blush: '#e8cfc4',
};

export interface ToastState {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

export function ToastBanner({
  toast,
  onDismiss,
}: {
  toast: ToastState | null;
  onDismiss: () => void;
}) {
  if (!toast) return null;

  const styles =
    toast.type === 'success'
      ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
      : toast.type === 'error'
        ? 'border-rose-300 bg-rose-50 text-rose-950'
        : 'border-[#c5a37b]/50 bg-[#fcfaf6] text-[#3b322b]';

  return (
    <div
      role="status"
      className={`fixed bottom-20 left-4 right-4 z-50 mx-auto flex max-w-md items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm font-medium shadow-xl lg:bottom-6 ${styles}`}
    >
      <div className="flex items-center gap-2.5">
        {toast.type === 'success' ? (
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
        ) : toast.type === 'error' ? (
          <AlertCircle className="h-5 w-5 shrink-0 text-rose-600" />
        ) : (
          <Sparkles className="h-5 w-5 shrink-0 text-[#8f6d4c]" />
        )}
        <span>{toast.message}</span>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="إغلاق الإشعار"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full hover:bg-black/5"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

export function DemoModeBanner({ visible }: { visible: boolean }) {
  if (!visible) return null;
  return (
    <div className="border-b border-[#c5a37b]/35 bg-gradient-to-l from-[#f6ebe0] via-[#fcfaf6] to-[#f6ebe0] px-4 py-2 text-center text-xs font-semibold text-[#8f6d4c]">
      <span className="inline-flex items-center gap-1.5">
        <Sparkles className="h-3.5 w-3.5 text-[#c5a37b]" />
        وضع المعاينة التجريبي — اربط Supabase للحفظ السحابي الدائم
      </span>
    </div>
  );
}

export function AdminCard({
  title,
  subtitle,
  action,
  children,
  className = '',
}: {
  title?: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-3xl border border-[#dfd0b8]/70 bg-[#fcfaf6] p-4 shadow-[0_10px_30px_rgba(59,50,43,0.06)] sm:p-5 ${className}`}
    >
      {(title || subtitle || action) && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3 border-b border-[#dfd0b8]/50 pb-3">
          <div>
            {title && (
              <h2 className="text-base font-bold text-[#3b322b] sm:text-lg">
                {title}
              </h2>
            )}
            {subtitle && (
              <p className="mt-0.5 text-xs leading-relaxed text-[#74665a] sm:text-sm">
                {subtitle}
              </p>
            )}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

export function AdminField({
  label,
  hint,
  children,
  className = '',
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={`block space-y-1.5 ${className}`}>
      <span className="block text-xs font-bold text-[#3b322b] sm:text-sm">
        {label}
      </span>
      {children}
      {hint && <span className="block text-[11px] text-[#74665a]">{hint}</span>}
    </label>
  );
}

export const adminInputClass =
  'min-h-[44px] w-full rounded-2xl border border-[#dfd0b8] bg-white px-3.5 py-2.5 text-sm text-[#3b322b] placeholder:text-[#74665a]/60 focus:border-[#8f6d4c] focus:outline-none focus:ring-2 focus:ring-[#c5a37b]/25 transition';

export const adminTextareaClass =
  'w-full rounded-2xl border border-[#dfd0b8] bg-white px-3.5 py-2.5 text-sm text-[#3b322b] placeholder:text-[#74665a]/60 focus:border-[#8f6d4c] focus:outline-none focus:ring-2 focus:ring-[#c5a37b]/25 transition';

export const adminPrimaryButtonClass =
  'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#8f6d4c] to-[#c5a37b] px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-[#8f6d4c]/20 transition hover:brightness-105 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-55';

export const adminSecondaryButtonClass =
  'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-2xl border border-[#dfd0b8] bg-white px-4 py-2.5 text-sm font-semibold text-[#3b322b] transition hover:border-[#c5a37b] hover:bg-[#f7f3ed] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50';

export function AdminToggle({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  badge,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
  badge?: React.ReactNode;
}) {
  return (
    <div
      className={`flex min-h-[48px] items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 transition ${
        checked
          ? 'border-[#c5a37b]/60 bg-[#f7f3ed]/70'
          : 'border-[#dfd0b8]/60 bg-white/80'
      } ${disabled ? 'opacity-60' : ''}`}
    >
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold text-[#3b322b]">{label}</span>
          {badge}
        </div>
        {description && (
          <p className="mt-0.5 text-xs text-[#74665a]">{description}</p>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => !disabled && onChange(!checked)}
        className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full p-0.5 transition-colors focus:outline-none focus:ring-2 focus:ring-[#c5a37b]/40 ${
          checked ? 'bg-[#8f6d4c]' : 'bg-[#dfd0b8]'
        } ${disabled ? 'cursor-not-allowed' : 'cursor-pointer'}`}
      >
        <span
          className={`inline-block h-6 w-6 transform rounded-full bg-white shadow transition-transform ${
            checked ? '-translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );
}

export function UpgradeLockBadge({
  label = 'متاح في باقة أعلى',
}: {
  label?: string;
}) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
      <Lock className="h-3 w-3" />
      {label}
    </span>
  );
}

export function ColorField({
  label,
  value,
  onChange,
  disabled = false,
}: {
  label: string;
  value: string;
  onChange: (next: string) => void;
  disabled?: boolean;
}) {
  const safeHex = /^#[0-9a-fA-F]{6}$/.test(value) ? value : '#c5a37b';
  return (
    <div className="flex min-h-[44px] items-center justify-between gap-2 rounded-2xl border border-[#dfd0b8] bg-white px-3 py-1.5">
      <span className="truncate text-xs font-semibold text-[#3b322b]">
        {label}
      </span>
      <div className="flex shrink-0 items-center gap-2">
        <input
          type="text"
          dir="ltr"
          disabled={disabled}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-20 rounded-lg border border-[#dfd0b8]/70 px-1.5 py-1 text-center font-mono text-xs text-[#3b322b] focus:border-[#8f6d4c] focus:outline-none"
        />
        <input
          type="color"
          disabled={disabled}
          value={safeHex}
          onChange={(e) => onChange(e.target.value)}
          className="h-8 w-8 cursor-pointer rounded-lg border border-[#dfd0b8] bg-transparent p-0.5"
        />
      </div>
    </div>
  );
}

export function PasswordLoginCard({
  title,
  subtitle,
  badgeText,
  placeholder = 'أدخل كلمة المرور الخاصة بك',
  demoHint,
  error,
  loading,
  onSubmit,
}: {
  title: string;
  subtitle: string;
  badgeText: string;
  placeholder?: string;
  demoHint?: string;
  error: string | null;
  loading: boolean;
  onSubmit: (password: string) => Promise<void> | void;
}) {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim() || loading) return;
    void onSubmit(password);
  };

  return (
    <div
      dir="rtl"
      className="relative flex min-h-screen items-center justify-center bg-[#f7f3ed] px-4 py-10 text-[#3b322b]"
      style={{
        backgroundImage:
          'radial-gradient(circle at top right, rgba(197,163,123,0.18), transparent 55%), radial-gradient(circle at bottom left, rgba(232,207,196,0.28), transparent 50%)',
      }}
    >
      <div className="w-full max-w-md rounded-[28px] border border-[#c5a37b]/45 bg-[#fcfaf6]/95 p-6 shadow-[0_24px_60px_rgba(59,50,43,0.12)] backdrop-blur-md sm:p-8">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 inline-flex items-center gap-1.5 rounded-full border border-[#c5a37b]/40 bg-[#f7f3ed] px-3.5 py-1 text-xs font-bold text-[#8f6d4c]">
            <Lock className="h-3.5 w-3.5" />
            <span>{badgeText}</span>
          </div>
          <h1 className="text-2xl font-bold text-[#3b322b]">{title}</h1>
          <p className="mt-1.5 text-sm leading-relaxed text-[#74665a]">
            {subtitle}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="admin-password-input"
              className="block text-xs font-bold text-[#3b322b]"
            >
              كلمة المرور
            </label>
            <div className="relative">
              <input
                id="admin-password-input"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                dir="ltr"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={placeholder}
                className="min-h-[48px] w-full rounded-2xl border border-[#dfd0b8] bg-white px-4 pl-12 text-center text-base tracking-wider text-[#3b322b] placeholder:text-xs placeholder:tracking-normal placeholder:text-[#74665a]/60 focus:border-[#8f6d4c] focus:outline-none focus:ring-2 focus:ring-[#c5a37b]/30"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={
                  showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'
                }
                className="absolute left-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-xl text-[#74665a] transition hover:bg-[#f7f3ed] hover:text-[#3b322b]"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800"
            >
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !password.trim()}
            className={`${adminPrimaryButtonClass} w-full min-h-[48px] text-base`}
          >
            {loading ? 'جاري التحقق والدخول...' : 'دخول إلى لوحة التحكم'}
          </button>
        </form>

        {demoHint && (
          <div className="mt-5 rounded-2xl border border-[#dfd0b8]/70 bg-[#f7f3ed]/80 px-3.5 py-2.5 text-center text-xs leading-relaxed text-[#74665a]">
            {demoHint}
          </div>
        )}
      </div>
    </div>
  );
}
