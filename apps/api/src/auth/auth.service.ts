import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';

export const SUPER_ADMIN_COOKIE = 're_super_token';
export const WEDDING_ADMIN_COOKIE = 're_wedding_token';

export interface SuperAdminJwtPayload {
  sub: 'super-admin';
  role: 'SUPER_ADMIN';
}

export interface WeddingAdminJwtPayload {
  sub: string;
  weddingId: string;
  slug: string;
  role: 'WEDDING_ADMIN';
  impersonatedBySuperAdmin?: boolean;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  private getJwtSecret(): string {
    return (
      this.configService.get<string>('JWT_SECRET') ||
      process.env.JWT_SECRET ||
      'dev-jwt-secret-change-in-production'
    );
  }

  private getLookupSecret(): string {
    return (
      this.configService.get<string>('PASSWORD_LOOKUP_SECRET') ||
      process.env.PASSWORD_LOOKUP_SECRET ||
      this.getJwtSecret()
    );
  }

  computePasswordLookupHash(password: string): string {
    return crypto
      .createHmac('sha256', this.getLookupSecret())
      .update(password)
      .digest('hex');
  }

  async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, 12);
  }

  async verifyPassword(password: string, hash: string): Promise<boolean> {
    if (!password || !hash) return false;
    return bcrypt.compare(password, hash);
  }

  private timingSafeEqualStr(a: string, b: string): boolean {
    const hashA = crypto.createHash('sha256').update(a).digest();
    const hashB = crypto.createHash('sha256').update(b).digest();
    return crypto.timingSafeEqual(hashA, hashB);
  }

  async loginWeddingAdmin(password: string) {
    if (!password || password.trim().length === 0) {
      throw new UnauthorizedException('كلمة المرور مطلوبة');
    }

    const lookupHash = this.computePasswordLookupHash(password);
    const wedding = await this.prisma.wedding.findUnique({
      where: { passwordLookupHash: lookupHash },
    });

    if (!wedding) {
      throw new UnauthorizedException('كلمة المرور غير صحيحة');
    }

    const valid = await this.verifyPassword(password, wedding.passwordHash);
    if (!valid) {
      throw new UnauthorizedException('كلمة المرور غير صحيحة');
    }

    await this.prisma.wedding
      .update({
        where: { id: wedding.id },
        data: { lastLoginAt: new Date() },
      })
      .catch(() => {
        // Non-fatal: do not fail valid login on transient lastLoginAt update error
      });

    const payload: WeddingAdminJwtPayload = {
      sub: wedding.id,
      weddingId: wedding.id,
      slug: wedding.slug,
      role: 'WEDDING_ADMIN',
      impersonatedBySuperAdmin: false,
    };

    const token = await this.jwtService.signAsync(payload, {
      secret: this.getJwtSecret(),
      expiresIn: '7d',
    });

    return {
      token,
      wedding: {
        id: wedding.id,
        slug: wedding.slug,
        groomNameAr: wedding.groomNameAr,
        brideNameAr: wedding.brideNameAr,
        groomNameEn: wedding.groomNameEn,
        brideNameEn: wedding.brideNameEn,
        monogram: wedding.monogram,
      },
    };
  }

  async loginSuperAdmin(password: string) {
    if (!password || password.trim().length === 0) {
      throw new UnauthorizedException('كلمة المرور مطلوبة');
    }

    const settings = await this.prisma.platformSettings.findUnique({
      where: { id: 'default' },
    });

    let valid = false;
    if (settings?.superAdminPasswordHash) {
      valid = await this.verifyPassword(
        password,
        settings.superAdminPasswordHash,
      );
    } else {
      const fallbackEnvPassword =
        this.configService.get<string>('SUPER_ADMIN_INITIAL_PASSWORD') ||
        process.env.SUPER_ADMIN_INITIAL_PASSWORD;
      if (fallbackEnvPassword) {
        valid = this.timingSafeEqualStr(password, fallbackEnvPassword);
      }
    }

    if (!valid) {
      throw new UnauthorizedException('كلمة مرور السوبر أدمن غير صحيحة');
    }

    const payload: SuperAdminJwtPayload = {
      sub: 'super-admin',
      role: 'SUPER_ADMIN',
    };

    const token = await this.jwtService.signAsync(payload, {
      secret: this.getJwtSecret(),
      expiresIn: '7d',
    });

    return { token };
  }

  async issueWeddingToken(params: {
    weddingId: string;
    slug: string;
    impersonatedBySuperAdmin?: boolean;
  }): Promise<string> {
    const payload: WeddingAdminJwtPayload = {
      sub: params.weddingId,
      weddingId: params.weddingId,
      slug: params.slug,
      role: 'WEDDING_ADMIN',
      impersonatedBySuperAdmin: Boolean(params.impersonatedBySuperAdmin),
    };

    return this.jwtService.signAsync(payload, {
      secret: this.getJwtSecret(),
      expiresIn: params.impersonatedBySuperAdmin ? '12h' : '7d',
    });
  }

  async issueImpersonationToken(wedding: {
    id: string;
    slug: string;
  }): Promise<string> {
    return this.issueWeddingToken({
      weddingId: wedding.id,
      slug: wedding.slug,
      impersonatedBySuperAdmin: true,
    });
  }

  async verifySuperAdminToken(token: string): Promise<SuperAdminJwtPayload> {
    try {
      const payload = await this.jwtService.verifyAsync<SuperAdminJwtPayload>(
        token,
        { secret: this.getJwtSecret() },
      );
      if (!payload || payload.role !== 'SUPER_ADMIN') {
        throw new UnauthorizedException('صلاحية غير كافية');
      }
      return payload;
    } catch {
      throw new UnauthorizedException('جلسة السوبر أدمن غير صالحة أو منتهية');
    }
  }

  async verifyWeddingAdminToken(
    token: string,
  ): Promise<WeddingAdminJwtPayload> {
    try {
      const payload = await this.jwtService.verifyAsync<WeddingAdminJwtPayload>(
        token,
        { secret: this.getJwtSecret() },
      );
      if (!payload || payload.role !== 'WEDDING_ADMIN' || !payload.weddingId) {
        throw new UnauthorizedException('صلاحية غير كافية');
      }
      return payload;
    } catch {
      throw new UnauthorizedException('جلسة لوحة العروسين غير صالحة أو منتهية');
    }
  }

  async getSessionInfo(superToken?: string, weddingToken?: string) {
    let superAdmin = false;
    let weddingAdmin: {
      weddingId: string;
      slug: string;
      impersonatedBySuperAdmin: boolean;
    } | null = null;

    if (superToken) {
      try {
        await this.verifySuperAdminToken(superToken);
        superAdmin = true;
      } catch {
        superAdmin = false;
      }
    }

    if (weddingToken) {
      try {
        const payload = await this.verifyWeddingAdminToken(weddingToken);
        const exists = await this.prisma.wedding.findUnique({
          where: { id: payload.weddingId },
          select: { id: true, slug: true },
        });
        if (exists) {
          weddingAdmin = {
            weddingId: exists.id,
            slug: exists.slug,
            impersonatedBySuperAdmin: Boolean(payload.impersonatedBySuperAdmin),
          };
        }
      } catch {
        weddingAdmin = null;
      }
    }

    return {
      authenticated: superAdmin || weddingAdmin !== null,
      superAdmin,
      weddingAdmin,
    };
  }

  async changeWeddingPassword(
    weddingId: string,
    newPassword: string,
    currentPassword?: string,
    skipCurrentCheck = false,
  ) {
    if (!newPassword || newPassword.length < 6) {
      throw new BadRequestException(
        'يجب أن تتكون كلمة المرور الجديدة من 6 أحرف على الأقل',
      );
    }

    const wedding = await this.prisma.wedding.findUnique({
      where: { id: weddingId },
    });
    if (!wedding) {
      throw new UnauthorizedException('الحساب غير موجود');
    }

    if (!skipCurrentCheck) {
      if (!currentPassword) {
        throw new BadRequestException('كلمة المرور الحالية مطلوبة');
      }
      const valid = await this.verifyPassword(
        currentPassword,
        wedding.passwordHash,
      );
      if (!valid) {
        throw new UnauthorizedException('كلمة المرور الحالية غير صحيحة');
      }
    }

    const newLookupHash = this.computePasswordLookupHash(newPassword);
    const conflict = await this.prisma.wedding.findUnique({
      where: { passwordLookupHash: newLookupHash },
      select: { id: true },
    });
    if (conflict && conflict.id !== weddingId) {
      throw new ConflictException(
        'كلمة المرور مستخدمة لحفل آخر، يرجى اختيار كلمة مرور مختلفة',
      );
    }

    const newHash = await this.hashPassword(newPassword);
    await this.prisma.wedding.update({
      where: { id: weddingId },
      data: {
        passwordHash: newHash,
        passwordLookupHash: newLookupHash,
      },
    });

    return { ok: true };
  }

  async changeSuperAdminPassword(currentPassword: string, newPassword: string) {
    if (!newPassword || newPassword.length < 8) {
      throw new BadRequestException(
        'يجب أن تتكون كلمة مرور السوبر أدمن الجديدة من 8 أحرف على الأقل',
      );
    }

    const settings = await this.prisma.platformSettings.findUnique({
      where: { id: 'default' },
    });
    if (!settings) {
      throw new UnauthorizedException('إعدادات المنصة غير مهيأة');
    }

    const valid = await this.verifyPassword(
      currentPassword,
      settings.superAdminPasswordHash,
    );
    if (!valid) {
      throw new UnauthorizedException('كلمة المرور الحالية غير صحيحة');
    }

    const newHash = await this.hashPassword(newPassword);
    await this.prisma.platformSettings.update({
      where: { id: 'default' },
      data: {
        superAdminPasswordHash: newHash,
        superAdminPasswordUpdatedAt: new Date(),
      },
    });

    return { ok: true };
  }
}
