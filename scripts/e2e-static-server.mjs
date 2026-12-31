import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, sep } from "node:path";

const port = Number(process.env.PORT ?? 4173);
const root = normalize(join(process.cwd(), "build/client"));
const rootWithSep = root.endsWith(sep) ? root : `${root}${sep}`;

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".wasm": "application/wasm",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
};

function securityHeaders(res) {
  res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
  res.setHeader("Cross-Origin-Embedder-Policy", "require-corp");
  res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
  res.setHeader("X-Content-Type-Options", "nosniff");
}

function resolvePath(urlPath) {
  let decoded;
  try {
    decoded = decodeURIComponent(urlPath.split("?")[0]);
  } catch {
    return null;
  }

  const safe = normalize(join(root, decoded));
  if (safe !== root && !safe.startsWith(rootWithSep)) {
    return null;
  }

  if (existsSync(safe) && statSync(safe).isFile()) {
    return safe;
  }

  const indexCandidate = join(safe, "index.html");
  if (existsSync(indexCandidate)) {
    return indexCandidate;
  }

  return join(root, "__spa-fallback.html");
}

createServer((req, res) => {
  securityHeaders(res);

  if (!req.url) {
    res.statusCode = 400;
    res.end("Bad request");
    return;
  }

  const filePath = resolvePath(req.url === "/" ? "/index.html" : req.url);
  if (!filePath || !existsSync(filePath)) {
    res.statusCode = 404;
    res.end("Not found");
    return;
  }

  const ext = extname(filePath);
  res.setHeader("Content-Type", MIME[ext] ?? "application/octet-stream");
  createReadStream(filePath).pipe(res);
}).listen(port, "127.0.0.1", () => {
  process.stdout.write(`E2E static server listening on http://127.0.0.1:${port}\n`);
});
