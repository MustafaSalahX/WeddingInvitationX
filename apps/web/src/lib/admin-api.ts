import {
  DEFAULT_AHMED_REHAM_CONTENT,
  DEFAULT_AHMED_REHAM_WEDDING,
  DEFAULT_DEMO_GUESTS,
  DEFAULT_DEMO_WISHES,
  DEFAULT_EFFECTS_CONFIG,
  DEFAULT_PACKAGES,
  DEFAULT_PLATFORM_SETTINGS,
  DEFAULT_SECTION_ORDER,
  DEFAULT_SECTION_VISIBILITY,
  DEFAULT_THEMES,
  computeEffectiveFeatures,
  mergeThemeConfig,
  normalizePhone,
  parseGoogleMapsCoords,
  type AudioMode,
  type EffectsConfig,
  type GuestGroupTag,
  type IntroStyle,
  type NameLanguage,
  type PackageEntity,
  type PackageFeatures,
  type PaymentStatus,
  type PlatformSettingsPublic,
  type ResolvedWeddingPayload,
  type RsvpStatus,
  type SectionId,
  type SectionVisibility,
  type ThemeConfig,
  type ThemeEntity,
  type ThemeExportPayload,
  type ThemeOverrides,
  type WeddingContentConfig,
} from '@re/shared';

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'
).replace(/\/$/, '');

export const DEMO_FALLBACK_ENABLED =
  process.env.NEXT_PUBLIC_DEMO_MODE !== 'false';

const DEMO_STORE_KEY = 're_demo_platform_store_v1';
const DEMO_SESSION_KEY = 're_demo_session_v1';

export class ApiHttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiHttpError';
    this.status = status;
  }
}

export class ApiUnreachableError extends Error {
  constructor(message = 'تعذر الاتصال بالخادم') {
    super(message);
    this.name = 'ApiUnreachableError';
  }
}

export interface AuthSessionInfo {
  authenticated: boolean;
  superAdmin: boolean;
  weddingAdmin: {
    weddingId: string;
    slug: string;
    impersonatedBySuperAdmin: boolean;
  } | null;
  isDemoMode?: boolean;
}

export interface WeddingAdminThemeItem extends ThemeEntity {
  isAllowed: boolean;
  isCurrent: boolean;
}

export interface GuestStatsSummary {
  total: number;
  confirmed: number;
  declined: number;
  pending: number;
  confirmedHeadcount: number;
  openedCount: number;
  whatsappSentCount: number;
  maxGuests: number;
  remainingSlots: number;
  byGroup: Record<string, number>;
}

export interface AdminGuest {
  id: string;
  weddingId: string;
  inviteCode: string;
  displayName: string;
  phone: string | null;
  plusOnesAllowed: number;
  groupTag: GuestGroupTag;
  rsvpStatus: RsvpStatus;
  rsvpHeadcount: number;
  rsvpMessage: string | null;
  rsvpAt: string | null;
  openedCount: number;
  firstOpenedAt: string | null;
  lastOpenedAt: string | null;
  whatsappSentAt: string | null;
  inviteSent: boolean;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminWish {
  id: string;
  weddingId: string;
  guestId: string | null;
  guestName: string;
  message: string;
  isApproved: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface WeddingAdminMePayload extends ResolvedWeddingPayload {
  allowedThemeIds: string[];
  featureOverrides: Partial<PackageFeatures> | null;
  impersonatedBySuperAdmin: boolean;
  guestSummary: {
    total: number;
    confirmed: number;
    declined: number;
    pending: number;
    confirmedHeadcount: number;
    opened: number;
    whatsappSent: number;
  };
  wishesSummary: {
    total: number;
    approved: number;
    pending: number;
  };
  paymentStatus: PaymentStatus;
  isDemoMode?: boolean;
}

export interface UpdateWeddingMeInput {
  slug?: string;
  themeId?: string;
  groomNameAr?: string;
  brideNameAr?: string;
  groomNameEn?: string;
  brideNameEn?: string;
  groomFamilyAr?: string;
  groomFamilyEn?: string;
  brideFamilyAr?: string;
  brideFamilyEn?: string;
  monogram?: string;
  nameLanguage?: NameLanguage;
  defaultIntroStyle?: IntroStyle;
  eventDateIso?: string;
  venueName?: string;
  venueArea?: string;
  googleMapsUrl?: string;
  venueLat?: number | null;
  venueLng?: number | null;
  videoUrl?: string | null;
  videoPosterUrl?: string | null;
  musicUrl?: string | null;
  audioMode?: AudioMode;
  effectsConfig?: Partial<EffectsConfig>;
  sectionOrder?: SectionId[];
  sectionVisibility?: Partial<SectionVisibility>;
  contentConfig?: Partial<WeddingContentConfig>;
  themeOverrides?: ThemeOverrides | null;
  isPublished?: boolean;
}

export interface SuperAdminWeddingRow extends ResolvedWeddingPayload {
  clientName: string | null;
  clientPhone: string | null;
  clientEmail: string | null;
  paymentStatus: PaymentStatus;
  agreedPriceEgp: number;
  amountPaidEgp: number;
  expiresAt: string | null;
  internalNotes: string | null;
  featureOverrides: Partial<PackageFeatures> | null;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
  counts?: {
    guests?: number;
    wishes?: number;
  };
}

export interface SuperAdminAnalytics {
  totalWeddings: number;
  publishedWeddings: number;
  demoWeddings: number;
  totalGuests: number;
  confirmedGuests: number;
  confirmedHeadcount: number;
  declinedGuests: number;
  pendingGuests: number;
  totalWishes: number;
  approvedWishes: number;
  pendingWishes: number;
  totalRevenueEgp: number;
  totalAgreedEgp: number;
  remainingBalanceEgp: number;
  byPaymentStatus: Record<string, number>;
  revenueByPackage: Array<{
    packageId: string;
    nameAr: string;
    count: number;
    revenueEgp: number;
  }>;
  recentWeddings: Array<{
    id: string;
    slug: string;
    groomNameAr: string;
    brideNameAr: string;
    eventDateIso: string;
    paymentStatus: PaymentStatus;
    amountPaidEgp: number;
    packageNameAr: string;
    guestsCount: number;
    isPublished: boolean;
    isDemoShowcase: boolean;
  }>;
}

export interface SuperAdminThemeRow extends ThemeEntity {
  weddingsCount?: number;
}

export interface SuperAdminPackageRow extends PackageEntity {
  weddingsCount?: number;
}

export interface CreateWeddingSuperInput {
  slug: string;
  packageId: string;
  themeId: string;
  password: string;
  groomNameAr: string;
  brideNameAr: string;
  groomNameEn: string;
  brideNameEn: string;
  groomFamilyAr?: string;
  groomFamilyEn?: string;
  brideFamilyAr?: string;
  brideFamilyEn?: string;
  monogram?: string;
  nameLanguage?: NameLanguage;
  defaultIntroStyle?: IntroStyle;
  eventDateIso: string;
  venueName: string;
  venueArea: string;
  googleMapsUrl: string;
  venueLat?: number | null;
  venueLng?: number | null;
  clientName?: string | null;
  clientPhone?: string | null;
  clientEmail?: string | null;
  paymentStatus?: PaymentStatus;
  agreedPriceEgp?: number | null;
  amountPaidEgp?: number;
  expiresAt?: string | null;
  internalNotes?: string | null;
  isPublished?: boolean;
  isDemoShowcase?: boolean;
  featureOverrides?: Partial<PackageFeatures> | null;
}

export type UpdateWeddingSuperInput = Partial<
  Omit<CreateWeddingSuperInput, 'password'>
> & {
  themeOverrides?: ThemeOverrides | null;
};

export type UploadScope = 'wedding' | 'super-admin';
export type UploadAssetType =
  | 'VIDEO'
  | 'AUDIO'
  | 'GALLERY_IMAGE'
  | 'HERO_POSTER'
  | 'THEME_ASSET';

export interface UploadAssetResult {
  publicUrl: string;
  id?: string;
  storagePath?: string;
  isDemo?: boolean;
}

interface DemoSessionState {
  superAdmin: boolean;
  weddingAdmin: {
    weddingId: string;
    slug: string;
    impersonatedBySuperAdmin: boolean;
  } | null;
}

interface DemoWeddingRecord extends SuperAdminWeddingRow {
  packageId: string;
  themeId: string;
  demoPassword: string;
}

interface DemoStoreState {
  themes: SuperAdminThemeRow[];
  packages: SuperAdminPackageRow[];
  platformSettings: PlatformSettingsPublic;
  weddings: DemoWeddingRecord[];
  guestsByWedding: Record<string, AdminGuest[]>;
  wishesByWedding: Record<string, AdminWish[]>;
  superAdminPassword: string;
}

function getDemoSession(): DemoSessionState {
  if (typeof window === 'undefined') {
    return { superAdmin: false, weddingAdmin: null };
  }
  try {
    const raw = window.localStorage.getItem(DEMO_SESSION_KEY);
    if (!raw) return { superAdmin: false, weddingAdmin: null };
    return JSON.parse(raw) as DemoSessionState;
  } catch {
    return { superAdmin: false, weddingAdmin: null };
  }
}

function setDemoSession(next: DemoSessionState): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(next));
}

