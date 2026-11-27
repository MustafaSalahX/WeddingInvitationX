'use client';

import React, { createContext, useContext, useEffect, useMemo } from 'react';
import { DEFAULT_THEMES, type ThemeConfig } from '@re/shared';

const DEFAULT_THEME_CONFIG: ThemeConfig = DEFAULT_THEMES[0].config;

const BUILTIN_FONT_MAP: Record<string, string> = {
  Cairo: "var(--font-ar-sans), 'Cairo', system-ui, -apple-system, sans-serif",
  Amiri: "var(--font-ar-serif), 'Amiri', Georgia, serif",
  'Aref Ruqaa': "var(--font-ar-calligraphy), 'Aref Ruqaa', 'Amiri', serif",
  'Cormorant Garamond':
    "var(--font-en-serif), 'Cormorant Garamond', Georgia, serif",
  'Great Vibes': "var(--font-en-script), 'Great Vibes', cursive",
};

function resolveFontStack(fontName: string, fallbackVar: string): string {
  const trimmed = (fontName || '').trim();
  if (!trimmed) return `var(${fallbackVar})`;
  if (BUILTIN_FONT_MAP[trimmed]) {
    return BUILTIN_FONT_MAP[trimmed];
  }
  const safeName = trimmed.replace(/['";<>]/g, '');
  return `'${safeName}', var(${fallbackVar}), sans-serif`;
}

export function getThemeCssVariables(
  themeConfig: ThemeConfig,
): React.CSSProperties {
  const { palette, typography, ornaments, intro, customCssVars } = themeConfig;

  const vars: Record<string, string> = {
    '--bg-ivory': palette.bgIvory,
    '--bg-cream': palette.bgCream,
    '--champagne': palette.champagne,
    '--champagne-light': palette.champagneLight,
    '--caramel': palette.caramel,
    '--espresso': palette.espresso,
    '--taupe': palette.taupe,
    '--blush': palette.blush,
    '--surface-glass': palette.surfaceGlass,
    '--shadow-color': palette.shadowColor,
    '--shadow-soft': `0 12px 34px ${palette.shadowColor}`,
    '--shadow-card': `0 18px 45px ${palette.shadowColor}`,
    '--card-radius': `${ornaments.cardRadiusPx}px`,
    '--radius-card': `${ornaments.cardRadiusPx}px`,
    '--hero-name-scale': String(typography.heroNameScale ?? 1),
    '--heading-letter-spacing': typography.headingLetterSpacing || '0.18em',
    '--hero-arch-opacity': String(ornaments.heroArchOpacity ?? 1),
    '--corner-florals-opacity': String(ornaments.cornerFloralsOpacity ?? 0.9),
    '--envelope-paper': intro.envelopePaperColor,
    '--envelope-liner': intro.envelopeLinerColor,
    '--wax-seal': intro.waxSealColor,
    '--wax-seal-accent': intro.waxSealAccentColor,
    '--gift-box': intro.giftBoxColor,
    '--ribbon-color': intro.ribbonColor,
    '--wedding-font-ar-sans': resolveFontStack(
      typography.fontArSans,
      '--font-ar-sans',
    ),
    '--wedding-font-ar-serif': resolveFontStack(
      typography.fontArSerif,
      '--font-ar-serif',
    ),
    '--wedding-font-ar-calligraphy': resolveFontStack(
      typography.fontArCalligraphy,
      '--font-ar-calligraphy',
    ),
    '--wedding-font-en-serif': resolveFontStack(
      typography.fontEnSerif,
      '--font-en-serif',
    ),
    '--wedding-font-en-script': resolveFontStack(
      typography.fontEnScript,
      '--font-en-script',
    ),
  };

  if (customCssVars) {
    for (const [rawKey, rawValue] of Object.entries(customCssVars)) {
      if (typeof rawValue !== 'string' || !rawValue.trim()) continue;
      if (/javascript:|expression\s*\(/i.test(rawValue)) continue;
      const cleanKey = rawKey.startsWith('--') ? rawKey : `--${rawKey}`;
      if (/^--[a-zA-Z0-9_-]+$/.test(cleanKey)) {
        vars[cleanKey] = rawValue.trim();
      }
    }
  }

  return vars as React.CSSProperties;
}

const ThemeContext = createContext<ThemeConfig>(DEFAULT_THEME_CONFIG);

export function useWeddingTheme(): ThemeConfig {
  return useContext(ThemeContext);
}

export interface ThemeProviderProps {
  themeConfig: ThemeConfig;
  className?: string;
  children: React.ReactNode;
}

export function ThemeProvider({
  themeConfig,
  className = '',
  children,
}: ThemeProviderProps): React.JSX.Element {
  const effectiveConfig = themeConfig ?? DEFAULT_THEME_CONFIG;

  const cssVars = useMemo(
    () => getThemeCssVariables(effectiveConfig),
    [effectiveConfig],
  );

  // Dynamically load any non-builtin Google Fonts selected in Theme Engine
  useEffect(() => {
    const { typography } = effectiveConfig;
    const requested = [
      typography.fontArSans,
      typography.fontArSerif,
      typography.fontArCalligraphy,
      typography.fontEnSerif,
      typography.fontEnScript,
    ].filter((name) => name && !BUILTIN_FONT_MAP[name]);

    if (requested.length === 0) return;
    const unique = Array.from(new Set(requested));
    const linkId = 'wedding-custom-google-fonts';
    const existing = document.getElementById(linkId) as HTMLLinkElement | null;
    const families = unique
      .map((f) => `family=${encodeURIComponent(f).replace(/%20/g, '+')}:wght@400;600;700`)
      .join('&');
    const href = `https://fonts.googleapis.com/css2?${families}&display=swap`;

    if (existing) {
      if (existing.href !== href) existing.href = href;
      return;
    }

    const link = document.createElement('link');
    link.id = linkId;
    link.rel = 'stylesheet';
    link.href = href;
    document.head.appendChild(link);
  }, [effectiveConfig]);

  return (
    <ThemeContext.Provider value={effectiveConfig}>
      <div
        className={`wedding-theme-root ${className}`.trim()}
        style={{
          ...cssVars,
          color: effectiveConfig.palette.espresso,
          backgroundColor: effectiveConfig.palette.bgIvory,
          fontFamily: 'var(--wedding-font-ar-sans)',
        }}
        data-theme-dark={effectiveConfig.palette.isDark ? 'true' : 'false'}
        data-card-border={effectiveConfig.ornaments.cardBorderStyle}
        data-arch-style={effectiveConfig.ornaments.archStyle}
        data-divider-style={effectiveConfig.ornaments.dividerStyle}
      >
        {children}
      </div>
    </ThemeContext.Provider>
  );
}
