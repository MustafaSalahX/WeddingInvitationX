import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MediaAssetType, PaymentStatus } from '@prisma/client';
import { Test } from '@nestjs/testing';
import { DEFAULT_SECTION_ORDER } from '@re/shared';
import type { Response } from 'express';
import { WeddingAdminGuard } from '../src/auth/auth.guards';
import { AuthService, WEDDING_ADMIN_COOKIE } from '../src/auth/auth.service';
import { PrismaService } from '../src/prisma/prisma.service';
import { StorageService } from '../src/storage/storage.service';
import { SuperAdminService } from '../src/super-admin/super-admin.service';
import { WeddingsController } from '../src/weddings/weddings.controller';
import { WeddingsService } from '../src/weddings/weddings.service';
import {
  makePackageRecord,
  makeThemeRecord,
  makeWeddingRecord,
} from './fixtures';

describe('Package Feature Gating & Storage Validation', () => {
  let weddingsService: WeddingsService;
  let weddingsController: WeddingsController;
  let superAdminService: SuperAdminService;
  let storageService: StorageService;
  let prismaMock: any;
  let authServiceMock: any;

  beforeEach(async () => {
    prismaMock = {
      wedding: {
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn().mockResolvedValue({}),
      },
      platformSettings: {
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      package: {
        findUnique: jest.fn(),
      },
      theme: {
        findUnique: jest.fn(),
        findMany: jest.fn().mockResolvedValue([]),
      },
      guest: {
        findMany: jest.fn().mockResolvedValue([]),
      },
      wish: {
        findMany: jest.fn().mockResolvedValue([]),
      },
      mediaAsset: {
        create: jest.fn(),
        findUnique: jest.fn(),
        delete: jest.fn(),
      },
    };

    const configMock = {
      get: jest.fn(() => undefined),
    };

    authServiceMock = {
      computePasswordLookupHash: jest.fn(() => 'lookup-hash'),
      hashPassword: jest.fn(async () => 'bcrypt-hash'),
      issueWeddingToken: jest.fn(async () => 'refreshed-wedding-jwt'),
    };

    const moduleRef = await Test.createTestingModule({
      controllers: [WeddingsController],
      providers: [
        WeddingsService,
        SuperAdminService,
        StorageService,
        { provide: AuthService, useValue: authServiceMock },
        { provide: PrismaService, useValue: prismaMock },
        { provide: ConfigService, useValue: configMock },
      ],
    })
      .overrideGuard(WeddingAdminGuard)
      .useValue({ canActivate: () => true })
      .compile();

    weddingsService = moduleRef.get(WeddingsService);
    weddingsController = moduleRef.get(WeddingsController);
    superAdminService = moduleRef.get(SuperAdminService);
    storageService = moduleRef.get(StorageService);
  });

  it('blocks gated features on Basic package (intro styles, video, overrides, confetti, reorder, disallowed theme)', async () => {
    const basicPkg = makePackageRecord('basic');
    const basicWedding = makeWeddingRecord({
      packageId: basicPkg.id,
      package: basicPkg,
    });
    prismaMock.wedding.findUnique.mockResolvedValue(basicWedding);

    await expect(
      weddingsService.updateMyWedding(basicWedding.id, {
        defaultIntroStyle: 'envelope',
      }),
    ).rejects.toThrow(ForbiddenException);

    await expect(
      weddingsService.updateMyWedding(basicWedding.id, {
        videoUrl: 'https://cdn.example.com/couple.mp4',
      }),
    ).rejects.toThrow(ForbiddenException);

    await expect(
      weddingsService.updateMyWedding(basicWedding.id, {
        themeOverrides: { palette: { bgIvory: '#ffffff' } },
      }),
    ).rejects.toThrow(ForbiddenException);

    await expect(
      weddingsService.updateMyWedding(basicWedding.id, {
        sectionOrder: [...DEFAULT_SECTION_ORDER].reverse(),
      }),
    ).rejects.toThrow(ForbiddenException);

    await expect(
      weddingsService.updateMyWedding(basicWedding.id, {
        effectsConfig: { bottomConfettiEnabled: true },
      }),
    ).rejects.toThrow(ForbiddenException);

    await expect(
      weddingsService.updateMyWedding(basicWedding.id, {
        sectionVisibility: { poetry: true },
      }),
    ).rejects.toThrow(ForbiddenException);

    prismaMock.theme.findUnique.mockResolvedValueOnce(
      makeThemeRecord({ id: 'theme-midnight-champagne-noir', isActive: true }),
    );
    await expect(
      weddingsService.updateMyWedding(basicWedding.id, {
        themeId: 'theme-midnight-champagne-noir',
      }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('honors per-wedding featureOverrides and auto-parses Google Maps coords on update', async () => {
    const basicPkg = makePackageRecord('basic');
    const weddingWithVideoOverride = makeWeddingRecord({
      packageId: basicPkg.id,
      package: basicPkg,
      featureOverrides: { customVideo: true },
    });
    prismaMock.wedding.findUnique.mockResolvedValue(weddingWithVideoOverride);

    const updated = await weddingsService.updateMyWedding(
      weddingWithVideoOverride.id,
      {
        videoUrl: 'https://cdn.example.com/custom-video.mp4',
        googleMapsUrl: 'https://www.google.com/maps/@30.0444,31.2357,15z',
      },
    );

    expect(prismaMock.wedding.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          videoUrl: 'https://cdn.example.com/custom-video.mp4',
          venueLat: 30.0444,
          venueLng: 31.2357,
        }),
      }),
    );
    expect(updated.effectiveFeatures.customVideo).toBe(true);
  });

  it('validates media MIME/size and blocks video uploads for Basic package', async () => {
    expect(() =>
      storageService.validateFileMetadata(
        MediaAssetType.VIDEO,
        'application/exe',
        1024,
      ),
    ).toThrow(BadRequestException);

    expect(() =>
      storageService.validateFileMetadata(
        MediaAssetType.GALLERY_IMAGE,
        'image/jpeg',
        16 * 1024 * 1024,
      ),
    ).toThrow(BadRequestException);

    const basicPkg = makePackageRecord('basic');
    prismaMock.wedding.findUnique.mockResolvedValueOnce(
      makeWeddingRecord({ packageId: basicPkg.id, package: basicPkg }),
    );

    await expect(
      storageService.createSignedUploadUrl({
        weddingId: 'wedding-1',
        assetType: MediaAssetType.VIDEO,
        filename: 'couple.mp4',
        mimeType: 'video/mp4',
        sizeBytes: 1024 * 1024,
      }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('initializes Classic (basic) weddings with gated defaults and preserves impersonatedBySuperAdmin on updateMe', async () => {
    const basicPkg = makePackageRecord('basic');
    const bohoTheme = makeThemeRecord();

    prismaMock.wedding.findUnique
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(null);
    prismaMock.package.findUnique.mockResolvedValueOnce(basicPkg);
    prismaMock.theme.findUnique.mockResolvedValueOnce(bohoTheme);
    prismaMock.wedding.create.mockImplementationOnce(async ({ data }: any) =>
      makeWeddingRecord({
        ...data,
        id: 'wedding-basic-1',
        package: basicPkg,
        theme: bohoTheme,
        _count: { guests: 0, wishes: 0 },
      }),
    );

    const created = await superAdminService.createWedding({
      slug: 'ali-mona',
      packageId: basicPkg.id,
      themeId: bohoTheme.id,
      password: 'AliMona!2026',
      groomNameAr: 'علي',
      brideNameAr: 'منى',
      groomNameEn: 'Ali',
      brideNameEn: 'Mona',
      groomFamilyAr: 'آل علي',
      groomFamilyEn: 'Ali Family',
      brideFamilyAr: 'آل منى',
      brideFamilyEn: 'Mona Family',
      nameLanguage: 'ar',
      defaultIntroStyle: 'envelope',
      eventDateIso: '2026-12-30T19:00:00+02:00',
      venueName: 'قاعة النيل',
      venueArea: 'المعادي — القاهرة',
      googleMapsUrl: 'https://maps.google.com/?q=29.9602,31.2569',
      audioMode: 'music_priority',
      paymentStatus: PaymentStatus.PAID,
      amountPaidEgp: 950,
      isPublished: true,
      isDemoShowcase: false,
    });

    expect(created.defaultIntroStyle).toBe('floral');
    expect(created.effectsConfig.bottomConfettiEnabled).toBe(false);
    expect(created.effectsConfig.popSoundEnabled).toBe(false);
    expect(created.sectionVisibility.poetry).toBe(false);
    expect(created.sectionVisibility.gallery).toBe(false);

    // Now test impersonated Wedding Admin save preserves impersonatedBySuperAdmin: true
    const basicWedding = makeWeddingRecord({
      id: 'wedding-basic-1',
      slug: 'ali-mona',
      packageId: basicPkg.id,
      package: basicPkg,
      effectsConfig: created.effectsConfig,
      sectionVisibility: created.sectionVisibility,
    });
    prismaMock.wedding.findUnique.mockResolvedValue(basicWedding);

    const updated = await weddingsController.updateMe(
      {
        sub: basicWedding.id,
        weddingId: basicWedding.id,
        slug: 'ali-mona',
        role: 'WEDDING_ADMIN',
        impersonatedBySuperAdmin: true,
      },
      {
        venueName: 'قاعة النيل الملكية',
        effectsConfig: created.effectsConfig,
        sectionVisibility: created.sectionVisibility,
      },
    );

    expect(updated.impersonatedBySuperAdmin).toBe(true);
  });

  it('infers MIME from filename, enforces new limits, and calls Supabase createSignedUploadUrl with upsert: true', async () => {
    // MIME inference when browser provides empty or application/octet-stream
    expect(
      storageService.validateFileMetadata(
        MediaAssetType.VIDEO,
        '',
        150 * 1024 * 1024,
        'clip.MOV',
      ),
    ).toBe('video/quicktime');

    expect(
      storageService.validateFileMetadata(
        MediaAssetType.AUDIO,
        'application/octet-stream',
        25 * 1024 * 1024,
        'song.m4a',
      ),
    ).toBe('audio/x-m4a');

    expect(
      storageService.validateFileMetadata(
        MediaAssetType.GALLERY_IMAGE,
        '',
        12 * 1024 * 1024,
        'photo.heic',
      ),
    ).toBe('image/heic');

    // Rejects >200MB video
    expect(() =>
      storageService.validateFileMetadata(
        MediaAssetType.VIDEO,
        'video/mp4',
        201 * 1024 * 1024,
        'huge.mp4',
      ),
    ).toThrow(BadRequestException);

    // Mock Supabase Storage client on StorageService
    const createSignedUploadUrlMock = jest.fn().mockResolvedValue({
      data: { signedUrl: 'https://supabase.test/signed', token: 'tok-123' },
      error: null,
    });
    const getPublicUrlMock = jest.fn((p: string) => ({
      data: { publicUrl: `https://supabase.test/public/${p}` },
    }));
    (storageService as any).supabaseClient = {
      storage: {
        from: jest.fn(() => ({
          createSignedUploadUrl: createSignedUploadUrlMock,
          getPublicUrl: getPublicUrlMock,
        })),
      },
    };

    const prevUrl = process.env.SUPABASE_URL;
    const prevKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    process.env.SUPABASE_URL = 'https://example.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-role-test';

    try {
      const royalWedding = makeWeddingRecord();
      prismaMock.wedding.findUnique.mockResolvedValueOnce(royalWedding);

      const signed = await storageService.createSignedUploadUrl({
        weddingId: royalWedding.id,
        assetType: MediaAssetType.VIDEO,
        filename: 'wedding-clip.mp4',
        mimeType: 'application/octet-stream',
        sizeBytes: 42 * 1024 * 1024,
      });

      expect(createSignedUploadUrlMock).toHaveBeenCalledWith(
        expect.stringContaining(`weddings/${royalWedding.id}/video/`),
        { upsert: true },
      );
      expect(signed.uploadUrl).toBe('https://supabase.test/signed');
      expect(signed.maxBucketUploadMb).toBe(50);
    } finally {
      if (prevUrl === undefined) delete process.env.SUPABASE_URL;
      else process.env.SUPABASE_URL = prevUrl;
      if (prevKey === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY;
      else process.env.SUPABASE_SERVICE_ROLE_KEY = prevKey;
    }
  });

  it('supports dynamic slug updates, validates reserved/duplicate slugs, syncs defaultDemoWeddingSlug, refreshes cookie, and merges videoEdit/posterCrop', async () => {
    const wedding = makeWeddingRecord({ id: 'wedding-1', slug: 'ahmed-reham' });
    prismaMock.wedding.findUnique.mockResolvedValue(wedding);

    // 1. Reserved slug rejected
    await expect(
      weddingsController.updateMe(
        {
          sub: wedding.id,
          weddingId: wedding.id,
          slug: wedding.slug,
          role: 'WEDDING_ADMIN',
        },
        { slug: 'super-admin' },
      ),
    ).rejects.toThrow(BadRequestException);

    // 2. Duplicate slug rejected
    prismaMock.wedding.findUnique
      .mockResolvedValueOnce(wedding)
      .mockResolvedValueOnce({ id: 'other-wedding' });

    await expect(
      weddingsController.updateMe(
        {
          sub: wedding.id,
          weddingId: wedding.id,
          slug: wedding.slug,
          role: 'WEDDING_ADMIN',
        },
        { slug: 'taken-slug' },
      ),
    ).rejects.toThrow(ConflictException);

    // 3. Valid slug update + videoEdit/posterCrop partial patch
    const updatedRecord = makeWeddingRecord({
      id: wedding.id,
      slug: 'ahmed-and-reham-2026',
      contentConfig: {
        ...wedding.contentConfig,
        videoEdit: {
          trimStartSec: 4,
          trimEndSec: 22,
          aspectRatio: '9:16',
          focalX: 50,
          focalY: 35,
          zoom: 1.25,
          rotation: 90,
          flipX: false,
          filterPreset: 'warm_boho',
          brightness: 105,
          contrast: 100,
          saturation: 110,
          playbackRate: 1,
          heroHeightMode: 'tall',
        },
        posterCrop: {
          focalX: 40,
          focalY: 30,
          zoom: 1.4,
          rotation: 0,
        },
      },
    });

    prismaMock.wedding.findUnique
      .mockResolvedValueOnce(wedding)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(updatedRecord);

    const cookieCalls: Array<{ name: string; value: string; options: any }> = [];
    const resMock = {
      cookie: (name: string, value: string, options: any) => {
        cookieCalls.push({ name, value, options });
      },
    } as unknown as Response;

    const result = await weddingsController.updateMe(
      {
        sub: wedding.id,
        weddingId: wedding.id,
        slug: 'ahmed-reham',
        role: 'WEDDING_ADMIN',
        impersonatedBySuperAdmin: false,
      },
      {
        slug: 'ahmed-and-reham-2026',
        contentConfig: {
          videoEdit: {
            trimStartSec: 4,
            trimEndSec: 22,
            aspectRatio: '9:16',
            focalY: 35,
            zoom: 1.25,
            rotation: 90,
            filterPreset: 'warm_boho',
            brightness: 105,
            saturation: 110,
            heroHeightMode: 'tall',
          },
          posterCrop: {
            focalX: 40,
            focalY: 30,
            zoom: 1.4,
          },
        },
      },
      resMock,
    );

    expect(prismaMock.wedding.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: wedding.id },
        data: expect.objectContaining({
          slug: 'ahmed-and-reham-2026',
          contentConfig: expect.objectContaining({
            videoEdit: expect.objectContaining({
              trimStartSec: 4,
              trimEndSec: 22,
              aspectRatio: '9:16',
              filterPreset: 'warm_boho',
              heroHeightMode: 'tall',
            }),
            posterCrop: expect.objectContaining({
              focalX: 40,
              focalY: 30,
              zoom: 1.4,
              rotation: 0,
            }),
          }),
        }),
      }),
    );

    expect(prismaMock.platformSettings.updateMany).toHaveBeenCalledWith({
      where: { id: 'default', defaultDemoWeddingSlug: 'ahmed-reham' },
      data: { defaultDemoWeddingSlug: 'ahmed-and-reham-2026' },
    });

    expect(authServiceMock.issueWeddingToken).toHaveBeenCalledWith({
      weddingId: wedding.id,
      slug: 'ahmed-and-reham-2026',
      impersonatedBySuperAdmin: false,
    });

    expect(cookieCalls).toHaveLength(1);
    expect(cookieCalls[0].name).toBe(WEDDING_ADMIN_COOKIE);
    expect(cookieCalls[0].value).toBe('refreshed-wedding-jwt');
    expect(result.slug).toBe('ahmed-and-reham-2026');
  });
});
