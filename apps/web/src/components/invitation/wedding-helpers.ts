import {
  DEFAULT_POSTER_CROP_CONFIG,
  DEFAULT_VIDEO_EDIT_CONFIG,
  type NameLanguage,
  type PosterCropConfig,
  type ResolvedWeddingPayload,
  type VideoEditConfig,
  type VideoFilterPreset,
} from '@re/shared';

const VIDEO_FILTER_PRESETS: Record<VideoFilterPreset, string> = {
  none: '',
  warm_boho: 'sepia(0.18) saturate(1.08) brightness(1.03) contrast(0.98)',
  soft_romance: 'brightness(1.06) contrast(0.93) saturate(1.12) sepia(0.08)',
  golden_hour: 'sepia(0.28) saturate(1.32) brightness(1.04) contrast(1.04)',
  vintage_film: 'sepia(0.35) contrast(1.12) brightness(0.95) saturate(0.85)',
  bw_classic: 'grayscale(1) contrast(1.12) brightness(1.02)',
};

export function resolveVideoEditConfig(
  raw?: Partial<VideoEditConfig> | null,
): VideoEditConfig {
  if (!raw) return { ...DEFAULT_VIDEO_EDIT_CONFIG };
  return {
    ...DEFAULT_VIDEO_EDIT_CONFIG,
    ...raw,
  };
}

export function resolvePosterCropConfig(
  raw?: Partial<PosterCropConfig> | null,
): PosterCropConfig {
  if (!raw) return { ...DEFAULT_POSTER_CROP_CONFIG };
  return {
    ...DEFAULT_POSTER_CROP_CONFIG,
    ...raw,
  };
}

export function buildVideoFilterCss(edit: VideoEditConfig): string | undefined {
  const presetCss = VIDEO_FILTER_PRESETS[edit.filterPreset] ?? '';
  const hasCustomTone =
    edit.brightness !== 100 ||
    edit.contrast !== 100 ||
    edit.saturation !== 100;

  const toneCss = hasCustomTone
    ? `brightness(${edit.brightness}%) contrast(${edit.contrast}%) saturate(${edit.saturation}%)`
    : '';

  const combined = [presetCss, toneCss].filter(Boolean).join(' ').trim();
  return combined.length > 0 ? combined : undefined;
}

export function buildVideoTransformCss(edit: VideoEditConfig): string {
  const scaleX = edit.flipX ? -1 : 1;
  return `scale(${edit.zoom}) rotate(${edit.rotation}deg) scaleX(${scaleX})`;
}

const ARABIC_WEEKDAYS = [
  'الأحد',
  'الاثنين',
  'الثلاثاء',
  'الأربعاء',
  'الخميس',
  'الجمعة',
  'السبت',
];

const ENGLISH_WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

const ARABIC_MONTHS = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
];

const ENGLISH_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export interface FormattedWeddingDate {
  dayNameAr: string;
  dayNameEn: string;
  dayNumber: string;
  monthAr: string;
  monthEn: string;
  year: string;
  timeAr: string;
  timeEn: string;
  shortDateAr: string;
  shortDateEn: string;
}

/**
 * Formats an ISO timestamp deterministically in Africa/Cairo timezone so SSR
 * and client hydration produce identical date & time labels.
 */
export function formatWeddingDate(eventDateIso: string): FormattedWeddingDate {
  const parsed = new Date(eventDateIso);
  const date = Number.isNaN(parsed.getTime())
    ? new Date('2026-12-24T19:00:00+02:00')
    : parsed;

  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Africa/Cairo',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    weekday: 'short',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });

  const parts = formatter.formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? '';

  const weekdayShort = get('weekday');
  const weekdayIndexMap: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };
  const weekdayIdx = weekdayIndexMap[weekdayShort] ?? 4;
  const monthIdx = Math.max(0, Math.min(11, Number(get('month')) - 1));
  const dayNumber = get('day') || '24';
  const year = get('year') || '2026';
  const hour = get('hour') || '7';
  const minute = get('minute') || '00';
  const dayPeriod = get('dayPeriod').toUpperCase() === 'AM' ? 'AM' : 'PM';

  const dayNameAr = ARABIC_WEEKDAYS[weekdayIdx];
  const dayNameEn = ENGLISH_WEEKDAYS[weekdayIdx];
  const monthAr = ARABIC_MONTHS[monthIdx];
  const monthEn = ENGLISH_MONTHS[monthIdx];

  const timeEn = `${hour}:${minute} ${dayPeriod}`;
  const timeAr = `${hour}:${minute} ${dayPeriod === 'AM' ? 'صباحاً' : 'مساءً'}`;

  return {
    dayNameAr,
    dayNameEn,
    dayNumber,
    monthAr,
    monthEn,
    year,
    timeAr,
    timeEn,
    shortDateAr: `${dayNameAr} • ${dayNumber} ${monthAr} ${year}`,
    shortDateEn: `${dayNameEn} • ${dayNumber} ${monthEn} ${year}`,
  };
}

export function getCoupleLabels(
  wedding: ResolvedWeddingPayload,
  lang: NameLanguage = wedding.nameLanguage,
): {
  groom: string;
  bride: string;
  groomFamily: string;
  brideFamily: string;
  inline: string;
} {
  const isEn = lang === 'en';
  const groom = isEn ? wedding.groomNameEn : wedding.groomNameAr;
  const bride = isEn ? wedding.brideNameEn : wedding.brideNameAr;
  const groomFamily = isEn ? wedding.groomFamilyEn : wedding.groomFamilyAr;
  const brideFamily = isEn ? wedding.brideFamilyEn : wedding.brideFamilyAr;
  return {
    groom,
    bride,
    groomFamily,
    brideFamily,
    inline: `${groom} & ${bride}`,
  };
}
