import { z } from 'zod';

export const ThemePaletteSchema = z.object({
  bgIvory: z.string().min(1),
  bgCream: z.string().min(1),
  champagne: z.string().min(1),
  champagneLight: z.string().min(1),
  caramel: z.string().min(1),
  espresso: z.string().min(1),
  taupe: z.string().min(1),
  blush: z.string().min(1),
  surfaceGlass: z.string().min(1).default('rgba(252, 250, 246, 0.9)'),
  shadowColor: z.string().min(1).default('rgba(59, 50, 43, 0.12)'),
  isDark: z.boolean().default(false),
});

export type ThemePalette = z.infer<typeof ThemePaletteSchema>;

export const ThemeTypographySchema = z.object({
  fontArSans: z.string().min(1).default('Cairo'),
  fontArSerif: z.string().min(1).default('Amiri'),
  fontArCalligraphy: z.string().min(1).default('Aref Ruqaa'),
  fontEnSerif: z.string().min(1).default('Cormorant Garamond'),
  fontEnScript: z.string().min(1).default('Great Vibes'),
  heroNameScale: z.number().min(0.6).max(1.6).default(1),
  headingLetterSpacing: z.string().default('0.18em'),
});

export type ThemeTypography = z.infer<typeof ThemeTypographySchema>;

export const ThemeAssetsSchema = z.object({
  backdropTextureUrl: z.string().nullable().default('/assets/silk-bg.jpg'),
  floralArchUrl: z.string().nullable().default('/assets/floral-arch-left.png'),
  floralCornerUrl: z.string().nullable().default('/assets/floral-corner-left.png'),
  defaultHeroPosterUrl: z.string().nullable().default('/assets/demo-couple-bg.jpg'),
  defaultMusicUrl: z.string().nullable().default('/assets/demo-music.wav'),
  popSoundUrl: z.string().nullable().default('/assets/pop-sound.wav'),
  customCssPattern: z.string().nullable().default(null),
});

export type ThemeAssets = z.infer<typeof ThemeAssetsSchema>;

export const ThemeOrnamentsSchema = z.object({
  archStyle: z.enum(['floral', 'geometric', 'minimal', 'none']).default('floral'),
  dividerStyle: z.enum(['flourish', 'diamond', 'minimal', 'line']).default('flourish'),
  cardBorderStyle: z.enum(['double-gold', 'soft-shadow', 'ornate', 'glass']).default('double-gold'),
  cardRadiusPx: z.number().min(0).max(48).default(22),
  heroArchOpacity: z.number().min(0).max(1).default(1),
  cornerFloralsOpacity: z.number().min(0).max(1).default(0.9),
  videoArchMaskEnabled: z.boolean().default(true),
});

export type ThemeOrnaments = z.infer<typeof ThemeOrnamentsSchema>;

export const ThemeIntroConfigSchema = z.object({
  allowedStyles: z.array(z.enum(['floral', 'envelope', 'giftbox'])).min(1).default(['floral', 'envelope', 'giftbox']),
  defaultStyle: z.enum(['floral', 'envelope', 'giftbox']).default('floral'),
  envelopePaperColor: z.string().min(1).default('#f6efe5'),
  envelopeLinerColor: z.string().min(1).default('#e8dcc9'),
  waxSealColor: z.string().min(1).default('#c5a37b'),
  waxSealAccentColor: z.string().min(1).default('#8f6d4c'),
  giftBoxColor: z.string().min(1).default('#fcfaf6'),
  ribbonColor: z.string().min(1).default('#c5a37b'),
  petalColors: z.array(z.string().min(1)).default(['#e8cfc4', '#dfd0b8', '#c5a37b', '#f7f3ed']),
  confettiColors: z.array(z.string().min(1)).default(['#c5a37b', '#dfd0b8', '#e8cfc4', '#8f6d4c']),
});

export type ThemeIntroConfig = z.infer<typeof ThemeIntroConfigSchema>;

export const ThemeConfigSchema = z.object({
  palette: ThemePaletteSchema,
  typography: ThemeTypographySchema,
  assets: ThemeAssetsSchema,
  ornaments: ThemeOrnamentsSchema,
  intro: ThemeIntroConfigSchema,
  customCssVars: z.record(z.string(), z.string()).default({}),
});

