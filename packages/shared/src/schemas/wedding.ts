import { z } from 'zod';
import {
  ThemeConfigSchema,
  ThemeEntitySchema,
  ThemeOverridesSchema,
} from './theme';

export const IntroStyleSchema = z.enum(['floral', 'envelope', 'giftbox']);
export type IntroStyle = z.infer<typeof IntroStyleSchema>;

export const NameLanguageSchema = z.enum(['ar', 'en']);
export type NameLanguage = z.infer<typeof NameLanguageSchema>;

export const AudioModeSchema = z.enum([
  'music_priority',
  'video_audio_fallback',
  'video_audio_only',
  'muted',
]);
export type AudioMode = z.infer<typeof AudioModeSchema>;

export const EffectsConfigSchema = z.object({
  fallingRosesEnabled: z.boolean().default(true),
  fallingRosesDensity: z.enum(['low', 'medium', 'high']).default('medium'),
  fallingRosesContinueInside: z.boolean().default(false),
  fallingRosesColors: z
    .array(z.string().min(1))
    .default(['#9b111e', '#c41e3a', '#d92b4b', '#7a0c17']),
  bottomConfettiEnabled: z.boolean().default(true),
  bottomConfettiAutoOnCover: z.boolean().default(true),
  bottomConfettiOnOpen: z.boolean().default(true),
  bottomConfettiColors: z
    .array(z.string().min(1))
    .default(['#c5a37b', '#dfd0b8', '#e8cfc4', '#8f6d4c']),
  popSoundEnabled: z.boolean().default(true),
  popSoundUrl: z.string().default('/assets/pop-sound.wav'),
  popSoundVolume: z.number().min(0).max(1).default(0.45),
});
export type EffectsConfig = z.infer<typeof EffectsConfigSchema>;

export const SectionIdSchema = z.enum([
  'verse',
  'families',
  'poetry',
  'countdown',
  'schedule',
  'gallery',
  'notes',
  'wishes',
  'rsvp',
  'footer',
]);
export type SectionId = z.infer<typeof SectionIdSchema>;

export const SectionVisibilitySchema = z.object({
  intro: z.boolean().default(true),
  introGuestPill: z.boolean().default(true),
  introDate: z.boolean().default(true),
  introSoundHint: z.boolean().default(true),
  hero: z.boolean().default(true),
  heroVideo: z.boolean().default(true),
  heroFloralArch: z.boolean().default(true),
  heroSaveTheDate: z.boolean().default(true),
  heroDateGrid: z.boolean().default(true),
  heroLocationPin: z.boolean().default(true),
  heroScrollCue: z.boolean().default(true),
  verse: z.boolean().default(true),
  verseBismillah: z.boolean().default(true),
  verseWelcomeQuote: z.boolean().default(true),
  families: z.boolean().default(true),
  familiesCoupleSign: z.boolean().default(true),
  poetry: z.boolean().default(true),
  poetryAuthor: z.boolean().default(true),
  countdown: z.boolean().default(true),
  countdownSeconds: z.boolean().default(true),
  schedule: z.boolean().default(true),
  scheduleTimeline: z.boolean().default(true),
  scheduleVenueCard: z.boolean().default(true),
  scheduleMapEmbed: z.boolean().default(true),
  gallery: z.boolean().default(true),
  galleryCaptions: z.boolean().default(true),
  notes: z.boolean().default(true),
  wishes: z.boolean().default(true),
  wishesSubmissionForm: z.boolean().default(true),
  rsvp: z.boolean().default(true),
  rsvpGuestCount: z.boolean().default(true),
  rsvpMessage: z.boolean().default(true),
  rsvpWhatsappFallback: z.boolean().default(true),
  footer: z.boolean().default(true),
  footerMonogram: z.boolean().default(true),
  musicToggle: z.boolean().default(true),
  addToCalendar: z.boolean().default(true),
});
export type SectionVisibility = z.infer<typeof SectionVisibilitySchema>;

export const PoetryVerseSchema = z.object({
  id: z.string().min(1),
  firstHemistich: z.string().min(1),
  secondHemistich: z.string().min(1),
  visible: z.boolean().default(true),
});
export type PoetryVerse = z.infer<typeof PoetryVerseSchema>;

export const PoetryConfigSchema = z.object({
  title: z.string().default('أبيات في ليلة العمر'),
  author: z.string().default('شعر العروسين'),
  animationStyle: z
    .enum(['cascade', 'poetic_fade', 'typewriter'])
    .default('cascade'),
  verses: z.array(PoetryVerseSchema).default([]),
});
export type PoetryConfig = z.infer<typeof PoetryConfigSchema>;

