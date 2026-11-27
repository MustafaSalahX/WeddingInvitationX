import type { Metadata } from 'next';
import { fetchPublicGallery } from '@/lib/public-api';
import { GalleryClient } from '@/components/gallery/GalleryClient';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function generateMetadata(): Promise<Metadata> {
  const gallery = await fetchPublicGallery();
  const { platformSettings } = gallery;
  return {
    title: `${platformSettings.brandNameAr} — معرض الثيمات والباقات`,
    description: platformSettings.heroSubtitleAr,
    openGraph: {
      title: `${platformSettings.brandNameAr} — ${platformSettings.heroTitleAr}`,
      description: platformSettings.heroSubtitleAr,
      images: ['/assets/demo-couple-bg.jpg'],
    },
  };
}

export default async function GalleryPage(): Promise<React.JSX.Element> {
  const gallery = await fetchPublicGallery();
  return <GalleryClient gallery={gallery} />;
}
