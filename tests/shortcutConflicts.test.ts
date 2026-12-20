import assert from "node:assert/strict";
import test from "node:test";
import { validateActionConfig } from "../src/core/actionValidation";
import { createDefaultConfig } from "../src/core/configStore";
import { validateCustomLibraryAction } from "../src/core/libraryWorkspace";
import {
  detectInternalShortcutConflicts,
  formatConflictUsages,
} from "../src/core/shortcutConflicts";
import {
  buildSafeExportPayload,
  createInitialWorkspaceState,
  previewImportedBackup,
} from "../src/core/workspaceStore";

test("detectInternalShortcutConflicts finds duplicates across global, slots, and gestures", () => {
  const config = createDefaultConfig();
  const ws = createInitialWorkspaceState();
  config.activation.method = "keyboard";
  config.activation.globalShortcut = "Ctrl+Shift+K";
  config.slots[0] = {
    ...config.slots[0],
    enabled: true,
    type: "keyboard-shortcut",
    label: "Atalho A",
    target: "ctrl+shift+k",
  };
  config.slots[1] = {
    ...config.slots[1],
    enabled: true,
    type: "keyboard-shortcut",
    label: "Atalho B",
    target: "Ctrl+Alt+Z",
  };
  ws.gestures.enabled = true;
  for (const key of Object.keys(ws.gestures.assignments) as Array<keyof typeof ws.gestures.assignments>) {
    ws.gestures.assignments[key] = { ...ws.gestures.assignments[key], enabled: false };
  }
  ws.gestures.assignments.N = {
    ...ws.gestures.assignments.N,
    enabled: true,
    actionName: "Desfazer gesto",
    shortcut: "CTRL+ALT+Z",
  };

  const conflicts = detectInternalShortcutConflicts(config, ws.gestures);
  assert.equal(conflicts.length, 2);

  const globalConflict = conflicts.find((c) => c.shortcut === "Ctrl+Shift+K");
  assert.ok(globalConflict);
  assert.equal(globalConflict.usages.length, 2);
  assert.match(formatConflictUsages(globalConflict, "en-US"), /Global shortcut/);

  const slotGestureConflict = conflicts.find((c) => c.shortcut === "Ctrl+Alt+Z");
  assert.ok(slotGestureConflict);
  assert.equal(slotGestureConflict.usages.length, 2);
});

test("detectInternalShortcutConflicts ignores disabled slots, disabled gestures, and non-shortcut actions", () => {
  const config = createDefaultConfig();
  const ws = createInitialWorkspaceState();
  config.slots[0] = {
    ...config.slots[0],
    enabled: false,
    type: "keyboard-shortcut",
    target: "Ctrl+Alt+Space",
  };
  config.slots[1] = {
    ...config.slots[1],
    enabled: true,
    type: "open-url",
    target: "https://example.com",
  };
  ws.gestures.enabled = false;
  ws.gestures.assignments.N.shortcut = "Ctrl+Alt+Space";

  const conflicts = detectInternalShortcutConflicts(config, ws.gestures);
  assert.equal(conflicts.length, 0);
});

test("validateActionConfig and validateCustomLibraryAction return localized en-US messages when requested", () => {
  const shellCheckEn = validateActionConfig(
    {
      id: "t1",
      label: "Shell",
      hint: "",
      type: "custom-command",
      icon: "terminal",
      target: "powershell.exe",
      parameters: "",
      enabled: true,
    },
    "en-US",
  );
  assert.equal(shellCheckEn.valid, false);
  assert.match(shellCheckEn.issues[0].message, /Shell interpreters/i);

  const customEn = validateCustomLibraryAction(
    {
      label: "Bad URL",
      target: "javascript:alert(1)",
      type: "open-url",
      category: "",
      icon: "globe",
      parameters: "",
      hint: "",
    },
    [],
    null,
    "en-US",
  );
  assert.equal(customEn.valid, false);
  assert.match(customEn.errors[0], /Only http:\/\/|https:\/\//i);
  assert.equal(customEn.normalized.category, "My commands");
});

test("previewImportedBackup counts customLibraryActions and ringSnapshots accurately", () => {
  const config = createDefaultConfig();
  const ws = createInitialWorkspaceState();
  ws.customLibraryActions = [
    {
      id: "c1",
      label: "Docs",
      target: "https://example.com",
      type: "open-url",
      category: "Docs",
      icon: "globe",
      parameters: "",
      hint: "Docs",
      createdAt: "2026-12-01T00:00:00.000Z",
      updatedAt: "2026-12-01T00:00:00.000Z",
    },
  ];
  ws.ringSnapshots = [
    {
      id: "s1",
      label: "Snap 1",
      profileId: "global",
      profileName: "Uso geral",
      reason: "manual",
      slotCount: 8,
      slots: config.slots,
      createdAt: "2026-12-01T00:00:00.000Z",
    },
  ];

  const payload = buildSafeExportPayload(config, ws);
  const preview = previewImportedBackup(payload);
  assert.equal(preview.valid, true);
  assert.equal(preview.customActionCount, 1);
  assert.equal(preview.snapshotCount, 1);
});

test("default config and initial gestures have zero internal shortcut conflicts", () => {
  const config = createDefaultConfig();
  const ws = createInitialWorkspaceState();
  const conflicts = detectInternalShortcutConflicts(config, ws.gestures);
  assert.equal(conflicts.length, 0);
});
