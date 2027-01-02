import { describe, expect, it } from "vitest";

import { buildPageMeta, DEFAULT_DESCRIPTION } from "./seo";

describe("buildPageMeta", () => {
  it("builds title, description, Open Graph, and Twitter tags for public pages", () => {
    const meta = buildPageMeta({
      title: "Nepali Calendar",
      description: "BS and AD calendar with Nepal holidays.",
      path: "/calendar",
      siteUrl: "https://merocaro.com/",
    });

    expect(meta).toContainEqual({ title: "Nepali Calendar · merocaro" });
    expect(meta).toContainEqual({
      name: "description",
      content: "BS and AD calendar with Nepal holidays.",
    });
    expect(meta).toContainEqual({
      property: "og:url",
      content: "https://merocaro.com/calendar",
    });
    expect(meta).toContainEqual({
      tagName: "link",
      rel: "canonical",
      href: "https://merocaro.com/calendar",
    });
    expect(meta).toContainEqual({
      property: "og:image",
      content: "https://merocaro.com/og-image.png",
    });
    expect(meta).toContainEqual({
      name: "twitter:card",
      content: "summary_large_image",
    });
    expect(meta.find((entry) => "name" in entry && entry.name === "robots")).toBeUndefined();
  });

  it("defaults to https://merocaro.com when siteUrl is not overridden", () => {
    const meta = buildPageMeta({
      title: "merocaro",
      path: "/",
    });

    expect(meta).toContainEqual({ title: "merocaro" });
    expect(meta).toContainEqual({
      name: "description",
      content: DEFAULT_DESCRIPTION,
    });
    expect(meta).toContainEqual({
      property: "og:image",
      content: "https://merocaro.com/og-image.png",
    });
    expect(meta).toContainEqual({
      tagName: "link",
      rel: "canonical",
      href: "https://merocaro.com/",
    });
  });

  it("does not duplicate site name when title already starts with merocaro", () => {
    const meta = buildPageMeta({
      title: "merocaro — Local-First Workspace for Nepal",
      path: "/",
    });

    expect(meta).toContainEqual({ title: "merocaro — Local-First Workspace for Nepal" });
  });

  it("omits canonical and og:url when siteUrl is explicitly empty", () => {
    const meta = buildPageMeta({
      title: "merocaro",
      path: "/",
      siteUrl: "",
    });

    expect(meta).toContainEqual({
      property: "og:image",
      content: "/og-image.png",
    });
    expect(meta.find((entry) => "rel" in entry && entry.rel === "canonical")).toBeUndefined();
    expect(
      meta.find((entry) => "property" in entry && entry.property === "og:url"),
    ).toBeUndefined();
  });

  it("marks routes as noindex without canonical when explicitly requested", () => {
    const meta = buildPageMeta({
      title: "Private",
      description: "Private view.",
      path: "/private",
      noindex: true,
      siteUrl: "https://merocaro.com",
    });

    expect(meta).toContainEqual({ name: "robots", content: "noindex, nofollow" });
    expect(meta.find((entry) => "rel" in entry && entry.rel === "canonical")).toBeUndefined();
  });

  it("emits WebApplication and FAQPage JSON-LD when configured", () => {
    const meta = buildPageMeta({
      title: "EMI Calculator Nepal",
      description: "Free loan EMI calculator.",
      path: "/finance/emi",
      siteUrl: "https://merocaro.com",
      applicationCategory: "FinanceApplication",
      faq: [
        {
          question: "How is EMI calculated?",
          answer: "Standard reducing-balance formula.",
        },
      ],
    });

    const ldJsonEntries = meta.filter(
      (entry): entry is { "script:ld+json": Record<string, unknown> } => "script:ld+json" in entry,
    );
    expect(ldJsonEntries).toHaveLength(2);
    expect(ldJsonEntries[0]["script:ld+json"]).toMatchObject({
      "@type": "WebApplication",
      applicationCategory: "FinanceApplication",
      url: "https://merocaro.com/finance/emi",
    });
    expect(ldJsonEntries[1]["script:ld+json"]).toMatchObject({
      "@type": "FAQPage",
    });
  });

  it("emits WebSite JSON-LD when includeWebSiteSchema is enabled", () => {
    const meta = buildPageMeta({
      title: "merocaro — Nepali Calendar, BS/AD Converter & Finance Tools",
      path: "/",
      siteUrl: "https://merocaro.com",
      includeWebSiteSchema: true,
    });

    const ldJsonEntries = meta.filter(
      (entry): entry is { "script:ld+json": Record<string, unknown> } => "script:ld+json" in entry,
    );
    expect(ldJsonEntries).toHaveLength(1);
    expect(ldJsonEntries[0]["script:ld+json"]).toMatchObject({
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: "merocaro",
      url: "https://merocaro.com/",
    });
  });
});
