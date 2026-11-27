import type { Metadata } from 'next';
import {
  DEFAULT_THEMES,
  IntroStyleSchema,
  NameLanguageSchema,
} from '@re/shared';
import {
  applyQueryGuestFallback,
  applyThemeOverrideToWedding,
  fetchPublicGallery,
  fetchPublicHome,
  fetchPublicThemes,
} from '@/lib/public-api';
import { InvitationView } from '@/components/invitation/InvitationView';
import { GalleryClient } from '@/components/gallery/GalleryClient';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

function pickFirst(
  val: string | string[] | undefined,
): string | undefined {
  return Array.isArray(val) ? val[0] : val;
}

export async function generateMetadata(): Promise<Metadata> {
  const home = await fetchPublicHome();

  if (home.homeMode === 'primary_wedding' && home.wedding) {
    const w = home.wedding;
    const poster =
      w.videoPosterUrl ||
      w.effectiveThemeConfig.assets.backdropTextureUrl ||
      '/assets/silk-bg.jpg';
    const title = `دعوة زفاف ${w.groomNameAr} و ${w.brideNameAr} | ${w.venueName}`;
    const description = `يسعدنا دعوتكم لحضور حفل زفاف ${w.groomNameAr} و ${w.brideNameAr} في ${w.venueName} — ${w.venueArea}. اضغط لفتح الهدية ومشاهدة التفاصيل.`;
    return {
      title,
      description,
      openGraph: {
        title,
        description,
        type: 'website',
        images: [{ url: poster, width: 1200, height: 630, alt: title }],
      },
    };
  }

  return {
    title: `${home.platformSettings.brandNameAr} — ${home.platformSettings.heroTitleAr}`,
    description: home.platformSettings.heroSubtitleAr,
    openGraph: {
      title: `${home.platformSettings.brandNameAr} — ${home.platformSettings.heroTitleAr}`,
      description: home.platformSettings.heroSubtitleAr,
      images: ['/assets/silk-bg.jpg'],
    },
  };
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<React.JSX.Element> {
  const query = await searchParams;
  const home = await fetchPublicHome();

  if (home.homeMode === 'primary_wedding' && home.wedding) {
    const themeSlug = pickFirst(query.theme);
    const introRaw = pickFirst(query.intro);
    const langRaw = pickFirst(query.lang);
    const guestName =
      pickFirst(query.name) || pickFirst(query.guest) || pickFirst(query.to);

    let wedding = home.wedding;
    if (themeSlug) {
      const themes = await fetchPublicThemes().catch(() => DEFAULT_THEMES);
      wedding = applyThemeOverrideToWedding(wedding, themeSlug, themes);
    }

    const parsedIntro = IntroStyleSchema.safeParse(introRaw);
    const parsedLang = NameLanguageSchema.safeParse(langRaw);
    if (parsedIntro.success || parsedLang.success) {
      wedding = {
        ...wedding,
        defaultIntroStyle: parsedIntro.success
          ? parsedIntro.data
          : wedding.defaultIntroStyle,
        nameLanguage: parsedLang.success
          ? parsedLang.data
          : wedding.nameLanguage,
      };
    }

    const resolvedGuest = applyQueryGuestFallback(wedding, guestName);
    return <InvitationView wedding={wedding} guest={resolvedGuest} />;
  }

  const gallery = home.gallery ?? (await fetchPublicGallery());
  return <GalleryClient gallery={gallery} />;
}
