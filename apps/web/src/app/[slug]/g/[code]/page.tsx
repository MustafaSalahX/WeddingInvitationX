import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { IntroStyleSchema, NameLanguageSchema } from '@re/shared';
import { fetchPublicWeddingForGuest } from '@/lib/public-api';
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
  params: Promise<{ slug: string; code: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const { slug, code } = await params;
  const query = await searchParams;
  const themeSlug = pickFirst(query.theme);

  const wedding = await fetchPublicWeddingForGuest(slug, code, { themeSlug });
  if (!wedding) {
    return {
      title: 'الدعوة غير موجودة',
    };
  }

  const dateInfo = formatWeddingDate(wedding.eventDateIso);
  const guestName =
    wedding.guest?.displayName ||
    wedding.contentConfig.rsvp.defaultGuestFallback ||
    'ضيفنا الكريم';

  const title = `دعوة خاصة إلى ${guestName} — زفاف ${wedding.groomNameAr} و ${wedding.brideNameAr}`;
  const description = `نتشرف بدعوة ${guestName} لحضور حفل زفاف ${wedding.groomNameAr} و ${wedding.brideNameAr} يوم ${dateInfo.shortDateAr} في ${wedding.venueName} (${wedding.venueArea}).`;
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
      images: [{ url: poster, width: 1200, height: 630, alt: title }],
    },
  };
}

export default async function GuestInvitationPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string; code: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<React.JSX.Element> {
  const { slug, code } = await params;
  const query = await searchParams;

  const themeSlug = pickFirst(query.theme);
  const introRaw = pickFirst(query.intro);
  const langRaw = pickFirst(query.lang);

  const fetched = await fetchPublicWeddingForGuest(slug, code, { themeSlug });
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

  return <InvitationView wedding={wedding} guest={wedding.guest ?? null} />;
}
