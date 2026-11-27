import { Global, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { AuthController } from './auth.controller';
import {
  AdminOrSuperAdminGuard,
  SuperAdminGuard,
  WeddingAdminGuard,
} from './auth.guards';
import { AuthService } from './auth.service';

@Global()
@Module({
  imports: [
    ConfigModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret:
          configService.get<string>('JWT_SECRET') ||
          process.env.JWT_SECRET ||
          'dev-jwt-secret-change-in-production',
        signOptions: { expiresIn: '7d' },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    SuperAdminGuard,
    WeddingAdminGuard,
    AdminOrSuperAdminGuard,
  ],
  exports: [
    AuthService,
    SuperAdminGuard,
    WeddingAdminGuard,
    AdminOrSuperAdminGuard,
    JwtModule,
  ],
})
export class AuthModule {}