function createInitialDemoStore(): DemoStoreState {
  const now = new Date().toISOString();
  const themes: SuperAdminThemeRow[] = DEFAULT_THEMES.map((t) => ({
    ...t,
    weddingsCount: t.id === DEFAULT_AHMED_REHAM_WEDDING.theme.id ? 1 : 0,
  }));

  const packages: SuperAdminPackageRow[] = DEFAULT_PACKAGES.map((p) => ({
    ...p,
    weddingsCount: p.id === DEFAULT_AHMED_REHAM_WEDDING.packageInfo?.id ? 1 : 0,
  }));

  const vipPkg = packages[2] ?? packages[0];
  const boho = themes[0];
  const velvet = themes[1] ?? boho;
  const emerald = themes[2] ?? boho;
  const noir = themes[3] ?? boho;

  const ahmedReham: DemoWeddingRecord = {
    ...DEFAULT_AHMED_REHAM_WEDDING,
    effectsConfig: {
      ...DEFAULT_AHMED_REHAM_WEDDING.effectsConfig,
      fallingRosesColors: ['#9b111e', '#c41e3a', '#d92b4b', '#7a0c17'],
    },
    packageId: vipPkg.id,
    themeId: boho.id,
    demoPassword: 'AhmedReham2026',
    clientName: 'أحمد الشرقاوي',
    clientPhone: '201000000000',
    clientEmail: 'ahmed@example.com',
    paymentStatus: 'PAID',
    agreedPriceEgp: vipPkg.priceEgp,
    amountPaidEgp: vipPkg.priceEgp,
    expiresAt: null,
    internalNotes: 'دعوة العرض الرئيسية لمنصة فرحنا',
    featureOverrides: null,
    lastLoginAt: now,
    createdAt: now,
    updatedAt: now,
    counts: {
      guests: DEFAULT_DEMO_GUESTS.length,
      wishes: DEFAULT_DEMO_WISHES.length,
    },
  };

  const youssefNour: DemoWeddingRecord = {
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
    themeId: velvet.id,
    theme: velvet,
    effectiveThemeConfig: velvet.config,
    demoPassword: 'YoussefNour2026',
    clientName: 'يوسف الحديدي',
    paymentStatus: 'PARTIAL',
    agreedPriceEgp: 1950,
    amountPaidEgp: 1000,
    packageId: packages[1]?.id ?? vipPkg.id,
    packageInfo: packages[1]
      ? {
          id: packages[1].id,
          slug: packages[1].slug,
          nameAr: packages[1].nameAr,
          nameEn: packages[1].nameEn,
        }
      : ahmedReham.packageInfo,
    effectiveFeatures: packages[1]?.features ?? ahmedReham.effectiveFeatures,
    counts: { guests: 0, wishes: 0 },
  };

  const karimLaila: DemoWeddingRecord = {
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
    themeId: emerald.id,
    theme: emerald,
    effectiveThemeConfig: emerald.config,
    demoPassword: 'KarimLaila2026',
    clientName: 'كريم السيوفي',
    paymentStatus: 'PENDING',
    agreedPriceEgp: 3200,
    amountPaidEgp: 0,
    counts: { guests: 0, wishes: 0 },
  };

  const omarFarah: DemoWeddingRecord = {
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
    themeId: noir.id,
    theme: noir,
    effectiveThemeConfig: noir.config,
    demoPassword: 'OmarFarah2026',
    clientName: 'عمر نصار',
    paymentStatus: 'PAID',
    agreedPriceEgp: 3200,
    amountPaidEgp: 3200,
    counts: { guests: 0, wishes: 0 },
  };

  const demoGuests: AdminGuest[] = DEFAULT_DEMO_GUESTS.map((g, i) => ({
    ...g,
    weddingId: ahmedReham.id,
    phone: `20100111220${i + 1}`,
    firstOpenedAt: g.openedCount > 0 ? now : null,
    lastOpenedAt: g.openedCount > 0 ? now : null,
    whatsappSentAt: i < 4 ? now : null,
    inviteSent: i < 4,
    notes: null,
    createdAt: now,
    updatedAt: now,
  }));

  const demoWishes: AdminWish[] = DEFAULT_DEMO_WISHES.map((w) => ({
    ...w,
    weddingId: ahmedReham.id,
    guestId: null,
    isApproved: true,
    updatedAt: w.createdAt,
  }));

  return {
    themes,
    packages,
    platformSettings: { ...DEFAULT_PLATFORM_SETTINGS },
    weddings: [ahmedReham, youssefNour, karimLaila, omarFarah],
    guestsByWedding: {
      [ahmedReham.id]: demoGuests,
    },
    wishesByWedding: {
      [ahmedReham.id]: demoWishes,
    },
    superAdminPassword: 'SuperAdmin@2026',
  };
}

function getDemoStore(): DemoStoreState {
  if (typeof window === 'undefined') return createInitialDemoStore();
  try {
    const raw = window.localStorage.getItem(DEMO_STORE_KEY);
    if (!raw) {
      const initial = createInitialDemoStore();
      saveDemoStore(initial);
      return initial;
    }
    return JSON.parse(raw) as DemoStoreState;
  } catch {
    return createInitialDemoStore();
  }
}

function syncPublicWeddingOverride(
  wedding: DemoWeddingRecord,
  wishes: AdminWish[],
): void {
  if (typeof window === 'undefined') return;
  try {
    const payload: ResolvedWeddingPayload = {
      id: wedding.id,
      slug: wedding.slug,
      groomNameAr: wedding.groomNameAr,
      brideNameAr: wedding.brideNameAr,
      groomNameEn: wedding.groomNameEn,
      brideNameEn: wedding.brideNameEn,
      groomFamilyAr: wedding.groomFamilyAr,
      groomFamilyEn: wedding.groomFamilyEn,
      brideFamilyAr: wedding.brideFamilyAr,
      brideFamilyEn: wedding.brideFamilyEn,
      monogram: wedding.monogram,
      nameLanguage: wedding.nameLanguage,
      defaultIntroStyle: wedding.defaultIntroStyle,
      eventDateIso: wedding.eventDateIso,
      venueName: wedding.venueName,
      venueArea: wedding.venueArea,
      googleMapsUrl: wedding.googleMapsUrl,
      venueLat: wedding.venueLat,
      venueLng: wedding.venueLng,
      videoUrl: wedding.videoUrl,
      videoPosterUrl: wedding.videoPosterUrl,
      musicUrl: wedding.musicUrl,
      audioMode: wedding.audioMode,
      effectsConfig: wedding.effectsConfig,
      sectionOrder: wedding.sectionOrder,
      sectionVisibility: wedding.sectionVisibility,
      contentConfig: wedding.contentConfig,
      themeOverrides: wedding.themeOverrides,
      theme: wedding.theme,
      effectiveThemeConfig: wedding.effectiveThemeConfig,
      effectiveFeatures: wedding.effectiveFeatures,
      packageInfo: wedding.packageInfo,
      wishes: wishes
        .filter((w) => w.isApproved)
        .map((w) => ({
          id: w.id,
          guestName: w.guestName,
          message: w.message,
          createdAt: w.createdAt,
        })),
      guest: null,
      isPublished: wedding.isPublished,
      isDemoShowcase: wedding.isDemoShowcase,
      isDemoFallback: true,
    };
    window.localStorage.setItem(
      `re_demo_wedding_${wedding.slug}`,
      JSON.stringify(payload),
    );
  } catch {
    // ignore storage quota issues
  }
}

function saveDemoStore(store: DemoStoreState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DEMO_STORE_KEY, JSON.stringify(store));
  } catch {
    // ignore storage quota errors
  }
}

function hydrateDemoWeddingRelations(
  store: DemoStoreState,
  wedding: DemoWeddingRecord,
): DemoWeddingRecord {
  const pkg =
    store.packages.find((p) => p.id === wedding.packageId) ?? store.packages[0];
  const theme =
    store.themes.find((t) => t.id === wedding.themeId) ?? store.themes[0];
  const effectiveThemeConfig = mergeThemeConfig(
    theme.config,
    wedding.themeOverrides,
  );
  const effectiveFeatures = computeEffectiveFeatures(
    pkg.features,
    wedding.featureOverrides,
  );
  const wishes = store.wishesByWedding[wedding.id] ?? [];
  const guests = store.guestsByWedding[wedding.id] ?? [];

  return {
    ...wedding,
    theme,
    effectiveThemeConfig,
    effectiveFeatures,
    packageInfo: {
      id: pkg.id,
      slug: pkg.slug,
      nameAr: pkg.nameAr,
      nameEn: pkg.nameEn,
    },
    wishes: wishes
      .filter((w) => w.isApproved)
      .map((w) => ({
        id: w.id,
        guestName: w.guestName,
        message: w.message,
        createdAt: w.createdAt,
      })),
    counts: {
      guests: guests.length,
      wishes: wishes.length,
    },
  };
}

async function apiRequest<T>(
  path: string,
  init: RequestInit = {},
  timeoutMs = 20000,
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let res: Response;
  try {
    const headers = new Headers(init.headers);
    if (
      init.body &&
      !(init.body instanceof FormData) &&
      !headers.has('Content-Type')
    ) {
      headers.set('Content-Type', 'application/json');
    }

    res = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers,
      credentials: 'include',
      cache: 'no-store',
      signal: controller.signal,
    });
  } catch {
    clearTimeout(timer);
    throw new ApiUnreachableError();
  } finally {
    clearTimeout(timer);
  }

  if (!res.ok) {
    let message = `خطأ في الخادم (${res.status})`;
    try {
      const payload = (await res.json()) as {
        message?: string | string[];
        error?: string;
      };
      if (Array.isArray(payload.message)) {
        message = payload.message.join('، ');
      } else if (typeof payload.message === 'string' && payload.message.trim()) {
        message = payload.message;
      } else if (typeof payload.error === 'string' && payload.error.trim()) {
        message = payload.error;
      }
    } catch {
      // keep status message
    }
    throw new ApiHttpError(res.status, message);
  }

  if (res.status === 204) {
    return undefined as T;
  }

  return (await res.json()) as T;
}

async function withDemoFallback<T>(
  remoteCall: () => Promise<T>,
  demoCall: () => T | Promise<T>,
  options?: { preferDemoWhenSessionActive?: boolean },
): Promise<T> {
  if (
    DEMO_FALLBACK_ENABLED &&
    options?.preferDemoWhenSessionActive &&
    typeof window !== 'undefined'
  ) {
    const sess = getDemoSession();
    if (sess.superAdmin || sess.weddingAdmin) {
      try {
        // Still try live API first; if unreachable or 401 while in local demo mode, use demoCall
        return await remoteCall();
      } catch (err) {
        if (
          err instanceof ApiUnreachableError ||
          (err instanceof ApiHttpError && err.status === 401)
        ) {
          return await demoCall();
        }
        throw err;
      }
    }
  }

  try {
    return await remoteCall();
  } catch (err) {
    if (DEMO_FALLBACK_ENABLED && err instanceof ApiUnreachableError) {
      return await demoCall();
    }
    throw err;
  }
}

