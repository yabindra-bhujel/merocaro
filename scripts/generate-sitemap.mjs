import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const PUBLIC_PATHS = [
  "/",
  "/calendar",
  "/date-tools/converter",
  "/date-tools/calculator",
  "/budget",
  "/budget/recurring",
  "/budget/hisab",
  "/finance/assets",
  "/finance/salary-tax",
  "/finance/vat-tds",
  "/finance/emi",
  "/finance/emi/interest",
  "/invoices",
  "/rent",
  "/notes",
  "/tools/preeti-unicode",
  "/tools/number-to-words",
  "/about",
];

const rawSiteUrl = (process.env.VITE_SITE_URL || "https://merocaro.com").trim().replace(/\/+$/, "");

if (!rawSiteUrl) {
  console.log(
    "Skipping sitemap.xml generation (set VITE_SITE_URL=https://your-domain to emit build/client/sitemap.xml).",
  );
  process.exit(0);
}

let origin;
try {
  const parsed = new URL(rawSiteUrl);
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error("Unsupported protocol");
  }
  origin = parsed.origin + parsed.pathname.replace(/\/+$/, "");
} catch {
  console.error(`Invalid VITE_SITE_URL: "${rawSiteUrl}"`);
  process.exit(1);
}

const outDir = resolve("build/client");
if (!existsSync(outDir)) {
  console.error("build/client does not exist. Run react-router build first.");
  process.exit(1);
}

const lastmod = new Date().toISOString().slice(0, 10);
const urlEntries = PUBLIC_PATHS.map(
  (path) => `  <url>\n    <loc>${origin}${path}</loc>\n    <lastmod>${lastmod}</lastmod>\n  </url>`,
).join("\n");

const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlEntries}
</urlset>
`;

writeFileSync(resolve(outDir, "sitemap.xml"), sitemapXml, "utf8");
console.log(`Generated build/client/sitemap.xml (${PUBLIC_PATHS.length} URLs for ${origin})`);

const robotsPath = resolve(outDir, "robots.txt");
if (existsSync(robotsPath)) {
  const existing = readFileSync(robotsPath, "utf8").trimEnd();
  if (!/^Sitemap:\s+https?:/m.test(existing)) {
    const cleaned = existing
      .split("\n")
      .filter((line) => !line.startsWith("# Uncomment") && !line.startsWith("# Sitemap:"))
      .join("\n")
      .trimEnd();
    writeFileSync(robotsPath, `${cleaned}\n\nSitemap: ${origin}/sitemap.xml\n`, "utf8");
    console.log(`Updated build/client/robots.txt with Sitemap: ${origin}/sitemap.xml`);
  }
}
