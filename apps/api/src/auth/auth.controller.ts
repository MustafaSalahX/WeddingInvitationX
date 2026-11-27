import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import type { CookieOptions, Request, Response } from 'express';
import { z } from 'zod';
import { parseWithZod } from '../common/zod';
import { CurrentWeddingAdmin } from './auth.decorators';
import { SuperAdminGuard, WeddingAdminGuard } from './auth.guards';
import {
  AuthService,
  SUPER_ADMIN_COOKIE,
  WEDDING_ADMIN_COOKIE,
  type WeddingAdminJwtPayload,
} from './auth.service';

const LoginSchema = z.object({
  password: z.string().min(1, 'كلمة المرور مطلوبة').max(200),
});

const ChangeWeddingPasswordSchema = z.object({
  currentPassword: z.string().min(1).max(200).optional(),
  newPassword: z.string().min(6, 'كلمة المرور لا تقل عن 6 أحرف').max(200),
});

const ChangeSuperAdminPasswordSchema = z.object({
  currentPassword: z.string().min(1, 'كلمة المرور الحالية مطلوبة').max(200),
  newPassword: z.string().min(8, 'كلمة المرور لا تقل عن 8 أحرف').max(200),
});

function resolveCookieSameSite(): 'lax' | 'strict' | 'none' {
  const configured = process.env.COOKIE_SAME_SITE?.trim().toLowerCase();
  if (configured === 'none' || configured === 'lax' || configured === 'strict') {
    return configured;
  }
  return 'lax';
}

export function buildAuthCookieOptions(maxAgeMs: number): CookieOptions {
  const sameSite = resolveCookieSameSite();
  const isHttps =
    process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
  return {
    httpOnly: true,
    sameSite,
    secure: sameSite === 'none' ? true : isHttps,
    path: '/',
    maxAge: maxAgeMs,
  };
}

function buildClearAuthCookieOptions(): CookieOptions {
  const sameSite = resolveCookieSameSite();
  const isHttps =
    process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
  return {
    httpOnly: true,
    sameSite,
    secure: sameSite === 'none' ? true : isHttps,
    path: '/',
  };
}

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('wedding-login')
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 12, ttl: 60000 } })
  @HttpCode(HttpStatus.OK)
  async weddingLogin(
    @Body() body: unknown,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { password } = parseWithZod(LoginSchema, body);
    const result = await this.authService.loginWeddingAdmin(password);

    res.cookie(
      WEDDING_ADMIN_COOKIE,
      result.token,
      buildAuthCookieOptions(7 * 24 * 60 * 60 * 1000),
    );

    return {
      role: 'WEDDING_ADMIN' as const,
      wedding: result.wedding,
    };
  }

  @Post('super-admin-login')
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @HttpCode(HttpStatus.OK)
  async superAdminLogin(
    @Body() body: unknown,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { password } = parseWithZod(LoginSchema, body);
    const result = await this.authService.loginSuperAdmin(password);

    res.cookie(
      SUPER_ADMIN_COOKIE,
      result.token,
      buildAuthCookieOptions(7 * 24 * 60 * 60 * 1000),
    );

    return {
      role: 'SUPER_ADMIN' as const,
    };
  }

  @Get('me')
  async me(@Req() req: Request) {
    const superToken = req.cookies?.[SUPER_ADMIN_COOKIE] as string | undefined;
    const weddingToken = req.cookies?.[WEDDING_ADMIN_COOKIE] as
      | string
      | undefined;
    return this.authService.getSessionInfo(superToken, weddingToken);
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(@Res({ passthrough: true }) res: Response) {
    const clearOpts = buildClearAuthCookieOptions();
    res.clearCookie(SUPER_ADMIN_COOKIE, clearOpts);
    res.clearCookie(WEDDING_ADMIN_COOKIE, clearOpts);
    return { ok: true };
  }

  @Post('stop-impersonation')
  @UseGuards(SuperAdminGuard)
  @HttpCode(HttpStatus.OK)
  async stopImpersonation(@Res({ passthrough: true }) res: Response) {
    res.clearCookie(WEDDING_ADMIN_COOKIE, buildClearAuthCookieOptions());
    return { ok: true };
  }

  @Post('wedding/change-password')
  @UseGuards(WeddingAdminGuard)
  @HttpCode(HttpStatus.OK)
  async changeWeddingPassword(
    @CurrentWeddingAdmin() weddingAdmin: WeddingAdminJwtPayload,
    @Body() body: unknown,
  ) {
    const dto = parseWithZod(ChangeWeddingPasswordSchema, body);
    return this.authService.changeWeddingPassword(
      weddingAdmin.weddingId,
      dto.newPassword,
      dto.currentPassword,
      Boolean(weddingAdmin.impersonatedBySuperAdmin),
    );
  }

  @Post('super-admin/change-password')
  @UseGuards(SuperAdminGuard)
  @HttpCode(HttpStatus.OK)
  async changeSuperAdminPassword(@Body() body: unknown) {
    const dto = parseWithZod(ChangeSuperAdminPasswordSchema, body);
    return this.authService.changeSuperAdminPassword(
      dto.currentPassword,
      dto.newPassword,
    );
  }
}
