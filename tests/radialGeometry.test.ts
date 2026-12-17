import test from "node:test";
import assert from "node:assert/strict";
import {
  clampOverlayPosition,
  classifyRadialPoint,
  getSlotAngles,
  getSlotClockLabel,
  resolveSlotIndexAtPoint,
} from "../src/core/radialGeometry";

test("slot angles match 90, 60, and 45 degree intervals starting at 12 o'clock (-90)", () => {
  assert.deepEqual(getSlotAngles(4), [-90, 0, 90, 180]);
  assert.deepEqual(getSlotAngles(6), [-90, -30, 30, 90, 150, 210]);
  assert.deepEqual(getSlotAngles(8), [-90, -45, 0, 45, 90, 135, 180, 225]);
});

test("clock labels map ergonomically for 4, 6, and 8 slots", () => {
  assert.equal(getSlotClockLabel(0, 8), "12h");
  assert.equal(getSlotClockLabel(4, 8), "6h");
  assert.equal(getSlotClockLabel(1, 6), "2h");
  assert.equal(getSlotClockLabel(1, 4), "3h");
});

test("resolveSlotIndexAtPoint returns null inside Safe Center and outside max radius", () => {
  assert.equal(resolveSlotIndexAtPoint(210, 210, 210, 210, 74, 195, 8), null);
  assert.equal(resolveSlotIndexAtPoint(210, 140, 210, 210, 74, 195, 8), null); // dist 70 <= 74
  assert.equal(resolveSlotIndexAtPoint(210, 5, 210, 210, 74, 195, 8), null); // dist 205 > 195
});

test("classifyRadialPoint distinguishes safe-center, outside-ring, and exact boundaries", () => {
  // Exact center and exact safe-center boundary (dist === 74)
  assert.deepEqual(classifyRadialPoint(210, 210, 210, 210, 74, 195, 8), { zone: "safe-center" });
  assert.deepEqual(classifyRadialPoint(210, 136, 210, 210, 74, 195, 8), { zone: "safe-center" });

  // Outside outer radius (dist > 195) including negative coordinates
  assert.deepEqual(classifyRadialPoint(210, 5, 210, 210, 74, 195, 8), { zone: "outside-ring" });
  assert.deepEqual(classifyRadialPoint(-50, -50, 210, 210, 74, 195, 8), { zone: "outside-ring" });

  // Active slot just outside safe-center (dist === 75 at 12 o'clock)
  assert.deepEqual(classifyRadialPoint(210, 135, 210, 210, 74, 195, 8), { zone: "slot", index: 0 });
});

test("resolveSlotIndexAtPoint hits accurate sectors for 8, 6, and 4 slots", () => {
  // 12 o'clock (top)
  assert.equal(resolveSlotIndexAtPoint(210, 80, 210, 210, 74, 195, 8), 0);
  // 3 o'clock (right)
  assert.equal(resolveSlotIndexAtPoint(340, 210, 210, 210, 74, 195, 8), 2);
  // 6 o'clock (bottom)
  assert.equal(resolveSlotIndexAtPoint(210, 340, 210, 210, 74, 195, 8), 4);
  // 9 o'clock (left)
  assert.equal(resolveSlotIndexAtPoint(80, 210, 210, 210, 74, 195, 8), 6);

  // 4-slot layout: 3 o'clock is index 1, 6 o'clock is index 2
  assert.equal(resolveSlotIndexAtPoint(340, 210, 210, 210, 74, 195, 4), 1);
  assert.equal(resolveSlotIndexAtPoint(210, 340, 210, 210, 74, 195, 4), 2);

  // 6-slot layout: 6 o'clock is index 3
  assert.equal(resolveSlotIndexAtPoint(210, 340, 210, 210, 74, 195, 6), 3);
});

test("clampOverlayPosition clamps edges, corners, and high-DPI scales cleanly", () => {
  const monitor = { x: 0, y: 0, width: 1920, height: 1080 };

  const centered = clampOverlayPosition(960, 540, 380, monitor, 100, 8);
  assert.equal(centered.clampedX, false);
  assert.equal(centered.clampedY, false);
  assert.equal(centered.originX, 770);
  assert.equal(centered.originY, 350);

  const topLeft = clampOverlayPosition(20, 25, 380, monitor, 100, 8);
  assert.equal(topLeft.clampedX, true);
  assert.equal(topLeft.clampedY, true);
  assert.equal(topLeft.originX, 8);
  assert.equal(topLeft.originY, 8);

  const bottomRightScaled = clampOverlayPosition(1900, 1060, 380, monitor, 150, 8);
  assert.equal(bottomRightScaled.effectiveOverlaySize, 570);
  assert.equal(bottomRightScaled.originX, 1920 - 570 - 12);
  assert.equal(bottomRightScaled.originY, 1080 - 570 - 12);
});

test("slot centers still select the same action on a monitor left of the primary display", () => {
  for (const count of [4, 6, 8] as const) {
    for (const [index, angle] of getSlotAngles(count).entries()) {
      const radians = angle * Math.PI / 180;
      const x = -960 + 136 * Math.cos(radians);
      const y = 540 + 136 * Math.sin(radians);
      assert.equal(resolveSlotIndexAtPoint(x, y, -960, 540, 74, 195, count), index);
    }
  }
});
