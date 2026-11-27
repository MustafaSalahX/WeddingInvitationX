import type { Metadata } from 'next';
import { WeddingAdminShell } from '@/components/admin/WeddingAdminShell';

export const metadata: Metadata = {
  title: 'لوحة تحكم العروسين',
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return <WeddingAdminShell />;
}
