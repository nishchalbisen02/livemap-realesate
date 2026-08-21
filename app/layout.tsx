import type { Metadata, Viewport } from 'next';
import { site } from '@/lib/site.config';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(`https://${site.domain}`),
  title: {
    default: `${site.name} — ${site.tagline}`,
    template: `%s | ${site.name}`,
  },
  description: site.description,
  openGraph: {
    title: `${site.name} — ${site.tagline}`,
    description: site.description,
    type: 'website',
  },
};

export const viewport: Viewport = {
  themeColor: '#0d1015',
  width: 'device-width',
  initialScale: 1,
  // Deliberately NOT disabling user scaling: the marketing pages must stay
  // pinch-zoomable. The viewer blocks browser zoom locally via touch-action.
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
