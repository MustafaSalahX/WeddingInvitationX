import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  ThemeConfigSchema,
  ThemeExportPayloadSchema,
  ThemeOverridesSchema,
  mergeThemeConfig,
  type ThemeConfig,
  type ThemeExportPayload,
} from '@re/shared';
import { z } from 'zod';
import { serializeThemeEntity } from '../common/serializers';
import { PrismaService } from '../prisma/prisma.service';

export const CreateThemeSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9-]+$/, 'الـ slug يجب أن يحتوي على أحرف إنجليزية صغيرة وأرقام وشرطة فقط'),
  nameAr: z.string().trim().min(1).max(120),
  nameEn: z.string().trim().min(1).max(120),
  descriptionAr: z.string().trim().max(500).nullable().optional(),
  descriptionEn: z.string().trim().max(500).nullable().optional(),
  previewImageUrl: z.string().trim().max(500).nullable().optional(),
  isActive: z.boolean().optional().default(true),
  sortOrder: z.number().int().optional().default(10),
  config: ThemeConfigSchema,
});

export const UpdateThemeSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  nameAr: z.string().trim().min(1).max(120).optional(),
  nameEn: z.string().trim().min(1).max(120).optional(),
  descriptionAr: z.string().trim().max(500).nullable().optional(),
  descriptionEn: z.string().trim().max(500).nullable().optional(),
  previewImageUrl: z.string().trim().max(500).nullable().optional(),
  isActive: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
  config: z.union([ThemeConfigSchema, ThemeOverridesSchema]).optional(),
});

export const ImportThemeSchema = ThemeExportPayloadSchema.extend({
  renameOnConflict: z.boolean().optional(),
});

@Injectable()
export class ThemesService {
  constructor(private readonly prisma: PrismaService) {}

  async listAll() {
    const themes = await this.prisma.theme.findMany({
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      include: {
        _count: {
          select: { weddings: true },
        },
      },
    });

    return themes.map((t) => ({
      ...serializeThemeEntity(t),
      weddingsCount: t._count.weddings,
    }));
  }

  async getById(id: string) {
    const theme = await this.prisma.theme.findUnique({
      where: { id },
      include: {
        _count: {
          select: { weddings: true },
        },
      },
    });
    if (!theme) {
      throw new NotFoundException('الثيم غير موجود');
    }
    return {
      ...serializeThemeEntity(theme),
      weddingsCount: theme._count.weddings,
    };
  }

  async create(dto: z.infer<typeof CreateThemeSchema>) {
    const existing = await this.prisma.theme.findUnique({
      where: { slug: dto.slug },
    });
    if (existing) {
      throw new ConflictException(`يوجد ثيم آخر بنفس الـ slug (${dto.slug})`);
    }

    const theme = await this.prisma.theme.create({
      data: {
        slug: dto.slug,
        nameAr: dto.nameAr,
        nameEn: dto.nameEn,
        descriptionAr: dto.descriptionAr ?? null,
        descriptionEn: dto.descriptionEn ?? null,
        previewImageUrl: dto.previewImageUrl ?? null,
        isBuiltIn: false,
        isActive: dto.isActive ?? true,
        sortOrder: dto.sortOrder ?? 10,
        config: dto.config as unknown as Prisma.InputJsonValue,
      },
    });

    return serializeThemeEntity(theme);
  }

  async update(id: string, dto: z.infer<typeof UpdateThemeSchema>) {
    const current = await this.prisma.theme.findUnique({ where: { id } });
    if (!current) {
      throw new NotFoundException('الثيم غير موجود');
    }

    if (dto.slug && dto.slug !== current.slug) {
      const slugConflict = await this.prisma.theme.findUnique({
        where: { slug: dto.slug },
      });
      if (slugConflict) {
        throw new ConflictException(`الـ slug (${dto.slug}) مستخدم بالفعل`);
      }
    }

    let nextConfig: ThemeConfig | undefined;
    if (dto.config !== undefined) {
      const baseConfig = ThemeConfigSchema.parse(current.config);
      const fullParse = ThemeConfigSchema.safeParse(dto.config);
      if (fullParse.success) {
        nextConfig = fullParse.data;
      } else {
        const partialOverrides = ThemeOverridesSchema.parse(dto.config);
        nextConfig = ThemeConfigSchema.parse(
          mergeThemeConfig(baseConfig, partialOverrides),
        );
      }
    }

    const updated = await this.prisma.theme.update({
      where: { id },
      data: {
        slug: dto.slug,
        nameAr: dto.nameAr,
        nameEn: dto.nameEn,
        descriptionAr: dto.descriptionAr,
        descriptionEn: dto.descriptionEn,
        previewImageUrl: dto.previewImageUrl,
        isActive: dto.isActive,
        sortOrder: dto.sortOrder,
        config: nextConfig
          ? (nextConfig as unknown as Prisma.InputJsonValue)
          : undefined,
      },
    });

    return serializeThemeEntity(updated);
  }

