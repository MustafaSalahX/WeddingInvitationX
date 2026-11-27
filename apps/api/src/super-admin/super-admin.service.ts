import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PaymentStatus, Prisma } from '@prisma/client';
import {
  AudioModeSchema,
  DEFAULT_AHMED_REHAM_CONTENT,
  DEFAULT_EFFECTS_CONFIG,
  DEFAULT_SECTION_ORDER,
  DEFAULT_SECTION_VISIBILITY,
  EffectsConfigSchema,
  IntroStyleSchema,
  NameLanguageSchema,
  PackageFeaturesSchema,
  SectionIdSchema,
  SectionVisibilitySchema,
  ThemeOverridesSchema,
  WeddingContentConfigSchema,
  computeEffectiveFeatures,
  normalizePhone,
  parseGoogleMapsCoords,
} from '@re/shared';
import { z } from 'zod';
import { AuthService } from '../auth/auth.service';
import {
  serializePlatformSettingsPublic,
  serializeWeddingToResolvedPayload,
} from '../common/serializers';
import {
  PartialWeddingContentConfigSchema,
  WeddingSlugSchema,
  assertUnreservedSlug,
  mergeWeddingContentConfig,
} from '../common/slugs';
import { PrismaService } from '../prisma/prisma.service';

export const UpdatePlatformSettingsSchema = z.object({
  brandNameAr: z.string().trim().min(1).max(100).optional(),
  brandNameEn: z.string().trim().min(1).max(100).optional(),
  taglineAr: z.string().trim().min(1).max(250).optional(),
  taglineEn: z.string().trim().min(1).max(250).optional(),
  supportWhatsapp: z.string().trim().min(6).max(30).optional(),
  supportEmail: z.string().trim().email().nullable().optional(),
  instagramUrl: z.string().trim().max(300).nullable().optional(),
  tiktokUrl: z.string().trim().max(300).nullable().optional(),
  heroTitleAr: z.string().trim().min(1).max(250).optional(),
  heroSubtitleAr: z.string().trim().min(1).max(500).optional(),
  defaultDemoWeddingSlug: z.string().trim().min(2).max(80).optional(),
  homeMode: z.enum(['primary_wedding', 'gallery']).optional(),
  announcementAr: z.string().trim().max(300).nullable().optional(),
});

export const CreateWeddingAdminSchema = z.object({
  slug: WeddingSlugSchema,
  packageId: z.string().min(1),
  themeId: z.string().min(1),
  password: z.string().min(6, 'كلمة المرور لا تقل عن 6 أحرف').max(200),
  groomNameAr: z.string().trim().min(1).max(80),
  brideNameAr: z.string().trim().min(1).max(80),
  groomNameEn: z.string().trim().min(1).max(80),
  brideNameEn: z.string().trim().min(1).max(80),
  groomFamilyAr: z.string().trim().min(1).max(120).optional().default('آل العريس'),
  groomFamilyEn: z.string().trim().min(1).max(120).optional().default("Groom's Family"),
  brideFamilyAr: z.string().trim().min(1).max(120).optional().default('آل العروس'),
  brideFamilyEn: z.string().trim().min(1).max(120).optional().default("Bride's Family"),
  monogram: z.string().trim().min(1).max(20).optional(),
  nameLanguage: NameLanguageSchema.optional().default('ar'),
  defaultIntroStyle: IntroStyleSchema.optional().default('floral'),
  eventDateIso: z.string().datetime({ offset: true }).or(z.string().min(8)),
  venueName: z.string().trim().min(1).max(200),
  venueArea: z.string().trim().min(1).max(200),
  googleMapsUrl: z.string().trim().min(1).max(600),
  venueLat: z.number().min(-90).max(90).nullable().optional(),
  venueLng: z.number().min(-180).max(180).nullable().optional(),
  videoUrl: z.string().trim().max(600).nullable().optional(),
  videoPosterUrl: z.string().trim().max(600).nullable().optional(),
  musicUrl: z.string().trim().max(600).nullable().optional(),
  audioMode: AudioModeSchema.optional().default('music_priority'),
  clientName: z.string().trim().max(120).nullable().optional(),
  clientPhone: z.string().trim().max(32).nullable().optional(),
  clientEmail: z.string().trim().email().nullable().optional(),
  paymentStatus: z.nativeEnum(PaymentStatus).optional().default(PaymentStatus.PENDING),
  agreedPriceEgp: z.number().nonnegative().nullable().optional(),
  amountPaidEgp: z.number().nonnegative().optional().default(0),
  expiresAt: z.string().nullable().optional(),
  internalNotes: z.string().trim().max(1000).nullable().optional(),
  isPublished: z.boolean().optional().default(true),
  isDemoShowcase: z.boolean().optional().default(false),
  featureOverrides: PackageFeaturesSchema.partial().nullable().optional(),
  themeOverrides: ThemeOverridesSchema.nullable().optional(),
});

