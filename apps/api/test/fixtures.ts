import { GuestGroupTag, PaymentStatus, Prisma, RsvpStatus } from '@prisma/client';
import {
  DEFAULT_AHMED_REHAM_CONTENT,
  DEFAULT_EFFECTS_CONFIG,
  DEFAULT_PACKAGES,
  DEFAULT_PLATFORM_SETTINGS,
  DEFAULT_SECTION_ORDER,
  DEFAULT_SECTION_VISIBILITY,
  DEFAULT_THEMES,
} from '@re/shared';

export function makeThemeRecord(overrides: Record<string, unknown> = {}) {
  const preset = DEFAULT_THEMES[0];
  return {
    id: preset.id,
    slug: preset.slug,
    nameAr: preset.nameAr,
    nameEn: preset.nameEn,
    descriptionAr: preset.descriptionAr,
    descriptionEn: preset.descriptionEn,
    previewImageUrl: preset.previewImageUrl,
    isBuiltIn: preset.isBuiltIn,
    isActive: preset.isActive,
    sortOrder: preset.sortOrder,
    config: preset.config,
    createdAt: new Date('2026-11-01T10:00:00.000Z'),
    updatedAt: new Date('2026-11-01T10:00:00.000Z'),
    ...overrides,
  };
}

export function makePackageRecord(
  slug: 'basic' | 'premium' | 'royal-vip' = 'basic',
  overrides: Record<string, unknown> = {},
) {
  const preset =
    DEFAULT_PACKAGES.find((p) => p.slug === slug) ?? DEFAULT_PACKAGES[0];
  return {
    id: preset.id,
    slug: preset.slug,
    nameAr: preset.nameAr,
    nameEn: preset.nameEn,
    descriptionAr: preset.descriptionAr,
    descriptionEn: preset.descriptionEn,
    priceEgp: new Prisma.Decimal(preset.priceEgp.toFixed(2)),
    billingLabelAr: preset.billingLabelAr,
    badgeTextAr: preset.badgeTextAr,
    isFeatured: preset.isFeatured,
    isActive: preset.isActive,
    sortOrder: preset.sortOrder,
    features: preset.features,
    packageThemes: (preset.allowedThemeIds || []).map((themeId) => ({
      themeId,
    })),
    createdAt: new Date('2026-11-01T10:00:00.000Z'),
    updatedAt: new Date('2026-11-01T10:00:00.000Z'),
    ...overrides,
  };
}

export function makeWeddingRecord(overrides: Record<string, unknown> = {}) {
  const theme = makeThemeRecord();
  const pkg = makePackageRecord('royal-vip');
  return {
    id: 'wedding-1',
    slug: 'ahmed-reham',
    packageId: pkg.id,
    themeId: theme.id,
    package: pkg,
    theme,
    groomNameAr: 'أحمد',
    brideNameAr: 'ريهام',
    groomNameEn: 'Ahmed',
    brideNameEn: 'Reham',
    groomFamilyAr: 'آل الشرقاوي',
    groomFamilyEn: 'El-Sharkawy Family',
    brideFamilyAr: 'آل المنصور',
    brideFamilyEn: 'El-Mansour Family',
    monogram: 'A & R',
    nameLanguage: 'ar',
    defaultIntroStyle: 'floral',
    eventDateIso: new Date('2026-12-24T17:00:00.000Z'),
    venueName: 'قاعة اللؤلؤة الملكية',
    venueArea: 'التجمع الخامس — القاهرة',
    googleMapsUrl: 'https://maps.google.com/?q=30.0074,31.4913',
    venueLat: 30.0074,
    venueLng: 31.4913,
    videoUrl: null,
    videoPosterUrl: '/assets/demo-couple-bg.jpg',
    musicUrl: '/assets/demo-music.wav',
    audioMode: 'music_priority',
    effectsConfig: DEFAULT_EFFECTS_CONFIG,
    sectionOrder: DEFAULT_SECTION_ORDER,
    sectionVisibility: DEFAULT_SECTION_VISIBILITY,
    contentConfig: DEFAULT_AHMED_REHAM_CONTENT,
    themeOverrides: null,
    featureOverrides: null,
    clientName: 'أحمد',
    clientPhone: '201000000000',
    clientEmail: null,
    paymentStatus: PaymentStatus.PAID,
    agreedPriceEgp: new Prisma.Decimal('3200.00'),
    amountPaidEgp: new Prisma.Decimal('3200.00'),
    expiresAt: null,
    internalNotes: null,
    isPublished: true,
    isDemoShowcase: true,
    passwordHash: 'hashed-pw',
    passwordLookupHash: 'lookup-pw',
    lastLoginAt: null,
    wishes: [],
    createdAt: new Date('2026-11-01T10:00:00.000Z'),
    updatedAt: new Date('2026-11-01T10:00:00.000Z'),
    ...overrides,
  };
}

export function makeGuestRecord(overrides: Record<string, unknown> = {}) {
  return {
    id: 'guest-1',
    weddingId: 'wedding-1',
    inviteCode: 'AHMED-KARIM',
    displayName: 'د. كريم الشرقاوي',
    phone: '201012345678',
    plusOnesAllowed: 2,
    groupTag: GuestGroupTag.GROOM_FAMILY,
    rsvpStatus: RsvpStatus.PENDING,
    rsvpHeadcount: 1,
    rsvpMessage: null,
    rsvpAt: null,
    openedCount: 0,
    firstOpenedAt: null,
    lastOpenedAt: null,
    whatsappSentAt: null,
    notes: null,
    createdAt: new Date('2026-11-01T10:00:00.000Z'),
    updatedAt: new Date('2026-11-01T10:00:00.000Z'),
    ...overrides,
  };
}

export function makePlatformSettingsRecord(
  overrides: Record<string, unknown> = {},
) {
  return {
    id: 'default',
    ...DEFAULT_PLATFORM_SETTINGS,
    superAdminPasswordHash: 'hashed-super-pw',
    superAdminPasswordUpdatedAt: new Date('2026-11-01T10:00:00.000Z'),
    createdAt: new Date('2026-11-01T10:00:00.000Z'),
    updatedAt: new Date('2026-11-01T10:00:00.000Z'),
    ...overrides,
  };
}
