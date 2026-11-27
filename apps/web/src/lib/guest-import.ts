import * as XLSX from 'xlsx';
import {
  type GuestGroupTag,
  isValidPhone,
  normalizePhone,
  toAsciiDigits,
} from '@re/shared';

export interface ImportedGuestRow {
  tempId: string;
  displayName: string;
  phone: string;
  rawPhone: string;
  plusOnesAllowed: number;
  groupTag: GuestGroupTag;
  notes: string;
  isValid: boolean;
  isDuplicate: boolean;
  warning: string | null;
}

const GROUP_TAG_ALIASES: Array<[RegExp, GuestGroupTag]> = [
  [/^(GROOM_FAMILY|عائلة العريس|اهل العريس|أهل العريس|العريس)$/i, 'GROOM_FAMILY'],
  [/^(BRIDE_FAMILY|عائلة العروس|اهل العروس|أهل العروس|العروس|العروسة)$/i, 'BRIDE_FAMILY'],
  [/^(FRIENDS|أصدقاء|اصدقاء|صديق)$/i, 'FRIENDS'],
  [/^(VIP|شخصيات|مميز|كبار الشخصيات)$/i, 'VIP'],
  [/^(WORK|عمل|زملاء|الشغل|العمل)$/i, 'WORK'],
];

/**
 * Maps Arabic or English group labels to a valid GuestGroupTag enum value.
 */
export function parseGuestGroupTag(raw?: string | null): GuestGroupTag {
  const cleaned = (raw ?? '').trim();
  if (!cleaned) return 'OTHER';
  for (const [pattern, tag] of GROUP_TAG_ALIASES) {
    if (pattern.test(cleaned)) {
      return tag;
    }
  }
  return 'OTHER';
}

function parsePlusOnes(raw: unknown): number {
  if (raw === undefined || raw === null || raw === '') return 1;
  const numStr = toAsciiDigits(String(raw)).replace(/[^\d]/g, '');
  const parsed = Number.parseInt(numStr, 10);
  if (!Number.isFinite(parsed)) return 1;
  return Math.max(0, Math.min(20, parsed));
}

function buildGuestRow(
  index: number,
  displayName: string,
  rawPhone: string,
  plusOnesAllowed: number,
  groupTag: GuestGroupTag,
  notes: string,
  seenPhones: Set<string>,
  seenNames: Set<string>,
): ImportedGuestRow {
  const cleanName = displayName.trim().replace(/\s+/g, ' ');
  const cleanRawPhone = rawPhone.trim();
  const normalized = cleanRawPhone ? normalizePhone(cleanRawPhone) : '';
  const phoneOk = !cleanRawPhone || isValidPhone(cleanRawPhone);

  const normalizedKey = cleanName.toLowerCase();
  const isDuplicate =
    (normalized.length >= 8 && seenPhones.has(normalized)) ||
    (cleanName.length > 0 && seenNames.has(normalizedKey));

  if (normalized.length >= 8) seenPhones.add(normalized);
  if (cleanName.length > 0) seenNames.add(normalizedKey);

  let warning: string | null = null;
  if (!cleanName) {
    warning = 'الاسم مفقود';
  } else if (cleanRawPhone && !phoneOk) {
    warning = 'رقم الهاتف غير مكتمل أو غير صالح';
  } else if (isDuplicate) {
    warning = 'مكرر في القائمة';
  }

  return {
    tempId: `imp-${index}-${Math.random().toString(36).slice(2, 7)}`,
    displayName: cleanName,
    phone: normalized,
    rawPhone: cleanRawPhone,
    plusOnesAllowed,
    groupTag,
    notes: notes.trim(),
    isValid: cleanName.length > 0 && phoneOk,
    isDuplicate,
    warning,
  };
}

/**
 * Parses pasted multi-line guest text such as:
 * "أحمد محمد - 01012345678"
 * "سارة علي, 01122334455, عائلة العروس, 2"
 */
export function parseGuestTextLines(
  text: string,
  defaultGroupTag: GuestGroupTag = 'OTHER',
  existingPhones: string[] = [],
  existingNames: string[] = [],
): ImportedGuestRow[] {
  const seenPhones = new Set(
    existingPhones.map((p) => normalizePhone(p)).filter(Boolean),
  );
  const seenNames = new Set(
    existingNames.map((n) => n.trim().toLowerCase()).filter(Boolean),
  );

  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  const rows: ImportedGuestRow[] = [];

  lines.forEach((line, idx) => {
    // Support separators: tab, comma, Arabic comma, pipe, semicolon, or dash surrounded by spaces / before digits
    let parts: string[];
    if (line.includes('\t')) {
      parts = line.split('\t');
    } else if (line.includes('|')) {
      parts = line.split('|');
    } else if (line.includes('؛') || line.includes(';')) {
      parts = line.split(/[؛;]/);
    } else if (line.includes(',') || line.includes('،')) {
      parts = line.split(/[,،]/);
    } else {
      const dashMatch = line.match(/^(.+?)\s*[-–—]\s*(.+)$/);
      if (dashMatch) {
        parts = [dashMatch[1], dashMatch[2]];
      } else {
        // Check if line ends with a phone-like sequence
        const trailingPhone = line.match(/^(.+?)\s+(\+?[0-9٠-٩۰-۹\s().-]{7,})$/);
        parts = trailingPhone
          ? [trailingPhone[1], trailingPhone[2]]
          : [line];
      }
    }

    const cleanedParts = parts.map((p) => p.trim()).filter((p) => p.length > 0);
    if (cleanedParts.length === 0) return;

    const name = cleanedParts[0] ?? '';
    const phone = cleanedParts[1] ?? '';
    const third = cleanedParts[2] ?? '';
    const fourth = cleanedParts[3] ?? '';

    let groupTag: GuestGroupTag = defaultGroupTag;
    let plusOnes = 1;
    let notes = '';

    if (third) {
      if (/^[0-9٠-٩۰-۹]+$/.test(third)) {
        plusOnes = parsePlusOnes(third);
        if (fourth) groupTag = parseGuestGroupTag(fourth);
      } else {
        const parsedTag = parseGuestGroupTag(third);
        groupTag = parsedTag !== 'OTHER' ? parsedTag : defaultGroupTag;
        if (fourth) {
          if (/^[0-9٠-٩۰-۹]+$/.test(fourth)) {
            plusOnes = parsePlusOnes(fourth);
          } else {
            notes = fourth;
          }
        }
      }
    }

    rows.push(
      buildGuestRow(
        idx,
        name,
        phone,
        plusOnes,
        groupTag,
        notes,
        seenPhones,
        seenNames,
      ),
    );
  });

  return rows;
}