  async remove(id: string) {
    const current = await this.prisma.theme.findUnique({
      where: { id },
      include: {
        _count: { select: { weddings: true } },
      },
    });
    if (!current) {
      throw new NotFoundException('الثيم غير موجود');
    }
    if (current.isBuiltIn) {
      throw new BadRequestException('لا يمكن حذف الثيمات الأساسية المدمجة');
    }
    if (current._count.weddings > 0) {
      throw new ConflictException(
        `لا يمكن حذف هذا الثيم لأنه مرتبط بـ ${current._count.weddings} حفل زفاف`,
      );
    }

    await this.prisma.theme.delete({ where: { id } });
    return { ok: true, id };
  }

  async clone(id: string) {
    const source = await this.prisma.theme.findUnique({ where: { id } });
    if (!source) {
      throw new NotFoundException('الثيم المطلوب نسخه غير موجود');
    }

    let candidateSlug = `${source.slug}-copy`;
    let suffix = 2;
    while (
      await this.prisma.theme.findUnique({ where: { slug: candidateSlug } })
    ) {
      candidateSlug = `${source.slug}-copy-${suffix}`;
      suffix += 1;
    }

    const cloned = await this.prisma.theme.create({
      data: {
        slug: candidateSlug,
        nameAr: `${source.nameAr} (نسخة)`,
        nameEn: `${source.nameEn} (Copy)`,
        descriptionAr: source.descriptionAr,
        descriptionEn: source.descriptionEn,
        previewImageUrl: source.previewImageUrl,
        isBuiltIn: false,
        isActive: source.isActive,
        sortOrder: source.sortOrder + 1,
        config: source.config as Prisma.InputJsonValue,
      },
    });

    return serializeThemeEntity(cloned);
  }

  async exportJson(id: string): Promise<ThemeExportPayload> {
    const theme = await this.prisma.theme.findUnique({ where: { id } });
    if (!theme) {
      throw new NotFoundException('الثيم غير موجود');
    }

    return ThemeExportPayloadSchema.parse({
      version: 1,
      slug: theme.slug,
      nameAr: theme.nameAr,
      nameEn: theme.nameEn,
      descriptionAr: theme.descriptionAr,
      descriptionEn: theme.descriptionEn,
      previewImageUrl: theme.previewImageUrl,
      config: theme.config,
    });
  }

  async importJson(dto: z.infer<typeof ImportThemeSchema>) {
    let targetSlug = dto.slug;
    const existing = await this.prisma.theme.findUnique({
      where: { slug: targetSlug },
    });

    if (existing) {
      if (!dto.renameOnConflict) {
        throw new ConflictException(
          `يوجد ثيم مسجل مسبقاً بالـ slug (${targetSlug})`,
        );
      }
      let counter = 2;
      while (
        await this.prisma.theme.findUnique({
          where: { slug: `${dto.slug}-${counter}` },
        })
      ) {
        counter += 1;
      }
      targetSlug = `${dto.slug}-${counter}`;
    }

    const created = await this.prisma.theme.create({
      data: {
        slug: targetSlug,
        nameAr: dto.nameAr,
        nameEn: dto.nameEn,
        descriptionAr: dto.descriptionAr ?? null,
        descriptionEn: dto.descriptionEn ?? null,
        previewImageUrl: dto.previewImageUrl ?? null,
        isBuiltIn: false,
        isActive: true,
        sortOrder: 50,
        config: dto.config as unknown as Prisma.InputJsonValue,
      },
    });

    return serializeThemeEntity(created);
  }
}
