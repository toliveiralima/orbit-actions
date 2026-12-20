import assert from "node:assert/strict";
import test from "node:test";
import { DIAL_MODE_SPECS, getDialModeMeta, stepDialValue } from "../src/core/dialModes";
import {
  DWELL_DELAY_BOUNDS,
  canDwellActivateSlot,
  clampDwellDelayMs,
} from "../src/core/radialGeometry";

test("clampDwellDelayMs clamps values to 250-2000 ms with safe fallback", () => {
  assert.equal(clampDwellDelayMs(undefined), DWELL_DELAY_BOUNDS.fallback);
  assert.equal(clampDwellDelayMs(Number.NaN), DWELL_DELAY_BOUNDS.fallback);
  assert.equal(clampDwellDelayMs(Number.POSITIVE_INFINITY), DWELL_DELAY_BOUNDS.fallback);
  assert.equal(clampDwellDelayMs(50), 250);
  assert.equal(clampDwellDelayMs(5000), 2000);
  assert.equal(clampDwellDelayMs(649.6), 650);
});

test("canDwellActivateSlot enforces safe overlay eligibility rules", () => {
  const valid = {
    enabled: true,
    isEditor: false,
    slotType: "keyboard-shortcut",
    slotEnabled: true,
    slotLocked: false,
    hasValidationError: false,
    alreadyConfirmed: false,
    awaitingManualConfirm: false,
  };

  assert.equal(canDwellActivateSlot(valid), true);
  assert.equal(canDwellActivateSlot({ ...valid, enabled: false }), false);
  assert.equal(canDwellActivateSlot({ ...valid, isEditor: true }), false);
  assert.equal(canDwellActivateSlot({ ...valid, slotType: "empty" }), false);
  assert.equal(canDwellActivateSlot({ ...valid, slotEnabled: false }), false);
  assert.equal(canDwellActivateSlot({ ...valid, slotLocked: true }), false);
  assert.equal(canDwellActivateSlot({ ...valid, hasValidationError: true }), false);
  assert.equal(canDwellActivateSlot({ ...valid, alreadyConfirmed: true }), false);
  assert.equal(canDwellActivateSlot({ ...valid, awaitingManualConfirm: true }), false);
});

test("DIAL_MODE_SPECS defines 8 complete bilingual modes with valid defaults", () => {
  assert.equal(DIAL_MODE_SPECS.length, 8);
  const ids = new Set(DIAL_MODE_SPECS.map((m) => m.id));
  assert.equal(ids.size, 8);

  for (const mode of DIAL_MODE_SPECS) {
    assert.ok(mode.labelPt.length > 0);
    assert.ok(mode.labelEn.length > 0);
    assert.ok(mode.max > 0);
    assert.ok(mode.defaultVal >= 0 && mode.defaultVal <= mode.max);
  }

  assert.equal(getDialModeMeta("zoom").max, 200);
  assert.equal(getDialModeMeta("volume").id, "volume");
});

test("stepDialValue increments on scroll up, decrements on scroll down, and clamps bounds", () => {
  assert.equal(stepDialValue(50, -100, 5, 100), 55);
  assert.equal(stepDialValue(50, 100, 5, 100), 45);
  assert.equal(stepDialValue(50, 0, 5, 100), 50);
  assert.equal(stepDialValue(98, -100, 5, 100), 100);
  assert.equal(stepDialValue(2, 100, 5, 100), 0);
  assert.equal(stepDialValue(Number.NaN, -1, 5, 100), 5);
  assert.equal(stepDialValue(10, -1, 0, 100), 15);
});
