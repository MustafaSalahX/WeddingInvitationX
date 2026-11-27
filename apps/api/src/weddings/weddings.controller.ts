import { Body, Controller, Get, Patch, Res, UseGuards } from '@nestjs/common';
import type { Response } from 'express';
import { buildAuthCookieOptions } from '../auth/auth.controller';
import { CurrentWeddingAdmin } from '../auth/auth.decorators';
import { WeddingAdminGuard } from '../auth/auth.guards';
import {
  AuthService,
  WEDDING_ADMIN_COOKIE,
  type WeddingAdminJwtPayload,
} from '../auth/auth.service';
import { parseWithZod } from '../common/zod';
import { UpdateWeddingMeSchema, WeddingsService } from './weddings.service';

@Controller('wedding-admin')
@UseGuards(WeddingAdminGuard)
export class WeddingsController {
  constructor(
    private readonly weddingsService: WeddingsService,
    private readonly authService: AuthService,
  ) {}

  @Get('me')
  getMe(@CurrentWeddingAdmin() weddingAdmin: WeddingAdminJwtPayload) {
    return this.weddingsService.getMyWedding(
      weddingAdmin.weddingId,
      Boolean(weddingAdmin.impersonatedBySuperAdmin),
    );
  }

  @Patch('me')
  async updateMe(
    @CurrentWeddingAdmin() weddingAdmin: WeddingAdminJwtPayload,
    @Body() body: unknown,
    @Res({ passthrough: true }) res?: Response,
  ) {
    const dto = parseWithZod(UpdateWeddingMeSchema, body);
    const impersonated = Boolean(weddingAdmin.impersonatedBySuperAdmin);
    const updated = await this.weddingsService.updateMyWedding(
      weddingAdmin.weddingId,
      dto,
      impersonated,
    );

    if (updated.slug !== weddingAdmin.slug && res) {
      const refreshedToken = await this.authService.issueWeddingToken({
        weddingId: updated.id,
        slug: updated.slug,
        impersonatedBySuperAdmin: impersonated,
      });
      const maxAgeMs = impersonated
        ? 12 * 60 * 60 * 1000
        : 7 * 24 * 60 * 60 * 1000;
      res.cookie(
        WEDDING_ADMIN_COOKIE,
        refreshedToken,
        buildAuthCookieOptions(maxAgeMs),
      );
    }

    return updated;
  }

  @Get('themes')
  getThemes(@CurrentWeddingAdmin() weddingAdmin: WeddingAdminJwtPayload) {
    return this.weddingsService.listThemesForWedding(weddingAdmin.weddingId);
  }
}
