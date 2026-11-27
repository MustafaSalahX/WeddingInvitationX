/**
 * Runtime API and site URL helpers for both Vercel Services (single domain + internal SSR bindings)
 * and split-port local development (`pnpm dev`).
 *
 * Binding environment variables (e.g. `process.env.API_URL`) resolve at runtime in server functions
 * only — never at module evaluation / build time, and never inside Next.js middleware.
 */

function ensureTrailingSlash(url: string): string {
  return url.endsWith('/') ? url : `${url}/`;
}

function normalizeOriginUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

/**
 * Resolves the full URL for an API path at call time.
 * - Server runtime (`typeof window === 'undefined'`): prefers the Vercel internal service binding
 *   `process.env.API_URL`, then `NEXT_PUBLIC_API_URL`, then `http://localhost:4000` when running
 *   outside Vercel.
 * - Browser runtime (`typeof window !== 'undefined'`): uses `NEXT_PUBLIC_API_URL` if configured
 *   (split-port local dev), otherwise returns a same-origin relative path (`/api/...`).
 */
export function buildApiUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;

  if (typeof window === 'undefined') {
    const serverBase = (
      process.env.API_URL ||
      process.env.NEXT_PUBLIC_API_URL ||
      (!process.env.VERCEL ? 'http://localhost:4000' : '')
    ).trim();

    if (serverBase) {
      return new URL(
        normalizedPath.replace(/^\/+/, ''),
        ensureTrailingSlash(serverBase),
      ).toString();
    }

    return normalizedPath;
  }

  const publicBase = (process.env.NEXT_PUBLIC_API_URL || '').trim();
  if (publicBase) {
    return new URL(
      normalizedPath.replace(/^\/+/, ''),
      ensureTrailingSlash(publicBase),
    ).toString();
  }

  return normalizedPath;
}

/**
 * Resolves the canonical public site origin for metadata / SEO URLs.
 */
export function resolveSiteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) {
    return normalizeOriginUrl(configured);
  }

  const vercelHost =
    process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim() ||
    process.env.VERCEL_URL?.trim();
  if (vercelHost) {
    return normalizeOriginUrl(vercelHost);
  }

  return 'http://localhost:3000';
}