// ============================================================================
// AUTHENTICATION (PASSWORD-ONLY)
// ============================================================================

export async function getAuthSession(): Promise<AuthSessionInfo> {
  return withDemoFallback(
    () => apiRequest<AuthSessionInfo>('/api/auth/me'),
    () => {
      const sess = getDemoSession();
      return {
        authenticated: sess.superAdmin || sess.weddingAdmin !== null,
        superAdmin: sess.superAdmin,
        weddingAdmin: sess.weddingAdmin,
        isDemoMode: true,
      };
    },
    { preferDemoWhenSessionActive: true },
  );
}

export async function loginWeddingAdmin(password: string): Promise<{
  role: 'WEDDING_ADMIN';
  wedding: { id: string; slug: string; groomNameAr: string; brideNameAr: string };
  isDemoMode?: boolean;
}> {
  return withDemoFallback(
    async () => {
      const res = await apiRequest<{
        role: 'WEDDING_ADMIN';
        wedding: {
          id: string;
          slug: string;
          groomNameAr: string;
          brideNameAr: string;
        };
      }>(
        '/api/auth/wedding-login',
        {
          method: 'POST',
          body: JSON.stringify({ password }),
        },
        35000,
      );
      if (typeof window !== 'undefined') {
        const sess = getDemoSession();
        if (sess.weddingAdmin) {
          setDemoSession({ ...sess, weddingAdmin: null });
        }
      }
      return res;
    },
    () => {
      const store = getDemoStore();
      const matched = store.weddings.find(
        (w) => w.demoPassword === password.trim(),
      );
      if (!matched) {
        throw new ApiHttpError(
          401,
          'كلمة المرور غير صحيحة (للتجربة استخدم AhmedReham2026)',
        );
      }
      const sess = getDemoSession();
      setDemoSession({
        ...sess,
        weddingAdmin: {
          weddingId: matched.id,
          slug: matched.slug,
          impersonatedBySuperAdmin: false,
        },
      });
      return {
        role: 'WEDDING_ADMIN',
        wedding: {
          id: matched.id,
          slug: matched.slug,
          groomNameAr: matched.groomNameAr,
          brideNameAr: matched.brideNameAr,
        },
        isDemoMode: true,
      };
    },
  );
}

export async function loginSuperAdmin(password: string): Promise<{
  role: 'SUPER_ADMIN';
  isDemoMode?: boolean;
}> {
  return withDemoFallback(
    async () => {
      const res = await apiRequest<{ role: 'SUPER_ADMIN' }>(
        '/api/auth/super-admin-login',
        {
          method: 'POST',
          body: JSON.stringify({ password }),
        },
        35000,
      );
      if (typeof window !== 'undefined') {
        const sess = getDemoSession();
        if (sess.superAdmin) {
          setDemoSession({ ...sess, superAdmin: false });
        }
      }
      return res;
    },
    () => {
      const store = getDemoStore();
      if (password.trim() !== store.superAdminPassword) {
        throw new ApiHttpError(
          401,
          'كلمة مرور السوبر أدمن غير صحيحة (للتجربة استخدم SuperAdmin@2026)',
        );
      }
      const sess = getDemoSession();
      setDemoSession({ ...sess, superAdmin: true });
      return { role: 'SUPER_ADMIN', isDemoMode: true };
    },
  );
}

export async function logoutAll(): Promise<void> {
  if (typeof window !== 'undefined') {
    setDemoSession({ superAdmin: false, weddingAdmin: null });
  }
  try {
    await apiRequest('/api/auth/logout', { method: 'POST' });
  } catch {
    // ignore if API unreachable
  }
}

export async function stopImpersonation(): Promise<void> {
  if (typeof window !== 'undefined') {
    const sess = getDemoSession();
    if (sess.weddingAdmin) {
      setDemoSession({ ...sess, weddingAdmin: null });
    }
  }
  try {
    await apiRequest('/api/auth/stop-impersonation', { method: 'POST' });
  } catch {
    // ignore if API unreachable
  }
}

export async function changeWeddingPassword(dto: {
  currentPassword?: string;
  newPassword: string;
}): Promise<{ ok: boolean }> {
  return withDemoFallback(
    () =>
      apiRequest('/api/auth/wedding/change-password', {
        method: 'POST',
        body: JSON.stringify(dto),
      }),
    () => {
      const sess = getDemoSession();
      if (!sess.weddingAdmin) {
        throw new ApiHttpError(401, 'يرجى تسجيل الدخول أولاً');
      }
      const store = getDemoStore();
      const idx = store.weddings.findIndex(
        (w) => w.id === sess.weddingAdmin?.weddingId,
      );
      if (idx === -1) throw new ApiHttpError(404, 'الدعوة غير موجودة');
      if (
        !sess.weddingAdmin.impersonatedBySuperAdmin &&
        dto.currentPassword !== store.weddings[idx].demoPassword
      ) {
        throw new ApiHttpError(401, 'كلمة المرور الحالية غير صحيحة');
      }
      store.weddings[idx].demoPassword = dto.newPassword;
      saveDemoStore(store);
      return { ok: true };
    },
    { preferDemoWhenSessionActive: true },
  );
}

export async function changeSuperAdminPassword(dto: {
  currentPassword: string;
  newPassword: string;
}): Promise<{ ok: boolean }> {
  return withDemoFallback(
    () =>
      apiRequest('/api/auth/super-admin/change-password', {
        method: 'POST',
        body: JSON.stringify(dto),
      }),
    () => {
      const store = getDemoStore();
      if (dto.currentPassword !== store.superAdminPassword) {
        throw new ApiHttpError(401, 'كلمة المرور الحالية غير صحيحة');
      }
      store.superAdminPassword = dto.newPassword;
      saveDemoStore(store);
      return { ok: true };
    },
    { preferDemoWhenSessionActive: true },
  );
}

// ============================================================================
// WEDDING ADMIN PANEL
// ============================================================================

function buildDemoWeddingMePayload(
  store: DemoStoreState,
  weddingId: string,
  impersonated: boolean,
): WeddingAdminMePayload {
  const raw =
    store.weddings.find((w) => w.id === weddingId) ?? store.weddings[0];
  const hydrated = hydrateDemoWeddingRelations(store, raw);
  const pkg =
    store.packages.find((p) => p.id === hydrated.packageId) ?? store.packages[0];
  const guests = store.guestsByWedding[hydrated.id] ?? [];
  const wishes = store.wishesByWedding[hydrated.id] ?? [];

  return {
    ...hydrated,
    allowedThemeIds: pkg.allowedThemeIds ?? store.themes.map((t) => t.id),
    featureOverrides: hydrated.featureOverrides,
    impersonatedBySuperAdmin: impersonated,
    guestSummary: {
      total: guests.length,
      confirmed: guests.filter((g) => g.rsvpStatus === 'CONFIRMED').length,
      declined: guests.filter((g) => g.rsvpStatus === 'DECLINED').length,
      pending: guests.filter((g) => g.rsvpStatus === 'PENDING').length,
      confirmedHeadcount: guests
        .filter((g) => g.rsvpStatus === 'CONFIRMED')
        .reduce((sum, g) => sum + g.rsvpHeadcount, 0),
      opened: guests.filter((g) => g.openedCount > 0).length,
      whatsappSent: guests.filter((g) => g.inviteSent).length,
    },
    wishesSummary: {
      total: wishes.length,
      approved: wishes.filter((w) => w.isApproved).length,
      pending: wishes.filter((w) => !w.isApproved).length,
    },
    paymentStatus: hydrated.paymentStatus,
    isDemoMode: true,
  };
}

export async function getMyWedding(): Promise<WeddingAdminMePayload> {
  return withDemoFallback(
    () => apiRequest<WeddingAdminMePayload>('/api/wedding-admin/me'),
    () => {
      const sess = getDemoSession();
      if (!sess.weddingAdmin) {
        throw new ApiHttpError(401, 'غير مسجل الدخول');
      }
      const store = getDemoStore();
      return buildDemoWeddingMePayload(
        store,
        sess.weddingAdmin.weddingId,
        sess.weddingAdmin.impersonatedBySuperAdmin,
      );
    },
    { preferDemoWhenSessionActive: true },
  );
}

