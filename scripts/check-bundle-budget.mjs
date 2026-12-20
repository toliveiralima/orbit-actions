import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { gzipSync } from "node:zlib";

// Performance budgets tuned for Celeron J4125 / 7.8 GB RAM target hardware
const MAX_ENTRY_JS_RAW_KB = 500;
const MAX_ENTRY_JS_GZIP_KB = 160;
const MAX_ENTRY_CSS_RAW_KB = 25;
const MAX_TOTAL_CSS_RAW_KB = 100;
const MIN_SPLIT_JS_CHUNKS = 8;

const distDir = resolve(process.cwd(), "dist");
const assetsDir = join(distDir, "assets");
const indexHtmlPath = join(distDir, "index.html");

const indexHtml = readFileSync(indexHtmlPath, "utf8");
const entryJsMatch = indexHtml.match(/<script[^>]+src="\/assets\/([^"]+\.js)"/);
const entryCssMatch = indexHtml.match(/<link[^>]+href="\/assets\/([^"]+\.css)"/);

if (!entryJsMatch) {
  console.error("[bundle-budget] FAIL: Could not locate entry JS chunk in dist/index.html");
  process.exit(1);
}

const entryJsFile = entryJsMatch[1];
const entryCssFile = entryCssMatch ? entryCssMatch[1] : null;
const assetFiles = readdirSync(assetsDir).sort();

let entryJsBytes = 0;
let entryJsGzipBytes = 0;
let entryCssBytes = 0;
let totalJsBytes = 0;
let totalCssBytes = 0;
let jsChunkCount = 0;

console.log("[bundle-budget] Built assets in dist/assets/:");
for (const file of assetFiles) {
  const fullPath = join(assetsDir, file);
  const bytes = statSync(fullPath).size;
  const kb = (bytes / 1024).toFixed(1);
  if (file.endsWith(".js")) {
    jsChunkCount += 1;
    totalJsBytes += bytes;
    const gzKb = (gzipSync(readFileSync(fullPath)).length / 1024).toFixed(1);
    if (file === entryJsFile) {
      entryJsBytes = bytes;
      entryJsGzipBytes = gzipSync(readFileSync(fullPath)).length;
    }
    console.log(
      `  JS  ${file.padEnd(42)} ${kb.padStart(7)} KB (gzip ${gzKb.padStart(5)} KB)${file === entryJsFile ? "  [entry]" : ""}`,
    );
  } else if (file.endsWith(".css")) {
    totalCssBytes += bytes;
    const gzKb = (gzipSync(readFileSync(fullPath)).length / 1024).toFixed(1);
    if (file === entryCssFile) {
      entryCssBytes = bytes;
    }
    console.log(
      `  CSS ${file.padEnd(42)} ${kb.padStart(7)} KB (gzip ${gzKb.padStart(5)} KB)${file === entryCssFile ? "  [entry]" : ""}`,
    );
  }
}

const entryJsKb = entryJsBytes / 1024;
const entryJsGzipKb = entryJsGzipBytes / 1024;
const entryCssKb = entryCssBytes / 1024;
const totalJsKb = totalJsBytes / 1024;
const totalCssKb = totalCssBytes / 1024;

console.log(
  `[bundle-budget] Summary: entryJS=${entryJsKb.toFixed(1)} KB (${entryJsGzipKb.toFixed(1)} KB gzip), ` +
    `entryCSS=${entryCssKb.toFixed(1)} KB, chunks=${jsChunkCount}, totalJS=${totalJsKb.toFixed(1)} KB, totalCSS=${totalCssKb.toFixed(1)} KB`,
);

let failed = false;
if (entryJsKb > MAX_ENTRY_JS_RAW_KB) {
  console.error(
    `[bundle-budget] FAIL: Entry JS (${entryJsKb.toFixed(1)} KB) exceeds ${MAX_ENTRY_JS_RAW_KB} KB limit.`,
  );
  failed = true;
}
if (entryJsGzipKb > MAX_ENTRY_JS_GZIP_KB) {
  console.error(
    `[bundle-budget] FAIL: Entry JS gzip (${entryJsGzipKb.toFixed(1)} KB) exceeds ${MAX_ENTRY_JS_GZIP_KB} KB limit.`,
  );
  failed = true;
}
if (entryCssKb > MAX_ENTRY_CSS_RAW_KB) {
  console.error(
    `[bundle-budget] FAIL: Entry CSS (${entryCssKb.toFixed(1)} KB) exceeds ${MAX_ENTRY_CSS_RAW_KB} KB limit.`,
  );
  failed = true;
}
if (totalCssKb > MAX_TOTAL_CSS_RAW_KB) {
  console.error(
    `[bundle-budget] FAIL: Total CSS (${totalCssKb.toFixed(1)} KB) exceeds ${MAX_TOTAL_CSS_RAW_KB} KB limit.`,
  );
  failed = true;
}
if (jsChunkCount < MIN_SPLIT_JS_CHUNKS) {
  console.error(
    `[bundle-budget] FAIL: Expected >= ${MIN_SPLIT_JS_CHUNKS} code-split JS chunks (found ${jsChunkCount}).`,
  );
  failed = true;
}

if (failed) {
  process.exit(1);
}
console.log("[bundle-budget] PASS");
