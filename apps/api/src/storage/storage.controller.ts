import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { MediaAssetType } from '@prisma/client';
import { z } from 'zod';
import { CurrentWeddingAdmin } from '../auth/auth.decorators';
import {
  AdminOrSuperAdminGuard,
  type AuthenticatedRequest,
  SuperAdminGuard,
  WeddingAdminGuard,
} from '../auth/auth.guards';
import type { WeddingAdminJwtPayload } from '../auth/auth.service';
import { parseWithZod } from '../common/zod';
import { StorageService } from './storage.service';

const SignedUploadDtoSchema = z.object({
  assetType: z.nativeEnum(MediaAssetType),
  filename: z.string().min(1).max(200),
  mimeType: z.string().max(120).optional().default(''),
  sizeBytes: z.number().int().positive(),
  weddingId: z.string().optional(),
});

const ConfirmUploadDtoSchema = z.object({
  assetType: z.nativeEnum(MediaAssetType),
  storageBucket: z.string().min(1).max(120),
  storagePath: z.string().min(1).max(500),
  publicUrl: z.string().url(),
  mimeType: z.string().max(120).optional().default(''),
  sizeBytes: z.number().int().positive(),
  originalFilename: z.string().max(200).optional(),
  weddingId: z.string().optional(),
});

@Controller()
export class StorageController {
  constructor(private readonly storageService: StorageService) {}

  @Post('wedding-admin/media/signed-upload')
  @UseGuards(WeddingAdminGuard)
  async createWeddingSignedUpload(
    @CurrentWeddingAdmin() weddingAdmin: WeddingAdminJwtPayload,
    @Body() body: unknown,
  ) {
    const dto = parseWithZod(SignedUploadDtoSchema, body);
    return this.storageService.createSignedUploadUrl({
      weddingId: weddingAdmin.weddingId,
      assetType: dto.assetType,
      filename: dto.filename,
      mimeType: dto.mimeType,
      sizeBytes: dto.sizeBytes,
    });
  }

  @Post('wedding-admin/media/confirm')
  @UseGuards(WeddingAdminGuard)
  async confirmWeddingUpload(
    @CurrentWeddingAdmin() weddingAdmin: WeddingAdminJwtPayload,
    @Body() body: unknown,
  ) {
    const dto = parseWithZod(ConfirmUploadDtoSchema, body);
    return this.storageService.confirmUpload({
      weddingId: weddingAdmin.weddingId,
      assetType: dto.assetType,
      storageBucket: dto.storageBucket,
      storagePath: dto.storagePath,
      publicUrl: dto.publicUrl,
      mimeType: dto.mimeType,
      sizeBytes: dto.sizeBytes,
      originalFilename: dto.originalFilename,
    });
  }

  @Get('wedding-admin/media')
  @UseGuards(WeddingAdminGuard)
  async listWeddingMedia(
    @CurrentWeddingAdmin() weddingAdmin: WeddingAdminJwtPayload,
  ) {
    return this.storageService.listAssetsForWedding(weddingAdmin.weddingId);
  }

  @Delete('wedding-admin/media/:id')
  @UseGuards(WeddingAdminGuard)
  async deleteWeddingMedia(
    @CurrentWeddingAdmin() weddingAdmin: WeddingAdminJwtPayload,
    @Param('id') id: string,
  ) {
    return this.storageService.deleteAsset(id, weddingAdmin.weddingId);
  }

  @Post('super-admin/media/signed-upload')
  @UseGuards(SuperAdminGuard)
  async createSuperAdminSignedUpload(@Body() body: unknown) {
    const dto = parseWithZod(SignedUploadDtoSchema, body);
    return this.storageService.createSignedUploadUrl({
      weddingId: dto.weddingId ?? null,
      assetType: dto.assetType,
      filename: dto.filename,
      mimeType: dto.mimeType,
      sizeBytes: dto.sizeBytes,
    });
  }

  @Post('super-admin/media/confirm')
  @UseGuards(SuperAdminGuard)
  async confirmSuperAdminUpload(@Body() body: unknown) {
    const dto = parseWithZod(ConfirmUploadDtoSchema, body);
    return this.storageService.confirmUpload({
      weddingId: dto.weddingId ?? null,
      assetType: dto.assetType,
      storageBucket: dto.storageBucket,
      storagePath: dto.storagePath,
      publicUrl: dto.publicUrl,
      mimeType: dto.mimeType,
      sizeBytes: dto.sizeBytes,
      originalFilename: dto.originalFilename,
    });
  }

  @Delete('super-admin/media/:id')
  @UseGuards(SuperAdminGuard)
  async deleteSuperAdminMedia(@Param('id') id: string) {
    return this.storageService.deleteAsset(id, null);
  }

  @Post('storage/signed-upload')
  @UseGuards(AdminOrSuperAdminGuard)
  async unifiedSignedUpload(
    @Req() req: AuthenticatedRequest,
    @Body() body: unknown,
  ) {
    const dto = parseWithZod(SignedUploadDtoSchema, body);
    const weddingId = req.superAdmin
      ? dto.weddingId ?? req.weddingAdmin?.weddingId ?? null
      : req.weddingAdmin!.weddingId;
    return this.storageService.createSignedUploadUrl({
      weddingId,
      assetType: dto.assetType,
      filename: dto.filename,
      mimeType: dto.mimeType,
      sizeBytes: dto.sizeBytes,
    });
  }

  @Post('storage/confirm')
  @UseGuards(AdminOrSuperAdminGuard)
  async unifiedConfirmUpload(
    @Req() req: AuthenticatedRequest,
    @Body() body: unknown,
  ) {
    const dto = parseWithZod(ConfirmUploadDtoSchema, body);
    const weddingId = req.superAdmin
      ? dto.weddingId ?? req.weddingAdmin?.weddingId ?? null
      : req.weddingAdmin!.weddingId;
    return this.storageService.confirmUpload({
      weddingId,
      assetType: dto.assetType,
      storageBucket: dto.storageBucket,
      storagePath: dto.storagePath,
      publicUrl: dto.publicUrl,
      mimeType: dto.mimeType,
      sizeBytes: dto.sizeBytes,
      originalFilename: dto.originalFilename,
    });
  }

  @Delete('storage/:id')
  @UseGuards(AdminOrSuperAdminGuard)
  async unifiedDeleteMedia(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
  ) {
    const scopeWeddingId = req.superAdmin ? null : req.weddingAdmin!.weddingId;
    return this.storageService.deleteAsset(id, scopeWeddingId);
  }
}