export async function updateMyWedding(
  dto: UpdateWeddingMeInput,
): Promise<WeddingAdminMePayload> {
  return withDemoFallback(
    () =>
      apiRequest<WeddingAdminMePayload>('/api/wedding-admin/me', {
        method: 'PATCH',
        body: JSON.stringify(dto),
      }),
    () => {
      const sess = getDemoSession();
      if (!sess.weddingAdmin) {
        throw new ApiHttpError(401, 'غير مسجل الدخول');
      }
      const store = getDemoStore();
      const idx = store.weddings.findIndex(
        (w) => w.id === sess.weddingAdmin?.weddingId,
      );
      if (idx === -1) throw new ApiHttpError(404, 'الحساب غير موجود');

      const current = hydrateDemoWeddingRelations(store, store.weddings[idx]);
      const reservedSlugs = new Set([
        'admin',
        'super-admin',
        'gallery',
        'api',
        'assets',
        '_next',
      ]);

      let nextSlug = current.slug;
      if (dto.slug !== undefined) {
        const cleaned = dto.slug.trim().toLowerCase();
        if (
          cleaned.length < 2 ||
          cleaned.length > 80 ||
          !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(cleaned)
        ) {
          throw new ApiHttpError(
            400,
            'صيغة الرابط غير صالحة — استخدم أحرف إنجليزية صغيرة وأرقام وشرطة فقط',
          );
        }
        if (reservedSlugs.has(cleaned)) {
          throw new ApiHttpError(
            400,
            'هذا الرابط محجوز للنظام، يرجى اختيار رابط آخر',
          );
        }
        if (
          cleaned !== current.slug &&
          store.weddings.some((w) => w.id !== current.id && w.slug === cleaned)
        ) {
          throw new ApiHttpError(409, 'هذا الرابط مستخدم بالفعل');
        }
        nextSlug = cleaned;
      }

      const coords =
        dto.googleMapsUrl &&
        dto.venueLat === undefined &&
        dto.venueLng === undefined
          ? parseGoogleMapsCoords(dto.googleMapsUrl)
          : null;

      const updated: DemoWeddingRecord = {
        ...current,
        ...dto,
        slug: nextSlug,
        venueLat:
          dto.venueLat !== undefined
            ? dto.venueLat
            : coords
              ? coords.lat
              : current.venueLat,
        venueLng:
          dto.venueLng !== undefined
            ? dto.venueLng
            : coords
              ? coords.lng
              : current.venueLng,
        effectsConfig: dto.effectsConfig
          ? { ...current.effectsConfig, ...dto.effectsConfig }
          : current.effectsConfig,
        sectionVisibility: dto.sectionVisibility
          ? { ...current.sectionVisibility, ...dto.sectionVisibility }
          : current.sectionVisibility,
        contentConfig: dto.contentConfig
          ? {
              ...current.contentConfig,
              ...dto.contentConfig,
              poetry: dto.contentConfig.poetry
                ? {
                    ...current.contentConfig.poetry,
                    ...dto.contentConfig.poetry,
                  }
                : current.contentConfig.poetry,
              rsvp: dto.contentConfig.rsvp
                ? { ...current.contentConfig.rsvp, ...dto.contentConfig.rsvp }
                : current.contentConfig.rsvp,
              wishes: dto.contentConfig.wishes
                ? {
                    ...current.contentConfig.wishes,
                    ...dto.contentConfig.wishes,
                  }
                : current.contentConfig.wishes,
              videoEdit: dto.contentConfig.videoEdit
                ? {
                    ...(current.contentConfig.videoEdit ?? {}),
                    ...dto.contentConfig.videoEdit,
                  }
                : current.contentConfig.videoEdit,
              posterCrop: dto.contentConfig.posterCrop
                ? {
                    ...(current.contentConfig.posterCrop ?? {}),
                    ...dto.contentConfig.posterCrop,
                  }
                : current.contentConfig.posterCrop,
            }
          : current.contentConfig,
        themeOverrides:
          dto.themeOverrides === undefined
            ? current.themeOverrides
            : dto.themeOverrides,
        updatedAt: new Date().toISOString(),
      };

      const hydrated = hydrateDemoWeddingRelations(store, updated);
      store.weddings[idx] = hydrated;

      if (nextSlug !== current.slug) {
        if (store.platformSettings.defaultDemoWeddingSlug === current.slug) {
          store.platformSettings.defaultDemoWeddingSlug = nextSlug;
        }
        setDemoSession({
          ...sess,
          weddingAdmin: {
            ...sess.weddingAdmin,
            slug: nextSlug,
          },
        });
        if (typeof window !== 'undefined') {
          try {
            window.localStorage.removeItem(`re_demo_wedding_${current.slug}`);
          } catch {
            // ignore
          }
        }
      }

      saveDemoStore(store);
      syncPublicWeddingOverride(
        hydrated,
        store.wishesByWedding[hydrated.id] ?? [],
      );
      return buildDemoWeddingMePayload(
        store,
        hydrated.id,
        sess.weddingAdmin.impersonatedBySuperAdmin,
      );
    },
    { preferDemoWhenSessionActive: true },
  );
}

export async function listMyWeddingThemes(): Promise<WeddingAdminThemeItem[]> {
  return withDemoFallback(
    () => apiRequest<WeddingAdminThemeItem[]>('/api/wedding-admin/themes'),
    () => {
      const sess = getDemoSession();
      const store = getDemoStore();
      const wedding =
        store.weddings.find((w) => w.id === sess.weddingAdmin?.weddingId) ??
        store.weddings[0];
      const pkg =
        store.packages.find((p) => p.id === wedding.packageId) ??
        store.packages[0];
      const allowed = new Set(pkg.allowedThemeIds ?? []);
      return store.themes
        .filter((t) => t.isActive)
        .map((t) => ({
          ...t,
          isAllowed: allowed.size === 0 || allowed.has(t.id),
          isCurrent: t.id === wedding.themeId,
        }));
    },
    { preferDemoWhenSessionActive: true },
  );
}

// Guests API
export async function listGuests(params?: {
  search?: string;
  rsvpStatus?: RsvpStatus | '';
  groupTag?: GuestGroupTag | '';
  whatsappSent?: 'all' | 'sent' | 'unsent';
}): Promise<AdminGuest[]> {
  const qs = new URLSearchParams();
  if (params?.search) qs.set('search', params.search);
  if (params?.rsvpStatus) qs.set('rsvpStatus', params.rsvpStatus);
  if (params?.groupTag) qs.set('groupTag', params.groupTag);
  if (params?.whatsappSent && params.whatsappSent !== 'all') {
    qs.set('whatsappSent', params.whatsappSent);
  }
  const suffix = qs.toString() ? `?${qs.toString()}` : '';

  return withDemoFallback(
    () => apiRequest<AdminGuest[]>(`/api/wedding-admin/guests${suffix}`),
    () => {
      const sess = getDemoSession();
      const store = getDemoStore();
      const wId = sess.weddingAdmin?.weddingId ?? store.weddings[0].id;
      let list = [...(store.guestsByWedding[wId] ?? [])];
      if (params?.rsvpStatus) {
        list = list.filter((g) => g.rsvpStatus === params.rsvpStatus);
      }
      if (params?.groupTag) {
        list = list.filter((g) => g.groupTag === params.groupTag);
      }
      if (params?.whatsappSent === 'sent') {
        list = list.filter((g) => g.inviteSent);
      } else if (params?.whatsappSent === 'unsent') {
        list = list.filter((g) => !g.inviteSent);
      }
      if (params?.search?.trim()) {
        const q = params.search.trim().toLowerCase();
        list = list.filter(
          (g) =>
            g.displayName.toLowerCase().includes(q) ||
            (g.phone ?? '').toLowerCase().includes(q) ||
            g.inviteCode.toLowerCase().includes(q),
        );
      }
      return list;
    },
    { preferDemoWhenSessionActive: true },
  );
}

export async function getGuestStats(): Promise<GuestStatsSummary> {
  return withDemoFallback(
    () => apiRequest<GuestStatsSummary>('/api/wedding-admin/guests/stats'),
    () => {
      const sess = getDemoSession();
      const store = getDemoStore();
      const wId = sess.weddingAdmin?.weddingId ?? store.weddings[0].id;
      const wedding =
        store.weddings.find((w) => w.id === wId) ?? store.weddings[0];
      const guests = store.guestsByWedding[wId] ?? [];
      const byGroup: Record<string, number> = {};
      for (const g of guests) {
        byGroup[g.groupTag] = (byGroup[g.groupTag] || 0) + 1;
      }
      const confirmed = guests.filter((g) => g.rsvpStatus === 'CONFIRMED');
      return {
        total: guests.length,
        confirmed: confirmed.length,
        declined: guests.filter((g) => g.rsvpStatus === 'DECLINED').length,
        pending: guests.filter((g) => g.rsvpStatus === 'PENDING').length,
        confirmedHeadcount: confirmed.reduce((s, g) => s + g.rsvpHeadcount, 0),
        openedCount: guests.filter((g) => g.openedCount > 0).length,
        whatsappSentCount: guests.filter((g) => g.inviteSent).length,
        maxGuests: wedding.effectiveFeatures.maxGuests,
        remainingSlots: Math.max(
          0,
          wedding.effectiveFeatures.maxGuests - guests.length,
        ),
        byGroup,
      };
    },
    { preferDemoWhenSessionActive: true },
  );
}

export async function createGuest(dto: {
  displayName: string;
  phone?: string | null;
  plusOnesAllowed?: number;
  groupTag?: GuestGroupTag;
  inviteCode?: string;
  notes?: string | null;
}): Promise<AdminGuest> {
  return withDemoFallback(
    () =>
      apiRequest<AdminGuest>('/api/wedding-admin/guests', {
        method: 'POST',
        body: JSON.stringify(dto),
      }),
    () => {
      const sess = getDemoSession();
      const store = getDemoStore();
      const wId = sess.weddingAdmin?.weddingId ?? store.weddings[0].id;
      const now = new Date().toISOString();
      const code =
        dto.inviteCode?.trim().toUpperCase() ||
        `G-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
      const created: AdminGuest = {
        id: `guest-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        weddingId: wId,
        inviteCode: code,
        displayName: dto.displayName.trim(),
        phone: dto.phone ? normalizePhone(dto.phone) || dto.phone.trim() : null,
        plusOnesAllowed: dto.plusOnesAllowed ?? 1,
        groupTag: dto.groupTag ?? 'OTHER',
        rsvpStatus: 'PENDING',
        rsvpHeadcount: 1,
        rsvpMessage: null,
        rsvpAt: null,
        openedCount: 0,
        firstOpenedAt: null,
        lastOpenedAt: null,
        whatsappSentAt: null,
        inviteSent: false,
        notes: dto.notes ?? null,
        createdAt: now,
        updatedAt: now,
      };
      store.guestsByWedding[wId] = [
        created,
        ...(store.guestsByWedding[wId] ?? []),
      ];
      saveDemoStore(store);
      return created;
    },
    { preferDemoWhenSessionActive: true },
  );
}

