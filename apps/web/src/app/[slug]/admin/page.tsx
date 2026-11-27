import type { Metadata } from 'next';
import { WeddingAdminShell } from '@/components/admin/WeddingAdminShell';

export const metadata: Metadata = {
  title: 'إدارة الدعوة',
  robots: { index: false, follow: false },
};

export default async function WeddingSlugAdminPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <WeddingAdminShell expectedSlug={slug} />;
}
