'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  buildWhatsappUrl,
  type GuestGroupTag,
  type ResolvedWeddingPayload,
  type RsvpStatus,
} from '@re/shared';
import {
  Check,
  CheckCheck,
  Copy,
  Download,
  FileSpreadsheet,
  MessageCircle,
  Plus,
  Search,
  Send,
  Trash2,
  Upload,
  UserPlus,
  X,
} from 'lucide-react';
import {
  bulkDeleteGuests,
  bulkImportGuests,
  bulkMarkGuestsSent,
  createGuest,
  deleteGuest,
  getGuestStats,
  listGuests,
  updateGuest,
  type AdminGuest,
  type GuestStatsSummary,
} from '@/lib/admin-api';
import {
  exportGuestsToExcel,
  parseGuestSpreadsheetFile,
  parseGuestTextLines,
  type ImportedGuestRow,
} from '@/lib/guest-import';
import {
  AdminCard,
  AdminField,
  UpgradeLockBadge,
  adminInputClass,
  adminPrimaryButtonClass,
  adminSecondaryButtonClass,
  adminTextareaClass,
} from './AdminUi';

const GROUP_LABELS: Record<GuestGroupTag, string> = {
  GROOM_FAMILY: 'عائلة العريس',
  BRIDE_FAMILY: 'عائلة العروس',
  FRIENDS: 'الأصدقاء',
  VIP: 'VIP',
  WORK: 'زملاء العمل',
  OTHER: 'أخرى',
};

