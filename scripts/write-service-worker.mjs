import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const CLIENT_DIR = resolve("build/client");
const PUBLIC_SW = resolve("public/sw.js");

if (!existsSync(CLIENT_DIR)) {
  console.error("build/client does not exist. Run react-router build first.");
  process.exit(1);
}

function collectAssetUrls(dir, base = "") {
  const urls = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const rel = `${base}/${entry}`.replace(/\\/g, "/");
    const stat = statSync(full);
    if (stat.isDirectory()) {
      urls.push(...collectAssetUrls(full, rel));
      continue;
    }
    if (/\.(js|css|woff2?|wasm|html|png|ico|webmanifest|svg)$/i.test(entry)) {
      urls.push(rel.startsWith("/") ? rel : `/${rel}`);
    }
  }
  return urls;
}

const template = readFileSync(PUBLIC_SW, "utf8");
const builtAssets = collectAssetUrls(CLIENT_DIR);
const versionMatch = /const CACHE_VERSION = "([^"]+)"/.exec(template);
const cacheVersion = versionMatch?.[1] ?? "merocaro-v0.6.1";

const precacheUrls = [...new Set(builtAssets)].filter((url) => url !== "/sw.js");
const precacheBlock = `const PRECACHE_URLS = ${JSON.stringify(precacheUrls, null, 2)};`;

const output = template.replace(/const PRECACHE_URLS = \[[\s\S]*?\];/, precacheBlock);
writeFileSync(resolve(CLIENT_DIR, "sw.js"), output, "utf8");
console.log(`Wrote build/client/sw.js (${precacheUrls.length} precache entries, ${cacheVersion})`);
