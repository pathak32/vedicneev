import type { Metadata, Viewport } from "next";

import "./globals.css";
import { GoogleAnalytics } from "@/components/analytics/GoogleAnalytics";
import { SiteHeader } from "@/components/auth/SiteHeader";
import { EcosystemReferralListener } from "@/components/ecosystem/EcosystemReferralListener";
import { GlobalAudioPlayer } from "@/components/media/GlobalAudioPlayer";
import { SiteFooter } from "@/components/marketing/SiteFooter";
import { SubscriptionReconciler } from "@/components/payments/SubscriptionReconciler";
import { ServiceWorkerRegistration } from "@/components/pwa/ServiceWorkerRegistration";
import { ActiveStudentProvider } from "@/lib/auth/ActiveStudentContext";
import { SITE_NAME as siteName, SITE_URL as appUrl } from "@/lib/siteConfig";
import { AISSEE_FOCUS_ON } from "@/lib/marketing/examFocus";

// AISSEE focus month: title, description and keywords read Sainik-only.
const defaultDescription = AISSEE_FOCUS_ON
  ? "Sainik School (AISSEE 2027, 31 January) Class 6 and Class 9 prep — full-length mock tests on the real pattern, instant diagnostics, a Mistake Vault, and Vedic speed-math shortcuts."
  : "K-8 competitive school entrance exam prep for JNVST, AISSEE, RMS, and premier private admissions like DPS — full-length mock tests, instant diagnostics, a Mistake Vault, and Vedic speed-math shortcuts.";
const defaultTitle = AISSEE_FOCUS_ON
  ? `${siteName} — Sainik School (AISSEE 2027) Mock Tests`
  : `${siteName} — JNVST, AISSEE & RMS Mock Tests`;
const defaultKeywords = AISSEE_FOCUS_ON
  ? ["AISSEE mock test", "AISSEE 2027", "Sainik School entrance exam", "Sainik School Class 6", "Sainik School Class 9", "Vedic maths for kids"]
  : ["JNVST mock test", "AISSEE mock test", "Navodaya Vidyalaya entrance exam", "Sainik School entrance exam", "RMS entrance exam", "Vedic maths for kids", "K-8 entrance exam preparation"];

export const metadata: Metadata = {
  // Resolves relative OG/Twitter image URLs against the deployed origin.
  metadataBase: new URL(appUrl),
  // Child routes set their own `title` string and get " | Vedic Neev"
  // appended automatically; routes with no override (rare) fall back to
  // `default` below rather than silently reusing another page's title.
  title: {
    default: defaultTitle,
    template: `%s | ${siteName}`,
  },
  description: defaultDescription,
  keywords: defaultKeywords,
  applicationName: siteName,
  // Explicit baseline (Next.js defaults to this anyway) so it's obvious at
  // a glance that indexing is opt-out per-route, not opt-in — see the
  // `robots: { index: false }` overrides on account-gated and
  // session-specific routes (dashboard, parent, onboarding, exam player).
  robots: { index: true, follow: true },
  // PWA install metadata — see public/manifest.json and
  // src/components/pwa/ServiceWorkerRegistration.tsx. /icons/[size] (same
  // branding as app/opengraph-image.tsx) backs both the manifest icons and
  // the apple-touch-icon here.
  manifest: "/manifest.json",
  icons: { apple: "/icons/180" },
  appleWebApp: { capable: true, statusBarStyle: "default", title: siteName },
  openGraph: {
    type: "website",
    siteName,
    locale: "en_IN",
    url: "/",
    title: defaultTitle,
    description: defaultDescription,
  },
  twitter: {
    card: "summary_large_image",
    title: defaultTitle,
    description: defaultDescription,
  },
};

export const viewport: Viewport = {
  themeColor: "#f97316",
};

/**
 * Organization + WebSite structured data — emitted once, site-wide (this is
 * the standard placement for these two schema types, unlike page-specific
 * schema like Product/Offer on the pricing page). Helps Search Console
 * associate the domain with a named entity and enables a sitelinks search
 * box eligibility check.
 */
const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: siteName,
  url: appUrl,
  description: defaultDescription,
};

const websiteJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: siteName,
  url: appUrl,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        {/* eslint-disable-next-line @next/next/no-sync-scripts -- static JSON-LD, not a loaded script */}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }} />
        {/* Scroll-reveal (src/components/marketing/Reveal.tsx) starts content
            at opacity-0 as a JS-enhanced entrance animation — force it back
            to visible when there's no JS to ever flip that class, so content
            is never permanently hidden. */}
        <noscript>
          <style>{`.reveal-init { opacity: 1 !important; transform: none !important; }`}</style>
        </noscript>
        <ActiveStudentProvider>
          <EcosystemReferralListener />
          <SubscriptionReconciler />
          <ServiceWorkerRegistration />
          <SiteHeader />
          {children}
          <SiteFooter />
          <GlobalAudioPlayer />
        </ActiveStudentProvider>
        <GoogleAnalytics />
      </body>
    </html>
  );
}
