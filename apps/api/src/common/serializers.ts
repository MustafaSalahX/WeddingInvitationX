import type {
  Guest,
  Package,
  PlatformSettings,
  Theme,
  Wedding,
  Wish,
} from '@prisma/client';
import {
  AudioModeSchema,
  DEFAULT_EFFECTS_CONFIG,
  DEFAULT_SECTION_ORDER,
  DEFAULT_SECTION_VISIBILITY,
  EffectsConfigSchema,
  IntroStyleSchema,
  NameLanguageSchema,
  PackageFeaturesSchema,
  PlatformSettingsPublicSchema,
  SectionIdSchema,
  SectionVisibilitySchema,
  ThemeConfigSchema,
  ThemeOverridesSchema,
  WeddingContentConfigSchema,
  computeEffectiveFeatures,
  mergeThemeConfig,
  type PackageEntity,
  type PlatformSettingsPublic,
  type PublicGuest,
  type PublicWish,
  type ResolvedWeddingPayload,
  type ThemeConfig,
  type ThemeEntity,
  type ThemeOverrides,
} from '@re/shared';
import { z } from 'zod';

export type WeddingWithRelations = Wedding & {
  theme: Theme;
  package: Package & { packageThemes?: Array<{ themeId: string }> };
};

export function serializeThemeEntity(theme: Theme): ThemeEntity {
  const config = ThemeConfigSchema.parse(theme.config);
  return {
    id: theme.id,
    slug: theme.slug,
    nameAr: theme.nameAr,
    nameEn: theme.nameEn,
    descriptionAr: theme.descriptionAr,
    descriptionEn: theme.descriptionEn,
    previewImageUrl: theme.previewImageUrl,
    isBuiltIn: theme.isBuiltIn,
    isActive: theme.isActive,
    sortOrder: theme.sortOrder,
    config,
    createdAt: theme.createdAt.toISOString(),
    updatedAt: theme.updatedAt.toISOString(),
  };
}

export function serializePackageEntity(
  pkg: Package & { packageThemes?: Array<{ themeId: string }> },
): PackageEntity {
  const features = PackageFeaturesSchema.parse(pkg.features);
  return {
    id: pkg.id,
    slug: pkg.slug,
    nameAr: pkg.nameAr,
    nameEn: pkg.nameEn,
    descriptionAr: pkg.descriptionAr,
    descriptionEn: pkg.descriptionEn,
    priceEgp: Number(pkg.priceEgp),
    billingLabelAr: pkg.billingLabelAr,
    badgeTextAr: pkg.badgeTextAr,
    isFeatured: pkg.isFeatured,
    isActive: pkg.isActive,
    sortOrder: pkg.sortOrder,
    features,
    allowedThemeIds: pkg.packageThemes
      ? pkg.packageThemes.map((pt) => pt.themeId)
      : undefined,
  };
}

export function serializePlatformSettingsPublic(
  settings: PlatformSettings,
): PlatformSettingsPublic {
  return PlatformSettingsPublicSchema.parse({
    brandNameAr: settings.brandNameAr,
    brandNameEn: settings.brandNameEn,
    taglineAr: settings.taglineAr,
    taglineEn: settings.taglineEn,
    supportWhatsapp: settings.supportWhatsapp,
    supportEmail: settings.supportEmail,
    instagramUrl: settings.instagramUrl,
    tiktokUrl: settings.tiktokUrl,
    heroTitleAr: settings.heroTitleAr,
    heroSubtitleAr: settings.heroSubtitleAr,
    defaultDemoWeddingSlug: settings.defaultDemoWeddingSlug,
    homeMode:
      settings.homeMode === 'gallery' ? 'gallery' : 'primary_wedding',
    announcementAr: settings.announcementAr,
  });
}

export function serializePublicGuest(guest: Guest): PublicGuest {
  return {
    id: guest.id,
    inviteCode: guest.inviteCode,
    displayName: guest.displayName,
    plusOnesAllowed: guest.plusOnesAllowed,
    groupTag: guest.groupTag,
    rsvpStatus: guest.rsvpStatus,
    rsvpHeadcount: guest.rsvpHeadcount,
    rsvpMessage: guest.rsvpMessage,
    rsvpAt: guest.rsvpAt ? guest.rsvpAt.toISOString() : null,
    openedCount: guest.openedCount,
  };
}

