import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'
import './globals.css'
import { ServiceWorker } from '@/components/ServiceWorker'
import { SaveWarning } from '@/components/SaveWarning'
import { NavBar } from '@/components/layout/NavBar'
import { MobileTabBar } from '@/components/layout/MobileTabBar'
import { Footer } from '@/components/layout/Footer'
import { LaunchStrip } from '@/components/layout/LaunchStrip'
import { PatchVersionBanner } from '@/components/layout/PatchVersionBanner'
import { CommandPalette } from '@/components/layout/CommandPalette'
import { HashHighlight } from '@/components/layout/HashHighlight'
import { FxLayer } from '@/components/fx/FxLayer'
import { ConstellationSky } from '@/components/fx/ConstellationSky'
import { Astrolabe } from '@/components/fx/Astrolabe'
import { PersistedStateProvider } from '@/hooks/usePersistedState'
import { CompanionHost } from '@/components/companion/CompanionHost'
import { bannerBootstrap } from '@/lib/bannerDismiss'
import { COMPACT_BOOTSTRAP } from '@/lib/compactMode'
import { SKY_DIM_BOOTSTRAP } from '@/lib/skyDim'
import { FX_TIER_BOOTSTRAP } from '@/lib/fxTier'
import { PROGRESS_BOOTSTRAP, RETURNING_BOOTSTRAP } from '@/lib/returning'
import { CURRENT_PATCH } from '@/lib/constants'
import { SITE_DESCRIPTION } from '@/lib/structuredData'

// EB Garamond for display (headings, grade, skill and resistance labels), Inter
// for reading, Geist Mono for figures and micro labels. Vendored in ./fonts (the
// Google Fonts latin subset, one variable file per family; see fonts/README.md),
// so the build never fetches from Google: a failed fetch there broke builds.
// next/font still self-hosts them (CSP: font-src 'self') with `display: swap`.
// One face per weight on the same variable file, as next/font/google declared
// them, so weight matching is unchanged. next/font needs literal options.
const garamond = localFont({
  src: [
    { path: './fonts/eb-garamond-latin.woff2', weight: '500', style: 'normal' },
    { path: './fonts/eb-garamond-latin.woff2', weight: '600', style: 'normal' },
    { path: './fonts/eb-garamond-latin.woff2', weight: '700 800', style: 'normal' },
  ],
  variable: '--font-garamond',
  display: 'swap',
  adjustFontFallback: 'Times New Roman',
})
const inter = localFont({
  src: [
    { path: './fonts/inter-latin.woff2', weight: '400', style: 'normal' },
    { path: './fonts/inter-latin.woff2', weight: '500', style: 'normal' },
    { path: './fonts/inter-latin.woff2', weight: '600', style: 'normal' },
  ],
  variable: '--font-inter',
  display: 'swap',
})
const geistMono = localFont({
  src: [
    { path: './fonts/geist-mono-latin.woff2', weight: '400', style: 'normal' },
    { path: './fonts/geist-mono-latin.woff2', weight: '500', style: 'normal' },
  ],
  variable: '--font-geist-mono',
  display: 'swap',
})

// Cinzel: Gilded Atlas v2 display face (hero title, wordmark, motto) behind the `font-display` utility. Headings stay
// Garamond (`font-heading`).
const cinzel = localFont({
  src: [
    { path: './fonts/cinzel-latin-wght.woff2', weight: '500', style: 'normal' },
    { path: './fonts/cinzel-latin-wght.woff2', weight: '600', style: 'normal' },
    { path: './fonts/cinzel-latin-wght.woff2', weight: '700', style: 'normal' },
    { path: './fonts/cinzel-latin-wght.woff2', weight: '800', style: 'normal' },
  ],
  variable: '--font-cinzel',
  display: 'swap',
  preload: false,
})

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? ''

// Absolute base for the og/twitter image URLs, which crawlers will not resolve
// relative to the page.
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://poe2-companion.demonad.workers.dev'
const title = 'PoE2 Endgame Companion'
const description = SITE_DESCRIPTION
const ogImage = { url: `${basePath}/images/og-cover.jpg`, width: 1200, height: 630, alt: title }

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title,
  description,
  manifest: `${basePath}/manifest.webmanifest`,
  alternates: { canonical: './' },
  icons: {
    icon: [
      { url: `${basePath}/icon.svg`, type: 'image/svg+xml' },
      { url: `${basePath}/icon-192.png`, sizes: '192x192', type: 'image/png' },
      { url: `${basePath}/favicon.ico`, sizes: 'any' },
    ],
    apple: [{ url: `${basePath}/apple-touch-icon.png`, sizes: '180x180', type: 'image/png' }],
  },
  openGraph: { type: 'website', url: './', siteName: title, title, description, images: [ogImage] },
  twitter: { card: 'summary_large_image', title, description, images: [ogImage.url] },
  applicationName: 'PoE2 Endgame Companion',
  appleWebApp: { capable: true, statusBarStyle: 'black-translucent', title: 'PoE2 Companion' },
}

export const viewport: Viewport = {
  themeColor: '#08080a',
  colorScheme: 'dark',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${garamond.variable} ${inter.variable} ${geistMono.variable} ${cinzel.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: bannerBootstrap(CURRENT_PATCH) }} />
        <script dangerouslySetInnerHTML={{ __html: COMPACT_BOOTSTRAP }} />
        <script dangerouslySetInnerHTML={{ __html: SKY_DIM_BOOTSTRAP }} />
        <script dangerouslySetInnerHTML={{ __html: FX_TIER_BOOTSTRAP }} />
        <script dangerouslySetInnerHTML={{ __html: RETURNING_BOOTSTRAP }} />
        <script dangerouslySetInnerHTML={{ __html: PROGRESS_BOOTSTRAP }} />
      </head>
      <body className="antialiased">
        <ServiceWorker />
        <SaveWarning />
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:bg-surface-raised focus:inline-flex focus:min-h-11 focus:items-center focus:px-3 focus:py-2 focus:text-sm"
        >
          Skip to content
        </a>
        {/* Progress for the reference routes is client-side only; the provider
            reads localStorage through useSyncExternalStore so a static export
            renders identically before and after hydration. */}
        {/* Fixed gold sky behind everything; the page wrapper below sits above it. */}
        <ConstellationSky />
        <Astrolabe />
        <PersistedStateProvider>
          {/* One wrapper for the whole page, so the canvases behind it run the
              full document height. Banner, header, main and footer share the
              .shell width and side padding. */}
          <div id="fx-root" className="relative isolate z-[1] flex min-h-screen flex-col">
            <FxLayer />
            <header className="site-header">
              <LaunchStrip />
              <PatchVersionBanner />
              <NavBar />
            </header>
            <main id="main" tabIndex={-1} className="shell relative flex-1 py-8 focus:outline-none sm:py-12">
              {children}
            </main>
            {/* Fixed to the bottom on phones; after main so focus goes header, main, tab bar. */}
            <MobileTabBar />
            <Footer />
          </div>
          <CommandPalette />
          {/* The wraith: loads after idle; footer toggle turns it off. */}
          <CompanionHost />
          <HashHighlight />
        </PersistedStateProvider>
      </body>
    </html>
  )
}
