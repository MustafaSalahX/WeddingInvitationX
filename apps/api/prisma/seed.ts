import 'dotenv/config';
import * as crypto from 'node:crypto';
import * as bcrypt from 'bcryptjs';
import { Prisma, PrismaClient } from '@prisma/client';
import {
  DEFAULT_AHMED_REHAM_WEDDING,
  DEFAULT_DEMO_GUESTS,
  DEFAULT_DEMO_WISHES,
  DEFAULT_PACKAGES,
  DEFAULT_PLATFORM_SETTINGS,
  DEFAULT_THEMES,
} from '@re/shared';

const prisma = new PrismaClient();

function computePasswordLookupHash(password: string): string {
  const secret =
    process.env.PASSWORD_LOOKUP_SECRET ||
    process.env.JWT_SECRET ||
    'dev-jwt-secret-change-in-production';
  return crypto.createHmac('sha256', secret).update(password).digest('hex');
}

async function main() {
  const superAdminInitialPassword =
    process.env.SUPER_ADMIN_INITIAL_PASSWORD || 'SuperAdmin!ChangeMe2026';
  const defaultWeddingInitialPassword =
    process.env.DEFAULT_WEDDING_INITIAL_PASSWORD || 'AhmedReham!2026';

  const superAdminPasswordHash = await bcrypt.hash(superAdminInitialPassword, 12);

  // 1. PlatformSettings (idempotent upsert; preserves rotated password hash if already set)
  const existingSettings = await prisma.platformSettings.findUnique({
    where: { id: 'default' },
  });

  if (!existingSettings) {
    await prisma.platformSettings.create({
      data: {
        id: 'default',
        brandNameAr: DEFAULT_PLATFORM_SETTINGS.brandNameAr,
        brandNameEn: DEFAULT_PLATFORM_SETTINGS.brandNameEn,
        taglineAr: DEFAULT_PLATFORM_SETTINGS.taglineAr,
        taglineEn: DEFAULT_PLATFORM_SETTINGS.taglineEn,
        supportWhatsapp: DEFAULT_PLATFORM_SETTINGS.supportWhatsapp,
        supportEmail: DEFAULT_PLATFORM_SETTINGS.supportEmail,
        instagramUrl: DEFAULT_PLATFORM_SETTINGS.instagramUrl,
        tiktokUrl: DEFAULT_PLATFORM_SETTINGS.tiktokUrl,
        heroTitleAr: DEFAULT_PLATFORM_SETTINGS.heroTitleAr,
        heroSubtitleAr: DEFAULT_PLATFORM_SETTINGS.heroSubtitleAr,
        defaultDemoWeddingSlug: DEFAULT_PLATFORM_SETTINGS.defaultDemoWeddingSlug,
        homeMode: DEFAULT_PLATFORM_SETTINGS.homeMode,
        announcementAr: DEFAULT_PLATFORM_SETTINGS.announcementAr,
        superAdminPasswordHash,
      },
    });
  } else {
    await prisma.platformSettings.update({
      where: { id: 'default' },
      data: {
        brandNameAr: existingSettings.brandNameAr || DEFAULT_PLATFORM_SETTINGS.brandNameAr,
        brandNameEn: existingSettings.brandNameEn || DEFAULT_PLATFORM_SETTINGS.brandNameEn,
      },
    });
  }

  // 2. Themes (idempotent upsert by slug)
  const themeIdByPresetId = new Map<string, string>();
  for (const preset of DEFAULT_THEMES) {
    const theme = await prisma.theme.upsert({
      where: { slug: preset.slug },
      update: {
        nameAr: preset.nameAr,
        nameEn: preset.nameEn,
        descriptionAr: preset.descriptionAr,
        descriptionEn: preset.descriptionEn,
        previewImageUrl: preset.previewImageUrl,
        isBuiltIn: true,
        sortOrder: preset.sortOrder,
        config: preset.config as unknown as Prisma.InputJsonValue,
      },
      create: {
        id: preset.id,
        slug: preset.slug,
        nameAr: preset.nameAr,
        nameEn: preset.nameEn,
        descriptionAr: preset.descriptionAr,
        descriptionEn: preset.descriptionEn,
        previewImageUrl: preset.previewImageUrl,
        isBuiltIn: true,
        isActive: preset.isActive,
        sortOrder: preset.sortOrder,
        config: preset.config as unknown as Prisma.InputJsonValue,
      },
    });
    themeIdByPresetId.set(preset.id, theme.id);
  }

  // 3. Packages & PackageTheme links
  const packageIdBySlug = new Map<string, string>();
  for (const pkg of DEFAULT_PACKAGES) {
    const savedPkg = await prisma.package.upsert({
      where: { slug: pkg.slug },
      update: {
        nameAr: pkg.nameAr,
        nameEn: pkg.nameEn,
        descriptionAr: pkg.descriptionAr,
        descriptionEn: pkg.descriptionEn,
        priceEgp: new Prisma.Decimal(pkg.priceEgp.toFixed(2)),
        billingLabelAr: pkg.billingLabelAr,
        badgeTextAr: pkg.badgeTextAr,
        isFeatured: pkg.isFeatured,
        isActive: pkg.isActive,
        sortOrder: pkg.sortOrder,
        features: pkg.features as unknown as Prisma.InputJsonValue,
      },
      create: {
        id: pkg.id,
        slug: pkg.slug,
        nameAr: pkg.nameAr,
        nameEn: pkg.nameEn,
        descriptionAr: pkg.descriptionAr,
        descriptionEn: pkg.descriptionEn,
        priceEgp: new Prisma.Decimal(pkg.priceEgp.toFixed(2)),
        billingLabelAr: pkg.billingLabelAr,
        badgeTextAr: pkg.badgeTextAr,
        isFeatured: pkg.isFeatured,
        isActive: pkg.isActive,
        sortOrder: pkg.sortOrder,
        features: pkg.features as unknown as Prisma.InputJsonValue,
      },
    });
    packageIdBySlug.set(pkg.slug, savedPkg.id);

    for (const presetThemeId of pkg.allowedThemeIds || []) {
      const realThemeId = themeIdByPresetId.get(presetThemeId) ?? presetThemeId;
      await prisma.packageTheme.upsert({
        where: {
          packageId_themeId: {
            packageId: savedPkg.id,
            themeId: realThemeId,
          },
        },
        update: {},
        create: {
          packageId: savedPkg.id,
          themeId: realThemeId,
        },
      });
    }
  }

  // 4. Demo Wedding: ahmed-reham
  const royalVipPackageId =
    packageIdBySlug.get('royal-vip') || DEFAULT_PACKAGES[2].id;
  const bohoThemeId =
    themeIdByPresetId.get('theme-boho-ivory-silk') || DEFAULT_THEMES[0].id;

  const weddingPasswordHash = await bcrypt.hash(defaultWeddingInitialPassword, 12);
  const weddingLookupHash = computePasswordLookupHash(defaultWeddingInitialPassword);

  const demo = DEFAULT_AHMED_REHAM_WEDDING;
  const existingWedding = await prisma.wedding.findUnique({
    where: { slug: demo.slug },
  });

  const wedding = existingWedding
    ? await prisma.wedding.update({
        where: { slug: demo.slug },
        data: {
          isDemoShowcase: true,
          isPublished: true,
        },
      })
    : await prisma.wedding.create({
        data: {
          id: demo.id,
          slug: demo.slug,
          packageId: royalVipPackageId,
          themeId: bohoThemeId,
          groomNameAr: demo.groomNameAr,
          brideNameAr: demo.brideNameAr,
          groomNameEn: demo.groomNameEn,
          brideNameEn: demo.brideNameEn,
          groomFamilyAr: demo.groomFamilyAr,
          groomFamilyEn: demo.groomFamilyEn,
          brideFamilyAr: demo.brideFamilyAr,
          brideFamilyEn: demo.brideFamilyEn,
          monogram: demo.monogram,
          nameLanguage: demo.nameLanguage,
          defaultIntroStyle: demo.defaultIntroStyle,
          eventDateIso: new Date(demo.eventDateIso),
          venueName: demo.venueName,
          venueArea: demo.venueArea,
          googleMapsUrl: demo.googleMapsUrl,
          venueLat: demo.venueLat,
          venueLng: demo.venueLng,
          videoUrl: demo.videoUrl,
          videoPosterUrl: demo.videoPosterUrl,
          musicUrl: demo.musicUrl,
          audioMode: demo.audioMode,
          effectsConfig: demo.effectsConfig as unknown as Prisma.InputJsonValue,
          sectionOrder: demo.sectionOrder as unknown as Prisma.InputJsonValue,
          sectionVisibility: demo.sectionVisibility as unknown as Prisma.InputJsonValue,
          contentConfig: demo.contentConfig as unknown as Prisma.InputJsonValue,
          themeOverrides: Prisma.JsonNull,
          featureOverrides: Prisma.JsonNull,
          clientName: 'أحمد & ريهام (Demo)',
          clientPhone: '201000000000',
          paymentStatus: 'COMPED',
          amountPaidEgp: new Prisma.Decimal('0.00'),
          internalNotes: 'Seeded flagship demo wedding showcase',
          isPublished: true,
          isDemoShowcase: true,
          passwordHash: weddingPasswordHash,
          passwordLookupHash: weddingLookupHash,
        },
      });

  // 5. Sample Guests (5 guests)
  for (const guest of DEFAULT_DEMO_GUESTS) {
    await prisma.guest.upsert({
      where: {
        weddingId_inviteCode: {
          weddingId: wedding.id,
          inviteCode: guest.inviteCode,
        },
      },
      update: {},
      create: {
        id: `${wedding.id}-${guest.inviteCode.toLowerCase()}`,
        weddingId: wedding.id,
        inviteCode: guest.inviteCode,
        displayName: guest.displayName,
        plusOnesAllowed: guest.plusOnesAllowed,
        groupTag: guest.groupTag,
        rsvpStatus: guest.rsvpStatus,
        rsvpHeadcount: guest.rsvpHeadcount,
        rsvpMessage: guest.rsvpMessage,
        rsvpAt: guest.rsvpAt ? new Date(guest.rsvpAt) : null,
        openedCount: guest.openedCount,
        firstOpenedAt: guest.openedCount > 0 ? new Date() : null,
        lastOpenedAt: guest.openedCount > 0 ? new Date() : null,
      },
    });
  }

  // 6. Sample Wishes (3 approved wishes)
  for (const wish of DEFAULT_DEMO_WISHES) {
    await prisma.wish.upsert({
      where: { id: wish.id },
      update: {},
      create: {
        id: wish.id,
        weddingId: wedding.id,
        guestName: wish.guestName,
        message: wish.message,
        isApproved: true,
        createdAt: new Date(wish.createdAt),
      },
    });
  }

  console.log('Seed completed successfully:', {
    themes: DEFAULT_THEMES.length,
    packages: DEFAULT_PACKAGES.length,
    demoWeddingSlug: wedding.slug,
    guests: DEFAULT_DEMO_GUESTS.length,
    wishes: DEFAULT_DEMO_WISHES.length,
  });
}

main()
  .catch((err) => {
    console.error('Seed error:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