export const ScheduleItemSchema = z.object({
  id: z.string().min(1),
  time: z.string().min(1),
  title: z.string().min(1),
  desc: z.string().default(''),
});
export type ScheduleItem = z.infer<typeof ScheduleItemSchema>;

export const NoteItemSchema = z.object({
  id: z.string().min(1),
  icon: z.string().default('heart'),
  text: z.string().min(1),
});
export type NoteItem = z.infer<typeof NoteItemSchema>;

export const GalleryItemSchema = z.object({
  id: z.string().min(1),
  url: z.string().min(1),
  thumbnailUrl: z.string().nullable().optional(),
  caption: z.string().nullable().optional(),
  sortOrder: z.number().int().default(0),
});
export type GalleryItem = z.infer<typeof GalleryItemSchema>;

export const RsvpConfigSchema = z.object({
  enabled: z.boolean().default(true),
  whatsappNumber: z.string().default('201000000000'),
  defaultGuestFallback: z.string().default('ضيفنا الكريم'),
  maxGuestsPerInvite: z.number().int().min(1).max(20).default(10),
  headingAr: z.string().default('تأكيد الحضور والتهنئة'),
  subtitleAr: z
    .string()
    .default('يسعدنا تأكيد حضوركم أو ترك رسالة تهنئة جميلة للعروسين'),
  requireGuestCode: z.boolean().default(false),
  showWhatsappDirectButton: z.boolean().default(true),
});
export type RsvpConfig = z.infer<typeof RsvpConfigSchema>;

export const WishesConfigSchema = z.object({
  enabled: z.boolean().default(true),
  headingAr: z.string().default('حائط التهاني والمحبة'),
  subtitleAr: z
    .string()
    .default('اتركوا للعروسين ذكرى جميلة ودعوة صادقة من القلب'),
  requireModeration: z.boolean().default(true),
  allowPublicSubmission: z.boolean().default(true),
});
export type WishesConfig = z.infer<typeof WishesConfigSchema>;

export const VideoFilterPresetSchema = z.enum([
  'none',
  'warm_boho',
  'soft_romance',
  'golden_hour',
  'vintage_film',
  'bw_classic',
]);
export type VideoFilterPreset = z.infer<typeof VideoFilterPresetSchema>;

export const VideoAspectRatioSchema = z.enum([
  'hero_arch',
  '9:16',
  '4:5',
  '1:1',
  '16:9',
  'free',
]);
export type VideoAspectRatio = z.infer<typeof VideoAspectRatioSchema>;

export const HeroHeightModeSchema = z.enum([
  'compact',
  'standard',
  'tall',
  'cinema',
]);
export type HeroHeightMode = z.infer<typeof HeroHeightModeSchema>;

export const VideoEditConfigSchema = z.object({
  trimStartSec: z.number().min(0).default(0),
  trimEndSec: z.number().min(0).nullable().default(null),
  aspectRatio: VideoAspectRatioSchema.default('hero_arch'),
  focalX: z.number().min(0).max(100).default(50),
  focalY: z.number().min(0).max(100).default(50),
  zoom: z.number().min(1).max(3).default(1),
  rotation: z
    .union([z.literal(0), z.literal(90), z.literal(180), z.literal(270)])
    .default(0),
  flipX: z.boolean().default(false),
  filterPreset: VideoFilterPresetSchema.default('none'),
  brightness: z.number().min(50).max(150).default(100),
  contrast: z.number().min(50).max(150).default(100),
  saturation: z.number().min(0).max(180).default(100),
  playbackRate: z.number().min(0.5).max(2).default(1),
  heroHeightMode: HeroHeightModeSchema.default('standard'),
});
export type VideoEditConfig = z.infer<typeof VideoEditConfigSchema>;

export const PosterCropConfigSchema = z.object({
  focalX: z.number().min(0).max(100).default(50),
  focalY: z.number().min(0).max(100).default(50),
  zoom: z.number().min(1).max(3).default(1),
  rotation: z
    .union([z.literal(0), z.literal(90), z.literal(180), z.literal(270)])
    .default(0),
});
export type PosterCropConfig = z.infer<typeof PosterCropConfigSchema>;

