import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  IntroStyleSchema,
  NameLanguageSchema,
} from '@re/shared';
import {
  applyQueryGuestFallback,
  fetchPublicWedding,
} from '@/lib/public-api';
import { InvitationView } from '@/components/invitation/InvitationView';
import { formatWeddingDate } from '@/components/invitation/wedding-helpers';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

function pickFirst(
  val: string | string[] | undefined,
): string | undefined {
  return Array.isArray(val) ? val[0] : val;
}

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const { slug } = await params;
  const query = await searchParams;
  const themeSlug = pickFirst(query.theme);
  const guestName =
    pickFirst(query.name) || pickFirst(query.guest) || pickFirst(query.to);

  const wedding = await fetchPublicWedding(slug, { themeSlug });
  if (!wedding) {
    return {
      title: 'الدعوة غير موجودة',
    };
  }

  const dateInfo = formatWeddingDate(wedding.eventDateIso);
  const coupleTitle = `دعوة زفاف ${wedding.groomNameAr} و ${wedding.brideNameAr}`;
  const title = guestName
    ? `دعوة خاصة إلى ${guestName} — ${coupleTitle}`
    : `${coupleTitle} | ${dateInfo.shortDateAr}`;
  const description = `${dateInfo.shortDateAr} • ${wedding.venueName} (${wedding.venueArea}) — افتح الهدية لمشاهدة كافة التفاصيل والموقع.`;
  const poster =
    wedding.videoPosterUrl ||
    wedding.effectiveThemeConfig.assets.backdropTextureUrl ||
    '/assets/silk-bg.jpg';

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'website',
      images: [{ url: poster, width: 1200, height: 630, alt: coupleTitle }],
    },
  };
}

export default async function WeddingPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<React.JSX.Element> {
  const { slug } = await params;
  const query = await searchParams;

  const themeSlug = pickFirst(query.theme);
  const introRaw = pickFirst(query.intro);
  const langRaw = pickFirst(query.lang);
  const guestName =
    pickFirst(query.name) || pickFirst(query.guest) || pickFirst(query.to);

  const fetched = await fetchPublicWedding(slug, { themeSlug });
  if (!fetched) {
    notFound();
  }

  const parsedIntro = IntroStyleSchema.safeParse(introRaw);
  const parsedLang = NameLanguageSchema.safeParse(langRaw);

  const wedding =
    parsedIntro.success || parsedLang.success
      ? {
          ...fetched,
          defaultIntroStyle: parsedIntro.success
            ? parsedIntro.data
            : fetched.defaultIntroStyle,
          nameLanguage: parsedLang.success
            ? parsedLang.data
            : fetched.nameLanguage,
        }
      : fetched;

  const resolvedGuest = applyQueryGuestFallback(wedding, guestName);

  return <InvitationView wedding={wedding} guest={resolvedGuest} />;
}
