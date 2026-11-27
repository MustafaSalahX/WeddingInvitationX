import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  AudioModeSchema,
  EffectsConfigSchema,
  IntroStyleSchema,
  NameLanguageSchema,
  PackageFeaturesSchema,
  SectionIdSchema,
  SectionVisibilitySchema,
  ThemeOverridesSchema,
  WeddingContentConfigSchema,
  computeEffectiveFeatures,
  parseGoogleMapsCoords,
} from '@re/shared';
import { z } from 'zod';
import {
  serializeThemeEntity,
  serializeWeddingToResolvedPayload,
} from '../common/serializers';
import {
  PartialWeddingContentConfigSchema,
  WeddingSlugSchema,
  assertUnreservedSlug,
  mergeWeddingContentConfig,
} from '../common/slugs';
import { PrismaService } from '../prisma/prisma.service';

export const UpdateWeddingMeSchema = z.object({
  slug: WeddingSlugSchema.optional(),
  themeId: z.string().min(1).optional(),
  groomNameAr: z.string().trim().min(1).max(80).optional(),
  brideNameAr: z.string().trim().min(1).max(80).optional(),
  groomNameEn: z.string().trim().min(1).max(80).optional(),
  brideNameEn: z.string().trim().min(1).max(80).optional(),
  groomFamilyAr: z.string().trim().min(1).max(120).optional(),
  groomFamilyEn: z.string().trim().min(1).max(120).optional(),
  brideFamilyAr: z.string().trim().min(1).max(120).optional(),
  brideFamilyEn: z.string().trim().min(1).max(120).optional(),
  monogram: z.string().trim().min(1).max(20).optional(),
  nameLanguage: NameLanguageSchema.optional(),
  defaultIntroStyle: IntroStyleSchema.optional(),
  eventDateIso: z.string().min(8).optional(),
  venueName: z.string().trim().min(1).max(200).optional(),
  venueArea: z.string().trim().min(1).max(200).optional(),
  googleMapsUrl: z.string().trim().min(1).max(600).optional(),
  venueLat: z.number().min(-90).max(90).nullable().optional(),
  venueLng: z.number().min(-180).max(180).nullable().optional(),
  videoUrl: z.string().trim().max(600).nullable().optional(),
  videoPosterUrl: z.string().trim().max(600).nullable().optional(),
  musicUrl: z.string().trim().max(600).nullable().optional(),
  audioMode: AudioModeSchema.optional(),
  effectsConfig: EffectsConfigSchema.partial().optional(),
  sectionOrder: z.array(SectionIdSchema).optional(),
  sectionVisibility: SectionVisibilitySchema.partial().optional(),
  contentConfig: PartialWeddingContentConfigSchema.optional(),
  themeOverrides: ThemeOverridesSchema.nullable().optional(),
  isPublished: z.boolean().optional(),
});

const DEFAULT_AUDIO_URLS = new Set(['/assets/demo-music.wav']);

@Injectable()
export class WeddingsService {
  constructor(private readonly prisma: PrismaService) {}

  private async loadWeddingOrThrow(weddingId: string) {
    const wedding = await this.prisma.wedding.findUnique({
      where: { id: weddingId },
      include: {
        theme: true,
        package: {
          include: {
            packageThemes: { select: { themeId: true } },
          },
        },
      },
    });
    if (!wedding) {
      throw new NotFoundException('حساب الدعوة غير موجود');
    }
    return wedding;
  }

  async getMyWedding(weddingId: string, impersonatedBySuperAdmin = false) {
    const [wedding, guests, wishes] = await Promise.all([
      this.loadWeddingOrThrow(weddingId),
      this.prisma.guest.findMany({
        where: { weddingId },
        select: {
          rsvpStatus: true,
          rsvpHeadcount: true,
          openedCount: true,
          whatsappSentAt: true,
        },
      }),
      this.prisma.wish.findMany({
        where: { weddingId },
        select: { isApproved: true },
      }),
    ]);

    const resolved = serializeWeddingToResolvedPayload(wedding);
    const allowedThemeIds = wedding.package.packageThemes.map((pt) => pt.themeId);

    const guestSummary = {
      total: guests.length,
      confirmed: guests.filter((g) => g.rsvpStatus === 'CONFIRMED').length,
      declined: guests.filter((g) => g.rsvpStatus === 'DECLINED').length,
      pending: guests.filter((g) => g.rsvpStatus === 'PENDING').length,
      confirmedHeadcount: guests
        .filter((g) => g.rsvpStatus === 'CONFIRMED')
        .reduce((acc, g) => acc + g.rsvpHeadcount, 0),
      opened: guests.filter((g) => g.openedCount > 0).length,
      whatsappSent: guests.filter((g) => g.whatsappSentAt !== null).length,
    };

    const wishesSummary = {
      total: wishes.length,
      approved: wishes.filter((w) => w.isApproved).length,
      pending: wishes.filter((w) => !w.isApproved).length,
    };

    return {
      ...resolved,
      allowedThemeIds,
      featureOverrides: wedding.featureOverrides,
      impersonatedBySuperAdmin,
      guestSummary,
      wishesSummary,
      paymentStatus: wedding.paymentStatus,
    };
  }