export const UpdateWeddingAdminSchema = CreateWeddingAdminSchema.omit({
  password: true,
})
  .partial()
  .extend({
    effectsConfig: EffectsConfigSchema.partial().optional(),
    sectionOrder: z.array(SectionIdSchema).optional(),
    sectionVisibility: SectionVisibilitySchema.partial().optional(),
    contentConfig: PartialWeddingContentConfigSchema.optional(),
  });

export const ResetWeddingPasswordSchema = z.object({
  newPassword: z.string().min(6, 'كلمة المرور لا تقل عن 6 أحرف').max(200),
});

@Injectable()
export class SuperAdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly authService: AuthService,
  ) {}

  private sanitizeWeddingRow(
    wedding: Awaited<ReturnType<SuperAdminService['findWeddingWithRelationsOrThrow']>>,
    counts?: { guests?: number; wishes?: number },
  ) {
    const resolved = serializeWeddingToResolvedPayload(wedding);
    return {
      ...resolved,
      clientName: wedding.clientName,
      clientPhone: wedding.clientPhone,
      clientEmail: wedding.clientEmail,
      paymentStatus: wedding.paymentStatus,
      agreedPriceEgp:
        wedding.agreedPriceEgp !== null && wedding.agreedPriceEgp !== undefined
          ? Number(wedding.agreedPriceEgp)
          : Number(wedding.package.priceEgp),
      amountPaidEgp: Number(wedding.amountPaidEgp),
      expiresAt: wedding.expiresAt ? wedding.expiresAt.toISOString() : null,
      internalNotes: wedding.internalNotes,
      featureOverrides: wedding.featureOverrides,
      lastLoginAt: wedding.lastLoginAt
        ? wedding.lastLoginAt.toISOString()
        : null,
      createdAt: wedding.createdAt.toISOString(),
      updatedAt: wedding.updatedAt.toISOString(),
      counts,
    };
  }

  private async findWeddingWithRelationsOrThrow(id: string) {
    const wedding = await this.prisma.wedding.findUnique({
      where: { id },
      include: {
        theme: true,
        package: {
          include: {
            packageThemes: { select: { themeId: true } },
          },
        },
        _count: {
          select: { guests: true, wishes: true },
        },
      },
    });
    if (!wedding) {
      throw new NotFoundException('الدعوة غير موجودة');
    }
    return wedding;
  }

  async getAnalytics() {
    const [weddings, guestStats, wishStats] = await Promise.all([
      this.prisma.wedding.findMany({
        include: {
          package: { select: { id: true, slug: true, nameAr: true } },
          _count: { select: { guests: true, wishes: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.guest.groupBy({
        by: ['rsvpStatus'],
        _count: { _all: true },
        _sum: { rsvpHeadcount: true },
      }),
      this.prisma.wish.groupBy({
        by: ['isApproved'],
        _count: { _all: true },
      }),
    ]);

    let totalRevenueEgp = 0;
    let totalAgreedEgp = 0;
    const revenueByPackageMap = new Map<
      string,
      { packageId: string; nameAr: string; count: number; revenueEgp: number }
    >();
    const byPaymentStatus: Record<string, number> = {
      PENDING: 0,
      PAID: 0,
      PARTIAL: 0,
      COMPED: 0,
      REFUNDED: 0,
    };

    for (const w of weddings) {
      byPaymentStatus[w.paymentStatus] =
        (byPaymentStatus[w.paymentStatus] || 0) + 1;
      const paid =
        w.paymentStatus === PaymentStatus.PAID ||
        w.paymentStatus === PaymentStatus.PARTIAL
          ? Number(w.amountPaidEgp)
          : 0;
      totalRevenueEgp += paid;
      if (
        w.paymentStatus !== PaymentStatus.COMPED &&
        w.paymentStatus !== PaymentStatus.REFUNDED
      ) {
        totalAgreedEgp +=
          w.agreedPriceEgp !== null && w.agreedPriceEgp !== undefined
            ? Number(w.agreedPriceEgp)
            : 0;
      }

      const pkgEntry = revenueByPackageMap.get(w.packageId) || {
        packageId: w.packageId,
        nameAr: w.package.nameAr,
        count: 0,
        revenueEgp: 0,
      };
      pkgEntry.count += 1;
      pkgEntry.revenueEgp += paid;
      revenueByPackageMap.set(w.packageId, pkgEntry);
    }

    let confirmedGuests = 0;
    let confirmedHeadcount = 0;
    let declinedGuests = 0;
    let pendingGuests = 0;
    for (const row of guestStats) {
      if (row.rsvpStatus === 'CONFIRMED') {
        confirmedGuests = row._count._all;
        confirmedHeadcount = row._sum.rsvpHeadcount || 0;
      } else if (row.rsvpStatus === 'DECLINED') {
        declinedGuests = row._count._all;
      } else if (row.rsvpStatus === 'PENDING') {
        pendingGuests = row._count._all;
      }
    }

    let approvedWishes = 0;
    let pendingWishes = 0;
    for (const row of wishStats) {
      if (row.isApproved) approvedWishes = row._count._all;
      else pendingWishes = row._count._all;
    }

    return {
      totalWeddings: weddings.length,
      publishedWeddings: weddings.filter((w) => w.isPublished).length,
      demoWeddings: weddings.filter((w) => w.isDemoShowcase).length,
      totalGuests: confirmedGuests + declinedGuests + pendingGuests,
      confirmedGuests,
      confirmedHeadcount,
      declinedGuests,
      pendingGuests,
      totalWishes: approvedWishes + pendingWishes,
      approvedWishes,
      pendingWishes,
      totalRevenueEgp,
      totalAgreedEgp,
      remainingBalanceEgp: Math.max(0, totalAgreedEgp - totalRevenueEgp),
      byPaymentStatus,
      revenueByPackage: Array.from(revenueByPackageMap.values()),
      recentWeddings: weddings.slice(0, 6).map((w) => ({
        id: w.id,
        slug: w.slug,
        groomNameAr: w.groomNameAr,
        brideNameAr: w.brideNameAr,
        eventDateIso: w.eventDateIso.toISOString(),
        paymentStatus: w.paymentStatus,
        amountPaidEgp: Number(w.amountPaidEgp),
        packageNameAr: w.package.nameAr,
        guestsCount: w._count.guests,
        isPublished: w.isPublished,
        isDemoShowcase: w.isDemoShowcase,
      })),
    };
  }

  async getSettings() {
    const settings = await this.prisma.platformSettings.findUnique({
      where: { id: 'default' },
    });
    if (!settings) {
      throw new NotFoundException('إعدادات المنصة غير مهيأة');
    }
    return serializePlatformSettingsPublic(settings);
  }

  async updateSettings(dto: z.infer<typeof UpdatePlatformSettingsSchema>) {
    const normalizedWhatsapp = dto.supportWhatsapp
      ? normalizePhone(dto.supportWhatsapp) || dto.supportWhatsapp
      : undefined;

    const updated = await this.prisma.platformSettings.update({
      where: { id: 'default' },
      data: {
        brandNameAr: dto.brandNameAr,
        brandNameEn: dto.brandNameEn,
        taglineAr: dto.taglineAr,
        taglineEn: dto.taglineEn,
        supportWhatsapp: normalizedWhatsapp,
        supportEmail: dto.supportEmail,
        instagramUrl: dto.instagramUrl,
        tiktokUrl: dto.tiktokUrl,
        heroTitleAr: dto.heroTitleAr,
        heroSubtitleAr: dto.heroSubtitleAr,
        defaultDemoWeddingSlug: dto.defaultDemoWeddingSlug,
        homeMode: dto.homeMode,
        announcementAr: dto.announcementAr,
      },
    });
    return serializePlatformSettingsPublic(updated);
  }

  async listWeddings(filters?: {
    search?: string;
    packageId?: string;
    paymentStatus?: PaymentStatus;
    isPublished?: boolean;
    isDemoShowcase?: boolean;
  }) {
    const where: Prisma.WeddingWhereInput = {};
    if (filters?.packageId) where.packageId = filters.packageId;
    if (filters?.paymentStatus) where.paymentStatus = filters.paymentStatus;
    if (filters?.isPublished !== undefined) where.isPublished = filters.isPublished;
    if (filters?.isDemoShowcase !== undefined) {
      where.isDemoShowcase = filters.isDemoShowcase;
    }
    if (filters?.search?.trim()) {
      const q = filters.search.trim();
      where.OR = [
        { slug: { contains: q, mode: 'insensitive' } },
        { groomNameAr: { contains: q, mode: 'insensitive' } },
        { brideNameAr: { contains: q, mode: 'insensitive' } },
        { groomNameEn: { contains: q, mode: 'insensitive' } },
        { brideNameEn: { contains: q, mode: 'insensitive' } },
        { clientName: { contains: q, mode: 'insensitive' } },
        { clientPhone: { contains: q, mode: 'insensitive' } },
      ];
    }

    const weddings = await this.prisma.wedding.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        theme: true,
        package: {
          include: {
            packageThemes: { select: { themeId: true } },
          },
        },
        _count: {
          select: { guests: true, wishes: true },
        },
      },
    });

    return weddings.map((w) =>
      this.sanitizeWeddingRow(w as never, {
        guests: w._count.guests,
        wishes: w._count.wishes,
      }),
    );
  }

  async getWeddingById(id: string) {
    const wedding = await this.findWeddingWithRelationsOrThrow(id);
    return this.sanitizeWeddingRow(wedding as never, {
      guests: wedding._count.guests,
      wishes: wedding._count.wishes,
    });
  }

  async createWedding(dto: z.infer<typeof CreateWeddingAdminSchema>) {
    assertUnreservedSlug(dto.slug);
    const existingSlug = await this.prisma.wedding.findUnique({
      where: { slug: dto.slug },
    });
    if (existingSlug) {
      throw new ConflictException(`الرابط (${dto.slug}) مستخدم لحفل آخر`);
    }

    const lookupHash = this.authService.computePasswordLookupHash(dto.password);
    const existingPass = await this.prisma.wedding.findUnique({
      where: { passwordLookupHash: lookupHash },
    });
    if (existingPass) {
      throw new ConflictException(
        'كلمة المرور مستخدمة لحفل آخر، يرجى اختيار كلمة مرور فريدة',
      );
    }

    const [pkg, theme] = await Promise.all([
      this.prisma.package.findUnique({ where: { id: dto.packageId } }),
      this.prisma.theme.findUnique({ where: { id: dto.themeId } }),
    ]);
    if (!pkg) throw new NotFoundException('الباقة المحددة غير موجودة');
    if (!theme) throw new NotFoundException('الثيم المحدد غير موجود');

    const coords = parseGoogleMapsCoords(dto.googleMapsUrl);
    const venueLat = dto.venueLat ?? coords?.lat ?? null;
    const venueLng = dto.venueLng ?? coords?.lng ?? null;

    const monogram =
      dto.monogram ||
      `${dto.groomNameEn.charAt(0).toUpperCase()} & ${dto.brideNameEn.charAt(0).toUpperCase()}`;

    const effectiveFeatures = computeEffectiveFeatures(
      PackageFeaturesSchema.parse(pkg.features),
      dto.featureOverrides ?? null,
    );

    const initialIntroStyle =
      dto.defaultIntroStyle !== 'floral' && !effectiveFeatures.allIntroStyles
        ? 'floral'
        : dto.defaultIntroStyle;

    const initialEffectsConfig = {
      ...DEFAULT_EFFECTS_CONFIG,
      fallingRosesEnabled: effectiveFeatures.fallingRosesEffect,
      bottomConfettiEnabled: effectiveFeatures.confettiEffect,
      bottomConfettiAutoOnCover: effectiveFeatures.confettiEffect,
      bottomConfettiOnOpen: effectiveFeatures.confettiEffect,
      popSoundEnabled: effectiveFeatures.popSoundEffect,
    };

    const initialSectionVisibility = {
      ...DEFAULT_SECTION_VISIBILITY,
      poetry: effectiveFeatures.poetrySection,
      gallery: effectiveFeatures.photoGallery,
    };

    const passwordHash = await this.authService.hashPassword(dto.password);
    const defaultContent = {
      ...DEFAULT_AHMED_REHAM_CONTENT,
      familiesText: `يتشرف ${dto.groomFamilyAr} و${dto.brideFamilyAr} بدعوة سيادتكم لحضور حفل زفاف نجليهما ومشاركتهما هذه الليلة السعيدة.`,
      gallery: [],
      rsvp: {
        ...DEFAULT_AHMED_REHAM_CONTENT.rsvp,
        whatsappNumber: dto.clientPhone
          ? normalizePhone(dto.clientPhone) || '201000000000'
          : '201000000000',
      },
    };

    const created = await this.prisma.wedding.create({
      data: {
        slug: dto.slug,
        packageId: dto.packageId,
        themeId: dto.themeId,
        groomNameAr: dto.groomNameAr,
        brideNameAr: dto.brideNameAr,
        groomNameEn: dto.groomNameEn,
        brideNameEn: dto.brideNameEn,
        groomFamilyAr: dto.groomFamilyAr,
        groomFamilyEn: dto.groomFamilyEn,
        brideFamilyAr: dto.brideFamilyAr,
        brideFamilyEn: dto.brideFamilyEn,
        monogram,
        nameLanguage: dto.nameLanguage,
        defaultIntroStyle: initialIntroStyle,
        eventDateIso: new Date(dto.eventDateIso),
        venueName: dto.venueName,
        venueArea: dto.venueArea,
        googleMapsUrl: dto.googleMapsUrl,
        venueLat,
        venueLng,
        videoUrl: dto.videoUrl ?? null,
        videoPosterUrl: dto.videoPosterUrl ?? null,
        musicUrl: dto.musicUrl ?? '/assets/demo-music.wav',
        audioMode: dto.audioMode,
        effectsConfig: initialEffectsConfig as unknown as Prisma.InputJsonValue,
        sectionOrder: DEFAULT_SECTION_ORDER as unknown as Prisma.InputJsonValue,
        sectionVisibility:
          initialSectionVisibility as unknown as Prisma.InputJsonValue,
        contentConfig: defaultContent as unknown as Prisma.InputJsonValue,
        themeOverrides: dto.themeOverrides
          ? (dto.themeOverrides as unknown as Prisma.InputJsonValue)
          : Prisma.JsonNull,
        featureOverrides: dto.featureOverrides
          ? (dto.featureOverrides as unknown as Prisma.InputJsonValue)
          : Prisma.JsonNull,
        clientName: dto.clientName ?? null,
        clientPhone: dto.clientPhone ?? null,
        clientEmail: dto.clientEmail ?? null,
        paymentStatus: dto.paymentStatus,
        agreedPriceEgp:
          dto.agreedPriceEgp !== undefined && dto.agreedPriceEgp !== null
            ? new Prisma.Decimal(dto.agreedPriceEgp.toFixed(2))
            : new Prisma.Decimal(Number(pkg.priceEgp).toFixed(2)),
        amountPaidEgp: new Prisma.Decimal(dto.amountPaidEgp.toFixed(2)),
        expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
        internalNotes: dto.internalNotes ?? null,
        isPublished: dto.isPublished,
        isDemoShowcase: dto.isDemoShowcase,
        passwordHash,
        passwordLookupHash: lookupHash,
      },
      include: {
        theme: true,
        package: {
          include: { packageThemes: { select: { themeId: true } } },
        },
        _count: { select: { guests: true, wishes: true } },
      },
    });

    return this.sanitizeWeddingRow(created as never, {
      guests: created._count.guests,
      wishes: created._count.wishes,
    });
  }

  async updateWedding(id: string, dto: z.infer<typeof UpdateWeddingAdminSchema>) {
    const current = await this.findWeddingWithRelationsOrThrow(id);

    const slugChanged = Boolean(dto.slug && dto.slug !== current.slug);
    if (dto.slug && slugChanged) {
      assertUnreservedSlug(dto.slug);
      const slugTaken = await this.prisma.wedding.findUnique({
        where: { slug: dto.slug },
      });
      if (slugTaken) {
        throw new ConflictException(`الرابط (${dto.slug}) مستخدم لحفل آخر`);
      }
    }

    const coords =
      dto.googleMapsUrl && dto.venueLat === undefined && dto.venueLng === undefined
        ? parseGoogleMapsCoords(dto.googleMapsUrl)
        : null;

    const mergedEffects = dto.effectsConfig
      ? EffectsConfigSchema.parse({
          ...(current.effectsConfig as Record<string, unknown>),
          ...dto.effectsConfig,
        })
      : undefined;

    const mergedVisibility = dto.sectionVisibility
      ? SectionVisibilitySchema.parse({
          ...(current.sectionVisibility as Record<string, unknown>),
          ...dto.sectionVisibility,
        })
      : undefined;

    const existingContent = WeddingContentConfigSchema.parse(
      current.contentConfig,
    );
    const mergedContent = dto.contentConfig
      ? mergeWeddingContentConfig(existingContent, dto.contentConfig)
      : undefined;

    const updated = await this.prisma.wedding.update({
      where: { id },
      data: {
        slug: dto.slug,
        packageId: dto.packageId,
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
        featureOverrides:
          dto.featureOverrides === null
            ? Prisma.JsonNull
            : dto.featureOverrides
              ? (dto.featureOverrides as unknown as Prisma.InputJsonValue)
              : undefined,
        clientName: dto.clientName,
        clientPhone: dto.clientPhone,
        clientEmail: dto.clientEmail,
        paymentStatus: dto.paymentStatus,
        agreedPriceEgp:
          dto.agreedPriceEgp === null
            ? null
            : dto.agreedPriceEgp !== undefined
              ? new Prisma.Decimal(dto.agreedPriceEgp.toFixed(2))
              : undefined,
        amountPaidEgp:
          dto.amountPaidEgp !== undefined
            ? new Prisma.Decimal(dto.amountPaidEgp.toFixed(2))
            : undefined,
        expiresAt:
          dto.expiresAt === null
            ? null
            : dto.expiresAt
              ? new Date(dto.expiresAt)
              : undefined,
        internalNotes: dto.internalNotes,
        isPublished: dto.isPublished,
        isDemoShowcase: dto.isDemoShowcase,
      },
      include: {
        theme: true,
        package: {
          include: { packageThemes: { select: { themeId: true } } },
        },
        _count: { select: { guests: true, wishes: true } },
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

    return this.sanitizeWeddingRow(updated as never, {
      guests: updated._count.guests,
      wishes: updated._count.wishes,
    });
  }

  async deleteWedding(id: string) {
    await this.findWeddingWithRelationsOrThrow(id);
    await this.prisma.wedding.delete({ where: { id } });
    return { ok: true, id };
  }

  async resetWeddingPassword(id: string, newPassword: string) {
    await this.findWeddingWithRelationsOrThrow(id);
    return this.authService.changeWeddingPassword(
      id,
      newPassword,
      undefined,
      true,
    );
  }

  async impersonateWedding(id: string) {
    const wedding = await this.findWeddingWithRelationsOrThrow(id);
    const token = await this.authService.issueImpersonationToken({
      id: wedding.id,
      slug: wedding.slug,
    });
    return {
      token,
      wedding: {
        id: wedding.id,
        slug: wedding.slug,
        groomNameAr: wedding.groomNameAr,
        brideNameAr: wedding.brideNameAr,
      },
    };
  }
}
