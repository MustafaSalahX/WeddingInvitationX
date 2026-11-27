import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PackageFeaturesSchema } from '@re/shared';
import { z } from 'zod';
import { serializePackageEntity } from '../common/serializers';
import { PrismaService } from '../prisma/prisma.service';

export const CreatePackageSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(60)
    .regex(/^[a-z0-9-]+$/),
  nameAr: z.string().trim().min(1).max(120),
  nameEn: z.string().trim().min(1).max(120),
  descriptionAr: z.string().trim().max(500).nullable().optional(),
  descriptionEn: z.string().trim().max(500).nullable().optional(),
  priceEgp: z.number().nonnegative(),
  billingLabelAr: z.string().trim().max(120).nullable().optional(),
  badgeTextAr: z.string().trim().max(60).nullable().optional(),
  isFeatured: z.boolean().optional().default(false),
  isActive: z.boolean().optional().default(true),
  sortOrder: z.number().int().optional().default(10),
  features: PackageFeaturesSchema,
  allowedThemeIds: z.array(z.string()).optional(),
});

export const UpdatePackageSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(60)
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  nameAr: z.string().trim().min(1).max(120).optional(),
  nameEn: z.string().trim().min(1).max(120).optional(),
  descriptionAr: z.string().trim().max(500).nullable().optional(),
  descriptionEn: z.string().trim().max(500).nullable().optional(),
  priceEgp: z.number().nonnegative().optional(),
  billingLabelAr: z.string().trim().max(120).nullable().optional(),
  badgeTextAr: z.string().trim().max(60).nullable().optional(),
  isFeatured: z.boolean().optional(),
  isActive: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
  features: PackageFeaturesSchema.partial().optional(),
  allowedThemeIds: z.array(z.string()).optional(),
});

export const SetPackageThemesSchema = z.object({
  themeIds: z.array(z.string().min(1)),
});

@Injectable()
export class PackagesService {
  constructor(private readonly prisma: PrismaService) {}

  async listAll() {
    const packages = await this.prisma.package.findMany({
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      include: {
        packageThemes: { select: { themeId: true } },
        _count: { select: { weddings: true } },
      },
    });

    return packages.map((p) => ({
      ...serializePackageEntity(p),
      weddingsCount: p._count.weddings,
    }));
  }

  async getById(id: string) {
    const pkg = await this.prisma.package.findUnique({
      where: { id },
      include: {
        packageThemes: { select: { themeId: true } },
        _count: { select: { weddings: true } },
      },
    });
    if (!pkg) {
      throw new NotFoundException('الباقة غير موجودة');
    }
    return {
      ...serializePackageEntity(pkg),
      weddingsCount: pkg._count.weddings,
    };
  }

  async create(dto: z.infer<typeof CreatePackageSchema>) {
    const existing = await this.prisma.package.findUnique({
      where: { slug: dto.slug },
    });
    if (existing) {
      throw new ConflictException(`يوجد باقة أخرى بنفس الـ slug (${dto.slug})`);
    }

    const created = await this.prisma.package.create({
      data: {
        slug: dto.slug,
        nameAr: dto.nameAr,
        nameEn: dto.nameEn,
        descriptionAr: dto.descriptionAr ?? null,
        descriptionEn: dto.descriptionEn ?? null,
        priceEgp: new Prisma.Decimal(dto.priceEgp.toFixed(2)),
        billingLabelAr: dto.billingLabelAr ?? null,
        badgeTextAr: dto.badgeTextAr ?? null,
        isFeatured: dto.isFeatured ?? false,
        isActive: dto.isActive ?? true,
        sortOrder: dto.sortOrder ?? 10,
        features: dto.features as unknown as Prisma.InputJsonValue,
        packageThemes: dto.allowedThemeIds?.length
          ? {
              create: dto.allowedThemeIds.map((themeId) => ({ themeId })),
            }
          : undefined,
      },
      include: {
        packageThemes: { select: { themeId: true } },
      },
    });

    return serializePackageEntity(created);
  }

  async update(id: string, dto: z.infer<typeof UpdatePackageSchema>) {
    const current = await this.prisma.package.findUnique({ where: { id } });
    if (!current) {
      throw new NotFoundException('الباقة غير موجودة');
    }

    if (dto.slug && dto.slug !== current.slug) {
      const conflict = await this.prisma.package.findUnique({
        where: { slug: dto.slug },
      });
      if (conflict) {
        throw new ConflictException(`الـ slug (${dto.slug}) مستخدم لباقة أخرى`);
      }
    }

    const nextFeatures = dto.features
      ? PackageFeaturesSchema.parse({
          ...PackageFeaturesSchema.parse(current.features),
          ...dto.features,
        })
      : undefined;

    await this.prisma.$transaction(async (tx) => {
      await tx.package.update({
        where: { id },
        data: {
          slug: dto.slug,
          nameAr: dto.nameAr,
          nameEn: dto.nameEn,
          descriptionAr: dto.descriptionAr,
          descriptionEn: dto.descriptionEn,
          priceEgp:
            dto.priceEgp !== undefined
              ? new Prisma.Decimal(dto.priceEgp.toFixed(2))
              : undefined,
          billingLabelAr: dto.billingLabelAr,
          badgeTextAr: dto.badgeTextAr,
          isFeatured: dto.isFeatured,
          isActive: dto.isActive,
          sortOrder: dto.sortOrder,
          features: nextFeatures
            ? (nextFeatures as unknown as Prisma.InputJsonValue)
            : undefined,
        },
      });

      if (dto.allowedThemeIds !== undefined) {
        await tx.packageTheme.deleteMany({ where: { packageId: id } });
        if (dto.allowedThemeIds.length > 0) {
          await tx.packageTheme.createMany({
            data: dto.allowedThemeIds.map((themeId) => ({
              packageId: id,
              themeId,
            })),
            skipDuplicates: true,
          });
        }
      }
    });

    return this.getById(id);
  }

  async setThemes(id: string, themeIds: string[]) {
    const current = await this.prisma.package.findUnique({ where: { id } });
    if (!current) {
      throw new NotFoundException('الباقة غير موجودة');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.packageTheme.deleteMany({ where: { packageId: id } });
      if (themeIds.length > 0) {
        await tx.packageTheme.createMany({
          data: themeIds.map((themeId) => ({
            packageId: id,
            themeId,
          })),
          skipDuplicates: true,
        });
      }
    });

    return this.getById(id);
  }

  async remove(id: string) {
    const current = await this.prisma.package.findUnique({
      where: { id },
      include: { _count: { select: { weddings: true } } },
    });
    if (!current) {
      throw new NotFoundException('الباقة غير موجودة');
    }
    if (current._count.weddings > 0) {
      throw new ConflictException(
        `لا يمكن حذف الباقة لوجود ${current._count.weddings} حفل مرتبط بها`,
      );
    }

    await this.prisma.package.delete({ where: { id } });
    return { ok: true, id };
  }
}
