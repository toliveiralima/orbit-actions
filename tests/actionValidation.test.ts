import test from "node:test";
import assert from "node:assert/strict";
import {
  buildShortcutString,
  evaluateShortcutConflict,
  formatShortcutForDisplay,
  isValidSafeHttpUrl,
  matchesKeyboardShortcutEvent,
  toTauriGlobalShortcutAccelerator,
  validateActionConfig,
} from "../src/core/actionValidation";
import { createDefaultSlots } from "../src/core/configStore";

test("URL validation accepts safe HTTP/HTTPS/www/clipboard and rejects unsafe schemes", () => {
  assert.equal(isValidSafeHttpUrl("https://github.com/toliveiralima/orbit-actions"), true);
  assert.equal(isValidSafeHttpUrl("http://localhost:3000"), true);
  assert.equal(isValidSafeHttpUrl("www.rust-lang.org"), true);
  assert.equal(isValidSafeHttpUrl("clipboard"), true);

  assert.equal(isValidSafeHttpUrl("javascript:alert(1)"), false);
  assert.equal(isValidSafeHttpUrl("file:///C:/Windows/System32/cmd.exe"), false);
  assert.equal(isValidSafeHttpUrl(""), false);
});

test("all 8 default built-in actions pass validation", () => {
  const slots = createDefaultSlots();
  assert.equal(slots.length, 8);
  for (const slot of slots) {
    const result = validateActionConfig(slot);
    assert.equal(result.valid, true, `Expected ${slot.id} to be valid`);
  }
});

test("custom command rejects shell chaining operators", () => {
  const result = validateActionConfig({
    id: "custom-1",
    label: "Build",
    hint: "Rodar script",
    type: "custom-command",
    icon: "terminal",
    target: "cmd.exe && del *.*",
    parameters: "",
    restoreFocus: false,
    requireConfirmation: true,
    enabled: true,
  });

  assert.equal(result.valid, false);
  assert.ok(result.issues.some((i) => i.field === "target"));

  const shellBlocked = validateActionConfig({
    id: "custom-2",
    label: "Shell",
    hint: "Bloqueado",
    type: "custom-command",
    icon: "terminal",
    target: "C:\\Windows\\System32\\powershell.exe",
    parameters: "",
    restoreFocus: false,
    requireConfirmation: false,
    enabled: true,
  });
  assert.equal(shellBlocked.valid, false);
  assert.ok(shellBlocked.issues.some((i) => i.field === "target"));

  const paramsBlocked = validateActionConfig({
    id: "custom-3",
    label: "Editor",
    hint: "Args inseguros",
    type: "custom-command",
    icon: "code",
    target: "notepad.exe",
    parameters: "notes.txt && calc.exe",
    restoreFocus: false,
    requireConfirmation: false,
    enabled: true,
  });
  assert.equal(paramsBlocked.valid, false);
  assert.ok(paramsBlocked.issues.some((i) => i.field === "parameters"));
});

test("shortcut conflict evaluator flags Windows reserved chords and accepts Ctrl+Alt+Space and Ctrl+Menu", () => {
  assert.equal(evaluateShortcutConflict("Alt+Space").severity, "high");
  assert.equal(evaluateShortcutConflict("Alt+F4").severity, "high");
  assert.equal(evaluateShortcutConflict("Ctrl+Alt+Space").severity, "none");
  assert.equal(evaluateShortcutConflict("Ctrl+Menu").severity, "none");
  assert.equal(formatShortcutForDisplay("Ctrl+Alt+Space"), "Ctrl + Alt + Espaço");
  assert.equal(formatShortcutForDisplay("Ctrl+Menu"), "Ctrl + Menu");
  assert.equal(
    buildShortcutString({ ctrl: true, alt: true, shift: false, meta: false }, " "),
    "Ctrl+Alt+Space",
  );
  assert.equal(
    buildShortcutString({ ctrl: true, alt: false, shift: false, meta: false }, "ContextMenu"),
    "Ctrl+Menu",
  );
  assert.equal(toTauriGlobalShortcutAccelerator("Ctrl+Alt+Space"), "Control+Alt+Space");
  assert.equal(toTauriGlobalShortcutAccelerator("Alt+Space"), "Alt+Space");
  assert.equal(toTauriGlobalShortcutAccelerator("Ctrl+Menu"), "Control+ContextMenu");
  assert.equal(
    matchesKeyboardShortcutEvent(
      { ctrlKey: true, altKey: false, shiftKey: false, metaKey: false, key: "ContextMenu" },
      "Ctrl+Menu",
    ),
    true,
  );
});