export async function updateGuest(
  id: string,
  dto: Partial<{
    displayName: string;
    phone: string | null;
    plusOnesAllowed: number;
    groupTag: GuestGroupTag;
    rsvpStatus: RsvpStatus;
    rsvpHeadcount: number;
    rsvpMessage: string | null;
    notes: string | null;
    whatsappSent: boolean;
  }>,
): Promise<AdminGuest> {
  return withDemoFallback(
    () =>
      apiRequest<AdminGuest>(`/api/wedding-admin/guests/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(dto),
      }),
    () => {
      const sess = getDemoSession();
      const store = getDemoStore();
      const wId = sess.weddingAdmin?.weddingId ?? store.weddings[0].id;
      const list = store.guestsByWedding[wId] ?? [];
      const idx = list.findIndex((g) => g.id === id);
      if (idx === -1) throw new ApiHttpError(404, 'المدعو غير موجود');
      const prev = list[idx];
      const next: AdminGuest = {
        ...prev,
        ...dto,
        phone:
          dto.phone === undefined
            ? prev.phone
            : dto.phone
              ? normalizePhone(dto.phone) || dto.phone
              : null,
        whatsappSentAt:
          dto.whatsappSent === true
            ? prev.whatsappSentAt ?? new Date().toISOString()
            : dto.whatsappSent === false
              ? null
              : prev.whatsappSentAt,
        inviteSent:
          dto.whatsappSent !== undefined ? dto.whatsappSent : prev.inviteSent,
        updatedAt: new Date().toISOString(),
      };
      list[idx] = next;
      store.guestsByWedding[wId] = list;
      saveDemoStore(store);
      return next;
    },
    { preferDemoWhenSessionActive: true },
  );
}

export async function deleteGuest(id: string): Promise<{ ok: boolean }> {
  return withDemoFallback(
    () =>
      apiRequest<{ ok: boolean }>(`/api/wedding-admin/guests/${id}`, {
        method: 'DELETE',
      }),
    () => {
      const sess = getDemoSession();
      const store = getDemoStore();
      const wId = sess.weddingAdmin?.weddingId ?? store.weddings[0].id;
      store.guestsByWedding[wId] = (store.guestsByWedding[wId] ?? []).filter(
        (g) => g.id !== id,
      );
      saveDemoStore(store);
      return { ok: true };
    },
    { preferDemoWhenSessionActive: true },
  );
}

export async function bulkImportGuests(
  guests: Array<{
    displayName: string;
    phone?: string | null;
    plusOnesAllowed?: number;
    groupTag?: GuestGroupTag;
    notes?: string | null;
  }>,
): Promise<{ createdCount: number; skippedCount: number; maxGuests: number }> {
  return withDemoFallback(
    () =>
      apiRequest('/api/wedding-admin/guests/bulk-import', {
        method: 'POST',
        body: JSON.stringify({ guests }),
      }),
    () => {
      const sess = getDemoSession();
      const store = getDemoStore();
      const wId = sess.weddingAdmin?.weddingId ?? store.weddings[0].id;
      const wedding =
        store.weddings.find((w) => w.id === wId) ?? store.weddings[0];
      const existing = store.guestsByWedding[wId] ?? [];
      const now = new Date().toISOString();
      const created: AdminGuest[] = guests.map((item, i) => ({
        id: `guest-imp-${Date.now()}-${i}`,
        weddingId: wId,
        inviteCode: `G-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
        displayName: item.displayName.trim(),
        phone: item.phone ? normalizePhone(item.phone) || item.phone : null,
        plusOnesAllowed: item.plusOnesAllowed ?? 1,
        groupTag: item.groupTag ?? 'OTHER',
        rsvpStatus: 'PENDING',
        rsvpHeadcount: 1,
        rsvpMessage: null,
        rsvpAt: null,
        openedCount: 0,
        firstOpenedAt: null,
        lastOpenedAt: null,
        whatsappSentAt: null,
        inviteSent: false,
        notes: item.notes ?? null,
        createdAt: now,
        updatedAt: now,
      }));
      store.guestsByWedding[wId] = [...created, ...existing];
      saveDemoStore(store);
      return {
        createdCount: created.length,
        skippedCount: 0,
        maxGuests: wedding.effectiveFeatures.maxGuests,
      };
    },
    { preferDemoWhenSessionActive: true },
  );
}

export async function bulkMarkGuestsSent(
  guestIds: string[],
  sent = true,
): Promise<{ updatedCount: number }> {
  return withDemoFallback(
    () =>
      apiRequest('/api/wedding-admin/guests/bulk-mark-sent', {
        method: 'POST',
        body: JSON.stringify({ guestIds, sent }),
      }),
    () => {
      const sess = getDemoSession();
      const store = getDemoStore();
      const wId = sess.weddingAdmin?.weddingId ?? store.weddings[0].id;
      const idSet = new Set(guestIds);
      const now = new Date().toISOString();
      let updatedCount = 0;
      store.guestsByWedding[wId] = (store.guestsByWedding[wId] ?? []).map((g) => {
        if (!idSet.has(g.id)) return g;
        updatedCount += 1;
        return {
          ...g,
          inviteSent: sent,
          whatsappSentAt: sent ? g.whatsappSentAt ?? now : null,
        };
      });
      saveDemoStore(store);
      return { updatedCount };
    },
    { preferDemoWhenSessionActive: true },
  );
}

export async function bulkDeleteGuests(
  guestIds: string[],
): Promise<{ deletedCount: number }> {
  return withDemoFallback(
    () =>
      apiRequest('/api/wedding-admin/guests/bulk-delete', {
        method: 'POST',
        body: JSON.stringify({ guestIds }),
      }),
    () => {
      const sess = getDemoSession();
      const store = getDemoStore();
      const wId = sess.weddingAdmin?.weddingId ?? store.weddings[0].id;
      const idSet = new Set(guestIds);
      const before = store.guestsByWedding[wId] ?? [];
      const after = before.filter((g) => !idSet.has(g.id));
      store.guestsByWedding[wId] = after;
      saveDemoStore(store);
      return { deletedCount: before.length - after.length };
    },
    { preferDemoWhenSessionActive: true },
  );
}

// Wishes API
export async function listWishes(
  status: 'all' | 'approved' | 'pending' = 'all',
): Promise<AdminWish[]> {
  return withDemoFallback(
    () => apiRequest<AdminWish[]>(`/api/wedding-admin/wishes?status=${status}`),
    () => {
      const sess = getDemoSession();
      const store = getDemoStore();
      const wId = sess.weddingAdmin?.weddingId ?? store.weddings[0].id;
      const list = store.wishesByWedding[wId] ?? [];
      if (status === 'approved') return list.filter((w) => w.isApproved);
      if (status === 'pending') return list.filter((w) => !w.isApproved);
      return list;
    },
    { preferDemoWhenSessionActive: true },
  );
}

