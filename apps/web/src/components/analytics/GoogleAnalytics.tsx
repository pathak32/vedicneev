import Script from "next/script";

/**
 * Google Analytics 4 for vedicneev.com: page views per page (each blog post
 * is its own page path) and where visitors came from. Uses the same GA4
 * property as vedicmindai.in unless NEXT_PUBLIC_GA_MEASUREMENT_ID names
 * another one, so both sites read in one place (split them by Hostname).
 * GA4's built-in page-change tracking counts in-app navigations too.
 * Only loads in production builds, so local development sends nothing.
 */
const GA_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || "G-S0QTTWKWDC";

export function GoogleAnalytics() {
  if (process.env.NODE_ENV !== "production" || !/^G-[A-Z0-9]+$/.test(GA_ID)) return null;
  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
      <Script id="ga4-init" strategy="afterInteractive">
        {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${GA_ID}');`}
      </Script>
    </>
  );
}
