import test from "node:test";
import assert from "node:assert/strict";
import { library, searchLibrary, assignEntry } from "../src/core/actionLibrary";
import { validateActionConfig } from "../src/core/actionValidation";
import type { RingActionConfig } from "../src/core/types";

const original: RingActionConfig = {
  id: "pos-1", type: "custom-command", parameters: "old", target: "old.exe",
  label: "Anterior", icon: "file", hint: "", enabled: true, restoreFocus: false,
  requireConfirmation: true, customIconName: "old.svg",
};

test("search supports aliases, accents, shortcuts and reversed words", () => {
  assert.equal(searchLibrary("PRINT")[0]?.[1], "snipping-tool");
  assert.equal(searchLibrary(" fechada  ABA ")[0]?.[1], "Ctrl+Shift+T");
  assert.equal(searchLibrary("sem formatacao")[0]?.[1], "Ctrl+Shift+V");
  assert.equal(searchLibrary("ctrl+z")[0]?.[0], "Desfazer");
  assert.equal(searchLibrary("xyz000").length, 0);
  assert.equal(searchLibrary(" ").length, library.length);
});

test("presets validate, preserve identity and confirmation, clear obsolete fields", () => {
  assert.equal(new Set(library.map(entry => entry[1])).size, library.length);
  for (const entry of library) {
    const result = assignEntry(original, entry);
    assert.equal(validateActionConfig(result).valid, true, result.label);
    assert.equal(result.id, original.id);
    assert.equal(result.parameters, "");
    assert.equal(result.customIconName, undefined);
    assert.equal(result.requireConfirmation, true);
    assert.equal(result.restoreFocus, result.type === "keyboard-shortcut");
    const locked = {...original, locked: true};
    assert.equal(assignEntry(locked, entry), locked);
  }
  assert.equal(original.target, "old.exe");
});
