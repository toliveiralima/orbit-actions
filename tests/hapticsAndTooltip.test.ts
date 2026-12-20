import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createDefaultSlots } from "../src/core/configStore.ts";
import {
  computeTooltipPosition,
  getSlotTooltipContent,
  hasTouchInputSupport,
  triggerSelectionHaptic,
} from "../src/core/haptics.ts";

describe("haptics", () => {
  it("does not vibrate on non-touch desktop environments", () => {
    const calls: (number | number[])[] = [];
    const env = {
      maxTouchPoints: 0,
      hasOnTouchStart: false,
      isCoarsePointer: false,
      vibrate: (pattern: number | number[]) => {
        calls.push(pattern);
        return true;
      },
    };

    assert.equal(hasTouchInputSupport(env, "mouse"), false);
    assert.equal(triggerSelectionHaptic("select", { pointerType: "mouse", env }), false);
    assert.equal(calls.length, 0);
  });

  it("vibrates with subtle patterns when touch input is supported", () => {
    const calls: (number | number[])[] = [];
    const env = {
      maxTouchPoints: 5,
      hasOnTouchStart: true,
      isCoarsePointer: true,
      vibrate: (pattern: number | number[]) => {
        calls.push(pattern);
        return true;
      },
    };

    assert.equal(hasTouchInputSupport(env, "touch"), true);
    assert.equal(triggerSelectionHaptic("select", { pointerType: "touch", env }), true);
    assert.equal(triggerSelectionHaptic("confirm", { pointerType: "touch", env }), true);
    assert.equal(triggerSelectionHaptic("error", { pointerType: "touch", env }), true);
    assert.deepEqual(calls, [12, [14, 28, 18], [22, 36, 22]]);
  });

  it("fails silently when navigator.vibrate throws", () => {
    const env = {
      maxTouchPoints: 1,
      vibrate: () => {
        throw new Error("blocked");
      },
    };
    assert.equal(triggerSelectionHaptic("select", { env }), false);
  });
});

describe("slot floating tooltip", () => {
  it("formats keyboard shortcut and command targets cleanly", () => {
    const slots = createDefaultSlots();
    const copyTooltip = getSlotTooltipContent(slots[0]);
    assert.equal(copyTooltip.title, "Copiar");
    assert.equal(copyTooltip.command, "Ctrl + C");

    const noteTooltip = getSlotTooltipContent(slots[3]);
    assert.equal(noteTooltip.title, "Nova nota");
    assert.equal(noteTooltip.command, "notepad notepad.exe");

    const emptyTooltip = getSlotTooltipContent({
      ...slots[0],
      type: "empty",
      label: "",
      target: "",
      parameters: "",
    });
    assert.equal(emptyTooltip.title, "Posição livre");
    assert.equal(emptyTooltip.command, "Clique para configurar");

    const emptyTooltipEn = getSlotTooltipContent(
      {
        ...slots[0],
        type: "empty",
        label: "",
        target: "",
        parameters: "",
      },
      "en-US",
    );
    assert.equal(emptyTooltipEn.title, "Empty slot");
    assert.equal(emptyTooltipEn.command, "Click to configure");

    const unnamedTooltipEn = getSlotTooltipContent(
      {
        ...slots[0],
        label: "  ",
        target: "",
        hint: "",
      },
      "en-US",
    );
    assert.equal(unnamedTooltipEn.title, "Unnamed action");
  });

  it("places tooltips cleanly without crowding SafeCenter and clamps horizontally", () => {
    const topPos = computeTooltipPosition(190, 54, 380, 76);
    assert.equal(topPos.placement, "below");
    assert.equal(topPos.left, 190);
    assert.ok(topPos.top > 54);

    const diagBottomPos = computeTooltipPosition(286, 286, 380, 76);
    assert.equal(diagBottomPos.placement, "below");
    assert.ok(diagBottomPos.top > 286);

    const bottomCenterPos = computeTooltipPosition(190, 326, 380, 76);
    assert.equal(bottomCenterPos.placement, "above");
    assert.ok(bottomCenterPos.top < 326);

    const rightPos = computeTooltipPosition(326, 190, 380, 76);
    assert.equal(rightPos.placement, "above");
    assert.ok(rightPos.left <= 380 - 76);

    const leftPos = computeTooltipPosition(54, 190, 380, 76);
    assert.equal(leftPos.placement, "above");
    assert.ok(leftPos.left >= 76);
  });
});
