import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { PrismaService } from '../prisma/prisma.service';
import {
  AuthService,
  SUPER_ADMIN_COOKIE,
  WEDDING_ADMIN_COOKIE,
  type SuperAdminJwtPayload,
  type WeddingAdminJwtPayload,
} from './auth.service';

export interface AuthenticatedRequest extends Request {
  superAdmin?: SuperAdminJwtPayload;
  weddingAdmin?: WeddingAdminJwtPayload;
}

function extractToken(req: Request, cookieName: string): string | undefined {
  const cookieToken = req.cookies?.[cookieName];
  if (typeof cookieToken === 'string' && cookieToken.length > 0) {
    return cookieToken;
  }
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return undefined;
}

@Injectable()
export class SuperAdminGuard implements CanActivate {
  constructor(private readonly authService: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = extractToken(req, SUPER_ADMIN_COOKIE);
    if (!token) {
      throw new UnauthorizedException('يلزم تسجيل الدخول كسوبر أدمن');
    }

    req.superAdmin = await this.authService.verifySuperAdminToken(token);
    return true;
  }
}

@Injectable()
export class WeddingAdminGuard implements CanActivate {
  constructor(
    private readonly authService: AuthService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = extractToken(req, WEDDING_ADMIN_COOKIE);
    if (!token) {
      throw new UnauthorizedException('يلزم تسجيل الدخول للوحة العروسين');
    }

    const payload = await this.authService.verifyWeddingAdminToken(token);
    const wedding = await this.prisma.wedding.findUnique({
      where: { id: payload.weddingId },
      select: { id: true, slug: true },
    });
    if (!wedding) {
      throw new UnauthorizedException('حساب الدعوة غير موجود');
    }

    req.weddingAdmin = payload;
    return true;
  }
}

@Injectable()
export class AdminOrSuperAdminGuard implements CanActivate {
  constructor(
    private readonly authService: AuthService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const superToken = extractToken(req, SUPER_ADMIN_COOKIE);
    const weddingToken = extractToken(req, WEDDING_ADMIN_COOKIE);

    if (superToken) {
      try {
        req.superAdmin = await this.authService.verifySuperAdminToken(superToken);
      } catch {
        // Check wedding token next
      }
    }

    if (weddingToken) {
      try {
        const payload = await this.authService.verifyWeddingAdminToken(weddingToken);
        const wedding = await this.prisma.wedding.findUnique({
          where: { id: payload.weddingId },
          select: { id: true, slug: true },
        });
        if (wedding) {
          req.weddingAdmin = payload;
        }
      } catch {
        // Ignore invalid wedding token if super admin succeeded
      }
    }

    if (!req.superAdmin && !req.weddingAdmin) {
      throw new UnauthorizedException('يلزم تسجيل الدخول لإتمام هذه العملية');
    }

    return true;
  }
}
