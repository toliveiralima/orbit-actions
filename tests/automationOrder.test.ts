import assert from "node:assert/strict";
import test from "node:test";
import { moveAutomationStep } from "../src/core/automationOrder";

test("moveAutomationStep moves items forward and backward without mutating input", () => {
  const original = ["a", "b", "c", "d"];
  const forward = moveAutomationStep(original, 0, 2);
  assert.deepEqual(forward, ["b", "c", "a", "d"]);
  assert.deepEqual(original, ["a", "b", "c", "d"]);

  const backward = moveAutomationStep(original, 3, 1);
  assert.deepEqual(backward, ["a", "d", "b", "c"]);
  assert.deepEqual(original, ["a", "b", "c", "d"]);
});

test("moveAutomationStep returns safe copy for equal or out-of-bounds indices", () => {
  const original = [1, 2, 3];
  assert.deepEqual(moveAutomationStep(original, 1, 1), [1, 2, 3]);
  assert.deepEqual(moveAutomationStep(original, -1, 2), [1, 2, 3]);
  assert.deepEqual(moveAutomationStep(original, 0, 9), [1, 2, 3]);
  assert.deepEqual(moveAutomationStep([], 0, 0), []);
});
