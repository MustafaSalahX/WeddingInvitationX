const ARABIC_INDIC_MAP: Record<string, string> = {
  '٠': '0',
  '١': '1',
  '٢': '2',
  '٣': '3',
  '٤': '4',
  '٥': '5',
  '٦': '6',
  '٧': '7',
  '٨': '8',
  '٩': '9',
  '۰': '0',
  '۱': '1',
  '۲': '2',
  '۳': '3',
  '۴': '4',
  '۵': '5',
  '۶': '6',
  '۷': '7',
  '۸': '8',
  '۹': '9',
};

export function toAsciiDigits(input: string): string {
  return input.replace(/[٠-٩۰-۹]/g, (ch) => ARABIC_INDIC_MAP[ch] ?? ch);
}

/**
 * Normalizes Egyptian and international phone numbers to digits-only format
 * suitable for WhatsApp wa.me links (e.g. "01012345678" -> "201012345678").
 */
export function normalizePhone(raw: string, defaultCountryCode = '20'): string {
  if (!raw) return '';
  let digits = toAsciiDigits(raw).trim();
  if (!digits) return '';

  const hadPlus = digits.startsWith('+');
  digits = digits.replace(/\D/g, '');
  if (!digits) return '';

  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }

  if (defaultCountryCode === '20') {
    // Fix accidental "2001..." -> "201..."
    if (digits.startsWith('2001') && digits.length === 13) {
      digits = `20${digits.slice(3)}`;
    }
    // Egyptian local mobile "01xxxxxxxxx" (11 digits) -> "201xxxxxxxxx"
    if (!hadPlus && /^01[0125]\d{8}$/.test(digits)) {
      return `20${digits.slice(1)}`;
    }
    // Missing leading zero "10xxxxxxxx" (10 digits) -> "2010xxxxxxxx"
    if (!hadPlus && /^1[0125]\d{8}$/.test(digits)) {
      return `20${digits}`;
    }
  }

  // Generic local number starting with single 0 when country code is specified
  if (!hadPlus && digits.startsWith('0') && digits.length >= 9 && digits.length <= 12) {
    return `${defaultCountryCode}${digits.slice(1)}`;
  }

  return digits;
}

export function isValidPhone(raw: string): boolean {
  const normalized = normalizePhone(raw);
  return normalized.length >= 10 && normalized.length <= 15;
}

export function buildWhatsappUrl(phone: string, text?: string): string {
  const normalized = normalizePhone(phone);
  if (!normalized) return 'https://wa.me/';
  if (text && text.trim().length > 0) {
    return `https://wa.me/${normalized}?text=${encodeURIComponent(text.trim())}`;
  }
  return `https://wa.me/${normalized}`;
}

export function parseGoogleMapsCoords(
  url: string,
): { lat: number; lng: number } | null {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed) return null;

  const patterns: RegExp[] = [
    /@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/,
    /[?&](?:q|ll|query|destination|center)=(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/,
    /\/search\/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/,
    /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/,
    /^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/,
  ];

  for (const regex of patterns) {
    const match = trimmed.match(regex);
    if (match) {
      const lat = Number.parseFloat(match[1]);
      const lng = Number.parseFloat(match[2]);
      if (
        Number.isFinite(lat) &&
        Number.isFinite(lng) &&
        lat >= -90 &&
        lat <= 90 &&
        lng >= -180 &&
        lng <= 180
      ) {
        return { lat, lng };
      }
    }
  }

  return null;
}
