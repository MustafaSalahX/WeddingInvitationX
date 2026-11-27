import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MediaAssetType } from '@prisma/client';
import {
  PackageFeaturesSchema,
  WeddingContentConfigSchema,
  computeEffectiveFeatures,
} from '@re/shared';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import * as crypto from 'node:crypto';
import * as path from 'node:path';
import { PrismaService } from '../prisma/prisma.service';

export interface UploadRule {
  mimeTypes: string[];
  maxBytes: number;
  labelAr: string;
}

export const UPLOAD_RULES: Record<MediaAssetType, UploadRule> = {
  VIDEO: {
    mimeTypes: [
      'video/mp4',
      'video/webm',
      'video/quicktime',
      'video/x-m4v',
      'video/3gpp',
      'video/mpeg',
      'video/ogg',
      'video/x-matroska',
    ],
    maxBytes: 200 * 1024 * 1024,
    labelAr: 'فيديو (MP4 / WebM / MOV / M4V بحد أقصى 200 ميجابايت)',
  },
  AUDIO: {
    mimeTypes: [
      'audio/mp4',
      'audio/x-m4a',
      'audio/aac',
      'audio/mpeg',
      'audio/mp3',
      'audio/wav',
      'audio/x-wav',
      'audio/wave',
      'audio/ogg',
      'audio/webm',
    ],
    maxBytes: 30 * 1024 * 1024,
    labelAr: 'ملف صوتي (MP3 / WAV / M4A / AAC / OGG بحد أقصى 30 ميجابايت)',
  },
  GALLERY_IMAGE: {
    mimeTypes: [
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/avif',
      'image/heic',
      'image/heif',
      'image/gif',
    ],
    maxBytes: 15 * 1024 * 1024,
    labelAr: 'صورة (JPG / PNG / WebP / HEIC بحد أقصى 15 ميجابايت)',
  },
  HERO_POSTER: {
    mimeTypes: [
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/avif',
      'image/heic',
      'image/heif',
      'image/gif',
    ],
    maxBytes: 15 * 1024 * 1024,
    labelAr: 'صورة غلاف (JPG / PNG / WebP / HEIC بحد أقصى 15 ميجابايت)',
  },
  THEME_ASSET: {
    mimeTypes: [
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/avif',
      'image/heic',
      'image/heif',
      'image/gif',
    ],
    maxBytes: 15 * 1024 * 1024,
    labelAr: 'عنصر ثيم (JPG / PNG / WebP / HEIC بحد أقصى 15 ميجابايت)',
  },
};

const EXTENSION_MIME_MAP: Record<string, string> = {
  '.mp4': 'video/mp4',
  '.mov': 'video/quicktime',
  '.webm': 'video/webm',
  '.m4v': 'video/x-m4v',
  '.3gp': 'video/3gpp',
  '.mkv': 'video/x-matroska',
  '.mpeg': 'video/mpeg',
  '.mpg': 'video/mpeg',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.m4a': 'audio/x-m4a',
  '.aac': 'audio/aac',
  '.ogg': 'audio/ogg',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.heic': 'image/heic',
  '.heif': 'image/heif',
  '.gif': 'image/gif',
};

export interface CreateSignedUploadInput {
  weddingId: string | null;
  assetType: MediaAssetType;
  filename: string;
  mimeType: string;
  sizeBytes: number;
}

export interface ConfirmUploadInput {
  weddingId: string | null;
  assetType: MediaAssetType;
  storageBucket: string;
  storagePath: string;
  publicUrl: string;
  mimeType: string;
  sizeBytes: number;
  originalFilename?: string;
}

@Injectable()
export class StorageService {
  private supabaseClient: SupabaseClient | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  private getBucketName(): string {
    return (
      this.configService.get<string>('SUPABASE_STORAGE_BUCKET') ||
      process.env.SUPABASE_STORAGE_BUCKET ||
      'wedding-media'
    );
  }

