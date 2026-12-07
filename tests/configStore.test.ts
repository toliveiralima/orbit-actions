import test from "node:test";
import assert from "node:assert/strict";
import {
  clampRadialOpacity,
  createDefaultConfig,
  getHiddenSlotsOnResize,
  parseOrbitConfig,
  resizeRingSlotCount,
  swapRingSlots,
} from "../src/core/configStore";

test("default config preserves exact 8 clockwise actions and defaults", () => {
  const cfg = createDefaultConfig();
  assert.equal(cfg.slotCount, 8);
  assert.deepEqual(
    cfg.slots.map((s) => s.id),
    ["copy", "search", "capture", "new-note", "paste", "folder", "undo", "open-link"],
  );
  assert.equal(cfg.activation.globalShortcut, "Ctrl+Alt+Space");
  assert.equal(cfg.activation.holdThresholdMs, 240);
  assert.equal(cfg.appearance.theme, "lunar");
  assert.equal(cfg.appearance.silent, false);
  assert.equal(cfg.appearance.opacity, 1);
});

test("resizing 8 -> 4 -> 8 preserves customized hidden slots via slotArchive", () => {
  const initial = createDefaultConfig();
  initial.slots[6] = {
    ...initial.slots[6],
    label: "GitHub Docs",
    type: "open-url",
    target: "https://github.com/toliveiralima/orbit-actions",
  };

  const hiddenInfo = getHiddenSlotsOnResize(initial, 4);
  assert.equal(hiddenInfo.totalHidden, 4);
  assert.equal(hiddenInfo.customizedHidden, 4);

  const shrunk = resizeRingSlotCount(initial, 4);
  assert.equal(shrunk.slots.length, 4);
  assert.equal(shrunk.slotArchive[6]?.label, "GitHub Docs");

  const restored = resizeRingSlotCount(shrunk, 8);
  assert.equal(restored.slots.length, 8);
  assert.equal(restored.slots[6].label, "GitHub Docs");
  assert.equal(restored.slots[6].target, "https://github.com/toliveiralima/orbit-actions");
});

test("swapRingSlots reorders two positions cleanly without mutating original", () => {
  const initial = createDefaultConfig();
  const swapped = swapRingSlots(initial, 0, 1);
  assert.equal(swapped.slots[0].id, "search");
  assert.equal(swapped.slots[1].id, "copy");
  assert.equal(initial.slots[0].id, "copy");
});

test("parseOrbitConfig falls back safely on invalid JSON and preserves valid data", () => {
  const fallback = parseOrbitConfig("{broken json");
  assert.equal(fallback.slotCount, 8);

  const custom = createDefaultConfig();
  custom.appearance.theme = "alchemy";
  custom.appearance.silent = true;
  custom.appearance.opacity = 0.65;
  const roundTrip = parseOrbitConfig(JSON.stringify(custom));
  assert.equal(roundTrip.appearance.theme, "alchemy");
  assert.equal(roundTrip.appearance.silent, true);
  assert.equal(roundTrip.appearance.opacity, 0.65);

  assert.equal(clampRadialOpacity(0.02), 0.1);
  assert.equal(clampRadialOpacity(1.5), 1);
  assert.equal(clampRadialOpacity(Number.NaN), 1);
});