const RSVP_LABELS: Record<RsvpStatus, { label: string; cls: string }> = {
  PENDING: {
    label: 'لم يرد بعد',
    cls: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  CONFIRMED: {
    label: 'مؤكد الحضور',
    cls: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  DECLINED: {
    label: 'معتذر',
    cls: 'bg-rose-50 text-rose-800 border-rose-200',
  },
};

export function GuestsWhatsappTab({
  draft,
  onToast,
}: {
  draft: ResolvedWeddingPayload;
  onToast: (type: 'success' | 'error' | 'info', msg: string) => void;
}): React.JSX.Element {
  const [guests, setGuests] = useState<AdminGuest[]>([]);
  const [stats, setStats] = useState<GuestStatsSummary | null>(null);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState<GuestGroupTag | ''>('');
  const [rsvpFilter, setRsvpFilter] = useState<RsvpStatus | ''>('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Quick Add state
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newGroup, setNewGroup] = useState<GuestGroupTag>('FRIENDS');
  const [newPlusOnes, setNewPlusOnes] = useState(1);
  const [adding, setAdding] = useState(false);

  // Template
  const coupleNamesAr = `${draft.groomNameAr} و${draft.brideNameAr}`;
  const [template, setTemplate] = useState(
    'السلام عليكم {guestName} 🤍\nيسعدنا ويشرفنا دعوتكم لحضور حفل زفاف {coupleNames}.\nرابط دعوتكم الخاصة:\n{link}',
  );

  // Import modal
  const [showImportModal, setShowImportModal] = useState(false);
  const [importText, setImportText] = useState('');
  const [importGroup, setImportGroup] = useState<GuestGroupTag>('OTHER');
  const [importRows, setImportRows] = useState<ImportedGuestRow[]>([]);
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [importing, setImporting] = useState(false);

  // WhatsApp queue modal
  const [queueOpen, setQueueOpen] = useState(false);
  const [queueIndex, setQueueIndex] = useState(0);

  const origin =
    typeof window !== 'undefined'
      ? window.location.origin
      : process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

  const publicGroupUrl = `${origin}/${draft.slug}`;

  const getGuestPersonalLink = useCallback(
    (inviteCode: string) => `${origin}/${draft.slug}/g/${inviteCode}`,
    [origin, draft.slug],
  );

  const renderWhatsappMessage = useCallback(
    (guest: AdminGuest) => {
      const link = getGuestPersonalLink(guest.inviteCode);
      return template
        .replace(/\{guestName\}/g, guest.displayName)
        .replace(/\{coupleNames\}/g, coupleNamesAr)
        .replace(/\{link\}/g, link);
    },
    [coupleNamesAr, getGuestPersonalLink, template],
  );

  const reloadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [rows, st] = await Promise.all([listGuests(), getGuestStats()]);
      setGuests(rows);
      setStats(st);
    } catch (err) {
      onToast(
        'error',
        err instanceof Error ? err.message : 'تعذر تحميل قائمة الضيوف',
      );
    } finally {
      setLoading(false);
    }
  }, [onToast]);

  useEffect(() => {
    void reloadAll();
  }, [reloadAll]);

  const filteredGuests = useMemo(() => {
    const q = search.trim().toLowerCase();
    return guests.filter((g) => {
      if (groupFilter && g.groupTag !== groupFilter) return false;
      if (rsvpFilter && g.rsvpStatus !== rsvpFilter) return false;
      if (q) {
        const hit =
          g.displayName.toLowerCase().includes(q) ||
          (g.phone ?? '').toLowerCase().includes(q) ||
          g.inviteCode.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [guests, search, groupFilter, rsvpFilter]);

  const allFilteredSelected =
    filteredGuests.length > 0 &&
    filteredGuests.every((g) => selectedIds.has(g.id));

  const toggleSelectAll = () => {
    if (allFilteredSelected) {
      const next = new Set(selectedIds);
      filteredGuests.forEach((g) => next.delete(g.id));
      setSelectedIds(next);
    } else {
      const next = new Set(selectedIds);
      filteredGuests.forEach((g) => next.add(g.id));
      setSelectedIds(next);
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || adding) return;
    setAdding(true);
    try {
      await createGuest({
        displayName: newName.trim(),
        phone: newPhone.trim() || null,
        groupTag: newGroup,
        plusOnesAllowed: newPlusOnes,
      });
      setNewName('');
      setNewPhone('');
      onToast('success', 'تمت إضافة الضيف وتوليد رابطه الخاص بنجاح');
      await reloadAll();
    } catch (err) {
      onToast(
        'error',
        err instanceof Error ? err.message : 'تعذر إضافة الضيف',
      );
    } finally {
      setAdding(false);
    }
  };

  const handleDeleteOne = async (id: string) => {
    try {
      await deleteGuest(id);
      setSelectedIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      await reloadAll();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'تعذر حذف الضيف');
    }
  };

  const handleBulkMarkSent = async (sent: boolean) => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;
    try {
      await bulkMarkGuestsSent(ids, sent);
      onToast(
        'success',
        sent
          ? `تم تحديد ${ids.length} ضيف كمُرسل عبر واتساب`
          : 'تم إلغاء علامة الإرسال للمحددين',
      );
      await reloadAll();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'فشل التحديث الجماعي');
    }
  };

  const handleBulkDelete = async () => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;
    try {
      await bulkDeleteGuests(ids);
      setSelectedIds(new Set());
      onToast('success', `تم حذف ${ids.length} ضيف بنجاح`);
      await reloadAll();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'فشل الحذف الجماعي');
    }
  };

  const copyText = async (text: string, msg: string) => {
    try {
      await navigator.clipboard.writeText(text);
      onToast('success', msg);
    } catch {
      onToast('info', text);
    }
  };

  const handleParseImportText = (raw: string) => {
    setImportText(raw);
    const parsed = parseGuestTextLines(
      raw,
      importGroup,
      guests.map((g) => g.phone ?? ''),
      guests.map((g) => g.displayName),
    );
    setImportRows(parsed);
  };

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const parsed = await parseGuestSpreadsheetFile(
        file,
        importGroup,
        guests.map((g) => g.phone ?? ''),
        guests.map((g) => g.displayName),
      );
      setImportRows(parsed);
      onToast('success', `تم قراءة ${parsed.length} صف من الملف بنجاح`);
    } catch {
      onToast('error', 'تعذر قراءة ملف الإكسل/CSV، تأكد من صيغة الملف');
    }
  };

  const handleConfirmImport = async () => {
    const validRows = importRows.filter(
      (r) => r.displayName.trim() && (!skipDuplicates || !r.isDuplicate),
    );
    if (validRows.length === 0) {
      onToast('error', 'لا توجد أسماء صالحة للاستيراد');
      return;
    }
    setImporting(true);
    try {
      const res = await bulkImportGuests(
        validRows.map((r) => ({
          displayName: r.displayName,
          phone: r.phone || null,
          plusOnesAllowed: r.plusOnesAllowed,
          groupTag: r.groupTag,
          notes: r.notes || null,
        })),
      );
      setShowImportModal(false);
      setImportText('');
      setImportRows([]);
      onToast('success', `تم استيراد ${res.createdCount} ضيف بنجاح!`);
      await reloadAll();
    } catch (err) {
      onToast(
        'error',
        err instanceof Error ? err.message : 'تعذر استيراد الضيوف',
      );
    } finally {
      setImporting(false);
    }
  };

  const selectedQueueGuests = useMemo(() => {
    const list = guests.filter((g) => selectedIds.has(g.id));
    return list.length > 0 ? list : filteredGuests;
  }, [filteredGuests, guests, selectedIds]);

  const currentQueueGuest = selectedQueueGuests[queueIndex] ?? null;

  const handleSendCurrentAndMark = async () => {
    if (!currentQueueGuest) return;
    const msg = renderWhatsappMessage(currentQueueGuest);
    const url = buildWhatsappUrl(currentQueueGuest.phone || '', msg);
    window.open(url, '_blank', 'noopener,noreferrer');

    try {
      await updateGuest(currentQueueGuest.id, { whatsappSent: true });
      setGuests((prev) =>
        prev.map((g) =>
          g.id === currentQueueGuest.id
            ? {
                ...g,
                inviteSent: true,
                whatsappSentAt: new Date().toISOString(),
              }
            : g,
        ),
      );
    } catch {
      // keep queue flowing
    }

    if (queueIndex < selectedQueueGuests.length - 1) {
      setQueueIndex((i) => i + 1);
    }
  };

  const canBulkWhatsapp = draft.effectiveFeatures.whatsappBulkTools;
  const canExcel = draft.effectiveFeatures.excelImportExport;

  return (
    <div className="space-y-4">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
        {[
          {
            label: 'إجمالي المدعوين',
            val: `${stats?.total ?? guests.length} / ${draft.effectiveFeatures.maxGuests}`,
            sub: 'الحد المتاح بالباقة',
          },
          {
            label: 'تم إرسال واتساب',
            val: stats?.whatsappSentCount ?? guests.filter((g) => g.inviteSent).length,
            sub: 'دعوة مرسلة',
          },
          {
            label: 'فتحوا الدعوة',
            val: stats?.openedCount ?? guests.filter((g) => g.openedCount > 0).length,
            sub: 'مشاهدة فعلية',
          },
          {
            label: 'أكدوا الحضور',
            val: stats?.confirmed ?? guests.filter((g) => g.rsvpStatus === 'CONFIRMED').length,
            sub: 'رد مؤكد',
          },
          {
            label: 'إجمالي الحاضرين',
            val: stats?.confirmedHeadcount ?? 0,
            sub: 'شخص مؤكد',
          },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-2xl border border-[#dfd0b8]/80 bg-[#fcfaf6] p-3 text-center shadow-xs"
          >
            <div className="text-[11px] font-semibold text-[#74665a]">
              {kpi.label}
            </div>
            <div className="mt-1 text-lg font-extrabold text-[#3b322b]">
              {kpi.val}
            </div>
            <div className="text-[10px] text-[#8f6d4c]">{kpi.sub}</div>
          </div>
        ))}
      </div>

      {/* Public Group Invitation Link Card */}
      <AdminCard
        title="رابط الدعوة العام (للمجموعات والأصدقاء)"
        subtitle="رابط موحد يمكنك مشاركته مع المجموعات أو وضعه في البطاقة المطبوعة"
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <input
            type="text"
            readOnly
            dir="ltr"
            value={publicGroupUrl}
            className={`${adminInputClass} bg-[#f7f3ed] font-mono text-xs`}
          />
          <button
            type="button"
            onClick={() =>
              copyText(publicGroupUrl, 'تم نسخ رابط الدعوة العام بنجاح')
            }
            className={`${adminPrimaryButtonClass} shrink-0`}
          >
            <Copy className="h-4 w-4" />
            <span>نسخ الرابط</span>
          </button>
        </div>
      </AdminCard>

      {/* Quick Add Guest + Import Actions */}
      <AdminCard
        title="إضافة مدعو جديد أو استيراد قائمة"
        subtitle="يحصل كل ضيف على رابط شخصي يرحب به باسمه تلقائياً على الغلاف"
        action={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowImportModal(true)}
              className={`${adminSecondaryButtonClass} min-h-[40px] px-3 text-xs`}
            >
              <FileSpreadsheet className="h-4 w-4 text-[#8f6d4c]" />
              <span>استيراد إكسل / نص</span>
              {!canExcel && <UpgradeLockBadge />}
            </button>
            <button
              type="button"
              onClick={() =>
                exportGuestsToExcel(guests, `${draft.slug}-guests.xlsx`)
              }
              disabled={guests.length === 0}
              className={`${adminSecondaryButtonClass} min-h-[40px] px-3 text-xs`}
            >
              <Download className="h-4 w-4 text-[#8f6d4c]" />
              <span>تصدير Excel</span>
            </button>
          </div>
        }
      >
        <form
          onSubmit={handleQuickAdd}
          className="grid grid-cols-1 gap-2.5 sm:grid-cols-12"
        >
          <div className="sm:col-span-4">
            <input
              type="text"
              placeholder="اسم الضيف (مثال: د. كريم الشرقاوي)"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className={adminInputClass}
            />
          </div>
          <div className="sm:col-span-3">
            <input
              type="tel"
              dir="ltr"
              placeholder="رقم الواتساب (010...)"
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
              className={adminInputClass}
            />
          </div>
          <div className="sm:col-span-2">
            <select
              value={newGroup}
              onChange={(e) => setNewGroup(e.target.value as GuestGroupTag)}
              className={adminInputClass}
            >
              {Object.entries(GROUP_LABELS).map(([k, lbl]) => (
                <option key={k} value={k}>
                  {lbl}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-1">
            <input
              type="number"
              min={0}
              max={20}
              title="عدد المرافقين المسموحين"
              value={newPlusOnes}
              onChange={(e) =>
                setNewPlusOnes(Math.max(0, Number(e.target.value) || 0))
              }
              className={`${adminInputClass} text-center`}
            />
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={adding || !newName.trim()}
              className={`${adminPrimaryButtonClass} w-full`}
            >
              <UserPlus className="h-4 w-4" />
              <span>{adding ? 'جاري...' : 'إضافة'}</span>
            </button>
          </div>
        </form>
      </AdminCard>

      {/* WhatsApp Message Template */}
      <AdminCard
        title="قالب رسالة دعوة الواتساب"
        subtitle="استخدم المتغيرات التالية ليتم تخصيصها تلقائياً لكل ضيف: {guestName} ، {coupleNames} ، {link}"
      >
        <textarea
          rows={3}
          value={template}
          onChange={(e) => setTemplate(e.target.value)}
          className={adminTextareaClass}
        />
      </AdminCard>

      {/* Guests List, Filters, Multi-Select & Bulk Bar */}
      <AdminCard
        title={`قائمة المدعوين (${filteredGuests.length})`}
        action={
          <button
            type="button"
            disabled={selectedQueueGuests.length === 0}
            onClick={() => {
              setQueueIndex(0);
              setQueueOpen(true);
            }}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50"
          >
            <MessageCircle className="h-4 w-4" />
            <span>
              إرسال واتساب ({selectedIds.size > 0 ? selectedIds.size : filteredGuests.length})
            </span>
            {!canBulkWhatsapp && <UpgradeLockBadge />}
          </button>
        }
      >
        {/* Search & Filters */}
        <div className="mb-3 grid grid-cols-1 gap-2 sm:grid-cols-4">
          <div className="relative sm:col-span-2">
            <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#74665a]" />
            <input
              type="text"
              placeholder="ابحث بالاسم أو الهاتف أو الكود..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={`${adminInputClass} pr-10`}
            />
          </div>

          <select
            value={groupFilter}
            onChange={(e) =>
              setGroupFilter(e.target.value as GuestGroupTag | '')
            }
            className={adminInputClass}
          >
            <option value="">كل الفئات</option>
            {Object.entries(GROUP_LABELS).map(([k, lbl]) => (
              <option key={k} value={k}>
                {lbl}
              </option>
            ))}
          </select>

          <select
            value={rsvpFilter}
            onChange={(e) => setRsvpFilter(e.target.value as RsvpStatus | '')}
            className={adminInputClass}
          >
            <option value="">كل حالات الرد</option>
            <option value="CONFIRMED">مؤكد الحضور</option>
            <option value="PENDING">لم يرد بعد</option>
            <option value="DECLINED">معتذر</option>
          </select>
        </div>

        {/* Select All & Bulk Actions Bar */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#dfd0b8]/70 bg-[#f7f3ed]/70 px-3 py-2">
          <label className="inline-flex min-h-[36px] cursor-pointer items-center gap-2 text-xs font-bold text-[#3b322b]">
            <input
              type="checkbox"
              checked={allFilteredSelected}
              onChange={toggleSelectAll}
              className="h-4 w-4 accent-[#8f6d4c]"
            />
            <span>
              تحديد الكل ({selectedIds.size} محدد)
            </span>
          </label>

          {selectedIds.size > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setQueueIndex(0);
                  setQueueOpen(true);
                }}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-emerald-600 px-3 text-xs font-bold text-white"
              >
                <Send className="h-3.5 w-3.5" />
                <span>طابور الواتساب</span>
              </button>
              <button
                type="button"
                onClick={() => handleBulkMarkSent(true)}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-[#dfd0b8] bg-white px-3 text-xs font-bold text-[#3b322b]"
              >
                <CheckCheck className="h-3.5 w-3.5 text-emerald-700" />
                <span>تحديد كمُرسل</span>
              </button>
              <button
                type="button"
                onClick={handleBulkDelete}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 text-xs font-bold text-rose-700"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>حذف المحدد</span>
              </button>
            </div>
          )}
        </div>

        {/* Guest Rows */}
        {loading ? (
          <div className="py-8 text-center text-sm text-[#74665a]">
            جاري تحميل قائمة الضيوف...
          </div>
        ) : filteredGuests.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#dfd0b8] py-8 text-center text-sm text-[#74665a]">
            لا يوجد ضيوف مطابقون للبحث حالياً.
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredGuests.map((guest) => {
              const rsvpMeta = RSVP_LABELS[guest.rsvpStatus];
              const checked = selectedIds.has(guest.id);
              const link = getGuestPersonalLink(guest.inviteCode);
              const waUrl = buildWhatsappUrl(
                guest.phone || '',
                renderWhatsappMessage(guest),
              );

              return (
                <div
                  key={guest.id}
                  className={`rounded-2xl border p-3 transition ${
                    checked
                      ? 'border-[#8f6d4c] bg-[#f7f3ed]'
                      : 'border-[#dfd0b8]/70 bg-white'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleSelectOne(guest.id)}
                        className="mt-1 h-4 w-4 shrink-0 accent-[#8f6d4c]"
                      />
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-sm font-bold text-[#3b322b]">
                            {guest.displayName}
                          </span>
                          <span className="rounded-full bg-[#f7f3ed] px-2 py-0.5 text-[10px] font-bold text-[#8f6d4c]">
                            {GROUP_LABELS[guest.groupTag]}
                          </span>
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${rsvpMeta.cls}`}
                          >
                            {rsvpMeta.label}
                            {guest.rsvpStatus === 'CONFIRMED'
                              ? ` (${guest.rsvpHeadcount})`
                              : ''}
                          </span>
                        </div>

                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#74665a]">
                          {guest.phone && (
                            <span dir="ltr" className="font-mono">
                              {guest.phone}
                            </span>
                          )}
                          <span>الكود: {guest.inviteCode}</span>
                          <span>الفتح: {guest.openedCount} مرة</span>
                          <span
                            className={
                              guest.inviteSent
                                ? 'font-bold text-emerald-700'
                                : 'text-[#74665a]'
                            }
                          >
                            {guest.inviteSent ? '✓ أُرسلت واتساب' : 'لم تُرسل بعد'}
                          </span>
                        </div>

                        {guest.rsvpMessage && (
                          <p className="mt-1.5 rounded-xl bg-[#f7f3ed]/70 px-2.5 py-1.5 text-xs text-[#3b322b]">
                            &ldquo;{guest.rsvpMessage}&rdquo;
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => {
                          void updateGuest(guest.id, { whatsappSent: true }).then(
                            () => reloadAll(),
                          );
                        }}
                        className="inline-flex min-h-[40px] items-center gap-1 rounded-xl bg-emerald-600 px-3 text-xs font-bold text-white transition hover:bg-emerald-700"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        <span>واتساب</span>
                      </a>

                      <button
                        type="button"
                        onClick={() =>
                          copyText(link, `تم نسخ رابط ${guest.displayName}`)
                        }
                        title="نسخ الرابط الشخصي"
                        className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#dfd0b8] bg-white text-[#8f6d4c] hover:bg-[#f7f3ed]"
                      >
                        <Copy className="h-4 w-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteOne(guest.id)}
                        aria-label={`حذف ${guest.displayName}`}
                        className="flex h-10 w-10 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </AdminCard>

      {/* Bulk Import Modal */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-[#fcfaf6] p-5 shadow-2xl sm:rounded-3xl">
            <div className="mb-4 flex items-center justify-between border-b border-[#dfd0b8] pb-3">
              <div>
                <h3 className="text-base font-bold text-[#3b322b]">
                  استيراد قائمة الضيوف (Excel / CSV / نص)
                </h3>
                <p className="text-xs text-[#74665a]">
                  ارفع ملف إكسل أو الصق الأسماء والأرقام سطراً بسطر لمعاينتها قبل الحفظ
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowImportModal(false)}
                className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-[#f7f3ed]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#c5a37b] bg-[#f7f3ed] px-4 py-3 text-xs font-bold text-[#8f6d4c] transition hover:bg-[#efe7da]">
                  <Upload className="h-4 w-4" />
                  <span>اختر ملف Excel (.xlsx) أو CSV</span>
                  <input
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    onChange={handleFileImport}
                    className="hidden"
                  />
                </label>

                <AdminField label="الفئة الافتراضية للمستوردين">
                  <select
                    value={importGroup}
                    onChange={(e) =>
                      setImportGroup(e.target.value as GuestGroupTag)
                    }
                    className={adminInputClass}
                  >
                    {Object.entries(GROUP_LABELS).map(([k, lbl]) => (
                      <option key={k} value={k}>
                        {lbl}
                      </option>
                    ))}
                  </select>
                </AdminField>
              </div>

              <AdminField
                label="أو الصق الأسماء والأرقام مباشرة"
                hint="مثال: أحمد علي - 01012345678  أو  سارة محمود, 01122334455, عائلة العروس"
              >
                <textarea
                  rows={5}
                  value={importText}
                  onChange={(e) => handleParseImportText(e.target.value)}
                  placeholder={'د. كريم الشرقاوي - 01011223344\nم. عمر طارق, 01122334455, الأصدقاء'}
                  className={adminTextareaClass}
                />
              </AdminField>

              {importRows.length > 0 && (
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#3b322b]">
                      معاينة ({importRows.length} صف)
                    </span>
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#74665a]">
                      <input
                        type="checkbox"
                        checked={skipDuplicates}
                        onChange={(e) => setSkipDuplicates(e.target.checked)}
                        className="h-4 w-4 accent-[#8f6d4c]"
                      />
                      <span>تجاهل الأسماء/الأرقام المكررة تلقائياً</span>
                    </label>
                  </div>

                  <div className="max-h-56 overflow-auto rounded-2xl border border-[#dfd0b8] bg-white">
                    <table className="w-full text-right text-xs">
                      <thead className="bg-[#f7f3ed] text-[#3b322b]">
                        <tr>
                          <th className="p-2.5">الاسم</th>
                          <th className="p-2.5">الهاتف</th>
                          <th className="p-2.5">الفئة</th>
                          <th className="p-2.5">الحالة</th>
                        </tr>
                      </thead>
                      <tbody>
                        {importRows.map((row) => (
                          <tr
                            key={row.tempId}
                            className="border-t border-[#dfd0b8]/50"
                          >
                            <td className="p-2.5 font-semibold">
                              {row.displayName || '—'}
                            </td>
                            <td className="p-2.5 font-mono" dir="ltr">
                              {row.phone || '—'}
                            </td>
                            <td className="p-2.5">
                              {GROUP_LABELS[row.groupTag]}
                            </td>
                            <td className="p-2.5">
                              {row.warning ? (
                                <span className="text-amber-700">
                                  {row.warning}
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-emerald-700">
                                  <Check className="h-3.5 w-3.5" />
                                  جاهز
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowImportModal(false)}
                  className={adminSecondaryButtonClass}
                >
                  إلغاء
                </button>
                <button
                  type="button"
                  disabled={importing || importRows.length === 0}
                  onClick={handleConfirmImport}
                  className={adminPrimaryButtonClass}
                >
                  <Plus className="h-4 w-4" />
                  <span>
                    {importing ? 'جاري الاستيراد...' : 'اعتماد واستيراد القائمة'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* WhatsApp Send Queue Modal */}
      {queueOpen && currentQueueGuest && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-0 sm:items-center sm:p-4">
          <div className="w-full max-w-lg rounded-t-3xl bg-[#fcfaf6] p-5 shadow-2xl sm:rounded-3xl">
            <div className="mb-4 flex items-center justify-between border-b border-[#dfd0b8] pb-3">
              <div>
                <h3 className="text-base font-bold text-[#3b322b]">
                  طابور إرسال دعوات الواتساب ({queueIndex + 1} /{' '}
                  {selectedQueueGuests.length})
                </h3>
                <p className="text-xs text-[#74665a]">
                  أرسل لكل ضيف رابط دعوته الخاصة بضغطة واحدة مع التحديد التلقائي كمُرسل
                </p>
              </div>
              <button
                type="button"
                onClick={() => setQueueOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-[#f7f3ed]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="rounded-2xl border border-[#dfd0b8] bg-white p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-base font-bold text-[#3b322b]">
                      {currentQueueGuest.displayName}
                    </div>
                    <div className="text-xs text-[#74665a]" dir="ltr">
                      {currentQueueGuest.phone || 'بدون رقم مسجل'}
                    </div>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                      currentQueueGuest.inviteSent
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-[#f7f3ed] text-[#8f6d4c]'
                    }`}
                  >
                    {currentQueueGuest.inviteSent ? 'تم الإرسال مسبقاً' : 'جاهز للإرسال'}
                  </span>
                </div>

                <pre className="mt-3 whitespace-pre-wrap rounded-xl bg-[#f7f3ed] p-3 font-sans text-xs leading-relaxed text-[#3b322b]">
                  {renderWhatsappMessage(currentQueueGuest)}
                </pre>
              </div>

              <button
                type="button"
                onClick={handleSendCurrentAndMark}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-md transition hover:bg-emerald-700"
              >
                <MessageCircle className="h-5 w-5" />
                <span>إرسال عبر واتساب وتحديد كمُرسل</span>
              </button>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  disabled={queueIndex === 0}
                  onClick={() => setQueueIndex((i) => Math.max(0, i - 1))}
                  className={adminSecondaryButtonClass}
                >
                  السابق
                </button>
                <button
                  type="button"
                  onClick={() =>
                    copyText(
                      getGuestPersonalLink(currentQueueGuest.inviteCode),
                      'تم نسخ الرابط الشخصي',
                    )
                  }
                  className={adminSecondaryButtonClass}
                >
                  <Copy className="h-4 w-4" />
                  <span>نسخ الرابط</span>
                </button>
                <button
                  type="button"
                  disabled={queueIndex >= selectedQueueGuests.length - 1}
                  onClick={() =>
                    setQueueIndex((i) =>
                      Math.min(selectedQueueGuests.length - 1, i + 1),
                    )
                  }
                  className={adminSecondaryButtonClass}
                >
                  التالي
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
