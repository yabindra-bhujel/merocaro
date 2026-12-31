import { describe, expect, it } from "vitest";

import { buildPageMeta, DEFAULT_DESCRIPTION } from "./seo";

describe("buildPageMeta", () => {
  it("builds title, description, Open Graph, and Twitter tags for public pages", () => {
    const meta = buildPageMeta({
      title: "Nepali Calendar",
      description: "BS and AD calendar with Nepal holidays.",
      path: "/calendar",
      siteUrl: "https://slate.example.com/",
    });

    expect(meta).toContainEqual({ title: "Nepali Calendar · Slate" });
    expect(meta).toContainEqual({
      name: "description",
      content: "BS and AD calendar with Nepal holidays.",
    });
    expect(meta).toContainEqual({
      property: "og:url",
      content: "https://slate.example.com/calendar",
    });
    expect(meta).toContainEqual({
      tagName: "link",
      rel: "canonical",
      href: "https://slate.example.com/calendar",
    });
    expect(meta).toContainEqual({
      property: "og:image",
      content: "https://slate.example.com/og-image.png",
    });
    expect(meta).toContainEqual({
      name: "twitter:card",
      content: "summary_large_image",
    });
    expect(
      meta.find((entry) => "name" in entry && entry.name === "robots"),
    ).toBeUndefined();
  });

  it("omits canonical and og:url when siteUrl is not configured", () => {
    const meta = buildPageMeta({
      title: "Slate",
      path: "/",
      siteUrl: "",
    });

    expect(meta).toContainEqual({ title: "Slate" });
    expect(meta).toContainEqual({
      name: "description",
      content: DEFAULT_DESCRIPTION,
    });
    expect(meta).toContainEqual({
      property: "og:image",
      content: "/og-image.png",
    });
    expect(
      meta.find((entry) => "rel" in entry && entry.rel === "canonical"),
    ).toBeUndefined();
    expect(
      meta.find((entry) => "property" in entry && entry.property === "og:url"),
    ).toBeUndefined();
  });

  it("marks private local-first routes as noindex without canonical", () => {
    const meta = buildPageMeta({
      title: "Notes",
      description: "Private local Markdown notes.",
      path: "/notes",
      noindex: true,
      siteUrl: "https://slate.example.com",
    });

    expect(meta).toContainEqual({ name: "robots", content: "noindex, nofollow" });
    expect(
      meta.find((entry) => "rel" in entry && entry.rel === "canonical"),
    ).toBeUndefined();
  });

  it("emits WebApplication and FAQPage JSON-LD when configured", () => {
    const meta = buildPageMeta({
      title: "EMI Calculator Nepal",
      description: "Free loan EMI calculator.",
      path: "/finance/emi",
      siteUrl: "https://slate.example.com",
      applicationCategory: "FinanceApplication",
      faq: [
        {
          question: "How is EMI calculated?",
          answer: "Standard reducing-balance formula.",
        },
      ],
    });

    const ldJsonEntries = meta.filter(
      (entry): entry is { "script:ld+json": Record<string, unknown> } =>
        "script:ld+json" in entry,
    );
    expect(ldJsonEntries).toHaveLength(2);
    expect(ldJsonEntries[0]["script:ld+json"]).toMatchObject({
      "@type": "WebApplication",
      applicationCategory: "FinanceApplication",
      url: "https://slate.example.com/finance/emi",
    });
    expect(ldJsonEntries[1]["script:ld+json"]).toMatchObject({
      "@type": "FAQPage",
    });
  });
});
