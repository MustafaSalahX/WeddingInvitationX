import * as React from 'react';
import {
  DEFAULT_AHMED_REHAM_WEDDING,
  DEFAULT_DEMO_GUESTS,
  DEFAULT_PACKAGES,
  DEFAULT_PLATFORM_SETTINGS,
  DEFAULT_THEMES,
  mergeThemeConfig,
  type GalleryPayload,
  type PackageEntity,
  type PlatformSettingsPublic,
  type PublicGuest,
  type PublicWish,
  type ResolvedWeddingPayload,
  type SubmitRsvpDto,
  type SubmitWishDto,
  type ThemeEntity,
} from '@re/shared';

export const PUBLIC_API_BASE = (
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'
).replace(/\/$/, '');

const API_BASE = PUBLIC_API_BASE;

const DEMO_FALLBACK_ENABLED = process.env.NEXT_PUBLIC_DEMO_MODE !== 'false';

const CRIMSON_ROSE_COLORS = ['#9b111e', '#c41e3a', '#d92b4b', '#7a0c17'];

export interface HomeResolutionPayload {
  homeMode: 'primary_wedding' | 'gallery';
  primaryWeddingSlug?: string;
  wedding?: ResolvedWeddingPayload | null;
  demoWedding?: ResolvedWeddingPayload | null;
  gallery?: GalleryPayload | null;
  themes?: ThemeEntity[];
  featuredPackages?: PackageEntity[];
  platformSettings: PlatformSettingsPublic;
}

export interface RsvpSubmitResult {
  ok: boolean;
  isDemo?: boolean;
  guest?: PublicGuest;
  message: string;
}

export interface WishSubmitResult {
  ok: boolean;
  isDemo?: boolean;
  pendingModeration?: boolean;
  wish?: PublicWish;
  message: string;
}

function getDemoWeddingsBySlug(): Record<string, ResolvedWeddingPayload> {
  const boho = DEFAULT_THEMES[0];
  const velvet = DEFAULT_THEMES[1] ?? boho;
  const emerald = DEFAULT_THEMES[2] ?? boho;
  const noir = DEFAULT_THEMES[3] ?? boho;

  const baseEffects = {
    ...DEFAULT_AHMED_REHAM_WEDDING.effectsConfig,
    fallingRosesColors:
      DEFAULT_AHMED_REHAM_WEDDING.effectsConfig.fallingRosesColors.length > 0 &&
      DEFAULT_AHMED_REHAM_WEDDING.effectsConfig.fallingRosesColors[0] !== '#e8cfc4'
        ? DEFAULT_AHMED_REHAM_WEDDING.effectsConfig.fallingRosesColors
        : CRIMSON_ROSE_COLORS,
  };

  const ahmedReham: ResolvedWeddingPayload = {
    ...DEFAULT_AHMED_REHAM_WEDDING,
    effectsConfig: baseEffects,
    isDemoFallback: true,
  };

  const youssefNour: ResolvedWeddingPayload = {
    ...ahmedReham,
    id: 'wedding-demo-youssef-nour',
    slug: 'youssef-nour',
    groomNameAr: 'يوسف',
    brideNameAr: 'نور',
    groomNameEn: 'Youssef',
    brideNameEn: 'Nour',
    groomFamilyAr: 'آل الحديدي',
    groomFamilyEn: 'El-Hadidy Family',
    brideFamilyAr: 'آل الشناوي',
    brideFamilyEn: 'El-Shenawy Family',
    monogram: 'Y & N',
    defaultIntroStyle: 'envelope',
    theme: velvet,
    effectiveThemeConfig: velvet.config,
  };

  const karimLaila: ResolvedWeddingPayload = {
    ...ahmedReham,
    id: 'wedding-demo-karim-laila',
    slug: 'karim-laila',
    groomNameAr: 'كريم',
    brideNameAr: 'ليلى',
    groomNameEn: 'Karim',
    brideNameEn: 'Laila',
    groomFamilyAr: 'آل السيوفي',
    groomFamilyEn: 'El-Sioufy Family',
    brideFamilyAr: 'آل عبد العزيز',
    brideFamilyEn: 'Abdelaziz Family',
    monogram: 'K & L',
    defaultIntroStyle: 'giftbox',
    theme: emerald,
    effectiveThemeConfig: emerald.config,
  };

  const omarFarah: ResolvedWeddingPayload = {
    ...ahmedReham,
    id: 'wedding-demo-omar-farah',
    slug: 'omar-farah',
    groomNameAr: 'عمر',
    brideNameAr: 'فرح',
    groomNameEn: 'Omar',
    brideNameEn: 'Farah',
    groomFamilyAr: 'آل نصار',
    groomFamilyEn: 'Nassar Family',
    brideFamilyAr: 'آل بدران',
    brideFamilyEn: 'Badran Family',
    monogram: 'O & F',
    defaultIntroStyle: 'envelope',
    theme: noir,
    effectiveThemeConfig: noir.config,
  };

  return {
    'ahmed-reham': ahmedReham,
    'youssef-nour': youssefNour,
    'karim-laila': karimLaila,
    'omar-farah': omarFarah,
  };
}