export async function updateWish(
  id: string,
  dto: { isApproved?: boolean; guestName?: string; message?: string },
): Promise<AdminWish> {
  return withDemoFallback(
    () =>
      apiRequest<AdminWish>(`/api/wedding-admin/wishes/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(dto),
      }),
    () => {
      const sess = getDemoSession();
      const store = getDemoStore();
      const wId = sess.weddingAdmin?.weddingId ?? store.weddings[0].id;
      const list = store.wishesByWedding[wId] ?? [];
      const idx = list.findIndex((w) => w.id === id);
      if (idx === -1) throw new ApiHttpError(404, 'التهنئة غير موجودة');
      list[idx] = {
        ...list[idx],
        ...dto,
        updatedAt: new Date().toISOString(),
      };
      store.wishesByWedding[wId] = list;
      saveDemoStore(store);
      const w = store.weddings.find((item) => item.id === wId);
      if (w) syncPublicWeddingOverride(w, list);
      return list[idx];
    },
    { preferDemoWhenSessionActive: true },
  );
}

export async function deleteWish(id: string): Promise<{ ok: boolean }> {
  return withDemoFallback(
    () =>
      apiRequest<{ ok: boolean }>(`/api/wedding-admin/wishes/${id}`, {
        method: 'DELETE',
      }),
    () => {
      const sess = getDemoSession();
      const store = getDemoStore();
      const wId = sess.weddingAdmin?.weddingId ?? store.weddings[0].id;
      const next = (store.wishesByWedding[wId] ?? []).filter(
        (w) => w.id !== id,
      );
      store.wishesByWedding[wId] = next;
      saveDemoStore(store);
      const w = store.weddings.find((item) => item.id === wId);
      if (w) syncPublicWeddingOverride(w, next);
      return { ok: true };
    },
    { preferDemoWhenSessionActive: true },
  );
}

// ============================================================================
// SIGNED MEDIA UPLOAD (WITH PROGRESS BAR + DEMO FALLBACK)
// ============================================================================

const EXT_MIME_MAP: Record<string, string> = {
  mp4: 'video/mp4',
  mov: 'video/quicktime',
  webm: 'video/webm',
  m4v: 'video/x-m4v',
  '3gp': 'video/3gpp',
  mpeg: 'video/mpeg',
  mpg: 'video/mpeg',
  mkv: 'video/x-matroska',
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  m4a: 'audio/mp4',
  aac: 'audio/aac',
  ogg: 'audio/ogg',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  avif: 'image/avif',
  heic: 'image/heic',
  heif: 'image/heif',
  gif: 'image/gif',
};

export function inferUploadMimeType(
  file: File,
  assetType: UploadAssetType,
): string {
  const raw = (file.type || '').trim().toLowerCase().split(';')[0].trim();
  if (raw && raw !== 'application/octet-stream') {
    return raw;
  }

  const ext = file.name.split('.').pop()?.trim().toLowerCase() ?? '';
  if (ext === 'webm' && assetType === 'AUDIO') return 'audio/webm';
  if (ext === 'ogg' && assetType === 'VIDEO') return 'video/ogg';
  if (ext && EXT_MIME_MAP[ext]) {
    return EXT_MIME_MAP[ext];
  }

  if (assetType === 'VIDEO') return 'video/mp4';
  if (assetType === 'AUDIO') return 'audio/mpeg';
  return 'image/jpeg';
}

function parseXhrUploadError(
  status: number,
  responseText: string,
  fileSizeBytes: number,
  maxBucketUploadMb = 50,
): string {
  let detail = '';
  try {
    const parsed = JSON.parse(responseText) as {
      message?: string;
      error?: string;
      statusCode?: string | number;
    };
    detail = String(parsed.message || parsed.error || '').trim();
  } catch {
    detail = responseText.trim().slice(0, 180);
  }

  const sizeMb = fileSizeBytes / (1024 * 1024);
  const looksTooLarge =
    status === 413 ||
    sizeMb > maxBucketUploadMb ||
    /payload too large|maximum allowed size|exceeded|file size/i.test(detail);

  if (looksTooLarge) {
    return `حجم الملف (${sizeMb.toFixed(1)} ميجابايت) يتجاوز الحد الأقصى للتخزين السحابي (${maxBucketUploadMb} ميجابايت). استخدم خيار «قص وضغط وتصدير ثم رفع» في محرر الفيديو لتقليص الحجم تلقائياً.`;
  }

  if (/mime|content[- ]type|invalid type/i.test(detail)) {
    return `صيغة الملف غير مدعومة من التخزين السحابي (${detail}). جرب تصدير الفيديو عبر المحرر أو استخدام صيغة MP4/JPG/PNG.`;
  }

  return detail
    ? `فشل رفع الملف (${status}): ${detail}`
    : `فشل رفع الملف (${status}) — يرجى المحاولة مرة أخرى`;
}

function uploadFileViaXhr(
  uploadUrl: string,
  file: File,
  onProgress?: (percent: number) => void,
  maxBucketUploadMb = 50,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append('cacheControl', '3600');
    formData.append('', file);

    const xhr = new XMLHttpRequest();
    xhr.open('PUT', uploadUrl, true);
    xhr.setRequestHeader('x-upsert', 'true');
    // Do NOT set Content-Type manually; browser sets multipart/form-data boundary automatically

    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable && onProgress) {
        const pct = Math.min(99, Math.round((ev.loaded / ev.total) * 100));
        onProgress(pct);
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress?.(100);
        resolve();
      } else {
        reject(
          new Error(
            parseXhrUploadError(
              xhr.status,
              xhr.responseText || '',
              file.size,
              maxBucketUploadMb,
            ),
          ),
        );
      }
    };

    xhr.onerror = () =>
      reject(new Error('تعذر الاتصال بخدمة التخزين السحابي، تأكد من اتصال الإنترنت'));
    xhr.send(formData);
  });
}

function fileToDemoUrl(file: File): Promise<string> {
  // Small images/audio (<= 1.5MB) convert to persistent DataURL; larger files use fast ObjectURL
  if (file.size <= 1.5 * 1024 * 1024) {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          resolve(reader.result);
        } else {
          resolve(URL.createObjectURL(file));
        }
      };
      reader.onerror = () => resolve(URL.createObjectURL(file));
      reader.readAsDataURL(file);
    });
  }
  return Promise.resolve(URL.createObjectURL(file));
}

export async function uploadAsset(params: {
  scope: UploadScope;
  assetType: UploadAssetType;
  file: File;
  weddingId?: string;
  onProgress?: (percent: number) => void;
}): Promise<UploadAssetResult> {
  const { scope, assetType, file, weddingId, onProgress } = params;
  const prefix =
    scope === 'super-admin' ? '/api/super-admin/media' : '/api/wedding-admin/media';

  const mimeType = inferUploadMimeType(file, assetType);

  const runDemoUpload = async (): Promise<UploadAssetResult> => {
    onProgress?.(25);
    const url = await fileToDemoUrl(file);
    onProgress?.(100);
    return {
      publicUrl: url,
      isDemo: true,
    };
  };

  const sess = getDemoSession();
  const inLocalDemo =
    DEMO_FALLBACK_ENABLED && (sess.superAdmin || sess.weddingAdmin !== null);

  try {
    onProgress?.(5);
    const signed = await apiRequest<{
      uploadUrl: string;
      storageBucket: string;
      storagePath: string;
      publicUrl: string;
      maxBucketUploadMb?: number;
    }>(`${prefix}/signed-upload`, {
      method: 'POST',
      body: JSON.stringify({
        assetType,
        filename: file.name,
        mimeType,
        sizeBytes: file.size,
        weddingId,
      }),
    });

    await uploadFileViaXhr(
      signed.uploadUrl,
      file,
      onProgress,
      signed.maxBucketUploadMb ?? 50,
    );

    const confirmed = await apiRequest<{ id: string; publicUrl: string }>(
      `${prefix}/confirm`,
      {
        method: 'POST',
        body: JSON.stringify({
          assetType,
          storageBucket: signed.storageBucket,
          storagePath: signed.storagePath,
          publicUrl: signed.publicUrl,
          mimeType,
          sizeBytes: file.size,
          originalFilename: file.name,
          weddingId,
        }),
      },
    );

    return {
      id: confirmed.id,
      publicUrl: confirmed.publicUrl || signed.publicUrl,
      storagePath: signed.storagePath,
    };
  } catch (err) {
    if (
      DEMO_FALLBACK_ENABLED &&
      (err instanceof ApiUnreachableError ||
        (inLocalDemo && err instanceof ApiHttpError && err.status === 401))
    ) {
      return runDemoUpload();
    }
    throw err;
  }
}

// ============================================================================
// SUPER ADMIN PANEL
// ============================================================================

export async function getSuperAnalytics(): Promise<SuperAdminAnalytics> {
  return withDemoFallback(
    () => apiRequest<SuperAdminAnalytics>('/api/super-admin/analytics'),
    () => {
      const store = getDemoStore();
      const weddings = store.weddings.map((w) =>
        hydrateDemoWeddingRelations(store, w),
      );
      const byPaymentStatus: Record<string, number> = {
        PENDING: 0,
        PAID: 0,
        PARTIAL: 0,
        COMPED: 0,
        REFUNDED: 0,
      };
      let totalRevenueEgp = 0;
      let totalAgreedEgp = 0;
      const pkgMap = new Map<
        string,
        { packageId: string; nameAr: string; count: number; revenueEgp: number }
      >();

      for (const w of weddings) {
        byPaymentStatus[w.paymentStatus] =
          (byPaymentStatus[w.paymentStatus] || 0) + 1;
        const paid =
          w.paymentStatus === 'PAID' || w.paymentStatus === 'PARTIAL'
            ? w.amountPaidEgp
            : 0;
        const agreed =
          w.paymentStatus === 'COMPED' || w.paymentStatus === 'REFUNDED'
            ? 0
            : w.agreedPriceEgp;
        totalRevenueEgp += paid;
        totalAgreedEgp += agreed;

        const curr = pkgMap.get(w.packageId) ?? {
          packageId: w.packageId,
          nameAr: w.packageInfo?.nameAr ?? 'الباقة',
          count: 0,
          revenueEgp: 0,
        };
        curr.count += 1;
        curr.revenueEgp += paid;
        pkgMap.set(w.packageId, curr);
      }

      const allGuests = Object.values(store.guestsByWedding).flat();
      const allWishes = Object.values(store.wishesByWedding).flat();
      const confirmed = allGuests.filter((g) => g.rsvpStatus === 'CONFIRMED');

      return {
        totalWeddings: weddings.length,
        publishedWeddings: weddings.filter((w) => w.isPublished).length,
        demoWeddings: weddings.filter((w) => w.isDemoShowcase).length,
        totalGuests: allGuests.length,
        confirmedGuests: confirmed.length,
        confirmedHeadcount: confirmed.reduce((s, g) => s + g.rsvpHeadcount, 0),
        declinedGuests: allGuests.filter((g) => g.rsvpStatus === 'DECLINED')
          .length,
        pendingGuests: allGuests.filter((g) => g.rsvpStatus === 'PENDING')
          .length,
        totalWishes: allWishes.length,
        approvedWishes: allWishes.filter((w) => w.isApproved).length,
        pendingWishes: allWishes.filter((w) => !w.isApproved).length,
        totalRevenueEgp,
        totalAgreedEgp,
        remainingBalanceEgp: Math.max(0, totalAgreedEgp - totalRevenueEgp),
        byPaymentStatus,
        revenueByPackage: Array.from(pkgMap.values()),
        recentWeddings: weddings.slice(0, 6).map((w) => ({
          id: w.id,
          slug: w.slug,
          groomNameAr: w.groomNameAr,
          brideNameAr: w.brideNameAr,
          eventDateIso: w.eventDateIso,
          paymentStatus: w.paymentStatus,
          amountPaidEgp: w.amountPaidEgp,
          packageNameAr: w.packageInfo?.nameAr ?? 'الباقة',
          guestsCount: (store.guestsByWedding[w.id] ?? []).length,
          isPublished: w.isPublished,
          isDemoShowcase: w.isDemoShowcase,
        })),
      };
    },
    { preferDemoWhenSessionActive: true },
  );
}

export async function getPlatformSettings(): Promise<PlatformSettingsPublic> {
  return withDemoFallback(
    () => apiRequest<PlatformSettingsPublic>('/api/super-admin/settings'),
    () => getDemoStore().platformSettings,
    { preferDemoWhenSessionActive: true },
  );
}

export async function updatePlatformSettings(
  dto: Partial<PlatformSettingsPublic>,
): Promise<PlatformSettingsPublic> {
  return withDemoFallback(
    () =>
      apiRequest<PlatformSettingsPublic>('/api/super-admin/settings', {
        method: 'PATCH',
        body: JSON.stringify(dto),
      }),
    () => {
      const store = getDemoStore();
      store.platformSettings = {
        ...store.platformSettings,
        ...dto,
        supportWhatsapp: dto.supportWhatsapp
          ? normalizePhone(dto.supportWhatsapp) || dto.supportWhatsapp
          : store.platformSettings.supportWhatsapp,
      };
      saveDemoStore(store);
      return store.platformSettings;
    },
    { preferDemoWhenSessionActive: true },
  );
}

export async function listSuperWeddings(
  search?: string,
): Promise<SuperAdminWeddingRow[]> {
  const qs = search?.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
  return withDemoFallback(
    () => apiRequest<SuperAdminWeddingRow[]>(`/api/super-admin/weddings${qs}`),
    () => {
      const store = getDemoStore();
      let list = store.weddings.map((w) =>
        hydrateDemoWeddingRelations(store, w),
      );
      if (search?.trim()) {
        const q = search.trim().toLowerCase();
        list = list.filter(
          (w) =>
            w.slug.toLowerCase().includes(q) ||
            w.groomNameAr.toLowerCase().includes(q) ||
            w.brideNameAr.toLowerCase().includes(q) ||
            w.groomNameEn.toLowerCase().includes(q) ||
            w.brideNameEn.toLowerCase().includes(q) ||
            (w.clientName ?? '').toLowerCase().includes(q),
        );
      }
      return list;
    },
    { preferDemoWhenSessionActive: true },
  );
}

export async function createSuperWedding(
  dto: CreateWeddingSuperInput,
): Promise<SuperAdminWeddingRow> {
  return withDemoFallback(
    () =>
      apiRequest<SuperAdminWeddingRow>('/api/super-admin/weddings', {
        method: 'POST',
        body: JSON.stringify(dto),
      }),
    () => {
      const store = getDemoStore();
      if (store.weddings.some((w) => w.slug === dto.slug)) {
        throw new ApiHttpError(409, `الرابط (${dto.slug}) مستخدم بالفعل`);
      }
      const pkg =
        store.packages.find((p) => p.id === dto.packageId) ?? store.packages[0];
      const theme =
        store.themes.find((t) => t.id === dto.themeId) ?? store.themes[0];
      const coords = parseGoogleMapsCoords(dto.googleMapsUrl);
      const now = new Date().toISOString();
      const groomFamilyAr = dto.groomFamilyAr || 'آل العريس';
      const brideFamilyAr = dto.brideFamilyAr || 'آل العروس';
      const effectiveFeatures = computeEffectiveFeatures(
        pkg.features,
        dto.featureOverrides,
      );

      const created: DemoWeddingRecord = {
        id: `wedding-${Date.now()}`,
        slug: dto.slug,
        packageId: pkg.id,
        themeId: theme.id,
        demoPassword: dto.password,
        groomNameAr: dto.groomNameAr,
        brideNameAr: dto.brideNameAr,
        groomNameEn: dto.groomNameEn,
        brideNameEn: dto.brideNameEn,
        groomFamilyAr,
        groomFamilyEn: dto.groomFamilyEn || "Groom's Family",
        brideFamilyAr,
        brideFamilyEn: dto.brideFamilyEn || "Bride's Family",
        monogram:
          dto.monogram ||
          `${dto.groomNameEn.charAt(0).toUpperCase()} & ${dto.brideNameEn.charAt(0).toUpperCase()}`,
        nameLanguage: dto.nameLanguage ?? 'ar',
        defaultIntroStyle: effectiveFeatures.allIntroStyles
          ? (dto.defaultIntroStyle ?? 'floral')
          : 'floral',
        eventDateIso: dto.eventDateIso,
        venueName: dto.venueName,
        venueArea: dto.venueArea,
        googleMapsUrl: dto.googleMapsUrl,
        venueLat: dto.venueLat ?? coords?.lat ?? 30.0074,
        venueLng: dto.venueLng ?? coords?.lng ?? 31.4913,
        videoUrl: null,
        videoPosterUrl: '/assets/demo-couple-bg.jpg',
        musicUrl: '/assets/demo-music.wav',
        audioMode: 'music_priority',
        effectsConfig: {
          ...DEFAULT_EFFECTS_CONFIG,
          fallingRosesEnabled: effectiveFeatures.fallingRosesEffect,
          bottomConfettiEnabled: effectiveFeatures.confettiEffect,
          popSoundEnabled: effectiveFeatures.popSoundEffect,
          fallingRosesColors: ['#9b111e', '#c41e3a', '#d92b4b', '#7a0c17'],
        },
        sectionOrder: [...DEFAULT_SECTION_ORDER],
        sectionVisibility: {
          ...DEFAULT_SECTION_VISIBILITY,
          poetry: effectiveFeatures.poetrySection,
          gallery: effectiveFeatures.photoGallery,
        },
        contentConfig: {
          ...DEFAULT_AHMED_REHAM_CONTENT,
          familiesText: `يتشرف ${groomFamilyAr} و${brideFamilyAr} بدعوة سيادتكم لحضور حفل زفاف نجليهما ومشاركتهما هذه الليلة السعيدة.`,
          gallery: [],
        },
        themeOverrides: null,
        theme,
        effectiveThemeConfig: theme.config,
        effectiveFeatures,
        packageInfo: {
          id: pkg.id,
          slug: pkg.slug,
          nameAr: pkg.nameAr,
          nameEn: pkg.nameEn,
        },
        wishes: [],
        guest: null,
        clientName: dto.clientName ?? null,
        clientPhone: dto.clientPhone ?? null,
        clientEmail: dto.clientEmail ?? null,
        paymentStatus: dto.paymentStatus ?? 'PENDING',
        agreedPriceEgp: dto.agreedPriceEgp ?? pkg.priceEgp,
        amountPaidEgp: dto.amountPaidEgp ?? 0,
        expiresAt: dto.expiresAt ?? null,
        internalNotes: dto.internalNotes ?? null,
        featureOverrides: dto.featureOverrides ?? null,
        isPublished: dto.isPublished ?? true,
        isDemoShowcase: dto.isDemoShowcase ?? false,
        lastLoginAt: null,
        createdAt: now,
        updatedAt: now,
        counts: { guests: 0, wishes: 0 },
      };

      store.weddings = [created, ...store.weddings];
      saveDemoStore(store);
      syncPublicWeddingOverride(created, []);
      return hydrateDemoWeddingRelations(store, created);
    },
    { preferDemoWhenSessionActive: true },
  );
}

export async function updateSuperWedding(
  id: string,
  dto: UpdateWeddingSuperInput,
): Promise<SuperAdminWeddingRow> {
  return withDemoFallback(
    () =>
      apiRequest<SuperAdminWeddingRow>(`/api/super-admin/weddings/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(dto),
      }),
    () => {
      const store = getDemoStore();
      const idx = store.weddings.findIndex((w) => w.id === id);
      if (idx === -1) throw new ApiHttpError(404, 'الدعوة غير موجودة');
      const current = store.weddings[idx];
      const next: DemoWeddingRecord = {
        ...current,
        ...dto,
        agreedPriceEgp:
          dto.agreedPriceEgp !== undefined && dto.agreedPriceEgp !== null
            ? dto.agreedPriceEgp
            : current.agreedPriceEgp,
        updatedAt: new Date().toISOString(),
      };
      const hydrated = hydrateDemoWeddingRelations(store, next);
      store.weddings[idx] = hydrated;
      saveDemoStore(store);
      syncPublicWeddingOverride(
        hydrated,
        store.wishesByWedding[hydrated.id] ?? [],
      );
      return hydrated;
    },
    { preferDemoWhenSessionActive: true },
  );
}

