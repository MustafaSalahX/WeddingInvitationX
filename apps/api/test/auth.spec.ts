import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { ThrottlerModule } from '@nestjs/throttler';
import * as bcrypt from 'bcryptjs';
import type { Response } from 'express';
import { AuthController } from '../src/auth/auth.controller';
import { SuperAdminGuard, WeddingAdminGuard } from '../src/auth/auth.guards';
import {
  AuthService,
  SUPER_ADMIN_COOKIE,
  WEDDING_ADMIN_COOKIE,
} from '../src/auth/auth.service';
import { PrismaService } from '../src/prisma/prisma.service';
import { SuperAdminController } from '../src/super-admin/super-admin.controller';
import { SuperAdminService } from '../src/super-admin/super-admin.service';
import { makePlatformSettingsRecord, makeWeddingRecord } from './fixtures';

describe('Auth & Impersonation', () => {
  let authService: AuthService;
  let authController: AuthController;
  let superAdminController: SuperAdminController;
  let superAdminGuard: SuperAdminGuard;
  let weddingAdminGuard: WeddingAdminGuard;
  let prismaMock: any;

  const weddingPassword = 'WeddingSecret!2026';
  const superAdminPassword = 'SuperAdminSecret!2026';
  let weddingPasswordHash: string;
  let superAdminPasswordHash: string;

  beforeAll(async () => {
    weddingPasswordHash = await bcrypt.hash(weddingPassword, 4);
    superAdminPasswordHash = await bcrypt.hash(superAdminPassword, 4);
  });

  beforeEach(async () => {
    prismaMock = {
      wedding: {
        findUnique: jest.fn(),
        update: jest.fn().mockResolvedValue({}),
      },
      platformSettings: {
        findUnique: jest.fn(),
        update: jest.fn().mockResolvedValue({}),
      },
      package: { findUnique: jest.fn() },
      theme: { findUnique: jest.fn() },
      guest: { groupBy: jest.fn() },
      wish: { groupBy: jest.fn() },
    };

    const configMock = {
      get: jest.fn((key: string) => {
        if (key === 'JWT_SECRET') return 'test-jwt-secret-12345678901234567890';
        if (key === 'PASSWORD_LOOKUP_SECRET') {
          return 'test-lookup-secret-1234567890123456';
        }
        return undefined;
      }),
    };

    const moduleRef = await Test.createTestingModule({
      imports: [ThrottlerModule.forRoot([{ ttl: 60000, limit: 100 }])],
      controllers: [AuthController, SuperAdminController],
      providers: [
        AuthService,
        SuperAdminService,
        SuperAdminGuard,
        WeddingAdminGuard,
        JwtService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: ConfigService, useValue: configMock },
      ],
    }).compile();

    authService = moduleRef.get(AuthService);
    authController = moduleRef.get(AuthController);
    superAdminController = moduleRef.get(SuperAdminController);
    superAdminGuard = moduleRef.get(SuperAdminGuard);
    weddingAdminGuard = moduleRef.get(WeddingAdminGuard);
  });

  it('logs in wedding admin with password only and sets HttpOnly cookie', async () => {
    const expectedLookup = authService.computePasswordLookupHash(weddingPassword);
    const wedding = makeWeddingRecord({
      passwordHash: weddingPasswordHash,
      passwordLookupHash: expectedLookup,
    });

    prismaMock.wedding.findUnique.mockImplementation(async ({ where }: any) => {
      if (where.passwordLookupHash === expectedLookup) return wedding;
      return null;
    });

    const cookieCalls: Array<{ name: string; value: string; options: any }> = [];
    const resMock = {
      cookie: (name: string, value: string, options: any) => {
        cookieCalls.push({ name, value, options });
      },
    } as unknown as Response;

    const result = await authController.weddingLogin(
      { password: weddingPassword },
      resMock,
    );

    expect(result.role).toBe('WEDDING_ADMIN');
    expect(result.wedding.slug).toBe('ahmed-reham');
    expect(cookieCalls).toHaveLength(1);
    expect(cookieCalls[0].name).toBe(WEDDING_ADMIN_COOKIE);
    expect(cookieCalls[0].options.httpOnly).toBe(true);

    const payload = await authService.verifyWeddingAdminToken(cookieCalls[0].value);
    expect(payload.weddingId).toBe(wedding.id);
    expect(payload.impersonatedBySuperAdmin).toBe(false);
  });

  it('throws 401 Unauthorized on wrong wedding password or wrong super admin password', async () => {
    prismaMock.wedding.findUnique.mockResolvedValue(null);
    prismaMock.platformSettings.findUnique.mockResolvedValue(
      makePlatformSettingsRecord({
        superAdminPasswordHash,
      }),
    );

    const resMock = { cookie: jest.fn() } as unknown as Response;

    await expect(
      authController.weddingLogin({ password: 'WrongPassword!' }, resMock),
    ).rejects.toThrow(UnauthorizedException);

    await expect(
      authController.superAdminLogin({ password: 'WrongSuperPassword!' }, resMock),
    ).rejects.toThrow(UnauthorizedException);

    expect(resMock.cookie).not.toHaveBeenCalled();
  });

  it('supports super admin login, impersonation cookie, guard verification, and stop-impersonation', async () => {
    const wedding = makeWeddingRecord();
    prismaMock.platformSettings.findUnique.mockResolvedValue(
      makePlatformSettingsRecord({
        superAdminPasswordHash,
      }),
    );
    prismaMock.wedding.findUnique.mockResolvedValue(wedding);

    const cookies: Record<string, string> = {};
    const resMock = {
      cookie: (name: string, value: string) => {
        cookies[name] = value;
      },
      clearCookie: (name: string) => {
        delete cookies[name];
      },
    } as unknown as Response;

    // 1. Super Admin logs in
    const superLogin = await authController.superAdminLogin(
      { password: superAdminPassword },
      resMock,
    );
    expect(superLogin.role).toBe('SUPER_ADMIN');
    expect(cookies[SUPER_ADMIN_COOKIE]).toBeDefined();

    // 2. Super Admin impersonates wedding
    const imp = await superAdminController.impersonateWedding(wedding.id, resMock);
    expect(imp.ok).toBe(true);
    expect(imp.wedding.slug).toBe('ahmed-reham');
    expect(cookies[WEDDING_ADMIN_COOKIE]).toBeDefined();

    // 3. Session reports both Super Admin & impersonated Wedding Admin
    const session = await authService.getSessionInfo(
      cookies[SUPER_ADMIN_COOKIE],
      cookies[WEDDING_ADMIN_COOKIE],
    );
    expect(session.superAdmin).toBe(true);
    expect(session.weddingAdmin).toEqual({
      weddingId: wedding.id,
      slug: wedding.slug,
      impersonatedBySuperAdmin: true,
    });

    // 4. Both guards succeed with the issued cookies
    const ctxSuper: any = {
      switchToHttp: () => ({
        getRequest: () => ({ cookies, headers: {} }),
      }),
    };
    expect(await superAdminGuard.canActivate(ctxSuper)).toBe(true);
    expect(await weddingAdminGuard.canActivate(ctxSuper)).toBe(true);

    // 5. Stopping impersonation clears wedding cookie but preserves super admin cookie
    await authController.stopImpersonation(resMock);
    expect(cookies[WEDDING_ADMIN_COOKIE]).toBeUndefined();
    expect(cookies[SUPER_ADMIN_COOKIE]).toBeDefined();
  });
});
