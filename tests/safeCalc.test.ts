import assert from "node:assert/strict";
import test from "node:test";
import {
  applyTextTransform,
  countTextStats,
  diffTextLines,
  evaluateSafeMath,
  evaluateUnitConversion,
  formatJsonTool,
  generateUuidV4,
  hexToRgb,
} from "../src/core/safeCalc.ts";

test("evaluateSafeMath computes arithmetic, precedence, parentheses, and percentages without eval", () => {
  const r1 = evaluateSafeMath("(1920 - 380) / 2");
  assert.equal(r1.ok, true);
  if (r1.ok) assert.equal(r1.value, 770);

  const r2 = evaluateSafeMath("2 + 3 * 4 ^ 2");
  assert.equal(r2.ok, true);
  if (r2.ok) assert.equal(r2.value, 50);

  const r3 = evaluateSafeMath("15% de 200");
  assert.equal(r3.ok, true);
  if (r3.ok) assert.equal(r3.value, 30);

  const r4 = evaluateSafeMath("-10 + 4.5");
  assert.equal(r4.ok, true);
  if (r4.ok) assert.equal(r4.value, -5.5);
});

test("evaluateSafeMath rejects division by zero and unsafe/non-math code strings", () => {
  assert.equal(evaluateSafeMath("10 / 0").ok, false);
  assert.equal(evaluateSafeMath("process.exit(1)").ok, false);
  assert.equal(evaluateSafeMath("alert(1)").ok, false);
  assert.equal(evaluateSafeMath("").ok, false);
});

test("evaluateUnitConversion converts length, temperature, data, and CSS units", () => {
  const dist = evaluateUnitConversion("10 km em mi");
  assert.ok(dist && Math.abs(dist.outputValue - 6.2137) < 0.01);

  const temp = evaluateUnitConversion("25 c em f");
  assert.ok(temp && Math.abs(temp.outputValue - 77) < 0.01);

  const data = evaluateUnitConversion("512 mb em gb");
  assert.ok(data && Math.abs(data.outputValue - 0.5) < 0.001);

  const css = evaluateUnitConversion("32 px em rem");
  assert.ok(css && Math.abs(css.outputValue - 2) < 0.001);

  assert.equal(evaluateUnitConversion("invalid input"), null);
});

test("text transforms, stats, JSON, UUID, HEX/RGB, and diff work deterministically", () => {
  assert.equal(applyTextTransform("orbit actions", "uppercase"), "ORBIT ACTIONS");
  assert.equal(applyTextTransform("ORBIT ACTIONS", "lowercase"), "orbit actions");
  assert.equal(applyTextTransform("orbit actions", "title-case"), "Orbit Actions");
  assert.equal(applyTextTransform("a   b  c", "remove-extra-spaces"), "a b c");
  assert.equal(applyTextTransform("a\n\nb", "remove-empty-lines"), "a\nb");
  assert.equal(applyTextTransform("a\nb\na", "dedupe-lines"), "a\nb");
  assert.equal(applyTextTransform("c\na\nb", "sort-lines"), "a\nb\nc");

  const stats = countTextStats("Orbit Actions\nLocal first");
  assert.equal(stats.words, 4);
  assert.equal(stats.lines, 2);
  assert.ok(stats.estimatedTokens >= 1);

  const okJson = formatJsonTool('{"a":1}');
  assert.equal(okJson.ok, true);
  assert.equal(formatJsonTool("{bad}").ok, false);

  const uuid = generateUuidV4();
  assert.match(uuid, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);

  const rgb = hexToRgb("#8B5CF6");
  assert.deepEqual(rgb, { r: 139, g: 92, b: 246, rgbString: "rgb(139, 92, 246)" });
  assert.equal(hexToRgb("zzzzzz"), null);

  const diff = diffTextLines("A\nB", "A\nC");
  assert.equal(diff.some((l) => l.type === "same" && l.text === "A"), true);
  assert.equal(diff.some((l) => l.type === "removed" && l.text === "B"), true);
  assert.equal(diff.some((l) => l.type === "added" && l.text === "C"), true);
});
