import type { Metadata } from 'next';
import { SuperAdminShell } from '@/components/super-admin/SuperAdminShell';

export const metadata: Metadata = {
  title: 'لوحة السوبر أدمن',
  robots: { index: false, follow: false },
};

export default function SuperAdminPage() {
  return <SuperAdminShell />;
}
