/** Shared SEO values. The site is served from www.kampnexa.com; the bare domain redirects there. */
export const SITE_URL = "https://www.kampnexa.com";
export const SITE_NAME = "Kampnexa";
export const OG_IMAGE = `${SITE_URL}/og-image.png`;

/** Tag for pages search engines should not list (login, account and dashboard pages). */
export const NOINDEX = { name: "robots", content: "noindex, nofollow" } as const;

/** Canonical link and og:url for a public page, e.g. canonical("/terms"). */
export function canonical(path: string) {
  const url = path === "/" ? `${SITE_URL}/` : `${SITE_URL}${path}`;
  return {
    meta: [{ property: "og:url", content: url }],
    links: [{ rel: "canonical", href: url }],
  };
}

/** Organization and WebSite structured data (schema.org JSON-LD) for the homepage. */
export const STRUCTURED_DATA = JSON.stringify({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: SITE_NAME,
      url: `${SITE_URL}/`,
      logo: `${SITE_URL}/logo-512.png`,
      email: "support@kampnexa.com",
      areaServed: "IN",
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: SITE_NAME,
      url: `${SITE_URL}/`,
      inLanguage: "en-IN",
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
  ],
});