export const WeddingContentConfigSchema = z.object({
  saveTheDateText: z.string().default('SAVE THE DATE.'),
  quranVerse: z.string().default(''),
  quranSurah: z.string().default(''),
  welcomeQuote: z.string().default(''),
  familiesHeading: z.string().default('دعوة كريمة'),
  familiesText: z.string().default(''),
  countdownHeading: z.string().default('باقي على ليلة العمر'),
  scheduleHeading: z.string().default('برنامج الحفل والموقع'),
  galleryHeading: z.string().default('لحظاتنا الجميلة'),
  notesHeading: z.string().default('همسة محبة لضيوفنا'),
  footerBlessing: z.string().default('نتشرف بحضوركم وتكتمل فرحتنا بكم'),
  poetry: PoetryConfigSchema,
  schedule: z.array(ScheduleItemSchema).default([]),
  notes: z.array(NoteItemSchema).default([]),
  gallery: z.array(GalleryItemSchema).default([]),
  rsvp: RsvpConfigSchema,
  wishes: WishesConfigSchema,
  videoEdit: VideoEditConfigSchema.optional(),
  posterCrop: PosterCropConfigSchema.optional(),
});
export type WeddingContentConfig = z.infer<typeof WeddingContentConfigSchema>;

export const PackageFeaturesSchema = z.object({
  maxGuests: z.number().int().min(1).default(100),
  maxGalleryPhotos: z.number().int().min(0).default(6),
  customVideo: z.boolean().default(false),
  customMusic: z.boolean().default(true),
  allIntroStyles: z.boolean().default(false),
  poetrySection: z.boolean().default(false),
  photoGallery: z.boolean().default(false),
  guestWishesWall: z.boolean().default(true),
  interactiveMap: z.boolean().default(true),
  fallingRosesEffect: z.boolean().default(true),
  confettiEffect: z.boolean().default(false),
  popSoundEffect: z.boolean().default(false),
  customThemeOverrides: z.boolean().default(false),
  whatsappBulkTools: z.boolean().default(false),
  excelImportExport: z.boolean().default(false),
  sectionReordering: z.boolean().default(false),
  hidePlatformBranding: z.boolean().default(false),
  prioritySupport: z.boolean().default(false),
});
export type PackageFeatures = z.infer<typeof PackageFeaturesSchema>;

export function computeEffectiveFeatures(
  packageFeatures: PackageFeatures,
  featureOverrides?: Partial<PackageFeatures> | null,
): PackageFeatures {
  if (!featureOverrides) {
    return { ...packageFeatures };
  }
  const merged: Record<string, unknown> = { ...packageFeatures };
  for (const [key, val] of Object.entries(featureOverrides)) {
    if (val !== undefined) {
      merged[key] = val;
    }
  }
  return PackageFeaturesSchema.parse(merged);
}

export const PaymentStatusSchema = z.enum([
  'PENDING',
  'PAID',
  'PARTIAL',
  'COMPED',
  'REFUNDED',
]);
export type PaymentStatus = z.infer<typeof PaymentStatusSchema>;

export const GuestGroupTagSchema = z.enum([
  'GROOM_FAMILY',
  'BRIDE_FAMILY',
  'FRIENDS',
  'VIP',
  'WORK',
  'OTHER',
]);
export type GuestGroupTag = z.infer<typeof GuestGroupTagSchema>;

export const RsvpStatusSchema = z.enum(['PENDING', 'CONFIRMED', 'DECLINED']);
export type RsvpStatus = z.infer<typeof RsvpStatusSchema>;

export const PublicGuestSchema = z.object({
  id: z.string(),
  inviteCode: z.string(),
  displayName: z.string(),
  plusOnesAllowed: z.number().int().min(0),
  groupTag: GuestGroupTagSchema,
  rsvpStatus: RsvpStatusSchema,
  rsvpHeadcount: z.number().int().min(0),
  rsvpMessage: z.string().nullable(),
  rsvpAt: z.string().nullable(),
  openedCount: z.number().int().min(0),
});
export type PublicGuest = z.infer<typeof PublicGuestSchema>;

export const PublicWishSchema = z.object({
  id: z.string(),
  guestName: z.string(),
  message: z.string(),
  createdAt: z.string(),
});
export type PublicWish = z.infer<typeof PublicWishSchema>;

export const PackageEntitySchema = z.object({
  id: z.string(),
  slug: z.string(),
  nameAr: z.string(),
  nameEn: z.string(),
  descriptionAr: z.string().nullable().default(null),
  descriptionEn: z.string().nullable().default(null),
  priceEgp: z.number().nonnegative(),
  billingLabelAr: z.string().nullable().default(null),
  badgeTextAr: z.string().nullable().default(null),
  isFeatured: z.boolean().default(false),
  isActive: z.boolean().default(true),
  sortOrder: z.number().int().default(0),
  features: PackageFeaturesSchema,
  allowedThemeIds: z.array(z.string()).optional(),
});
export type PackageEntity = z.infer<typeof PackageEntitySchema>;

