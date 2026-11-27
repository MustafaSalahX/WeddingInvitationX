import 'dotenv/config';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module';

function normalizeOrigin(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function buildAllowedCorsOrigins(): Set<string> {
  const origins = new Set<string>();

  const rawCorsOrigin = process.env.CORS_ORIGIN || '';
  for (const item of rawCorsOrigin.split(',')) {
    const normalized = normalizeOrigin(item);
    if (normalized) origins.add(normalized);
  }

  for (const vercelHost of [
    process.env.VERCEL_URL,
    process.env.VERCEL_BRANCH_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
  ]) {
    if (vercelHost) {
      const normalized = normalizeOrigin(vercelHost);
      if (normalized) origins.add(normalized);
    }
  }

  if (!process.env.VERCEL || origins.size === 0) {
    origins.add('http://localhost:3000');
  }

  return origins;
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.use(cookieParser());
  app.setGlobalPrefix('api');

  const allowedOrigins = buildAllowedCorsOrigins();

  app.enableCors({
    origin: (
      origin: string | undefined,
      callback: (err: Error | null, allow?: boolean) => void,
    ) => {
      if (!origin || allowedOrigins.has(origin.replace(/\/+$/, ''))) {
        callback(null, true);
        return;
      }
      callback(null, false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  const port = Number.parseInt(process.env.PORT || '4000', 10);
  await app.listen(port);
  console.log(`@re/api listening on http://localhost:${port}/api`);
}

bootstrap();