export function serializePublicWish(wish: Wish): PublicWish {
  return {
    id: wish.id,
    guestName: wish.guestName,
    message: wish.message,
    createdAt: wish.createdAt.toISOString(),
  };
}

export function serializeWeddingToResolvedPayload(
  wedding: WeddingWithRelations,
  options?: {
    wishes?: Wish[];
    guest?: Guest | null;
    isDemoFallback?: boolean;
  },
): ResolvedWeddingPayload {
  const themeEntity = serializeThemeEntity(wedding.theme);
  const rawOverrides = wedding.themeOverrides
    ? ThemeOverridesSchema.parse(wedding.themeOverrides)
    : null;
  const effectiveThemeConfig: ThemeConfig = mergeThemeConfig(
    themeEntity.config,
    rawOverrides,
  );

  const pkgFeatures = PackageFeaturesSchema.parse(wedding.package.features);
  const featureOverrides = wedding.featureOverrides
    ? (wedding.featureOverrides as Record<string, unknown>)
    : null;
  const effectiveFeatures = computeEffectiveFeatures(
    pkgFeatures,
    featureOverrides as Partial<typeof pkgFeatures> | null,
  );

  const effectsConfig = EffectsConfigSchema.parse({
    ...DEFAULT_EFFECTS_CONFIG,
    ...(wedding.effectsConfig as Record<string, unknown>),
  });

  const sectionOrderParsed = z
    .array(SectionIdSchema)
    .safeParse(wedding.sectionOrder);
  const sectionOrder = sectionOrderParsed.success
    ? sectionOrderParsed.data
    : DEFAULT_SECTION_ORDER;

  const sectionVisibility = SectionVisibilitySchema.parse({
    ...DEFAULT_SECTION_VISIBILITY,
    ...(wedding.sectionVisibility as Record<string, unknown>),
  });

  const contentConfig = WeddingContentConfigSchema.parse(wedding.contentConfig);

  return {
    id: wedding.id,
    slug: wedding.slug,
    groomNameAr: wedding.groomNameAr,
    brideNameAr: wedding.brideNameAr,
    groomNameEn: wedding.groomNameEn,
    brideNameEn: wedding.brideNameEn,
    groomFamilyAr: wedding.groomFamilyAr,
    groomFamilyEn: wedding.groomFamilyEn,
    brideFamilyAr: wedding.brideFamilyAr,
    brideFamilyEn: wedding.brideFamilyEn,
    monogram: wedding.monogram,
    nameLanguage: NameLanguageSchema.parse(wedding.nameLanguage),
    defaultIntroStyle: IntroStyleSchema.parse(wedding.defaultIntroStyle),
    eventDateIso: wedding.eventDateIso.toISOString(),
    venueName: wedding.venueName,
    venueArea: wedding.venueArea,
    googleMapsUrl: wedding.googleMapsUrl,
    venueLat: wedding.venueLat,
    venueLng: wedding.venueLng,
    videoUrl: wedding.videoUrl,
    videoPosterUrl: wedding.videoPosterUrl,
    musicUrl: wedding.musicUrl,
    audioMode: AudioModeSchema.parse(wedding.audioMode),
    effectsConfig,
    sectionOrder,
    sectionVisibility,
    contentConfig,
    themeOverrides: rawOverrides as ThemeOverrides | null,
    theme: themeEntity,
    effectiveThemeConfig,
    effectiveFeatures,
    packageInfo: {
      id: wedding.package.id,
      slug: wedding.package.slug,
      nameAr: wedding.package.nameAr,
      nameEn: wedding.package.nameEn,
    },
    wishes: (options?.wishes ?? []).map(serializePublicWish),
    guest: options?.guest ? serializePublicGuest(options.guest) : null,
    isPublished: wedding.isPublished,
    isDemoShowcase: wedding.isDemoShowcase,
    isDemoFallback: options?.isDemoFallback,
  };
}
