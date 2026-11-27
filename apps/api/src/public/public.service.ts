import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { GuestGroupTag, RsvpStatus } from '@prisma/client';
import {
  DEFAULT_AHMED_REHAM_WEDDING,
  DEFAULT_PACKAGES,
  DEFAULT_PLATFORM_SETTINGS,
  DEFAULT_THEMES,
  PackageFeaturesSchema,
  SubmitRsvpSchema,
  SubmitWishSchema,
  WeddingContentConfigSchema,
  buildWhatsappUrl,
  computeEffectiveFeatures,
  mergeThemeConfig,
  normalizePhone,
  type GalleryPayload,
  type ResolvedWeddingPayload,
} from '@re/shared';
import * as crypto from 'node:crypto';
import {
  serializePackageEntity,
  serializePlatformSettingsPublic,
  serializePublicGuest,
  serializePublicWish,
  serializeThemeEntity,
  serializeWeddingToResolvedPayload,
} from '../common/serializers';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PublicService {
  constructor(private readonly prisma: PrismaService) {}

  private async getPlatformSettingsPublic() {
    try {
      const settings = await this.prisma.platformSettings.findUnique({
        where: { id: 'default' },
      });
      if (settings) {
        return serializePlatformSettingsPublic(settings);
      }
    } catch {
      // Fallback gracefully when DB is not yet seeded/configured
    }
    return DEFAULT_PLATFORM_SETTINGS;
  }

  private async findPublishedWeddingBySlug(slug: string) {
    const wedding = await this.prisma.wedding.findUnique({
      where: { slug },
      include: {
        theme: true,
        package: {
          include: {
            packageThemes: { select: { themeId: true } },
          },
        },
        wishes: {
          where: { isApproved: true },
          orderBy: { createdAt: 'desc' },
          take: 100,
        },
      },
    });

    if (!wedding || !wedding.isPublished) {
      throw new NotFoundException('الدعوة غير موجودة أو غير منشورة');
    }

    return wedding;
  }

  async getHomePayload() {
    const galleryPayload = await this.getGalleryPayload();
    const platformSettings = galleryPayload.platformSettings;

    try {
      const primaryWedding = await this.prisma.wedding.findUnique({
        where: { slug: platformSettings.defaultDemoWeddingSlug },
        include: {
          theme: true,
          package: {
            include: { packageThemes: { select: { themeId: true } } },
          },
          wishes: {
            where: { isApproved: true },
            orderBy: { createdAt: 'desc' },
            take: 50,
          },
        },
      });

      const demoWedding: ResolvedWeddingPayload =
        primaryWedding && primaryWedding.isPublished
          ? serializeWeddingToResolvedPayload(primaryWedding as never, {
              wishes: primaryWedding.wishes,
            })
          : DEFAULT_AHMED_REHAM_WEDDING;

      return {
        platformSettings,
        homeMode: platformSettings.homeMode,
        primaryWeddingSlug: platformSettings.defaultDemoWeddingSlug,
        wedding:
          platformSettings.homeMode === 'primary_wedding' ? demoWedding : null,
        gallery: galleryPayload,
        featuredPackages: galleryPayload.packages,
        themes: galleryPayload.themes,
        demoWedding,
      };
    } catch {
      return {
        platformSettings,
        homeMode: platformSettings.homeMode,
        primaryWeddingSlug: platformSettings.defaultDemoWeddingSlug,
        wedding:
          platformSettings.homeMode === 'primary_wedding'
            ? DEFAULT_AHMED_REHAM_WEDDING
            : null,
        gallery: galleryPayload,
        featuredPackages: galleryPayload.packages,
        themes: galleryPayload.themes,
        demoWedding: DEFAULT_AHMED_REHAM_WEDDING,
      };
    }
  }

  async getGalleryPayload(): Promise<GalleryPayload> {
    const platformSettings = await this.getPlatformSettingsPublic();

    try {
      const [themes, packages, demoWeddings] = await Promise.all([
        this.prisma.theme.findMany({
          where: { isActive: true },
          orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
        }),
        this.prisma.package.findMany({
          where: { isActive: true },
          orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
          include: { packageThemes: { select: { themeId: true } } },
        }),
        this.prisma.wedding.findMany({
          where: { isPublished: true, isDemoShowcase: true },
          orderBy: { createdAt: 'asc' },
          include: { theme: true },
        }),
      ]);

      return {
        themes:
          themes.length > 0 ? themes.map(serializeThemeEntity) : DEFAULT_THEMES,
        packages:
          packages.length > 0
            ? packages.map(serializePackageEntity)
            : DEFAULT_PACKAGES,
        demoWeddings:
          demoWeddings.length > 0
            ? demoWeddings.map((w) => ({
                id: w.id,
                slug: w.slug,
                groomNameAr: w.groomNameAr,
                brideNameAr: w.brideNameAr,
                groomNameEn: w.groomNameEn,
                brideNameEn: w.brideNameEn,
                monogram: w.monogram,
                eventDateIso: w.eventDateIso.toISOString(),
                venueName: w.venueName,
                venueArea: w.venueArea,
                videoPosterUrl: w.videoPosterUrl,
                defaultIntroStyle: w.defaultIntroStyle as
                  | 'floral'
                  | 'envelope'
                  | 'giftbox',
                theme: serializeThemeEntity(w.theme),
              }))
            : [
                {
                  id: DEFAULT_AHMED_REHAM_WEDDING.id,
                  slug: DEFAULT_AHMED_REHAM_WEDDING.slug,
                  groomNameAr: DEFAULT_AHMED_REHAM_WEDDING.groomNameAr,
                  brideNameAr: DEFAULT_AHMED_REHAM_WEDDING.brideNameAr,
                  groomNameEn: DEFAULT_AHMED_REHAM_WEDDING.groomNameEn,
                  brideNameEn: DEFAULT_AHMED_REHAM_WEDDING.brideNameEn,
                  monogram: DEFAULT_AHMED_REHAM_WEDDING.monogram,
                  eventDateIso: DEFAULT_AHMED_REHAM_WEDDING.eventDateIso,
                  venueName: DEFAULT_AHMED_REHAM_WEDDING.venueName,
                  venueArea: DEFAULT_AHMED_REHAM_WEDDING.venueArea,
                  videoPosterUrl: DEFAULT_AHMED_REHAM_WEDDING.videoPosterUrl,
                  defaultIntroStyle:
                    DEFAULT_AHMED_REHAM_WEDDING.defaultIntroStyle,
                  theme: DEFAULT_AHMED_REHAM_WEDDING.theme,
                },
              ],
        platformSettings,
      };
    } catch {
      return {
        themes: DEFAULT_THEMES,
        packages: DEFAULT_PACKAGES,
        demoWeddings: [
          {
            id: DEFAULT_AHMED_REHAM_WEDDING.id,
            slug: DEFAULT_AHMED_REHAM_WEDDING.slug,
            groomNameAr: DEFAULT_AHMED_REHAM_WEDDING.groomNameAr,
            brideNameAr: DEFAULT_AHMED_REHAM_WEDDING.brideNameAr,
            groomNameEn: DEFAULT_AHMED_REHAM_WEDDING.groomNameEn,
            brideNameEn: DEFAULT_AHMED_REHAM_WEDDING.brideNameEn,
            monogram: DEFAULT_AHMED_REHAM_WEDDING.monogram,
            eventDateIso: DEFAULT_AHMED_REHAM_WEDDING.eventDateIso,
            venueName: DEFAULT_AHMED_REHAM_WEDDING.venueName,
            venueArea: DEFAULT_AHMED_REHAM_WEDDING.venueArea,
            videoPosterUrl: DEFAULT_AHMED_REHAM_WEDDING.videoPosterUrl,
            defaultIntroStyle: DEFAULT_AHMED_REHAM_WEDDING.defaultIntroStyle,
            theme: DEFAULT_AHMED_REHAM_WEDDING.theme,
          },
        ],
        platformSettings,
      };
    }
  }

  async getWeddingBySlug(slug: string, previewThemeSlug?: string) {
    const wedding = await this.findPublishedWeddingBySlug(slug);
    const resolved = serializeWeddingToResolvedPayload(wedding as never, {
      wishes: wedding.wishes,
    });

    if (previewThemeSlug && wedding.isDemoShowcase) {
      const previewTheme = await this.prisma.theme.findUnique({
        where: { slug: previewThemeSlug },
      });
      if (previewTheme && previewTheme.isActive) {
        const serializedTheme = serializeThemeEntity(previewTheme);
        resolved.theme = serializedTheme;
        resolved.effectiveThemeConfig = mergeThemeConfig(
          serializedTheme.config,
          null,
        );
      }
    }

    return resolved;
  }

  async resolveGuestByCode(
    slug: string,
    code: string,
    previewThemeSlug?: string,
  ): Promise<ResolvedWeddingPayload> {
    const wedding = await this.findPublishedWeddingBySlug(slug);
    const normalizedCode = code.trim();

    let guest = await this.prisma.guest.findUnique({
      where: {
        weddingId_inviteCode: {
          weddingId: wedding.id,
          inviteCode: normalizedCode,
        },
      },
    });

    if (!guest) {
      guest = await this.prisma.guest.findFirst({
        where: {
          weddingId: wedding.id,
          inviteCode: { equals: normalizedCode, mode: 'insensitive' },
        },
      });
    }

    if (!guest) {
      throw new NotFoundException('كود الدعوة غير صالح');
    }

    const now = new Date();
    const updatedGuest = await this.prisma.guest.update({
      where: { id: guest.id },
      data: {
        openedCount: { increment: 1 },
        firstOpenedAt: guest.firstOpenedAt ?? now,
        lastOpenedAt: now,
      },
    });

    const resolvedWedding = serializeWeddingToResolvedPayload(wedding as never, {
      wishes: wedding.wishes,
      guest: updatedGuest,
    });

    if (previewThemeSlug && wedding.isDemoShowcase) {
      const previewTheme = await this.prisma.theme.findUnique({
        where: { slug: previewThemeSlug },
      });
      if (previewTheme && previewTheme.isActive) {
        const serializedTheme = serializeThemeEntity(previewTheme);
        resolvedWedding.theme = serializedTheme;
        resolvedWedding.effectiveThemeConfig = mergeThemeConfig(
          serializedTheme.config,
          null,
        );
      }
    }

    return resolvedWedding;
  }

  async submitRsvp(slug: string, rawBody: unknown) {
    const dto = SubmitRsvpSchema.parse(rawBody);
    const wedding = await this.findPublishedWeddingBySlug(slug);
    const contentConfig = WeddingContentConfigSchema.parse(
      wedding.contentConfig,
    );

    if (!contentConfig.rsvp.enabled) {
      throw new ForbiddenException('تأكيد الحضور غير مفعل حالياً لهذه الدعوة');
    }

    const now = new Date();
    const rsvpStatus =
      dto.status === 'CONFIRMED' ? RsvpStatus.CONFIRMED : RsvpStatus.DECLINED;

    let existingGuest = dto.inviteCode
      ? await this.prisma.guest.findFirst({
          where: {
            weddingId: wedding.id,
            inviteCode: { equals: dto.inviteCode.trim(), mode: 'insensitive' },
          },
        })
      : null;

    if (dto.inviteCode && !existingGuest && contentConfig.rsvp.requireGuestCode) {
      throw new NotFoundException('كود الدعوة غير موجود');
    }

    if (!dto.inviteCode && contentConfig.rsvp.requireGuestCode) {
      throw new BadRequestException('يرجى استخدام رابط دعوتك الشخصي لتأكيد الحضور');
    }

    const normalizedPhone = dto.guestPhone
      ? normalizePhone(dto.guestPhone) || dto.guestPhone.trim()
      : null;

    if (!existingGuest && normalizedPhone) {
      existingGuest = await this.prisma.guest.findFirst({
        where: { weddingId: wedding.id, phone: normalizedPhone },
      });
    }

    const maxCompanions = existingGuest
      ? existingGuest.plusOnesAllowed + 1
      : contentConfig.rsvp.maxGuestsPerInvite;
    const headcount =
      rsvpStatus === RsvpStatus.CONFIRMED
        ? Math.max(1, Math.min(dto.headcount, maxCompanions))
        : 0;

    let savedGuest;
    if (existingGuest) {
      savedGuest = await this.prisma.guest.update({
        where: { id: existingGuest.id },
        data: {
          displayName: dto.guestName || existingGuest.displayName,
          phone: normalizedPhone ?? existingGuest.phone,
          rsvpStatus,
          rsvpHeadcount: headcount,
          rsvpMessage: dto.message ?? existingGuest.rsvpMessage,
          rsvpAt: now,
        },
      });
    } else {
      const generatedCode = `RSVP-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
      savedGuest = await this.prisma.guest.create({
        data: {
          weddingId: wedding.id,
          inviteCode: generatedCode,
          displayName: dto.guestName,
          phone: normalizedPhone,
          plusOnesAllowed: Math.max(0, headcount - 1),
          groupTag: GuestGroupTag.OTHER,
          rsvpStatus,
          rsvpHeadcount: headcount,
          rsvpMessage: dto.message ?? null,
          rsvpAt: now,
        },
      });
    }

    const statusText =
      rsvpStatus === RsvpStatus.CONFIRMED
        ? `تأكيد حضور (${headcount} فرد)`
        : 'اعتذار مع خالص التمنيات';
    const whatsappMsg = [
      `تحية طيبة لحفل زفاف ${wedding.groomNameAr} و ${wedding.brideNameAr}`,
      `الاسم: ${savedGuest.displayName}`,
      `الحالة: ${statusText}`,
      dto.message ? `التهنئة: ${dto.message}` : null,
    ]
      .filter(Boolean)
      .join('\n');

    return {
      guest: serializePublicGuest(savedGuest),
      whatsappUrl: buildWhatsappUrl(
        contentConfig.rsvp.whatsappNumber,
        whatsappMsg,
      ),
    };
  }

  async submitWish(slug: string, rawBody: unknown) {
    const dto = SubmitWishSchema.parse(rawBody);
    const wedding = await this.findPublishedWeddingBySlug(slug);
    const contentConfig = WeddingContentConfigSchema.parse(
      wedding.contentConfig,
    );
    const effectiveFeatures = computeEffectiveFeatures(
      PackageFeaturesSchema.parse(wedding.package.features),
      wedding.featureOverrides as Record<string, unknown> | null,
    );

    if (
      !effectiveFeatures.guestWishesWall ||
      !contentConfig.wishes.enabled ||
      !contentConfig.wishes.allowPublicSubmission
    ) {
      throw new ForbiddenException('حائط التهاني غير متاح للإرسال حالياً');
    }

    const guest = dto.inviteCode
      ? await this.prisma.guest.findFirst({
          where: {
            weddingId: wedding.id,
            inviteCode: { equals: dto.inviteCode.trim(), mode: 'insensitive' },
          },
          select: { id: true },
        })
      : null;

    const isApproved = !contentConfig.wishes.requireModeration;
    const created = await this.prisma.wish.create({
      data: {
        weddingId: wedding.id,
        guestId: guest?.id ?? null,
        guestName: dto.guestName,
        message: dto.message,
        isApproved,
      },
    });

    return {
      wish: serializePublicWish(created),
      isApproved: created.isApproved,
      pendingModeration: !created.isApproved,
      pendingApproval: !created.isApproved,
    };
  }

  private formatIcsUtc(date: Date): string {
    return date
      .toISOString()
      .replace(/[-:]/g, '')
      .replace(/\.\d{3}Z$/, 'Z');
  }

  private escapeIcsText(value: string): string {
    return value
      .replace(/\\/g, '\\\\')
      .replace(/\r?\n/g, '\\n')
      .replace(/;/g, '\\;')
      .replace(/,/g, '\\,');
  }

  async buildCalendarIcs(slug: string): Promise<string> {
    const wedding = await this.findPublishedWeddingBySlug(slug);
    const start = new Date(wedding.eventDateIso);
    const end = new Date(start.getTime() + 4 * 60 * 60 * 1000);
    const now = new Date();

    const summary = this.escapeIcsText(
      `حفل زفاف ${wedding.groomNameAr} و ${wedding.brideNameAr} | ${wedding.groomNameEn} & ${wedding.brideNameEn}`,
    );
    const location = this.escapeIcsText(
      `${wedding.venueName} - ${wedding.venueArea}`,
    );
    const description = this.escapeIcsText(
      `يسعدنا حضوركم حفل زفاف ${wedding.groomNameAr} و ${wedding.brideNameAr}\nالمكان: ${wedding.venueName} (${wedding.venueArea})\nخريطة جوجل: ${wedding.googleMapsUrl}`,
    );

    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Farhna Luxury Weddings//Wedding Invitation//AR',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      `UID:${wedding.id}@farhna.eg`,
      `DTSTAMP:${this.formatIcsUtc(now)}`,
      `DTSTART:${this.formatIcsUtc(start)}`,
      `DTEND:${this.formatIcsUtc(end)}`,
      `SUMMARY:${summary}`,
      `LOCATION:${location}`,
      `DESCRIPTION:${description}`,
      ...(wedding.venueLat !== null && wedding.venueLng !== null
        ? [`GEO:${wedding.venueLat};${wedding.venueLng}`]
        : []),
      'STATUS:CONFIRMED',
      'END:VEVENT',
      'END:VCALENDAR',
    ];

    return `${lines.join('\r\n')}\r\n`;
  }
}
