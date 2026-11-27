import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { AuthenticatedRequest } from './auth.guards';
import type {
  SuperAdminJwtPayload,
  WeddingAdminJwtPayload,
} from './auth.service';

export const CurrentWeddingAdmin = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): WeddingAdminJwtPayload => {
    const req = ctx.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!req.weddingAdmin) {
      throw new Error('WeddingAdminGuard must run before @CurrentWeddingAdmin');
    }
    return req.weddingAdmin;
  },
);

export const CurrentSuperAdmin = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): SuperAdminJwtPayload => {
    const req = ctx.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!req.superAdmin) {
      throw new Error('SuperAdminGuard must run before @CurrentSuperAdmin');
    }
    return req.superAdmin;
  },
);
