import { Controller, Get } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async check() {
    let database: 'connected' | 'unconfigured' | 'error' = 'unconfigured';
    if (process.env.DATABASE_URL) {
      try {
        await this.prisma.$queryRaw`SELECT 1`;
        database = 'connected';
      } catch {
        database = 'error';
      }
    }

    return {
      status: 'ok',
      service: 're-api',
      database,
      timestamp: new Date().toISOString(),
    };
  }
}
