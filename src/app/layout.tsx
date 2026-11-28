import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { I18nProvider } from "@/lib/i18n/react";
import { cookies } from "next/headers";
import { DEFAULT_LOCALE, LOCALE_COOKIE, isLocale } from "@/lib/i18n";

/**
 * v0.23.3 (SEO/social): the site was invisible to link previews and barely
 * indexed — no og:image, twitter:card "summary" (text-only card), no
 * canonical, no sitemap. This block fixes all four. metadataBase makes
 * every generated URL (canonical, og:image, sitemap) absolute and correct
 * in production; SITE_URL is the deployed origin (smmem.studio.creative.ps).
 */
const SITE_URL =
  process.env.SITE_URL ?? process.env.NEXT_PUBLIC_SITE_URL ?? "https://smmem.studio.creative.ps";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "صمّم (Smmem) — Design anything, free for everyone",
    template: "%s — صمّم",
  },
  description:
    "صمّم (Smmem) is a free & open-source graphic design tool. Create social posts, presentations, posters, logos and more with a drag-and-drop editor that works on desktop, tablet and mobile.",
  applicationName: "صمّم",
  keywords: [
    "smmem",
    "صمّم",
    "design tool",
    "open source",
    "design tool alternative",
    "free design tool alternative",
    "graphic design",
    "templates",
    "drag and drop editor",
    "free design tool",
    "self hosted design tool",
  ],
  authors: [{ name: "Ashiq Hussain Mir" }],
  alternates: { canonical: "/" },
  icons: { icon: "/smmem.svg" },
  openGraph: {
    title: "صمّم (Smmem) — Design anything, free for everyone",
    description:
      "Free & open-source graphic design tool. Built on Canvix.",
    siteName: "صمّم",
    type: "website",
    url: "/",
    images: [
      {
        url: "/og.png",
        width: 1200,
        height: 630,
        alt: "صمّم — design anything, free for everyone",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "صمّم (Smmem) — Design anything, free for everyone",
    description:
      "Free & open-source graphic design tool. Built on Canvix.",
    images: ["/og.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#EB1B3C",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Server reads the remembered locale so English pages don't flash RTL first.
  const saved = (await cookies()).get(LOCALE_COOKIE)?.value;
  const locale = isLocale(saved) ? saved : DEFAULT_LOCALE;
  return (
    <html lang={locale} dir={locale === "ar" ? "rtl" : "ltr"} suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* 60-family design font library (Google Fonts) — subset weights for performance */}
        {/* eslint-disable-next-line @next/next/no-page-custom-font -- App Router root layout applies to all pages */}
        <link
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&family=Lalezar&family=Bricolage+Grotesque:opsz,wght@12..96,400..800&family=Inter:wght@400;500;600;700;800&family=Poppins:wght@400;600;700;800&family=Montserrat:wght@600;700;800;900&family=Space+Grotesk:wght@500;700&family=Oswald:wght@500;700&family=Raleway:wght@400;700&family=Lato:wght@400;700&family=Open+Sans:wght@400;700&family=Nunito:wght@400;700&family=Quicksand:wght@400;700&family=Rubik:wght@400;700&family=Work+Sans:wght@400;700&family=DM+Sans:wght@400;700&family=Josefin+Sans:wght@400;700&family=Barlow:wght@400;700&family=Manrope:wght@400;700&family=Outfit:wght@400;700&family=Figtree:wght@400;700&family=Playfair+Display:wght@400;700;800&family=Abril+Fatface&family=Roboto+Slab:wght@400;700&family=Lora:wght@400;700&family=Merriweather:wght@400;700&family=Libre+Baskerville:wght@400;700&family=EB+Garamond:wght@400;700&family=Cormorant+Garamond:wght@400;700&family=DM+Serif+Display&family=Prata&family=Bitter:wght@400;700&family=Fraunces:wght@400;700&family=Bodoni+Moda:wght@400;700&family=Cinzel:wght@400;700&family=Bebas+Neue&family=Anton&family=Archivo+Black&family=Lobster&family=Alfa+Slab+One&family=Bungee&family=Righteous&family=Ultra&family=Passion+One:wght@400;700&family=Monoton&family=Rye&family=Titan+One&family=Luckiest+Guy&family=Permanent+Marker&family=Pacifico&family=Caveat:wght@400;700&family=Dancing+Script:wght@400;700&family=Great+Vibes&family=Sacramento&family=Satisfy&family=Kaushan+Script&family=Alex+Brush&family=Allura&family=Parisienne&family=Amatic+SC:wght@400;700&family=Shadows+Into+Light&family=Indie+Flower&family=Kalam:wght@400;700&family=DM+Mono:wght@400;500&family=JetBrains+Mono:wght@400;700&family=Space+Mono:wght@400;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased bg-background text-foreground">
        {/* v0.23.3 (SEO): WebApplication structured data — gives Google a
            machine-readable identity for the app (name, URL, logo, license,
            features) so it can build rich results and entity association.
            Rendered server-side in the layout so every page carries it. */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "WebApplication",
              name: "صمّم",
              url: SITE_URL,
              applicationCategory: "DesignApplication",
              operatingSystem: "Web",
              description:
                "Free & open-source graphic design tool. Create social posts, presentations, posters, logos and more with a drag-and-drop editor that works on desktop, tablet and mobile.",
              image: `${SITE_URL}/og.png`,
              logo: `${SITE_URL}/smmem.svg`,
              offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
              isAccessibleForFree: true,
              featureList:
                "Drag-and-drop editor; 366 free templates; PNG, JPG, WebP, SVG, PDF, PPTX, video and GIF export; AI magic edit, magic write, background removal and translate with your own API keys; real-time collaboration; MCP server for AI agents; self-hosting with Docker",
              author: { "@type": "Person", name: "Ashiq Hussain Mir" },
              license: "https://opensource.org/licenses/MIT",
              sameAs: ["https://github.com/mir-ashiq/canvix"],
            }),
          }}
        />
        <I18nProvider>{children}</I18nProvider>
        <Toaster />
      </body>
    </html>
  );
}
