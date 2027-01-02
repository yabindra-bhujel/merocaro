import type { MetaDescriptor } from "react-router";

export const SITE_NAME = "merocaro";
export const DEFAULT_SITE_URL = "https://merocaro.com";
export const OG_IMAGE_PATH = "/og-image.png";
export const OG_IMAGE_WIDTH = "1200";
export const OG_IMAGE_HEIGHT = "630";

export const DEFAULT_DESCRIPTION =
  "A clean, local-first workspace for Nepal — budgets, assets, rent khata, invoices, Markdown notes, finance calculators (salary tax, VAT/TDS, EMI, interest), and BS/AD date tools.";

export interface SeoFaqItem {
  question: string;
  answer: string;
}

export interface PageSeoOptions {
  title: string;
  description?: string;
  path?: string;
  noindex?: boolean;
  siteUrl?: string;
  applicationCategory?: string;
  includeWebSiteSchema?: boolean;
  faq?: readonly SeoFaqItem[];
}

function normalizeSiteUrl(rawUrl: string | undefined): string {
  return (rawUrl ?? "").trim().replace(/\/+$/, "");
}

function resolveConfiguredSiteUrl(): string {
  return normalizeSiteUrl(import.meta.env.VITE_SITE_URL || DEFAULT_SITE_URL);
}

function buildAbsoluteUrl(siteUrl: string, path: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return siteUrl ? `${siteUrl}${normalizedPath}` : normalizedPath;
}

export function buildPageMeta({
  title,
  description = DEFAULT_DESCRIPTION,
  path = "/",
  noindex = false,
  siteUrl = resolveConfiguredSiteUrl(),
  applicationCategory,
  includeWebSiteSchema = false,
  faq,
}: PageSeoOptions): MetaDescriptor[] {
  const fullTitle =
    title === SITE_NAME || title.startsWith(`${SITE_NAME} `) ? title : `${title} · ${SITE_NAME}`;
  const normalizedSiteUrl = normalizeSiteUrl(siteUrl);
  const imageUrl = buildAbsoluteUrl(normalizedSiteUrl, OG_IMAGE_PATH);

  const descriptors: MetaDescriptor[] = [
    { title: fullTitle },
    { name: "description", content: description },
    { property: "og:site_name", content: SITE_NAME },
    { property: "og:type", content: "website" },
    { property: "og:title", content: fullTitle },
    { property: "og:description", content: description },
    { property: "og:image", content: imageUrl },
    { property: "og:image:width", content: OG_IMAGE_WIDTH },
    { property: "og:image:height", content: OG_IMAGE_HEIGHT },
    {
      property: "og:image:alt",
      content: "merocaro — Date tools, finance, invoices & notes, local-first for Nepal.",
    },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: fullTitle },
    { name: "twitter:description", content: description },
    { name: "twitter:image", content: imageUrl },
  ];

  if (noindex) {
    descriptors.push({ name: "robots", content: "noindex, nofollow" });
    return descriptors;
  }

  const canonicalUrl = normalizedSiteUrl ? buildAbsoluteUrl(normalizedSiteUrl, path) : undefined;

  if (canonicalUrl) {
    descriptors.push(
      { property: "og:url", content: canonicalUrl },
      { tagName: "link", rel: "canonical", href: canonicalUrl },
    );
  }

  if (includeWebSiteSchema && canonicalUrl) {
    descriptors.push({
      "script:ld+json": {
        "@context": "https://schema.org",
        "@type": "WebSite",
        name: SITE_NAME,
        url: canonicalUrl,
      },
    });
  }

  if (applicationCategory) {
    const webAppSchema: Record<string, unknown> = {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: fullTitle,
      description,
      applicationCategory,
      operatingSystem: "Any",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "NPR",
      },
    };
    if (canonicalUrl) {
      webAppSchema.url = canonicalUrl;
    }
    descriptors.push({ "script:ld+json": webAppSchema });
  }

  if (faq && faq.length > 0) {
    descriptors.push({
      "script:ld+json": {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: faq.map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.answer,
          },
        })),
      },
    });
  }

  return descriptors;
}
