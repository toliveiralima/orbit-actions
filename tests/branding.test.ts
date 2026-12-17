import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { inflateSync } from "node:zlib";
import { DEVELOPER_LINK_URLS } from "../src/core/developerLinks";

function checkTransparentPng(path: string, width: number, height = width) {
  const png = readFileSync(path);
  assert.equal(png.readUInt32BE(16), width, path);
  assert.equal(png.readUInt32BE(20), height, path);
  assert.equal(png[24], 8, path);
  assert.equal(png[25], 6, path); // RGBA
  const chunks: Buffer[] = [];
  for (let offset = 8; offset < png.length; ) {
    const length = png.readUInt32BE(offset);
    if (png.toString("ascii", offset + 4, offset + 8) === "IDAT") {
      chunks.push(png.subarray(offset + 8, offset + 8 + length));
    }
    offset += length + 12;
  }
  // The first pixel has no neighbors, so every PNG filter leaves its alpha unchanged.
  assert.equal(inflateSync(Buffer.concat(chunks))[4], 0, path);
}

test("display logos and desktop PNGs have transparent corners", () => {
  checkTransparentPng("src/assets/brand/orbit-actions-transparent.png", 1536, 512);
  checkTransparentPng("src/assets/brand/orbit-actions-icon-transparent.png", 400);
  for (const size of [16, 20, 24, 32, 48, 64, 128, 256, 512, 1024]) {
    checkTransparentPng(`src-tauri/icons/${size}x${size}.png`, size);
  }
  const svg = readFileSync("src/assets/brand/toliveiralima-wordmark-transparent.svg", "utf8");
  assert.doesNotMatch(svg, /<rect\b/i);
});

test("browser favicons match the native assets", () => {
  assert.deepEqual(readFileSync("public/favicon.ico"), readFileSync("src-tauri/icons/icon.ico"));
  assert.deepEqual(readFileSync("public/icons/32x32.png"), readFileSync("src-tauri/icons/32x32.png"));
});

test("professional links use the official portfolio and mail address", () => {
  assert.equal(DEVELOPER_LINK_URLS.portfolio, "https://toliveiralima.pages.dev/");
  assert.equal(DEVELOPER_LINK_URLS.email, "mailto:toliveiralima.dev@outlook.com");
  for (const [id, href] of Object.entries(DEVELOPER_LINK_URLS)) {
    if (id === "email") continue;
    const url = new URL(href);
    assert.equal(url.protocol, "https:");
    assert.ok(["toliveiralima.pages.dev", "github.com", "www.linkedin.com"].includes(url.host));
  }
});
