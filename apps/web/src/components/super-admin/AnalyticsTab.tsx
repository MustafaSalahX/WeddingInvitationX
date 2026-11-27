'use client';

import React from 'react';
import type { PaymentStatus } from '@re/shared';
import {
  Banknote,
  CalendarHeart,
  CheckCircle2,
  Clock,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react';
import type { SuperAdminAnalytics } from '@/lib/admin-api';
import { AdminCard } from '../admin/AdminUi';

const PAYMENT_STATUS_META: Record<
  PaymentStatus,
  { label: string; badgeCls: string }
> = {
  PAID: {
    label: 'مدفوع بالكامل',
    badgeCls: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  },
  PARTIAL: {
    label: 'دفع جزئي',
    badgeCls: 'bg-amber-100 text-amber-800 border-amber-200',
  },
  PENDING: {
    label: 'بانتظار الدفع',
    badgeCls: 'bg-rose-100 text-rose-800 border-rose-200',
  },
  COMPED: {
    label: 'دعوة مجانية / هدية',
    badgeCls: 'bg-purple-100 text-purple-800 border-purple-200',
  },
  REFUNDED: {
    label: 'مسترد',
    badgeCls: 'bg-stone-200 text-stone-700 border-stone-300',
  },
};

function formatEgp(amount: number): string {
  return `${new Intl.NumberFormat('ar-EG').format(Math.round(amount))} ج.م`;
}

export function AnalyticsTab({
  analytics,
  loading,
}: {
  analytics: SuperAdminAnalytics | null;
  loading: boolean;
}): React.JSX.Element {
  if (loading || !analytics) {
    return (
      <AdminCard title="إحصائيات المنصة">
        <div className="py-10 text-center text-sm text-[#74665a]">
          جاري تحميل التحليلات المالية وإحصائيات الحفلات...
        </div>
      </AdminCard>
    );
  }

  return (
    <div className="space-y-4">
      {/* Primary Financial & Growth KPIs */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-3xl border border-[#c5a37b]/50 bg-gradient-to-br from-[#fcfaf6] to-[#f4eadc] p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#74665a]">
              إجمالي المتفق عليه
            </span>
            <Wallet className="h-4 w-4 text-[#8f6d4c]" />
          </div>
          <div className="mt-2 text-xl font-extrabold text-[#3b322b]">
            {formatEgp(analytics.totalAgreedEgp)}
          </div>
          <div className="mt-1 text-[11px] text-[#74665a]">
            من {analytics.totalWeddings} حفل مسجل
          </div>
        </div>

        <div className="rounded-3xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-800">
              المحصّل الفعلي
            </span>
            <Banknote className="h-4 w-4 text-emerald-700" />
          </div>
          <div className="mt-2 text-xl font-extrabold text-emerald-950">
            {formatEgp(analytics.totalRevenueEgp)}
          </div>
          <div className="mt-1 text-[11px] text-emerald-700">
            إجمالي المدفوعات المستلمة
          </div>
        </div>

        <div className="rounded-3xl border border-amber-200 bg-gradient-to-br from-amber-50 to-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-800">
              الرصيد المتبقي
            </span>
            <Clock className="h-4 w-4 text-amber-700" />
          </div>
          <div className="mt-2 text-xl font-extrabold text-amber-950">
            {formatEgp(analytics.remainingBalanceEgp)}
          </div>
          <div className="mt-1 text-[11px] text-amber-700">
            مبالغ قيد التحصيل
          </div>
        </div>

        <div className="rounded-3xl border border-[#dfd0b8] bg-[#fcfaf6] p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#74665a]">
              الحفلات والضيوف
            </span>
            <CalendarHeart className="h-4 w-4 text-[#8f6d4c]" />
          </div>
          <div className="mt-2 text-xl font-extrabold text-[#3b322b]">
            {analytics.publishedWeddings} منشور
          </div>
          <div className="mt-1 text-[11px] text-[#74665a]">
            {analytics.totalGuests} مدعو ({analytics.confirmedHeadcount} مؤكد)
          </div>
        </div>
      </div>

      {/* Payment Status Distribution + Guests Overview */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <AdminCard
          title="توزيع حالات الدفع"
          subtitle="نظرة سريعة على حالة سداد جميع الحفلات"
        >
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {(Object.keys(PAYMENT_STATUS_META) as PaymentStatus[]).map(
              (status) => {
                const meta = PAYMENT_STATUS_META[status];
                const count = analytics.byPaymentStatus[status] ?? 0;
                return (
                  <div
                    key={status}
                    className={`rounded-2xl border p-3 ${meta.badgeCls}`}
                  >
                    <div className="text-[11px] font-bold">{meta.label}</div>
                    <div className="mt-1 text-xl font-extrabold">{count}</div>
                  </div>
                );
              },
            )}
          </div>
        </AdminCard>

        <AdminCard
          title="نشاط الضيوف والتهاني"
          subtitle="إجمالي التفاعلات عبر كل الدعوات النشطة"
          action={<Users className="h-4 w-4 text-[#8f6d4c]" />}
        >
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            <div className="rounded-2xl border border-[#dfd0b8] bg-white p-3">
              <div className="text-[11px] text-[#74665a]">تأكيد حضور</div>
              <div className="mt-1 text-lg font-extrabold text-emerald-700">
                {analytics.confirmedGuests}
              </div>
            </div>
            <div className="rounded-2xl border border-[#dfd0b8] bg-white p-3">
              <div className="text-[11px] text-[#74665a]">أشخاص مؤكدون</div>
              <div className="mt-1 text-lg font-extrabold text-[#3b322b]">
                {analytics.confirmedHeadcount}
              </div>
            </div>
            <div className="rounded-2xl border border-[#dfd0b8] bg-white p-3">
              <div className="text-[11px] text-[#74665a]">معتذرون</div>
              <div className="mt-1 text-lg font-extrabold text-rose-700">
                {analytics.declinedGuests}
              </div>
            </div>
            <div className="rounded-2xl border border-[#dfd0b8] bg-white p-3">
              <div className="text-[11px] text-[#74665a]">بانتظار الرد</div>
              <div className="mt-1 text-lg font-extrabold text-amber-700">
                {analytics.pendingGuests}
              </div>
            </div>
            <div className="rounded-2xl border border-[#dfd0b8] bg-white p-3">
              <div className="text-[11px] text-[#74665a]">تهاني معتمدة</div>
              <div className="mt-1 text-lg font-extrabold text-[#8f6d4c]">
                {analytics.approvedWishes}
              </div>
            </div>
            <div className="rounded-2xl border border-[#dfd0b8] bg-white p-3">
              <div className="text-[11px] text-[#74665a]">بانتظار المراجعة</div>
              <div className="mt-1 text-lg font-extrabold text-[#3b322b]">
                {analytics.pendingWishes}
              </div>
            </div>
          </div>
        </AdminCard>
      </div>

      {/* Revenue By Package + Recent Weddings */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <AdminCard title="الإيرادات حسب الباقة">
          <div className="space-y-2.5">
            {analytics.revenueByPackage.map((item) => (
              <div
                key={item.packageId}
                className="flex items-center justify-between rounded-2xl border border-[#dfd0b8]/70 bg-white px-3.5 py-2.5"
              >
                <div>
                  <div className="text-sm font-bold text-[#3b322b]">
                    {item.nameAr}
                  </div>
                  <div className="text-xs text-[#74665a]">
                    {item.count} حفل مسجل
                  </div>
                </div>
                <div className="text-sm font-extrabold text-[#8f6d4c]">
                  {formatEgp(item.revenueEgp)}
                </div>
              </div>
            ))}
          </div>
        </AdminCard>

        <AdminCard title="أحدث الحفلات المسجلة">
          <div className="space-y-2">
            {analytics.recentWeddings.map((w) => {
              const pMeta = PAYMENT_STATUS_META[w.paymentStatus];
              return (
                <div
                  key={w.id}
                  className="flex items-center justify-between gap-2 rounded-2xl border border-[#dfd0b8]/70 bg-white px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-sm font-bold text-[#3b322b]">
                        {w.groomNameAr} & {w.brideNameAr}
                      </span>
                      {w.isDemoShowcase && (
                        <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#c5a37b]" />
                      )}
                      {w.isPublished && (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      )}
                    </div>
                    <div className="text-[11px] text-[#74665a]">
                      /{w.slug} • {w.packageNameAr} • {w.guestsCount} ضيف
                    </div>
                  </div>
                  <div className="shrink-0 text-left">
                    <span
                      className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold ${pMeta.badgeCls}`}
                    >
                      {pMeta.label}
                    </span>
                    <div className="mt-0.5 text-xs font-bold text-[#3b322b]">
                      {formatEgp(w.amountPaidEgp)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </AdminCard>
      </div>
    </div>
  );
}
