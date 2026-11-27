import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { AuthModule } from './auth/auth.module';
import { GuestsModule } from './guests/guests.module';
import { HealthModule } from './health/health.module';
import { PackagesModule } from './packages/packages.module';
import { PrismaModule } from './prisma/prisma.module';
import { PublicModule } from './public/public.module';
import { StorageModule } from './storage/storage.module';
import { SuperAdminModule } from './super-admin/super-admin.module';
import { ThemesModule } from './themes/themes.module';
import { WeddingsModule } from './weddings/weddings.module';
import { WishesModule } from './wishes/wishes.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      ignoreEnvFile: Boolean(process.env.VERCEL),
      envFilePath: ['.env', '../../.env'],
    }),
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 120,
      },
    ]),
    PrismaModule,
    AuthModule,
    StorageModule,
    ThemesModule,
    PackagesModule,
    SuperAdminModule,
    WeddingsModule,
    GuestsModule,
    WishesModule,
    PublicModule,
    HealthModule,
  ],
})
export class AppModule {}
