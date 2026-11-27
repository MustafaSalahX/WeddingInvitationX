import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private keepAliveTimer: ReturnType<typeof setInterval> | null = null;

  async onModuleInit(): Promise<void> {
    if (process.env.DATABASE_URL) {
      await this.$connect();
      if (!process.env.VERCEL) {
        // Keep Supabase/Supavisor pooled connections & DNS warm in persistent dev/server processes
        this.keepAliveTimer = setInterval(() => {
          this.$queryRaw`SELECT 1`.catch(() => {
            this.$connect().catch(() => {});
          });
        }, 45_000);
        this.keepAliveTimer.unref?.();
      }
    }
  }

  async onModuleDestroy(): Promise<void> {
    if (this.keepAliveTimer) {
      clearInterval(this.keepAliveTimer);
      this.keepAliveTimer = null;
    }
    await this.$disconnect();
  }
}