export async function deleteSuperWedding(id: string): Promise<{ ok: boolean }> {
  return withDemoFallback(
    () =>
      apiRequest<{ ok: boolean }>(`/api/super-admin/weddings/${id}`, {
        method: 'DELETE',
      }),
    () => {
      const store = getDemoStore();
      store.weddings = store.weddings.filter((w) => w.id !== id);
      saveDemoStore(store);
      return { ok: true };
    },
    { preferDemoWhenSessionActive: true },
  );
}

export async function resetSuperWeddingPassword(
  id: string,
  newPassword: string,
): Promise<{ ok: boolean }> {
  return withDemoFallback(
    () =>
      apiRequest<{ ok: boolean }>(
        `/api/super-admin/weddings/${id}/reset-password`,
        {
          method: 'POST',
          body: JSON.stringify({ newPassword }),
        },
      ),
    () => {
      const store = getDemoStore();
      const idx = store.weddings.findIndex((w) => w.id === id);
      if (idx === -1) throw new ApiHttpError(404, 'الدعوة غير موجودة');
      store.weddings[idx].demoPassword = newPassword;
      saveDemoStore(store);
      return { ok: true };
    },
    { preferDemoWhenSessionActive: true },
  );
}

export async function impersonateSuperWedding(id: string): Promise<{
  ok: boolean;
  wedding: {
    id: string;
    slug: string;
    groomNameAr: string;
    brideNameAr: string;
  };
}> {
  return withDemoFallback(
    () =>
      apiRequest(`/api/super-admin/weddings/${id}/impersonate`, {
        method: 'POST',
      }),
    () => {
      const store = getDemoStore();
      const wedding = store.weddings.find((w) => w.id === id);
      if (!wedding) throw new ApiHttpError(404, 'الدعوة غير موجودة');
      const sess = getDemoSession();
      setDemoSession({
        ...sess,
        superAdmin: true,
        weddingAdmin: {
          weddingId: wedding.id,
          slug: wedding.slug,
          impersonatedBySuperAdmin: true,
        },
      });
      return {
        ok: true,
        wedding: {
          id: wedding.id,
          slug: wedding.slug,
          groomNameAr: wedding.groomNameAr,
          brideNameAr: wedding.brideNameAr,
        },
      };
    },
    { preferDemoWhenSessionActive: true },
  );
}

// Packages CRUD
export async function listSuperPackages(): Promise<SuperAdminPackageRow[]> {
  return withDemoFallback(
    () => apiRequest<SuperAdminPackageRow[]>('/api/super-admin/packages'),
    () => {
      const store = getDemoStore();
      return store.packages.map((p) => ({
        ...p,
        weddingsCount: store.weddings.filter((w) => w.packageId === p.id)
          .length,
      }));
    },
    { preferDemoWhenSessionActive: true },
  );
}

export async function createSuperPackage(dto: {
  slug: string;
  nameAr: string;
  nameEn: string;
  descriptionAr?: string | null;
  descriptionEn?: string | null;
  priceEgp: number;
  billingLabelAr?: string | null;
  badgeTextAr?: string | null;
  isFeatured?: boolean;
  isActive?: boolean;
  sortOrder?: number;
  features: PackageFeatures;
  allowedThemeIds?: string[];
}): Promise<SuperAdminPackageRow> {
  return withDemoFallback(
    () =>
      apiRequest<SuperAdminPackageRow>('/api/super-admin/packages', {
        method: 'POST',
        body: JSON.stringify(dto),
      }),
    () => {
      const store = getDemoStore();
      if (store.packages.some((p) => p.slug === dto.slug)) {
        throw new ApiHttpError(409, `يوجد باقة أخرى بنفس الـ slug (${dto.slug})`);
      }
      const created: SuperAdminPackageRow = {
        id: `pkg-${Date.now()}`,
        slug: dto.slug,
        nameAr: dto.nameAr,
        nameEn: dto.nameEn,
        descriptionAr: dto.descriptionAr ?? null,
        descriptionEn: dto.descriptionEn ?? null,
        priceEgp: dto.priceEgp,
        billingLabelAr: dto.billingLabelAr ?? null,
        badgeTextAr: dto.badgeTextAr ?? null,
        isFeatured: dto.isFeatured ?? false,
        isActive: dto.isActive ?? true,
        sortOrder: dto.sortOrder ?? store.packages.length + 1,
        features: dto.features,
        allowedThemeIds: dto.allowedThemeIds ?? [],
        weddingsCount: 0,
      };
      store.packages = [...store.packages, created];
      saveDemoStore(store);
      return created;
    },
    { preferDemoWhenSessionActive: true },
  );
}

