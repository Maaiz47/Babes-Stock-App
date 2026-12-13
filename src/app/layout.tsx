import type { Metadata, Viewport } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';
import { ToastProvider } from '@/components/ui/toast';

const geistSans = Geist({ variable: '--font-geist-sans', subsets: ['latin'] });
const geistMono = Geist_Mono({ variable: '--font-geist-mono', subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Pacific Stock',
  description: 'Stock inventory management',
  manifest: '/manifest.webmanifest',
  // Declaring `icons` here suppresses the file-convention icons entirely
  // (app/icon.tsx and app/apple-icon.tsx stop being linked), so `apple` points
  // back at the existing generated route on purpose — otherwise the iPhone
  // home-screen icon she already has installed would silently disappear.
  icons: {
    icon: [
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/apple-icon', sizes: '180x180', type: 'image/png' }],
  },
  appleWebApp: {
    capable: true,
    title: 'Pacific Stock',
    statusBarStyle: 'black-translucent',
  },
  other: {
    'mobile-web-app-capable': 'yes',
  },
};

// In Next 16 themeColor lives on the viewport export — putting it in `metadata`
// is deprecated and logs a build warning.
export const viewport: Viewport = {
  // Two entries so the browser chrome matches whichever theme is showing.
  // ThemeToggle also rewrites the active one on a manual switch, because a
  // media query cannot know about a preference stored in localStorage.
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#080810' },
    { media: '(prefers-color-scheme: light)', color: '#f4f5f8' },
  ],
  width: 'device-width',
  initialScale: 1,
  // Lets the PWA draw under the notch / home indicator on iPhone.
  viewportFit: 'cover',
};

/**
 * Applies the saved theme before the first paint.
 *
 * This has to be a blocking inline script in <head>: anything that waits for
 * React would render the dark default first and then snap to light, which is
 * the flash every theme switcher is judged on. Falls back to the OS setting
 * when nothing has been saved, and to dark if storage is unreadable.
 */
const THEME_BOOTSTRAP = `(function(){try{var t=localStorage.getItem('babes-stock-theme');if(!t){t=window.matchMedia&&window.matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';}document.documentElement.setAttribute('data-theme',t);}catch(e){document.documentElement.setAttribute('data-theme','dark');}})();`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // suppressHydrationWarning: the bootstrap script sets data-theme on this
    // element before React hydrates, so the server markup and the live DOM
    // differ here by design.
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP }} />
      </head>
      <body>
        <ToastProvider>
          {children}
        </ToastProvider>
      </body>
    </html>
  );
}
