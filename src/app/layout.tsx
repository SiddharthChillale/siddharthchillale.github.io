import type { Metadata } from 'next';
import { Newsreader, Lato, IBM_Plex_Mono } from 'next/font/google';
import { siteConfig } from '@/lib/config';
import { ThemeProvider } from '@/components/layout/theme-provider';
import { Header } from '@/components/layout/header';
import { Footer } from '@/components/layout/footer';
import { DitherBand } from '@/components/dither-band';
import { Toaster } from '@/components/ui/sonner';
import '@/styles/globals.css';

// A serif for headings and reading, a sans for subheads and metadata, a mono
// for code.
const newsreader = Newsreader({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  axes: ['opsz'],
  variable: '--font-newsreader',
  display: 'swap',
});
const lato = Lato({
  subsets: ['latin'],
  weight: ['300', '400', '700'],
  variable: '--font-lato',
  display: 'swap',
});
const plexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '700'],
  variable: '--font-plex-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: siteConfig.name,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  keywords: ['Blog', 'Siddharth', 'Portfolio', 'Software Developer'],
  authors: [{ name: siteConfig.author }],
  creator: siteConfig.author,
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: siteConfig.url,
    title: siteConfig.name,
    description: siteConfig.description,
    siteName: siteConfig.name,
  },
  twitter: {
    card: 'summary_large_image',
    title: siteConfig.name,
    description: siteConfig.description,
  },
  icons: {
    icon: '/favicon.ico',
    apple: '/apple-touch-icon.png',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${newsreader.variable} ${lato.variable} ${plexMono.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-screen font-serif text-lg font-light leading-[1.5]">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <a
            href="#main"
            className="absolute left-2 top-[-60px] z-50 bg-background px-2.5 py-1.5 font-sans text-xs focus:top-2"
          >
            Skip to content
          </a>
          <div className="relative overflow-x-clip">
            {/* The canopy hangs from the top edge. The column sits over it. */}
            <DitherBand
              kind="canopy"
              className="absolute inset-x-0 top-0 h-[210px] sm:h-[240px]"
            />
            <div className="relative mx-auto flex min-h-screen w-full max-w-[650px] flex-col px-4 sm:px-5">
              <div aria-hidden="true" className="h-[210px] shrink-0 sm:h-[238px]" />
              <Header />
              <main id="main" tabIndex={-1} className="flex-1 pb-5 pt-[18px] outline-none">
                {children}
              </main>
              <Footer />
            </div>
            <DitherBand kind="pond" className="relative mt-1.5 h-[240px]" />
          </div>
          <Toaster position="top-center" />
        </ThemeProvider>
      </body>
    </html>
  );
}