function buildDemoGalleryPayload(): GalleryPayload {
  const weddings = Object.values(getDemoWeddingsBySlug());
  return {
    themes: DEFAULT_THEMES,
    packages: DEFAULT_PACKAGES,
    demoWeddings: weddings.map((w) => ({
      id: w.id,
      slug: w.slug,
      groomNameAr: w.groomNameAr,
      brideNameAr: w.brideNameAr,
      groomNameEn: w.groomNameEn,
      brideNameEn: w.brideNameEn,
      monogram: w.monogram,
      eventDateIso: w.eventDateIso,
      venueName: w.venueName,
      venueArea: w.venueArea,
      videoPosterUrl: w.videoPosterUrl,
      defaultIntroStyle: w.defaultIntroStyle,
      theme: w.theme,
    })),
    platformSettings: DEFAULT_PLATFORM_SETTINGS,
  };
}

function perRequestCache<T extends (...args: never[]) => unknown>(fn: T): T {
  const reactCache = (
    React as { cache?: <F extends (...args: never[]) => unknown>(f: F) => F }
  ).cache;
  return typeof reactCache === 'function' ? reactCache(fn) : fn;
}

async function fetchJsonWithTimeout<T>(
  path: string,
  init?: RequestInit,
  timeoutMs = 25000,
): Promise<T | null> {
  const isGet = !init?.method || init.method.toUpperCase() === 'GET';
  const maxAttempts = isGet ? 2 : 1;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(`${API_BASE}${path}`, {
        ...init,
        cache: 'no-store',
        signal: controller.signal,
      });
      clearTimeout(timer);

      if (res.ok) {
        return (await res.json()) as T;
      }

      // Do not retry genuine 4xx responses (e.g. 404 missing slug/code)
      if (res.status >= 400 && res.status < 500) {
        return null;
      }
    } catch {
      clearTimeout(timer);
    }

    if (attempt < maxAttempts) {
      await new Promise((resolve) => setTimeout(resolve, 400));
    }
  }

  return null;
}

export function applyThemeOverrideToWedding(
  wedding: ResolvedWeddingPayload,
  themeSlug?: string | null,
  availableThemes: ThemeEntity[] = DEFAULT_THEMES,
): ResolvedWeddingPayload {
  if (!themeSlug) return wedding;
  const matched = availableThemes.find(
    (t) => t.slug.toLowerCase() === themeSlug.toLowerCase(),
  );
  if (!matched) return wedding;
  return {
    ...wedding,
    theme: matched,
    effectiveThemeConfig: mergeThemeConfig(matched.config, wedding.themeOverrides),
  };
}

export function applyQueryGuestFallback(
  wedding: ResolvedWeddingPayload,
  guestName?: string | null,
): PublicGuest | null {
  if (wedding.guest) return wedding.guest;
  const cleaned = guestName?.trim();
  if (!cleaned) return null;
  return {
    id: 'query-guest',
    inviteCode: 'GUEST',
    displayName: cleaned,
    plusOnesAllowed: wedding.contentConfig.rsvp.maxGuestsPerInvite,
    groupTag: 'OTHER',
    rsvpStatus: 'PENDING',
    rsvpHeadcount: 1,
    rsvpMessage: null,
    rsvpAt: null,
    openedCount: 1,
  };
}