  private getSupabaseClient(): { client: SupabaseClient; supabaseUrl: string; bucket: string } {
    const supabaseUrl =
      this.configService.get<string>('SUPABASE_URL') ||
      process.env.SUPABASE_URL;
    const serviceRoleKey =
      this.configService.get<string>('SUPABASE_SERVICE_ROLE_KEY') ||
      process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !serviceRoleKey) {
      throw new ServiceUnavailableException(
        'إعدادات Supabase Storage غير مكتملة في ملف البيئة (.env)',
      );
    }

    if (!this.supabaseClient) {
      this.supabaseClient = createClient(supabaseUrl, serviceRoleKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
    }

    return {
      client: this.supabaseClient,
      supabaseUrl,
      bucket: this.getBucketName(),
    };
  }

  resolveEffectiveMimeType(
    assetType: MediaAssetType,
    mimeType: string,
    filename?: string,
  ): string {
    const normalized = (mimeType || '').toLowerCase().split(';')[0].trim();
    if (normalized && normalized !== 'application/octet-stream') {
      return normalized;
    }

    const ext = path.extname(filename || '').toLowerCase();
    if (ext === '.webm' && assetType === MediaAssetType.AUDIO) {
      return 'audio/webm';
    }
    if (ext === '.ogg' && assetType === MediaAssetType.VIDEO) {
      return 'video/ogg';
    }
    if (ext && EXTENSION_MIME_MAP[ext]) {
      return EXTENSION_MIME_MAP[ext];
    }

    return normalized;
  }

  validateFileMetadata(
    assetType: MediaAssetType,
    mimeType: string,
    sizeBytes: number,
    filename?: string,
  ): string {
    const rule = UPLOAD_RULES[assetType];
    if (!rule) {
      throw new BadRequestException('نوع الملف غير مدعوم');
    }

    const normalizedMime = this.resolveEffectiveMimeType(
      assetType,
      mimeType,
      filename,
    );
    if (!rule.mimeTypes.includes(normalizedMime)) {
      throw new BadRequestException(
        `صيغة الملف غير مدعومة. المسموح: ${rule.labelAr}`,
      );
    }

    if (!Number.isFinite(sizeBytes) || sizeBytes <= 0 || sizeBytes > rule.maxBytes) {
      throw new BadRequestException(
        `حجم الملف يتجاوز الحد الأقصى المسموح (${Math.round(rule.maxBytes / (1024 * 1024))} ميجابايت)`,
      );
    }

    return normalizedMime;
  }

  private async assertWeddingCanUpload(
    weddingId: string,
    assetType: MediaAssetType,
  ): Promise<void> {
    const wedding = await this.prisma.wedding.findUnique({
      where: { id: weddingId },
      include: { package: true },
    });

    if (!wedding) {
      throw new NotFoundException('الدعوة غير موجودة');
    }

    const effective = computeEffectiveFeatures(
      PackageFeaturesSchema.parse(wedding.package.features),
      wedding.featureOverrides as Record<string, unknown> | null,
    );

    if (assetType === 'VIDEO' && !effective.customVideo) {
      throw new ForbiddenException(
        'رفع فيديو خاص غير متاح في باقتك الحالية — يرجى الترقية إلى الباقة الملكية',
      );
    }

    if (assetType === 'AUDIO' && !effective.customMusic) {
      throw new ForbiddenException(
        'رفع موسيقى خاصة غير متاح في باقتك الحالية',
      );
    }

    if (assetType === 'GALLERY_IMAGE') {
      if (!effective.photoGallery || effective.maxGalleryPhotos <= 0) {
        throw new ForbiddenException(
          'ألبوم الصور غير متاح في باقتك الحالية',
        );
      }
      const content = WeddingContentConfigSchema.parse(wedding.contentConfig);
      if (content.gallery.length >= effective.maxGalleryPhotos) {
        throw new ForbiddenException(
          `تم الوصول للحد الأقصى لعدد صور الألبوم (${effective.maxGalleryPhotos} صورة)`,
        );
      }
    }
  }

