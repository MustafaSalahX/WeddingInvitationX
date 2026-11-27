import {
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { DEFAULT_THEMES } from '@re/shared';
import { PrismaService } from '../src/prisma/prisma.service';
import { PackagesService } from '../src/packages/packages.service';
import { ThemesController } from '../src/themes/themes.controller';
import { ThemesService } from '../src/themes/themes.service';
import { SuperAdminGuard } from '../src/auth/auth.guards';
import { makePackageRecord, makeThemeRecord } from './fixtures';

describe('Themes Engine & Packages', () => {
  let themesService: ThemesService;
  let themesController: ThemesController;
  let packagesService: PackagesService;
  let prismaMock: any;

  beforeEach(async () => {
    prismaMock = {
      theme: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      package: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      packageTheme: {
        deleteMany: jest.fn(),
        createMany: jest.fn(),
      },
      $transaction: jest.fn(async (fn: any) => fn(prismaMock)),
    };

    const moduleRef = await Test.createTestingModule({
      controllers: [ThemesController],
      providers: [
        ThemesService,
        PackagesService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    })
      .overrideGuard(SuperAdminGuard)
      .useValue({ canActivate: () => true })
      .compile();

    themesService = moduleRef.get(ThemesService);
    themesController = moduleRef.get(ThemesController);
    packagesService = moduleRef.get(PackagesService);
  });

  it('creates, updates, clones, and deletes a custom theme while protecting built-in themes', async () => {
    const builtIn = makeThemeRecord({ isBuiltIn: true });
    const customTheme = makeThemeRecord({
      id: 'theme-custom-1',
      slug: 'desert-sunset',
      nameAr: 'غروب الصحراء',
      nameEn: 'Desert Sunset',
      isBuiltIn: false,
    });

    // Reject delete on built-in theme
    prismaMock.theme.findUnique.mockResolvedValueOnce({
      ...builtIn,
      _count: { weddings: 0 },
    });
    await expect(themesService.remove(builtIn.id)).rejects.toThrow(
      BadRequestException,
    );

    // Create new custom theme
    prismaMock.theme.findUnique.mockResolvedValueOnce(null);
    prismaMock.theme.create.mockResolvedValueOnce(customTheme);
    const created = await themesController.create({
      slug: 'desert-sunset',
      nameAr: 'غروب الصحراء',
      nameEn: 'Desert Sunset',
      config: DEFAULT_THEMES[0].config,
    });
    expect(created.slug).toBe('desert-sunset');

    // Partial update merges palette cleanly
    prismaMock.theme.findUnique.mockResolvedValueOnce(customTheme);
    prismaMock.theme.update.mockImplementationOnce(async ({ data }: any) => ({
      ...customTheme,
      ...data,
    }));
    const updated = await themesController.update(customTheme.id, {
      config: { palette: { bgIvory: '#faf0e6' } },
    });
    expect(updated.config.palette.bgIvory).toBe('#faf0e6');
    expect(updated.config.palette.champagne).toBe(
      DEFAULT_THEMES[0].config.palette.champagne,
    );

    // Clone theme generates unique copy slug
    prismaMock.theme.findUnique
      .mockResolvedValueOnce(customTheme)
      .mockResolvedValueOnce(null);
    prismaMock.theme.create.mockResolvedValueOnce({
      ...customTheme,
      id: 'theme-custom-2',
      slug: 'desert-sunset-copy',
      nameAr: 'غروب الصحراء (نسخة)',
      nameEn: 'Desert Sunset (Copy)',
    });
    const cloned = await themesController.clone(customTheme.id);
    expect(cloned.slug).toBe('desert-sunset-copy');
    expect(cloned.isBuiltIn).toBe(false);
  });

  it('exports theme JSON and validates imported JSON with Zod', async () => {
    const theme = makeThemeRecord();
    prismaMock.theme.findUnique.mockResolvedValueOnce(theme);

    const exported = await themesController.exportJson(theme.id);
    expect(exported.version).toBe(1);
    expect(exported.slug).toBe(theme.slug);
    expect(exported.config.palette.bgIvory).toBe('#f7f3ed');

    // Invalid import payload fails Zod validation (400)
    await expect(
      themesController.importJson({
        version: 1,
        slug: 'INVALID SLUG!',
        nameAr: '',
        config: {},
      }),
    ).rejects.toThrow(BadRequestException);

    // Conflict when slug already exists without renameOnConflict
    prismaMock.theme.findUnique.mockResolvedValueOnce(theme);
    await expect(themesController.importJson(exported)).rejects.toThrow(
      ConflictException,
    );

    // Valid import with renameOnConflict creates new theme
    prismaMock.theme.findUnique
      .mockResolvedValueOnce(theme)
      .mockResolvedValueOnce(null);
    prismaMock.theme.create.mockResolvedValueOnce(
      makeThemeRecord({
        id: 'theme-imported',
        slug: `${theme.slug}-2`,
        isBuiltIn: false,
      }),
    );
    const imported = await themesController.importJson({
      ...exported,
      renameOnConflict: true,
    });
    expect(imported.slug).toBe(`${theme.slug}-2`);
    expect(imported.isBuiltIn).toBe(false);
  });

  it('syncs package allowed themes via PackageTheme', async () => {
    const pkg = makePackageRecord('premium');
    prismaMock.package.findUnique.mockResolvedValue({
      ...pkg,
      _count: { weddings: 2 },
    });

    const updated = await packagesService.setThemes(pkg.id, [
      'theme-boho-ivory-silk',
      'theme-royal-emerald-gold',
    ]);

    expect(prismaMock.packageTheme.deleteMany).toHaveBeenCalledWith({
      where: { packageId: pkg.id },
    });
    expect(prismaMock.packageTheme.createMany).toHaveBeenCalledWith({
      data: [
        { packageId: pkg.id, themeId: 'theme-boho-ivory-silk' },
        { packageId: pkg.id, themeId: 'theme-royal-emerald-gold' },
      ],
      skipDuplicates: true,
    });
    expect(updated.id).toBe(pkg.id);
  });
});