export const PlatformSettingsPublicSchema = z.object({
  brandNameAr: z.string(),
  brandNameEn: z.string(),
  taglineAr: z.string(),
  taglineEn: z.string(),
  supportWhatsapp: z.string(),
  supportEmail: z.string().nullable().default(null),
  instagramUrl: z.string().nullable().default(null),
  tiktokUrl: z.string().nullable().default(null),
  heroTitleAr: z.string(),
  heroSubtitleAr: z.string(),
  defaultDemoWeddingSlug: z.string(),
  homeMode: z.enum(['primary_wedding', 'gallery']).default('primary_wedding'),
  announcementAr: z.string().nullable().default(null),
});
export type PlatformSettingsPublic = z.infer<typeof PlatformSettingsPublicSchema>;

export const ResolvedWeddingPayloadSchema = z.object({
  id: z.string(),
  slug: z.string(),
  groomNameAr: z.string(),
  brideNameAr: z.string(),
  groomNameEn: z.string(),
  brideNameEn: z.string(),
  groomFamilyAr: z.string(),
  groomFamilyEn: z.string(),
  brideFamilyAr: z.string(),
  brideFamilyEn: z.string(),
  monogram: z.string(),
  nameLanguage: NameLanguageSchema,
  defaultIntroStyle: IntroStyleSchema,
  eventDateIso: z.string(),
  venueName: z.string(),
  venueArea: z.string(),
  googleMapsUrl: z.string(),
  venueLat: z.number().nullable(),
  venueLng: z.number().nullable(),
  videoUrl: z.string().nullable(),
  videoPosterUrl: z.string().nullable(),
  musicUrl: z.string().nullable(),
  audioMode: AudioModeSchema,
  effectsConfig: EffectsConfigSchema,
  sectionOrder: z.array(SectionIdSchema),
  sectionVisibility: SectionVisibilitySchema,
  contentConfig: WeddingContentConfigSchema,
  themeOverrides: ThemeOverridesSchema.nullable(),
  theme: ThemeEntitySchema,
  effectiveThemeConfig: ThemeConfigSchema,
  effectiveFeatures: PackageFeaturesSchema,
  packageInfo: z
    .object({
      id: z.string(),
      slug: z.string(),
      nameAr: z.string(),
      nameEn: z.string(),
    })
    .optional(),
  wishes: z.array(PublicWishSchema),
  guest: PublicGuestSchema.nullable().optional(),
  isPublished: z.boolean().default(true),
  isDemoShowcase: z.boolean().default(false),
  isDemoFallback: z.boolean().optional(),
});
export type ResolvedWeddingPayload = z.infer<typeof ResolvedWeddingPayloadSchema>;

export const GalleryDemoWeddingSchema = z.object({
  id: z.string(),
  slug: z.string(),
  groomNameAr: z.string(),
  brideNameAr: z.string(),
  groomNameEn: z.string(),
  brideNameEn: z.string(),
  monogram: z.string(),
  eventDateIso: z.string(),
  venueName: z.string(),
  venueArea: z.string(),
  videoPosterUrl: z.string().nullable(),
  defaultIntroStyle: IntroStyleSchema,
  theme: ThemeEntitySchema,
});
export type GalleryDemoWedding = z.infer<typeof GalleryDemoWeddingSchema>;

export const GalleryPayloadSchema = z.object({
  themes: z.array(ThemeEntitySchema),
  packages: z.array(PackageEntitySchema),
  demoWeddings: z.array(GalleryDemoWeddingSchema),
  platformSettings: PlatformSettingsPublicSchema,
});
export type GalleryPayload = z.infer<typeof GalleryPayloadSchema>;

export const SubmitRsvpSchema = z.object({
  inviteCode: z.string().trim().max(64).optional(),
  guestName: z.string().trim().min(1).max(120),
  guestPhone: z.string().trim().max(32).optional(),
  status: z.enum(['CONFIRMED', 'DECLINED']),
  headcount: z.number().int().min(1).max(20).default(1),
  message: z.string().trim().max(600).optional(),
});
export type SubmitRsvpDto = z.infer<typeof SubmitRsvpSchema>;

export const SubmitWishSchema = z.object({
  inviteCode: z.string().trim().max(64).optional(),
  guestName: z.string().trim().min(1).max(120),
  message: z.string().trim().min(2).max(600),
});
export type SubmitWishDto = z.infer<typeof SubmitWishSchema>;