function readLocalDemoAdminOverride(slug: string): ResolvedWeddingPayload | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`re_demo_wedding_${slug}`);
    if (!raw) return null;
    return JSON.parse(raw) as ResolvedWeddingPayload;
  } catch {
    return null;
  }
}

const cachedFetchPublicHome = perRequestCache(
  async (): Promise<HomeResolutionPayload> => {
    const remote = await fetchJsonWithTimeout<HomeResolutionPayload>(
      '/api/public/home',
    );
    if (remote) {
      return {
        ...remote,
        wedding: remote.wedding ?? remote.demoWedding ?? null,
        primaryWeddingSlug:
          remote.primaryWeddingSlug ??
          remote.platformSettings.defaultDemoWeddingSlug,
        homeMode:
          remote.homeMode ??
          remote.platformSettings.homeMode ??
          'primary_wedding',
      };
    }

    if (!DEMO_FALLBACK_ENABLED) {
      return {
        homeMode: 'gallery',
        primaryWeddingSlug: DEFAULT_PLATFORM_SETTINGS.defaultDemoWeddingSlug,
        gallery: buildDemoGalleryPayload(),
        platformSettings: DEFAULT_PLATFORM_SETTINGS,
      };
    }

    const demoMap = getDemoWeddingsBySlug();
    const primarySlug = DEFAULT_PLATFORM_SETTINGS.defaultDemoWeddingSlug;
    const primaryWedding = demoMap[primarySlug] ?? DEFAULT_AHMED_REHAM_WEDDING;
    const homeMode = DEFAULT_PLATFORM_SETTINGS.homeMode ?? 'primary_wedding';

    return {
      homeMode,
      primaryWeddingSlug: primarySlug,
      wedding: homeMode === 'primary_wedding' ? primaryWedding : null,
      demoWedding: primaryWedding,
      gallery: buildDemoGalleryPayload(),
      platformSettings: DEFAULT_PLATFORM_SETTINGS,
    };
  },
);

export function fetchPublicHome(): Promise<HomeResolutionPayload> {
  return cachedFetchPublicHome();
}

const cachedFetchPublicGallery = perRequestCache(
  async (): Promise<GalleryPayload> => {
    const remote = await fetchJsonWithTimeout<GalleryPayload>(
      '/api/public/gallery',
    );
    if (remote) return remote;
    return buildDemoGalleryPayload();
  },
);

export function fetchPublicGallery(): Promise<GalleryPayload> {
  return cachedFetchPublicGallery();
}

export async function fetchPublicThemes(): Promise<ThemeEntity[]> {
  const gallery = await fetchPublicGallery();
  return gallery.themes.length > 0 ? gallery.themes : DEFAULT_THEMES;
}

export async function fetchPublicPackages(): Promise<PackageEntity[]> {
  const gallery = await fetchPublicGallery();
  return gallery.packages.length > 0 ? gallery.packages : DEFAULT_PACKAGES;
}

const cachedFetchPublicWedding = perRequestCache(
  async (
    slug: string,
    themeSlug: string,
  ): Promise<ResolvedWeddingPayload | null> => {
    const themeQuery = themeSlug
      ? `?theme=${encodeURIComponent(themeSlug)}`
      : '';
    const remote = await fetchJsonWithTimeout<ResolvedWeddingPayload>(
      `/api/public/weddings/${encodeURIComponent(slug)}${themeQuery}`,
    );
    if (remote) {
      return remote;
    }

    if (!DEMO_FALLBACK_ENABLED) return null;

    const localOverride = readLocalDemoAdminOverride(slug);
    const demoMap = getDemoWeddingsBySlug();
    const base = localOverride ?? demoMap[slug];
    if (!base) return null;

    return applyThemeOverrideToWedding(
      base,
      themeSlug || null,
      DEFAULT_THEMES,
    );
  },
);

