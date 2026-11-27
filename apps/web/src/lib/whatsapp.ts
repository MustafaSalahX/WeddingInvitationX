import { buildWhatsappUrl, type ResolvedWeddingPayload } from '@re/shared';

export function buildRsvpWhatsappUrl(
  wedding: ResolvedWeddingPayload,
  payload: {
    guestName: string;
    status: 'CONFIRMED' | 'DECLINED';
    headcount: number;
    message?: string;
  },
): string {
  const isDeclining = payload.status === 'DECLINED';
  const lines = [
    `دعوة زفاف ${wedding.groomNameAr} و ${wedding.brideNameAr}`,
    `الاسم: ${payload.guestName}`,
    `الرد: ${
      isDeclining
        ? 'أعتذر لعدم التمكن من الحضور مع خالص التمنيات'
        : 'أتشرف بالحضور بكل سرور'
    }`,
  ];

  if (!isDeclining) {
    lines.push(`عدد الأفراد: ${payload.headcount}`);
  }
  if (payload.message && payload.message.trim()) {
    lines.push(`التهنئة: ${payload.message.trim()}`);
  }

  return buildWhatsappUrl(
    wedding.contentConfig.rsvp.whatsappNumber,
    lines.join('\n'),
  );
}

export function buildGalleryOrderWhatsappUrl(
  supportWhatsapp: string,
  opts?: {
    packageName?: string;
    themeName?: string;
  },
): string {
  const parts = ['مرحباً! أود الاستفسار عن باقات دعوات الزفاف الإلكترونية'];
  if (opts?.packageName) {
    parts.push(`الباقة المختارة: ${opts.packageName}`);
  }
  if (opts?.themeName) {
    parts.push(`الثيم المفضل: ${opts.themeName}`);
  }
  return buildWhatsappUrl(supportWhatsapp, parts.join('\n'));
}

export function buildShareInviteWhatsappUrl(opts: {
  guestName?: string;
  groomName: string;
  brideName: string;
  inviteUrl: string;
}): string {
  const greeting = opts.guestName ? `${opts.guestName}، ` : '';
  const message = `${greeting}يسعدنا دعوتكم لحضور حفل زفاف ${opts.groomName} و ${opts.brideName} 🤍\nافتح الهدية لمشاهدة الدعوة والتفاصيل:\n${opts.inviteUrl}`;
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}