  async updateMyWedding(
    weddingId: string,
    dto: z.infer<typeof UpdateWeddingMeSchema>,
    impersonatedBySuperAdmin = false,
  ) {
    const current = await this.loadWeddingOrThrow(weddingId);
    const effectiveFeatures = computeEffectiveFeatures(
      PackageFeaturesSchema.parse(current.package.features),
      current.featureOverrides as Record<string, unknown> | null,
    );

    // 0. Dynamic slug validation & uniqueness
    const slugChanged = Boolean(dto.slug && dto.slug !== current.slug);
    if (dto.slug && slugChanged) {
      assertUnreservedSlug(dto.slug);
      const slugConflict = await this.prisma.wedding.findUnique({
        where: { slug: dto.slug },
        select: { id: true },
      });
      if (slugConflict && slugConflict.id !== weddingId) {
        throw new ConflictException('هذا الرابط مستخدم بالفعل');
      }
    }

    // 1. Enforce package theme allowance
    if (dto.themeId && dto.themeId !== current.themeId) {
      const targetTheme = await this.prisma.theme.findUnique({
        where: { id: dto.themeId },
      });
      if (!targetTheme || !targetTheme.isActive) {
        throw new NotFoundException('الثيم المحدد غير متاح');
      }
      const allowedThemeIds = current.package.packageThemes.map(
        (pt) => pt.themeId,
      );
      if (allowedThemeIds.length > 0 && !allowedThemeIds.includes(dto.themeId)) {
        throw new ForbiddenException(
          'هذا الثيم غير متضمن في باقتك الحالية — يرجى الترقية لفتحه',
        );
      }
    }

    // 2. Enforce intro style gating
    if (
      dto.defaultIntroStyle &&
      dto.defaultIntroStyle !== 'floral' &&
      !effectiveFeatures.allIntroStyles
    ) {
      throw new ForbiddenException(
        'الظرف بختم الشمع وصندوق الهدية متاحان بدءاً من الباقة الملكية',
      );
    }

    // 3. Enforce custom video / music gating
    if (
      dto.videoUrl !== undefined &&
      dto.videoUrl !== null &&
      dto.videoUrl.trim().length > 0 &&
      dto.videoUrl !== current.videoUrl &&
      !effectiveFeatures.customVideo
    ) {
      throw new ForbiddenException(
        'فيديو العروسين الخاص غير متاح في باقتك الحالية',
      );
    }

    if (
      dto.musicUrl !== undefined &&
      dto.musicUrl !== null &&
      dto.musicUrl.trim().length > 0 &&
      !DEFAULT_AUDIO_URLS.has(dto.musicUrl) &&
      dto.musicUrl !== current.musicUrl &&
      !effectiveFeatures.customMusic
    ) {
      throw new ForbiddenException(
        'الموسيقى المخصصة غير متاحة في باقتك الحالية',
      );
    }

    // 4. Enforce custom theme overrides gating
    if (
      dto.themeOverrides !== undefined &&
      dto.themeOverrides !== null &&
      Object.keys(dto.themeOverrides).length > 0 &&
      !effectiveFeatures.customThemeOverrides
    ) {
      throw new ForbiddenException(
        'تخصيص ألوان وخطوط الثيم غير متاح في باقتك الحالية',
      );
    }

    // 5. Enforce section reordering gating
    if (dto.sectionOrder !== undefined) {
      const currentOrder = JSON.stringify(current.sectionOrder);
      const nextOrder = JSON.stringify(dto.sectionOrder);
      if (nextOrder !== currentOrder && !effectiveFeatures.sectionReordering) {
        throw new ForbiddenException(
          'إعادة ترتيب الأقسام متاحة في الباقة الماسية VIP فقط',
        );
      }
    }

    // 6. Enforce effects gating (only when attempting to turn on a gated effect)
    if (dto.effectsConfig) {
      if (
        dto.effectsConfig.bottomConfettiEnabled === true &&
        !effectiveFeatures.confettiEffect
      ) {
        throw new ForbiddenException(
          'مؤثر القصاصات الاحتفالية غير متاح في باقتك الحالية',
        );
      }
      if (
        dto.effectsConfig.popSoundEnabled === true &&
        !effectiveFeatures.popSoundEffect
      ) {
        throw new ForbiddenException(
          'مؤثر صوت الفتح غير متاح في باقتك الحالية',
        );
      }
    }

    // 7. Enforce section visibility & gallery limits
    if (dto.sectionVisibility) {
      if (
        dto.sectionVisibility.poetry === true &&
        !effectiveFeatures.poetrySection
      ) {
        throw new ForbiddenException(
          'قسم الأبيات الشعرية غير متاح في باقتك الحالية',
        );
      }
      if (
        dto.sectionVisibility.gallery === true &&
        !effectiveFeatures.photoGallery
      ) {
        throw new ForbiddenException(
          'ألبوم الصور غير متاح في باقتك الحالية',
        );
      }
    }

    if (dto.contentConfig?.gallery) {
      if (
        dto.contentConfig.gallery.length > 0 &&
        !effectiveFeatures.photoGallery
      ) {
        throw new ForbiddenException(
          'ألبوم الصور غير متاح في باقتك الحالية',
        );
      }
      if (
        dto.contentConfig.gallery.length > effectiveFeatures.maxGalleryPhotos
      ) {
        throw new ForbiddenException(
          `الحد الأقصى لصور الألبوم في باقتك هو ${effectiveFeatures.maxGalleryPhotos} صورة`,
        );
      }
    }

    const coords =
      dto.googleMapsUrl && dto.venueLat === undefined && dto.venueLng === undefined
        ? parseGoogleMapsCoords(dto.googleMapsUrl)
        : null;

    const currentEffects = EffectsConfigSchema.parse(current.effectsConfig);
    const mergedEffects = dto.effectsConfig
      ? EffectsConfigSchema.parse({ ...currentEffects, ...dto.effectsConfig })
      : undefined;

    const currentVisibility = SectionVisibilitySchema.parse(
      current.sectionVisibility,
    );
    const mergedVisibility = dto.sectionVisibility
      ? SectionVisibilitySchema.parse({
          ...currentVisibility,
          ...dto.sectionVisibility,
        })
      : undefined;

    const currentContent = WeddingContentConfigSchema.parse(
      current.contentConfig,
    );
    const mergedContent = dto.contentConfig
      ? mergeWeddingContentConfig(currentContent, dto.contentConfig)
      : undefined;

    await this.prisma.wedding.update({
      where: { id: weddingId },
      data: {
        slug: slugChanged ? dto.slug : undefined,
        themeId: dto.themeId,
        groomNameAr: dto.groomNameAr,
        brideNameAr: dto.brideNameAr,
        groomNameEn: dto.groomNameEn,
        brideNameEn: dto.brideNameEn,
        groomFamilyAr: dto.groomFamilyAr,
        groomFamilyEn: dto.groomFamilyEn,
        brideFamilyAr: dto.brideFamilyAr,
        brideFamilyEn: dto.brideFamilyEn,
        monogram: dto.monogram,
        nameLanguage: dto.nameLanguage,
        defaultIntroStyle: dto.defaultIntroStyle,
        eventDateIso: dto.eventDateIso ? new Date(dto.eventDateIso) : undefined,
        venueName: dto.venueName,
        venueArea: dto.venueArea,
        googleMapsUrl: dto.googleMapsUrl,
        venueLat: dto.venueLat !== undefined ? dto.venueLat : coords?.lat,
        venueLng: dto.venueLng !== undefined ? dto.venueLng : coords?.lng,
        videoUrl: dto.videoUrl,
        videoPosterUrl: dto.videoPosterUrl,
        musicUrl: dto.musicUrl,
        audioMode: dto.audioMode,
        effectsConfig: mergedEffects
          ? (mergedEffects as unknown as Prisma.InputJsonValue)
          : undefined,
        sectionOrder: dto.sectionOrder
          ? (dto.sectionOrder as unknown as Prisma.InputJsonValue)
          : undefined,
        sectionVisibility: mergedVisibility
          ? (mergedVisibility as unknown as Prisma.InputJsonValue)
          : undefined,
        contentConfig: mergedContent
          ? (mergedContent as unknown as Prisma.InputJsonValue)
          : undefined,
        themeOverrides:
          dto.themeOverrides === null
            ? Prisma.JsonNull
            : dto.themeOverrides
              ? (dto.themeOverrides as unknown as Prisma.InputJsonValue)
              : undefined,
        isPublished: dto.isPublished,
      },
    });

    if (slugChanged && dto.slug) {
      await this.prisma.platformSettings.updateMany({
        where: {
          id: 'default',
          defaultDemoWeddingSlug: current.slug,
        },
        data: {
          defaultDemoWeddingSlug: dto.slug,
        },
      });
    }

    return this.getMyWedding(weddingId, impersonatedBySuperAdmin);
  }

  async listThemesForWedding(weddingId: string) {
    const wedding = await this.loadWeddingOrThrow(weddingId);
    const allowedIds = new Set(
      wedding.package.packageThemes.map((pt) => pt.themeId),
    );
    const themes = await this.prisma.theme.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });

    return themes.map((theme) => ({
      ...serializeThemeEntity(theme),
      isAllowed: allowedIds.size === 0 || allowedIds.has(theme.id),
      isCurrent: theme.id === wedding.themeId,
    }));
  }
}