export function fetchPublicWedding(
  slug: string,
  options?: { themeSlug?: string | null },
): Promise<ResolvedWeddingPayload | null> {
  return cachedFetchPublicWedding(slug, options?.themeSlug ?? '');
}

const cachedFetchPublicWeddingForGuest = perRequestCache(
  async (
    slug: string,
    code: string,
    themeSlug: string,
  ): Promise<ResolvedWeddingPayload | null> => {
    const remote = await fetchJsonWithTimeout<
      | ResolvedWeddingPayload
      | { wedding: ResolvedWeddingPayload; guest?: PublicGuest }
    >(
      `/api/public/weddings/${encodeURIComponent(slug)}/guest/${encodeURIComponent(code)}`,
    );
    if (remote) {
      const resolved =
        'wedding' in remote && remote.wedding
          ? {
              ...remote.wedding,
              guest: remote.guest ?? remote.wedding.guest ?? null,
            }
          : (remote as ResolvedWeddingPayload);

      if (themeSlug) {
        const themes = await fetchPublicThemes().catch(() => DEFAULT_THEMES);
        return applyThemeOverrideToWedding(resolved, themeSlug, themes);
      }
      return resolved;
    }

    if (!DEMO_FALLBACK_ENABLED) return null;

    const wedding = await fetchPublicWedding(slug, {
      themeSlug: themeSlug || null,
    });
    if (!wedding) return null;

    const normalizedCode = code.trim().toUpperCase();
    const matchedGuest =
      DEFAULT_DEMO_GUESTS.find(
        (g) => g.inviteCode.toUpperCase() === normalizedCode,
      ) ?? {
        id: `demo-guest-${normalizedCode}`,
        inviteCode: normalizedCode,
        displayName: normalizedCode.replace(/[-_]+/g, ' '),
        plusOnesAllowed: wedding.contentConfig.rsvp.maxGuestsPerInvite,
        groupTag: 'OTHER',
        rsvpStatus: 'PENDING',
        rsvpHeadcount: 1,
        rsvpMessage: null,
        rsvpAt: null,
        openedCount: 1,
      };

    return {
      ...wedding,
      guest: matchedGuest,
    };
  },
);

export function fetchPublicWeddingForGuest(
  slug: string,
  code: string,
  options?: { themeSlug?: string | null },
): Promise<ResolvedWeddingPayload | null> {
  return cachedFetchPublicWeddingForGuest(
    slug,
    code,
    options?.themeSlug ?? '',
  );
}

export async function fetchLiveWeddingUpdate(
  slug: string,
  options?: {
    inviteCode?: string | null;
    themeSlug?: string | null;
  },
): Promise<ResolvedWeddingPayload | null> {
  const cleanCode = options?.inviteCode?.trim();
  const hasRealGuestCode =
    Boolean(cleanCode) && cleanCode!.toUpperCase() !== 'GUEST';

  if (hasRealGuestCode) {
    const remote = await fetchJsonWithTimeout<
      ResolvedWeddingPayload | { wedding: ResolvedWeddingPayload; guest?: PublicGuest }
    >(
      `/api/public/weddings/${encodeURIComponent(slug)}/guest/${encodeURIComponent(cleanCode!)}`,
    );
    if (remote) {
      const resolved =
        'wedding' in remote && remote.wedding
          ? {
              ...remote.wedding,
              guest: remote.guest ?? remote.wedding.guest ?? null,
            }
          : (remote as ResolvedWeddingPayload);
      if (options?.themeSlug) {
        const themes = await fetchPublicThemes().catch(() => DEFAULT_THEMES);
        return applyThemeOverrideToWedding(resolved, options.themeSlug, themes);
      }
      return resolved;
    }
  } else {
    const themeQuery = options?.themeSlug
      ? `?theme=${encodeURIComponent(options.themeSlug)}`
      : '';
    const remote = await fetchJsonWithTimeout<ResolvedWeddingPayload>(
      `/api/public/weddings/${encodeURIComponent(slug)}${themeQuery}`,
    );
    if (remote) {
      return remote;
    }
  }

  if (DEMO_FALLBACK_ENABLED) {
    const localOverride = readLocalDemoAdminOverride(slug);
    if (localOverride) {
      return applyThemeOverrideToWedding(
        localOverride,
        options?.themeSlug,
        DEFAULT_THEMES,
      );
    }
  }

  return null;
}

