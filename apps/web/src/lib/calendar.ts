import type { ResolvedWeddingPayload } from '@re/shared';

function formatIcsUtc(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(
    date.getUTCDate(),
  )}T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(
    date.getUTCSeconds(),
  )}Z`;
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

export function buildGoogleCalendarUrl(
  wedding: ResolvedWeddingPayload,
): string {
  const start = new Date(wedding.eventDateIso);
  const safeStart = Number.isNaN(start.getTime()) ? new Date() : start;
  const end = new Date(safeStart.getTime() + 4 * 60 * 60 * 1000);

  const title = `حفل زفاف ${wedding.groomNameAr} و ${wedding.brideNameAr}`;
  const location = `${wedding.venueName} — ${wedding.venueArea}`;
  const details = `${wedding.contentConfig.welcomeQuote}\n\nالموقع: ${wedding.googleMapsUrl}`;

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    dates: `${formatIcsUtc(safeStart)}/${formatIcsUtc(end)}`,
    details,
    location,
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function buildIcsContent(wedding: ResolvedWeddingPayload): string {
  const start = new Date(wedding.eventDateIso);
  const safeStart = Number.isNaN(start.getTime()) ? new Date() : start;
  const end = new Date(safeStart.getTime() + 4 * 60 * 60 * 1000);
  const now = new Date();

  const summary = `حفل زفاف ${wedding.groomNameAr} و ${wedding.brideNameAr}`;
  const location = `${wedding.venueName} — ${wedding.venueArea}`;
  const description = `${wedding.contentConfig.welcomeQuote} | الخريطة: ${wedding.googleMapsUrl}`;

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Farhna//Wedding Invitation//AR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${wedding.slug}-${wedding.id}@farhna.eg`,
    `DTSTAMP:${formatIcsUtc(now)}`,
    `DTSTART:${formatIcsUtc(safeStart)}`,
    `DTEND:${formatIcsUtc(end)}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    `LOCATION:${escapeIcsText(location)}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    `URL:${escapeIcsText(wedding.googleMapsUrl)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

export function getApiCalendarUrl(slug: string): string {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
  return `${apiUrl.replace(/\/$/, '')}/api/public/weddings/${encodeURIComponent(slug)}/calendar.ics`;
}

export function triggerClientIcsDownload(wedding: ResolvedWeddingPayload): void {
  const content = buildIcsContent(wedding);
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${wedding.slug}-wedding.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
