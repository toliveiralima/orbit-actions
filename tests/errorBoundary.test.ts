import assert from "node:assert/strict";
import test from "node:test";
import { getErrorBoundaryCopy } from "../src/components/OrbitErrorBoundary";

test("getErrorBoundaryCopy returns clean localized fallback text for overlay and settings", () => {
  const overlayPt = getErrorBoundaryCopy("overlay", false);
  const overlayEn = getErrorBoundaryCopy("overlay", true);
  assert.equal(overlayPt.title, "Orbit Actions pausado");
  assert.equal(overlayEn.title, "Orbit Actions paused");

  const settingsPt = getErrorBoundaryCopy("settings", false);
  const settingsEn = getErrorBoundaryCopy("settings", true);
  assert.ok(settingsPt.description?.includes("seguras"));
  assert.ok(settingsEn.description?.includes("safe"));
});