export async function submitPublicRsvp(
  slug: string,
  dto: SubmitRsvpDto,
): Promise<RsvpSubmitResult> {
  try {
    const res = await fetch(
      `${API_BASE}/api/public/weddings/${encodeURIComponent(slug)}/rsvp`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dto),
      },
    );
    if (res.ok) {
      const data = (await res.json()) as { guest?: PublicGuest; message?: string };
      return {
        ok: true,
        guest: data.guest,
        message:
          data.message ||
          (dto.status === 'DECLINED'
            ? 'شكراً لذوقك وتمنياتك الطيبة، تم تسجيل ردك بكل ود 🤍'
            : 'شكراً لتأكيد حضورك! تم تسجيل ردك بنجاح، ننتظرك بكل سرور 🤍'),
      };
    }
  } catch {
    // Fall through to demo mode if enabled
  }

  if (!DEMO_FALLBACK_ENABLED) {
    return {
      ok: false,
      message: 'تعذر الاتصال بالخادم حالياً، يمكنك إرسال التأكيد عبر واتساب.',
    };
  }

  // Persist local demo RSVP feedback in sessionStorage for seamless preview
  if (typeof window !== 'undefined') {
    try {
      const key = `re_demo_rsvp_${slug}`;
      window.sessionStorage.setItem(key, JSON.stringify(dto));
    } catch {
      // ignore storage errors
    }
  }

  return {
    ok: true,
    isDemo: true,
    message:
      dto.status === 'DECLINED'
        ? 'تم حفظ اعتذارك في وضع المعاينة التجريبي، وتمنياتك الطيبة محل تقدير 🤍'
        : 'تم تأكيد حضورك في وضع المعاينة التجريبي! ننتظركم بكل حب وسعادة 🤍',
  };
}

export async function submitPublicWish(
  slug: string,
  dto: SubmitWishDto,
  requireModeration = true,
): Promise<WishSubmitResult> {
  try {
    const res = await fetch(
      `${API_BASE}/api/public/weddings/${encodeURIComponent(slug)}/wishes`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dto),
      },
    );
    if (res.ok) {
      const data = (await res.json()) as {
        wish?: PublicWish;
        isApproved?: boolean;
        pendingApproval?: boolean;
        pendingModeration?: boolean;
        message?: string;
      };
      const isPending =
        data.pendingApproval ??
        data.pendingModeration ??
        (data.isApproved !== undefined ? !data.isApproved : requireModeration);
      return {
        ok: true,
        wish: data.wish,
        pendingModeration: isPending,
        message:
          data.message ||
          (isPending
            ? 'شكراً لتهنئتك! ستظهر على الحائط فور مراجعتها من العروسين 🤍'
            : 'تمت إضافة تهنئتك الجميلة إلى حائط التهاني 🤍'),
      };
    }
  } catch {
    // Fall through to demo mode if enabled
  }

  if (!DEMO_FALLBACK_ENABLED) {
    return {
      ok: false,
      message: 'تعذر إرسال التهنئة حالياً، برجاء المحاولة مرة أخرى.',
    };
  }

  const demoWish: PublicWish = {
    id: `wish-local-${Date.now()}`,
    guestName: dto.guestName.trim(),
    message: dto.message.trim(),
    createdAt: new Date().toISOString(),
  };

  return {
    ok: true,
    isDemo: true,
    pendingModeration: false,
    wish: demoWish,
    message: requireModeration
      ? 'تم استلام تهنئتك وإضافتها مؤقتاً في وضع المعاينة التجريبي 🤍'
      : 'تمت إضافة تهنئتك الجميلة إلى حائط التهاني 🤍',
  };
}
