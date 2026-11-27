import type { Metadata, Viewport } from 'next';
import { resolveSiteUrl } from '@/lib/api-url';
import './globals.css';

const siteUrl = resolveSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: 'فرحنا — دعوات زفاف إلكترونية فاخرة',
  description:
    'دعوة زفاف إلكترونية فاخرة بتفاصيل مصممة بعناية — افتح الهدية لمشاهدة كافة التفاصيل والموقع.',
  openGraph: {
    type: 'website',
    locale: 'ar_EG',
    siteName: 'فرحنا — Farhna',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>): React.JSX.Element {
  return (
    <html lang="ar" dir="rtl">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Amiri:ital,wght@0,400;0,700;1,400&family=Aref+Ruqaa:wght@400;700&family=Cairo:wght@400;500;600;700&family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500&family=Great+Vibes&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-svh bg-[#f7f3ed] font-[var(--font-ar-sans)] text-[#3b322b] antialiased">
        {children}
      </body>
    </html>
  );
}