  private sanitizeFilename(filename: string): string {
    const ext = path.extname(filename || '').toLowerCase().replace(/[^.a-z0-9]/g, '');
    const base = path
      .basename(filename || 'asset', path.extname(filename || ''))
      .toLowerCase()
      .replace(/[^a-z0-9-_]/g, '-')
      .replace(/-+/g, '-')
      .slice(0, 40) || 'file';
    return `${base}${ext}`;
  }

  async createSignedUploadUrl(input: CreateSignedUploadInput) {
    this.validateFileMetadata(
      input.assetType,
      input.mimeType,
      input.sizeBytes,
      input.filename,
    );

    if (input.weddingId) {
      await this.assertWeddingCanUpload(input.weddingId, input.assetType);
    }

    const { client, bucket } = this.getSupabaseClient();
    const safeName = this.sanitizeFilename(input.filename);
    const scopeFolder = input.weddingId
      ? `weddings/${input.weddingId}`
      : 'platform';
    const storagePath = `${scopeFolder}/${input.assetType.toLowerCase()}/${Date.now()}-${crypto.randomUUID()}-${safeName}`;

    const { data, error } = await client.storage
      .from(bucket)
      .createSignedUploadUrl(storagePath, { upsert: true });

    if (error || !data) {
      throw new ServiceUnavailableException(
        `تعذر إنشاء رابط الرفع: ${error?.message || 'خطأ في Supabase Storage'}`,
      );
    }

    const { data: pub } = client.storage.from(bucket).getPublicUrl(storagePath);

    return {
      uploadUrl: data.signedUrl,
      token: data.token,
      storagePath,
      storageBucket: bucket,
      publicUrl: pub.publicUrl,
      maxBucketUploadMb: 50,
    };
  }

  async confirmUpload(input: ConfirmUploadInput) {
    const resolvedMime = this.validateFileMetadata(
      input.assetType,
      input.mimeType,
      input.sizeBytes,
      input.originalFilename || input.storagePath,
    );

    if (input.weddingId) {
      await this.assertWeddingCanUpload(input.weddingId, input.assetType);
    }

    return this.prisma.mediaAsset.create({
      data: {
        weddingId: input.weddingId,
        assetType: input.assetType,
        storageBucket: input.storageBucket,
        storagePath: input.storagePath,
        publicUrl: input.publicUrl,
        mimeType: resolvedMime,
        sizeBytes: input.sizeBytes,
        originalFilename: input.originalFilename ?? null,
      },
    });
  }

  async listAssetsForWedding(weddingId: string) {
    return this.prisma.mediaAsset.findMany({
      where: { weddingId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async deleteAsset(assetId: string, weddingIdScope: string | null) {
    const asset = await this.prisma.mediaAsset.findUnique({
      where: { id: assetId },
    });

    if (!asset) {
      throw new NotFoundException('الملف غير موجود');
    }

    if (weddingIdScope !== null && asset.weddingId !== weddingIdScope) {
      throw new ForbiddenException('لا تملك صلاحية حذف هذا الملف');
    }

    const supabaseUrl =
      this.configService.get<string>('SUPABASE_URL') ||
      process.env.SUPABASE_URL;
    const serviceRoleKey =
      this.configService.get<string>('SUPABASE_SERVICE_ROLE_KEY') ||
      process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (supabaseUrl && serviceRoleKey && asset.storagePath) {
      try {
        const { client } = this.getSupabaseClient();
        await client.storage
          .from(asset.storageBucket)
          .remove([asset.storagePath]);
      } catch {
        // Proceed with DB deletion even if remote file was already removed
      }
    }

    await this.prisma.mediaAsset.delete({ where: { id: asset.id } });
    return { ok: true, id: asset.id };
  }
}