const NAME_HEADERS = ['name', 'displayname', 'guest', 'الاسم', 'اسم الضيف', 'الضيف'];
const PHONE_HEADERS = ['phone', 'mobile', 'whatsapp', 'الهاتف', 'الموبايل', 'الرقم', 'واتساب', 'رقم الهاتف'];
const GROUP_HEADERS = ['group', 'grouptag', 'category', 'الفئة', 'المجموعة', 'الصلة'];
const PLUS_ONES_HEADERS = ['plusones', 'plus', 'companions', 'count', 'المرافقين', 'عدد المرافقين', 'العدد'];
const NOTES_HEADERS = ['notes', 'note', 'ملاحظات', 'ملاحظة'];

function findColumnKey(keys: string[], candidates: string[]): string | undefined {
  const normalizedMap = keys.map((k) => ({
    raw: k,
    norm: k.trim().toLowerCase().replace(/[\s_-]+/g, ''),
  }));
  for (const cand of candidates) {
    const candNorm = cand.toLowerCase().replace(/[\s_-]+/g, '');
    const hit = normalizedMap.find(
      (item) => item.norm === candNorm || item.norm.includes(candNorm),
    );
    if (hit) return hit.raw;
  }
  return undefined;
}

/**
 * Parses an uploaded .xlsx, .xls, or .csv File into normalized guest import rows.
 */
export async function parseGuestSpreadsheetFile(
  file: File,
  defaultGroupTag: GuestGroupTag = 'OTHER',
  existingPhones: string[] = [],
  existingNames: string[] = [],
): Promise<ImportedGuestRow[]> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) return [];

  const sheet = workbook.Sheets[firstSheetName];
  const jsonRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: '',
    raw: false,
  });

  if (jsonRows.length === 0) return [];

  const keys = Object.keys(jsonRows[0] ?? {});
  const nameKey = findColumnKey(keys, NAME_HEADERS) ?? keys[0];
  const phoneKey = findColumnKey(keys, PHONE_HEADERS) ?? keys[1];
  const groupKey = findColumnKey(keys, GROUP_HEADERS);
  const plusKey = findColumnKey(keys, PLUS_ONES_HEADERS);
  const notesKey = findColumnKey(keys, NOTES_HEADERS);

  const seenPhones = new Set(
    existingPhones.map((p) => normalizePhone(p)).filter(Boolean),
  );
  const seenNames = new Set(
    existingNames.map((n) => n.trim().toLowerCase()).filter(Boolean),
  );

  return jsonRows
    .map((record, idx) => {
      const displayName = nameKey ? String(record[nameKey] ?? '') : '';
      const rawPhone = phoneKey ? String(record[phoneKey] ?? '') : '';
      const groupRaw = groupKey ? String(record[groupKey] ?? '') : '';
      const groupTag = groupRaw ? parseGuestGroupTag(groupRaw) : defaultGroupTag;
      const plusOnes = plusKey ? parsePlusOnes(record[plusKey]) : 1;
      const notes = notesKey ? String(record[notesKey] ?? '') : '';

      return buildGuestRow(
        idx,
        displayName,
        rawPhone,
        plusOnes,
        groupTag,
        notes,
        seenPhones,
        seenNames,
      );
    })
    .filter((row) => row.displayName.length > 0 || row.rawPhone.length > 0);
}

/**
 * Exports a guest list to an Excel (.xlsx) download in the browser.
 */
export function exportGuestsToExcel(
  guests: Array<{
    displayName: string;
    phone?: string | null;
    inviteCode: string;
    groupTag: GuestGroupTag;
    plusOnesAllowed: number;
    rsvpStatus: string;
    rsvpHeadcount: number;
    openedCount: number;
  }>,
  filename = 'guests-list.xlsx',
): void {
  const sheetRows = guests.map((g) => ({
    'الاسم': g.displayName,
    'رقم الواتساب': g.phone || '',
    'كود الدعوة': g.inviteCode,
    'الفئة': g.groupTag,
    'المرافقين المسموحين': g.plusOnesAllowed,
    'حالة الحضور': g.rsvpStatus,
    'عدد الحاضرين': g.rsvpHeadcount,
    'مرات الفتح': g.openedCount,
  }));

  const worksheet = XLSX.utils.json_to_sheet(sheetRows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'الضيوف');
  XLSX.writeFile(workbook, filename);
}
