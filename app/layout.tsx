import type { Metadata, Viewport } from 'next';
import '@fontsource/chakra-petch/500.css';
import '@fontsource/chakra-petch/600.css';
import '@fontsource/chakra-petch/700.css';
import '@fontsource/ibm-plex-sans/400.css';
import '@fontsource/ibm-plex-sans/500.css';
import '@fontsource/ibm-plex-sans/600.css';
import './globals.css';
import { ME } from '@/lib/content';

export const metadata: Metadata = {
  metadataBase: new URL('https://divyeshmangla.dev'),
  title: ME.name,
  description: ME.intro,
  openGraph: { title: ME.name, description: ME.intro, url: '/', type: 'website', images: ['/board.jpg'] },
  twitter: { card: 'summary_large_image' },
};

export const viewport: Viewport = { themeColor: '#0d0e0e' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
