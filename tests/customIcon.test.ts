import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  createDefaultConfig,
  isSlotCustomized,
  parseOrbitConfig,
} from "../src/core/configStore";
import {
  encodeUtf8Base64,
  isValidCustomIconDataUrl,
  sanitizeCustomIconName,
  validateSvgMarkup,
} from "../src/core/customIcon";

const TINY_PNG_DATA_URL =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X2dIAAAAASUVORK5CYII=";

describe("custom icon validation and security", () => {
  it("accepts valid PNG and static SVG data URLs", () => {
    assert.equal(isValidCustomIconDataUrl(TINY_PNG_DATA_URL), true);

    const safeSvg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" fill="#AEBBC9"/></svg>';
    assert.equal(validateSvgMarkup(safeSvg).valid, true);
    const svgDataUrl = `data:image/svg+xml;base64,${encodeUtf8Base64(safeSvg)}`;
    assert.equal(isValidCustomIconDataUrl(svgDataUrl), true);
  });

  it("blocks scripts, event handlers, foreignObject, and external URLs in SVGs", () => {
    const cases = [
      '<svg><script>alert(1)</script></svg>',
      '<svg onload="alert(1)"><rect width="10" height="10"/></svg>',
      '<svg><foreignObject><body>hi</body></foreignObject></svg>',
      '<svg><image href="https://evil.example/pixel.png"/></svg>',
      '<svg><a xlink:href="javascript:alert(1)"><circle r="5"/></a></svg>',
    ];

    for (const badSvg of cases) {
      assert.equal(validateSvgMarkup(badSvg).valid, false, `Expected rejection for: ${badSvg}`);
      const badDataUrl = `data:image/svg+xml;base64,${encodeUtf8Base64(badSvg)}`;
      assert.equal(isValidCustomIconDataUrl(badDataUrl), false);
    }
  });

  it("rejects non-image data schemes and oversized payloads", () => {
    assert.equal(isValidCustomIconDataUrl("javascript:alert(1)"), false);
    assert.equal(isValidCustomIconDataUrl("https://example.com/icon.png"), false);
    assert.equal(isValidCustomIconDataUrl("data:text/html;base64,PHNjcmlwdD4="), false);
    assert.equal(
      isValidCustomIconDataUrl(`data:image/png;base64,${"A".repeat(100_000)}`),
      false,
    );
  });

  it("sanitizes filenames and preserves valid custom icons through parseOrbitConfig while stripping tampered ones", () => {
    assert.equal(sanitizeCustomIconName("  meu<icone>:v1.png \n"), "meuiconev1.png");

    const cfg = createDefaultConfig();
    cfg.slots[0] = {
      ...cfg.slots[0],
      customIconDataUrl: TINY_PNG_DATA_URL,
      customIconName: "custom-copy.png",
    };
    cfg.slots[1] = {
      ...cfg.slots[1],
      customIconDataUrl: "javascript:alert(1)",
      customIconName: "bad.svg",
    };

    assert.equal(isSlotCustomized(cfg.slots[0], 0), true);

    const parsed = parseOrbitConfig(JSON.stringify(cfg));
    assert.equal(parsed.slots[0].customIconDataUrl, TINY_PNG_DATA_URL);
    assert.equal(parsed.slots[0].customIconName, "custom-copy.png");
    assert.equal(parsed.slots[1].customIconDataUrl, undefined);
    assert.equal(parsed.slots[1].customIconName, undefined);
  });
});