export async function updateSuperPackage(
  id: string,
  dto: Partial<{
    slug: string;
    nameAr: string;
    nameEn: string;
    descriptionAr: string | null;
    descriptionEn: string | null;
    priceEgp: number;
    billingLabelAr: string | null;
    badgeTextAr: string | null;
    isFeatured: boolean;
    isActive: boolean;
    sortOrder: number;
    features: Partial<PackageFeatures>;
    allowedThemeIds: string[];
  }>,
): Promise<SuperAdminPackageRow> {
  return withDemoFallback(
    () =>
      apiRequest<SuperAdminPackageRow>(`/api/super-admin/packages/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(dto),
      }),
    () => {
      const store = getDemoStore();
      const idx = store.packages.findIndex((p) => p.id === id);
      if (idx === -1) throw new ApiHttpError(404, 'الباقة غير موجودة');
      const prev = store.packages[idx];
      const next: SuperAdminPackageRow = {
        ...prev,
        ...dto,
        features: dto.features
          ? { ...prev.features, ...dto.features }
          : prev.features,
      };
      store.packages[idx] = next;
      saveDemoStore(store);
      return next;
    },
    { preferDemoWhenSessionActive: true },
  );
}

export async function setSuperPackageThemes(
  id: string,
  themeIds: string[],
): Promise<SuperAdminPackageRow> {
  return withDemoFallback(
    () =>
      apiRequest<SuperAdminPackageRow>(
        `/api/super-admin/packages/${id}/themes`,
        {
          method: 'PUT',
          body: JSON.stringify({ themeIds }),
        },
      ),
    () => {
      const store = getDemoStore();
      const idx = store.packages.findIndex((p) => p.id === id);
      if (idx === -1) throw new ApiHttpError(404, 'الباقة غير موجودة');
      store.packages[idx] = {
        ...store.packages[idx],
        allowedThemeIds: [...themeIds],
      };
      saveDemoStore(store);
      return store.packages[idx];
    },
    { preferDemoWhenSessionActive: true },
  );
}

export async function deleteSuperPackage(
  id: string,
): Promise<{ ok: boolean }> {
  return withDemoFallback(
    () =>
      apiRequest<{ ok: boolean }>(`/api/super-admin/packages/${id}`, {
        method: 'DELETE',
      }),
    () => {
      const store = getDemoStore();
      if (store.weddings.some((w) => w.packageId === id)) {
        throw new ApiHttpError(
          409,
          'لا يمكن حذف الباقة لوجود حفلات زفاف مرتبطة بها',
        );
      }
      store.packages = store.packages.filter((p) => p.id !== id);
      saveDemoStore(store);
      return { ok: true };
    },
    { preferDemoWhenSessionActive: true },
  );
}

// Theme Engine CRUD
export async function listSuperThemes(): Promise<SuperAdminThemeRow[]> {
  return withDemoFallback(
    () => apiRequest<SuperAdminThemeRow[]>('/api/super-admin/themes'),
    () => {
      const store = getDemoStore();
      return store.themes.map((t) => ({
        ...t,
        weddingsCount: store.weddings.filter((w) => w.themeId === t.id).length,
      }));
    },
    { preferDemoWhenSessionActive: true },
  );
}

export async function createSuperTheme(dto: {
  slug: string;
  nameAr: string;
  nameEn: string;
  descriptionAr?: string | null;
  descriptionEn?: string | null;
  previewImageUrl?: string | null;
  isActive?: boolean;
  sortOrder?: number;
  config: ThemeConfig;
}): Promise<SuperAdminThemeRow> {
  return withDemoFallback(
    () =>
      apiRequest<SuperAdminThemeRow>('/api/super-admin/themes', {
        method: 'POST',
        body: JSON.stringify(dto),
      }),
    () => {
      const store = getDemoStore();
      if (store.themes.some((t) => t.slug === dto.slug)) {
        throw new ApiHttpError(409, `يوجد ثيم آخر بنفس الـ slug (${dto.slug})`);
      }
      const created: SuperAdminThemeRow = {
        id: `theme-${Date.now()}`,
        slug: dto.slug,
        nameAr: dto.nameAr,
        nameEn: dto.nameEn,
        descriptionAr: dto.descriptionAr ?? null,
        descriptionEn: dto.descriptionEn ?? null,
        previewImageUrl: dto.previewImageUrl ?? null,
        isBuiltIn: false,
        isActive: dto.isActive ?? true,
        sortOrder: dto.sortOrder ?? store.themes.length + 1,
        config: dto.config,
        weddingsCount: 0,
      };
      store.themes = [...store.themes, created];
      saveDemoStore(store);
      return created;
    },
    { preferDemoWhenSessionActive: true },
  );
}

export async function updateSuperTheme(
  id: string,
  dto: Partial<{
    slug: string;
    nameAr: string;
    nameEn: string;
    descriptionAr: string | null;
    descriptionEn: string | null;
    previewImageUrl: string | null;
    isActive: boolean;
    sortOrder: number;
    config: ThemeConfig;
  }>,
): Promise<SuperAdminThemeRow> {
  return withDemoFallback(
    () =>
      apiRequest<SuperAdminThemeRow>(`/api/super-admin/themes/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(dto),
      }),
    () => {
      const store = getDemoStore();
      const idx = store.themes.findIndex((t) => t.id === id);
      if (idx === -1) throw new ApiHttpError(404, 'الثيم غير موجود');
      store.themes[idx] = {
        ...store.themes[idx],
        ...dto,
        updatedAt: new Date().toISOString(),
      };
      saveDemoStore(store);
      return store.themes[idx];
    },
    { preferDemoWhenSessionActive: true },
  );
}

export async function deleteSuperTheme(id: string): Promise<{ ok: boolean }> {
  return withDemoFallback(
    () =>
      apiRequest<{ ok: boolean }>(`/api/super-admin/themes/${id}`, {
        method: 'DELETE',
      }),
    () => {
      const store = getDemoStore();
      const target = store.themes.find((t) => t.id === id);
      if (!target) throw new ApiHttpError(404, 'الثيم غير موجود');
      if (target.isBuiltIn) {
        throw new ApiHttpError(400, 'لا يمكن حذف الثيمات الأساسية المدمجة');
      }
      if (store.weddings.some((w) => w.themeId === id)) {
        throw new ApiHttpError(409, 'لا يمكن حذف الثيم لأنه مرتبط بحفلات زفاف');
      }
      store.themes = store.themes.filter((t) => t.id !== id);
      saveDemoStore(store);
      return { ok: true };
    },
    { preferDemoWhenSessionActive: true },
  );
}

export async function cloneSuperTheme(id: string): Promise<SuperAdminThemeRow> {
  return withDemoFallback(
    () =>
      apiRequest<SuperAdminThemeRow>(`/api/super-admin/themes/${id}/clone`, {
        method: 'POST',
      }),
    () => {
      const store = getDemoStore();
      const src = store.themes.find((t) => t.id === id);
      if (!src) throw new ApiHttpError(404, 'الثيم غير موجود');
      let slug = `${src.slug}-copy`;
      let n = 2;
      while (store.themes.some((t) => t.slug === slug)) {
        slug = `${src.slug}-copy-${n++}`;
      }
      const cloned: SuperAdminThemeRow = {
        ...src,
        id: `theme-${Date.now()}`,
        slug,
        nameAr: `${src.nameAr} (نسخة)`,
        nameEn: `${src.nameEn} (Copy)`,
        isBuiltIn: false,
        weddingsCount: 0,
      };
      store.themes = [...store.themes, cloned];
      saveDemoStore(store);
      return cloned;
    },
    { preferDemoWhenSessionActive: true },
  );
}

export async function exportSuperThemeJson(
  id: string,
): Promise<ThemeExportPayload> {
  return withDemoFallback(
    () => apiRequest<ThemeExportPayload>(`/api/super-admin/themes/${id}/export`),
    () => {
      const store = getDemoStore();
      const src = store.themes.find((t) => t.id === id);
      if (!src) throw new ApiHttpError(404, 'الثيم غير موجود');
      return {
        version: 1,
        slug: src.slug,
        nameAr: src.nameAr,
        nameEn: src.nameEn,
        descriptionAr: src.descriptionAr,
        descriptionEn: src.descriptionEn,
        previewImageUrl: src.previewImageUrl,
        config: src.config,
      };
    },
    { preferDemoWhenSessionActive: true },
  );
}

export async function importSuperThemeJson(
  payload: ThemeExportPayload & { renameOnConflict?: boolean },
): Promise<SuperAdminThemeRow> {
  return withDemoFallback(
    () =>
      apiRequest<SuperAdminThemeRow>('/api/super-admin/themes/import', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    () => {
      const store = getDemoStore();
      let targetSlug = payload.slug;
      if (store.themes.some((t) => t.slug === targetSlug)) {
        if (!payload.renameOnConflict) {
          throw new ApiHttpError(409, `يوجد ثيم مسجل مسبقاً (${targetSlug})`);
        }
        let c = 2;
        while (store.themes.some((t) => t.slug === `${payload.slug}-${c}`)) {
          c += 1;
        }
        targetSlug = `${payload.slug}-${c}`;
      }
      const created: SuperAdminThemeRow = {
        id: `theme-${Date.now()}`,
        slug: targetSlug,
        nameAr: payload.nameAr,
        nameEn: payload.nameEn,
        descriptionAr: payload.descriptionAr ?? null,
        descriptionEn: payload.descriptionEn ?? null,
        previewImageUrl: payload.previewImageUrl ?? null,
        isBuiltIn: false,
        isActive: true,
        sortOrder: store.themes.length + 1,
        config: payload.config,
        weddingsCount: 0,
      };
      store.themes = [...store.themes, created];
      saveDemoStore(store);
      return created;
    },
    { preferDemoWhenSessionActive: true },
  );
}
