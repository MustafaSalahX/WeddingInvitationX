# منصة دعوات الزفاف الفاخرة — Luxury Wedding Invitation SaaS

منصة متكاملة لدعوات الزفاف الإلكترونية الفاخرة (عربي أولاً مع دعم الإنجليزية)، مبنية بـ **Next.js 15** و **NestJS 11** و **Prisma + Supabase Postgres & Storage**.

---

## دليل الإعداد السريع (بالعربية)

### 1. المتطلبات
- **Node.js 20+** (تم الاختبار على Node v25)
- **pnpm 9+** (`npm i -g pnpm`)
- حساب ومشروع مجاني على **[Supabase](https://supabase.com)** (قاعدة بيانات PostgreSQL + Storage)

### 2. تثبيت الحزم وبناء الحزمة المشتركة
```bash
pnpm install
pnpm --filter @re/shared build
```

### 3. إعداد ملفات البيئة (`.env`)
انسخ ملفات البيئة النموذجية وأضف بيانات مشروع Supabase الخاص بك:

**أولاً — الباك إند (`apps/api`):**
- Windows PowerShell:
  ```powershell
  Copy-Item apps/api/.env.example apps/api/.env
  ```
- macOS / Linux:
  ```bash
  cp apps/api/.env.example apps/api/.env
  ```

افتح `apps/api/.env` وعدّل القيم التالية:
- `DATABASE_URL`: رابط الاتصال عبر Pooler من Supabase (عادةً منفذ `6543` مع `?pgbouncer=true`).
- `DIRECT_URL`: رابط الاتصال المباشر من Supabase (منفذ `5432`) المطلوب لـ `prisma db push` وتطبيق قواعد RLS.
- `SUPABASE_URL`: رابط مشروع Supabase (`https://<project-ref>.supabase.co`).
- `SUPABASE_SERVICE_ROLE_KEY`: مفتاح `service_role` السري من إعدادات API في Supabase (يُستخدم في السيرفر فقط).
- `SUPABASE_STORAGE_BUCKET`: اسم الـ Bucket في Supabase Storage (الافتراضي `wedding-media` — أنشئه كـ Public bucket في لوحة Supabase Storage).
- `JWT_SECRET` و `PASSWORD_LOOKUP_SECRET`: نصوص عشوائية قوية بطول 32+ حرفاً.
- `SUPER_ADMIN_INITIAL_PASSWORD`: كلمة مرور السوبر أدمن الأولية (مطلوبة فقط أثناء تسجيل الدخول بكلمة المرور أو التهيئة).
- `DEFAULT_WEDDING_INITIAL_PASSWORD`: كلمة مرور لوحة العروسين لحساب الديمو `ahmed-reham`.

**ثانياً — الفرونت إند (`apps/web`):**
- Windows PowerShell:
  ```powershell
  Copy-Item apps/web/.env.example apps/web/.env.local
  ```
- macOS / Linux:
  ```bash
  cp apps/web/.env.example apps/web/.env.local
  ```

### 4. تهيئة قاعدة البيانات وتطبيق الحماية (RLS) والبيانات الأولية
```bash
pnpm db:setup
```
يقوم هذا الأمر تلقائياً بتشغيل:
1. `pnpm db:generate` — توليد عميل Prisma
2. `pnpm db:push` — إنشاء الجداول في قاعدة بيانات Supabase
3. `pnpm db:rls` — تفعيل `Row Level Security` على جميع الجداول ومنع الوصول المباشر من `anon` و `authenticated`
4. `pnpm db:seed` — إضافة 4 ثيمات جاهزة، و3 باقات، ودعوة الديمو (`ahmed-reham`) مع ضيوف وتهاني تجريبية

### 5. تشغيل المشروع (الباك إند + الفرونت إند معاً)
```bash
pnpm dev
```
- تطبيق الويب: `http://localhost:3000`
- خادم الـ API: `http://localhost:4000/api/health`
- دعوة الديمو: `http://localhost:3000/ahmed-reham`
- معرض الثيمات والباقات: `http://localhost:3000/gallery`
- لوحة تحكم العروسين: `http://localhost:3000/admin`
- لوحة السوبر أدمن: `http://localhost:3000/super-admin`

---

## English Setup Guide

### 1. Prerequisites
- **Node.js 20+**
- **pnpm 9+**
- A **[Supabase](https://supabase.com)** project (PostgreSQL database + Storage bucket named `wedding-media`)

### 2. Install Dependencies
```bash
pnpm install
pnpm --filter @re/shared build
```

### 3. Configure Environment Variables
Copy the `.env.example` templates and add your Supabase credentials:

```powershell
# PowerShell
Copy-Item apps/api/.env.example apps/api/.env
Copy-Item apps/web/.env.example apps/web/.env.local
```

```bash
# macOS / Linux
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
```

Fill in `apps/api/.env`:
- `DATABASE_URL` (Supabase Transaction/Session Pooler URL)
- `DIRECT_URL` (Supabase Direct PostgreSQL URL for `prisma db push` & `db:rls`)
- `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_STORAGE_BUCKET` (`wedding-media`)
- `JWT_SECRET`, `PASSWORD_LOOKUP_SECRET` (strong random secrets)
- `SUPER_ADMIN_INITIAL_PASSWORD` & `DEFAULT_WEDDING_INITIAL_PASSWORD`

### 4. Initialize Database, RLS & Seed Data
```bash
pnpm db:setup
```
This runs `prisma generate`, `prisma db push`, applies `apps/api/prisma/rls.sql`, and seeds default themes, packages, `ahmed-reham` demo wedding, sample guests, and wishes.

### 5. Start Development Servers
```bash
pnpm dev
```
- Frontend (`apps/web`): `http://localhost:3000`
- Backend (`apps/api`): `http://localhost:4000/api/health`
- Demo Invitation: `http://localhost:3000/ahmed-reham`
- Theme & Package Gallery: `http://localhost:3000/gallery`
- Wedding Admin: `http://localhost:3000/admin`
- Super Admin: `http://localhost:3000/super-admin`

### Useful Workspace Commands
- `pnpm build` — Build `@re/shared`, `@re/api`, and `@re/web`
- `pnpm typecheck` — Typecheck all workspace packages
- `pnpm test` — Run backend unit/integration tests
- `pnpm db:setup` — Generate Prisma client, push schema, apply RLS, and seed data

---

## Deploying on Vercel (Vercel Services)

This repository is configured in `vercel.json` to deploy as a single Vercel project with multiple services:
- `api` (`apps/api`, NestJS framework) — publicly routed under `/api/(.*)` and bound internally to `web`
- `web` (`apps/web`, Next.js App Router) — publicly routed under `/(.*)` with a service binding (`API_URL`) pointing to `api`

### Local Multi-Service Testing
```bash
vercel dev
```
When running `vercel dev`, Vercel injects the `API_URL` service binding into `web` automatically. Leave `NEXT_PUBLIC_API_URL` unset in `apps/web/.env` when using `vercel dev` or deploying on Vercel so browser requests use same-origin `/api/...`. (Keep `NEXT_PUBLIC_API_URL=http://localhost:4000` only if running split-port local `pnpm dev`.)

### Vercel Project Environment Variables
Configure these in your Vercel project settings (**do not** manually set `API_URL` — Vercel injects it from the `web` -> `api` binding):
- `DATABASE_URL`
- `DIRECT_URL`
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SUPABASE_STORAGE_BUCKET`
- `JWT_SECRET`
- `PASSWORD_LOOKUP_SECRET`
- `NEXT_PUBLIC_DEMO_MODE=false` (recommended in production)