export type ThemeConfig = z.infer<typeof ThemeConfigSchema>;

export const ThemeOverridesSchema = z.object({
  palette: ThemePaletteSchema.partial().optional(),
  typography: ThemeTypographySchema.partial().optional(),
  assets: ThemeAssetsSchema.partial().optional(),
  ornaments: ThemeOrnamentsSchema.partial().optional(),
  intro: ThemeIntroConfigSchema.partial().optional(),
  customCssVars: z.record(z.string(), z.string()).optional(),
});

export type ThemeOverrides = z.infer<typeof ThemeOverridesSchema>;

export const ThemeEntitySchema = z.object({
  id: z.string(),
  slug: z.string().min(1),
  nameAr: z.string().min(1),
  nameEn: z.string().min(1),
  descriptionAr: z.string().nullable().default(null),
  descriptionEn: z.string().nullable().default(null),
  previewImageUrl: z.string().nullable().default(null),
  isBuiltIn: z.boolean().default(false),
  isActive: z.boolean().default(true),
  sortOrder: z.number().int().default(0),
  config: ThemeConfigSchema,
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});

export type ThemeEntity = z.infer<typeof ThemeEntitySchema>;

export const ThemeExportPayloadSchema = z.object({
  version: z.literal(1).default(1),
  slug: z.string().min(2).max(80).regex(/^[a-z0-9-]+$/),
  nameAr: z.string().min(1).max(120),
  nameEn: z.string().min(1).max(120),
  descriptionAr: z.string().nullable().optional(),
  descriptionEn: z.string().nullable().optional(),
  previewImageUrl: z.string().nullable().optional(),
  config: ThemeConfigSchema,
});

export type ThemeExportPayload = z.infer<typeof ThemeExportPayloadSchema>;

function pickDefined<T extends Record<string, unknown>>(obj?: Partial<T> | null): Partial<T> {
  if (!obj) return {};
  const result: Partial<T> = {};
  for (const key of Object.keys(obj) as Array<keyof T>) {
    const val = obj[key];
    if (val !== undefined) {
      result[key] = val;
    }
  }
  return result;
}

function pickDefinedCssVars(
  vars?: Record<string, string> | null,
): Record<string, string> {
  if (!vars) return {};
  const result: Record<string, string> = {};
  for (const [k, v] of Object.entries(vars)) {
    if (typeof v === 'string') {
      result[k] = v;
    }
  }
  return result;
}

export function mergeThemeConfig(
  base: ThemeConfig,
  overrides?: ThemeOverrides | null,
): ThemeConfig {
  if (!overrides) {
    return {
      ...base,
      palette: { ...base.palette },
      typography: { ...base.typography },
      assets: { ...base.assets },
      ornaments: { ...base.ornaments },
      intro: {
        ...base.intro,
        allowedStyles: [...base.intro.allowedStyles],
        petalColors: [...base.intro.petalColors],
        confettiColors: [...base.intro.confettiColors],
      },
      customCssVars: { ...base.customCssVars },
    };
  }

  return {
    palette: { ...base.palette, ...pickDefined(overrides.palette) },
    typography: { ...base.typography, ...pickDefined(overrides.typography) },
    assets: { ...base.assets, ...pickDefined(overrides.assets) },
    ornaments: { ...base.ornaments, ...pickDefined(overrides.ornaments) },
    intro: {
      ...base.intro,
      ...pickDefined(overrides.intro),
      allowedStyles: overrides.intro?.allowedStyles
        ? [...overrides.intro.allowedStyles]
        : [...base.intro.allowedStyles],
      petalColors: overrides.intro?.petalColors
        ? [...overrides.intro.petalColors]
        : [...base.intro.petalColors],
      confettiColors: overrides.intro?.confettiColors
        ? [...overrides.intro.confettiColors]
        : [...base.intro.confettiColors],
    },
    customCssVars: {
      ...base.customCssVars,
      ...pickDefinedCssVars(overrides.customCssVars),
    },
  };
}
