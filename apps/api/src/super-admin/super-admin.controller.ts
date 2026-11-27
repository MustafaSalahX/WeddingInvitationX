import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import { PaymentStatus } from '@prisma/client';
import type { Response } from 'express';
import { buildAuthCookieOptions } from '../auth/auth.controller';
import { SuperAdminGuard } from '../auth/auth.guards';
import { WEDDING_ADMIN_COOKIE } from '../auth/auth.service';
import { parseWithZod } from '../common/zod';
import {
  CreateWeddingAdminSchema,
  ResetWeddingPasswordSchema,
  SuperAdminService,
  UpdatePlatformSettingsSchema,
  UpdateWeddingAdminSchema,
} from './super-admin.service';

@Controller('super-admin')
@UseGuards(SuperAdminGuard)
export class SuperAdminController {
  constructor(private readonly superAdminService: SuperAdminService) {}

  @Get('analytics')
  getAnalytics() {
    return this.superAdminService.getAnalytics();
  }

  @Get('settings')
  getSettings() {
    return this.superAdminService.getSettings();
  }

  @Patch('settings')
  updateSettings(@Body() body: unknown) {
    const dto = parseWithZod(UpdatePlatformSettingsSchema, body);
    return this.superAdminService.updateSettings(dto);
  }

  @Get('weddings')
  listWeddings(
    @Query('search') search?: string,
    @Query('packageId') packageId?: string,
    @Query('paymentStatus') paymentStatus?: PaymentStatus,
    @Query('isPublished') isPublished?: string,
    @Query('isDemoShowcase') isDemoShowcase?: string,
  ) {
    return this.superAdminService.listWeddings({
      search,
      packageId,
      paymentStatus,
      isPublished:
        isPublished === 'true' ? true : isPublished === 'false' ? false : undefined,
      isDemoShowcase:
        isDemoShowcase === 'true'
          ? true
          : isDemoShowcase === 'false'
            ? false
            : undefined,
    });
  }

  @Get('weddings/:id')
  getWeddingById(@Param('id') id: string) {
    return this.superAdminService.getWeddingById(id);
  }

  @Post('weddings')
  createWedding(@Body() body: unknown) {
    const dto = parseWithZod(CreateWeddingAdminSchema, body);
    return this.superAdminService.createWedding(dto);
  }

  @Patch('weddings/:id')
  updateWedding(@Param('id') id: string, @Body() body: unknown) {
    const dto = parseWithZod(UpdateWeddingAdminSchema, body);
    return this.superAdminService.updateWedding(id, dto);
  }

  @Delete('weddings/:id')
  deleteWedding(@Param('id') id: string) {
    return this.superAdminService.deleteWedding(id);
  }

  @Post('weddings/:id/reset-password')
  @HttpCode(HttpStatus.OK)
  resetWeddingPassword(@Param('id') id: string, @Body() body: unknown) {
    const { newPassword } = parseWithZod(ResetWeddingPasswordSchema, body);
    return this.superAdminService.resetWeddingPassword(id, newPassword);
  }

  @Post('weddings/:id/impersonate')
  @HttpCode(HttpStatus.OK)
  async impersonateWedding(
    @Param('id') id: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.superAdminService.impersonateWedding(id);
    res.cookie(
      WEDDING_ADMIN_COOKIE,
      result.token,
      buildAuthCookieOptions(12 * 60 * 60 * 1000),
    );
    return {
      ok: true,
      wedding: result.wedding,
    };
  }
}
