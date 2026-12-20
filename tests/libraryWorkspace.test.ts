import assert from "node:assert/strict";
import test from "node:test";
import { createDefaultConfig } from "../src/core/configStore";
import {
  MAX_RING_SNAPSHOTS,
  applyRecipeToConfig,
  computeRecipeDiff,
  createCustomLibraryAction,
  createRingSnapshot,
  customActionToSlot,
  filterCustomLibraryActions,
  prependRingSnapshot,
  removeRingSnapshot,
  validateCustomLibraryAction,
} from "../src/core/libraryWorkspace";
import { createInitialWorkspaceState, mergeWorkspaceState } from "../src/core/workspaceStore";
import { ORBIT_RECIPES } from "../src/data/orbitRecipes";

test("validateCustomLibraryAction accepts safe shortcuts and URLs while blocking shell interpreters and unsafe URLs", () => {
  const validShortcut = validateCustomLibraryAction(
    {
      label: "Abrir busca",
      target: "Ctrl+Shift+F",
      type: "keyboard-shortcut",
      category: "Trabalho",
      icon: "search",
      parameters: "",
      hint: "",
    },
    [],
  );
  assert.equal(validShortcut.valid, true);
  assert.equal(validShortcut.normalized.hint, "Ctrl+Shift+F");

  const validUrl = validateCustomLibraryAction(
    {
      label: "Docs",
      target: "https://example.com/docs",
      type: "open-url",
      category: "Trabalho",
      icon: "globe",
      parameters: "",
      hint: "Docs",
    },
    [],
  );
  assert.equal(validUrl.valid, true);

  const blockedShell = validateCustomLibraryAction(
    {
      label: "Shell",
      target: "powershell.exe",
      type: "custom-command",
      category: "Meus comandos",
      icon: "terminal",
      parameters: "",
      hint: "",
    },
    [],
  );
  assert.equal(blockedShell.valid, false);
  assert.ok(blockedShell.errors.length > 0);

  const blockedChain = validateCustomLibraryAction(
    {
      label: "Chain",
      target: "notepad.exe && calc.exe",
      type: "custom-command",
      category: "Meus comandos",
      icon: "terminal",
      parameters: "",
      hint: "",
    },
    [],
  );
  assert.equal(blockedChain.valid, false);

  const blockedJsUrl = validateCustomLibraryAction(
    {
      label: "Unsafe",
      target: "javascript:alert(1)",
      type: "open-url",
      category: "Meus comandos",
      icon: "globe",
      parameters: "",
      hint: "",
    },
    [],
  );
  assert.equal(blockedJsUrl.valid, false);
});

test("validateCustomLibraryAction rejects duplicates unless editing the same action", () => {
  const existing = createCustomLibraryAction(
    {
      label: "Notas rápidas",
      target: "Ctrl+Alt+N",
      type: "keyboard-shortcut",
      category: "Meus comandos",
      icon: "new-note",
      parameters: "",
      hint: "Ctrl+Alt+N",
    },
    null,
    "2026-12-01T10:00:00.000Z",
    "custom-1",
  );

  const dup = validateCustomLibraryAction(
    {
      label: "Notas rapidas",
      target: "ctrl+alt+n",
      type: "keyboard-shortcut",
      category: "Trabalho",
      icon: "file",
      parameters: "",
      hint: "",
    },
    [existing],
  );
  assert.equal(dup.valid, false);

  const selfEdit = validateCustomLibraryAction(
    {
      label: "Notas rápidas",
      target: "Ctrl+Alt+N",
      type: "keyboard-shortcut",
      category: "Trabalho",
      icon: "file",
      parameters: "",
      hint: "Bloco",
    },
    [existing],
    existing.id,
  );
  assert.equal(selfEdit.valid, true);
});

test("customActionToSlot maps fields cleanly and respects locked slots", () => {
  const config = createDefaultConfig();
  const action = createCustomLibraryAction(
    {
      label: "Abrir docs",
      target: "https://example.com",
      type: "open-url",
      category: "Estudos",
      icon: "globe",
      parameters: "",
      hint: "Docs",
    },
    null,
    "2026-12-01T10:00:00.000Z",
    "custom-docs",
  );

  const unlockedSlot = { ...config.slots[0], locked: false, requireConfirmation: true };
  const mapped = customActionToSlot(unlockedSlot, action);
  assert.equal(mapped.id, unlockedSlot.id);
  assert.equal(mapped.label, "Abrir docs");
  assert.equal(mapped.target, "https://example.com");
  assert.equal(mapped.type, "open-url");
  assert.equal(mapped.requireConfirmation, true);

  const lockedSlot = { ...config.slots[1], locked: true };
  assert.equal(customActionToSlot(lockedSlot, action), lockedSlot);
});

test("filterCustomLibraryActions supports accent-insensitive search and category filtering", () => {
  const a = createCustomLibraryAction(
    {
      label: "Revisão diária",
      target: "Ctrl+Alt+R",
      type: "keyboard-shortcut",
      category: "Produtividade",
      icon: "bolt",
      parameters: "",
      hint: "Ctrl+Alt+R",
    },
    null,
    "2026-12-01T10:00:00.000Z",
    "c-1",
  );
  const b = createCustomLibraryAction(
    {
      label: "Portal",
      target: "https://example.org",
      type: "open-url",
      category: "Estudos",
      icon: "globe",
      parameters: "",
      hint: "Portal",
    },
    null,
    "2026-12-01T10:01:00.000Z",
    "c-2",
  );

  assert.deepEqual(
    filterCustomLibraryActions([a, b], "revisao", "Todas").map((i) => i.id),
    ["c-1"],
  );
  assert.deepEqual(
    filterCustomLibraryActions([a, b], "", "Estudos").map((i) => i.id),
    ["c-2"],
  );
  assert.deepEqual(
    filterCustomLibraryActions([a, b], "", "Meus comandos").map((i) => i.id),
    ["c-1", "c-2"],
  );
});

test("computeRecipeDiff and applyRecipeToConfig accurately classify replace, unchanged, locked, and keep", () => {
  const config = createDefaultConfig();
  const recipe = ORBIT_RECIPES[0];
  const firstSpec = recipe.suggestedActions[0];

  config.slots[0] = {
    ...config.slots[0],
    label: firstSpec.labelPt,
    type: firstSpec.type,
    target: firstSpec.target,
    icon: firstSpec.icon,
    locked: false,
  };
  config.slots[1] = {
    ...config.slots[1],
    label: "Bloqueado",
    locked: true,
  };

  const diff = computeRecipeDiff(config, recipe, "pt-BR");
  assert.equal(diff.rows[0].status, "unchanged");
  assert.equal(diff.rows[1].status, "locked");
  assert.equal(diff.unchangedCount >= 1, true);
  assert.equal(diff.lockedCount, 1);
  assert.equal(
    diff.replaceCount + diff.unchangedCount + diff.lockedCount + diff.keepCount,
    config.slots.length,
  );

  const applied = applyRecipeToConfig(config, recipe, "pt-BR");
  assert.equal(applied.slotCount, recipe.slotCount);
  assert.equal(applied.slots[1].label, "Bloqueado");
  assert.equal(applied.slots[1].locked, true);
  assert.equal(config.slots[2].label, config.slots[2].label);

  // Equivalent action with translated label and shortcut whitespace must be marked unchanged
  const bilingualConfig = createDefaultConfig();
  bilingualConfig.slots[0] = {
    ...bilingualConfig.slots[0],
    label: "Translated Label",
    type: firstSpec.type,
    target:
      firstSpec.type === "keyboard-shortcut"
        ? firstSpec.target.replace(/\+/g, " + ").toLowerCase()
        : `  ${firstSpec.target.toUpperCase()}  `,
    locked: false,
  };
  const bilingualDiff = computeRecipeDiff(bilingualConfig, recipe, "pt-BR");
  assert.equal(bilingualDiff.rows[0].status, "unchanged");

  // Differing target must still be flagged as replace even with identical label
  const changedTargetConfig = createDefaultConfig();
  changedTargetConfig.slots[0] = {
    ...changedTargetConfig.slots[0],
    label: firstSpec.labelPt,
    type: firstSpec.type,
    target: firstSpec.type === "open-url" ? "https://other.example" : "Ctrl+Alt+Z",
    locked: false,
  };
  const changedTargetDiff = computeRecipeDiff(changedTargetConfig, recipe, "pt-BR");
  assert.equal(changedTargetDiff.rows[0].status, "replace");
});

test("ring snapshot helpers clone immutably, cap history size, and remove snapshots", () => {
  const config = createDefaultConfig();
  const snap = createRingSnapshot(
    config,
    "global",
    "Uso geral",
    "manual",
    "Ponto inicial",
    "2026-12-01T12:00:00.000Z",
    "snap-1",
  );

  // Mutating original config must not mutate saved snapshot
  config.slots[0].label = "Alterado";
  assert.notEqual(snap.slots[0].label, "Alterado");

  let history = [snap];
  for (let i = 2; i <= MAX_RING_SNAPSHOTS + 4; i += 1) {
    history = prependRingSnapshot(
      history,
      createRingSnapshot(
        config,
        "global",
        "Uso geral",
        "before-recipe",
        `Snap ${i}`,
        `2026-12-01T12:${String(i).padStart(2, "0")}:00.000Z`,
        `snap-${i}`,
      ),
    );
  }
  assert.equal(history.length, MAX_RING_SNAPSHOTS);
  assert.equal(history[0].id, `snap-${MAX_RING_SNAPSHOTS + 4}`);

  const removed = removeRingSnapshot(history, history[0].id);
  assert.equal(removed.length, MAX_RING_SNAPSHOTS - 1);
});

test("mergeWorkspaceState defaults and preserves customLibraryActions and ringSnapshots", () => {
  const base = createInitialWorkspaceState();
  const mergedEmpty = mergeWorkspaceState(base, {});
  assert.deepEqual(mergedEmpty.customLibraryActions, []);
  assert.deepEqual(mergedEmpty.ringSnapshots, []);

  const action = createCustomLibraryAction(
    {
      label: "Meu atalho",
      target: "Ctrl+Shift+M",
      type: "keyboard-shortcut",
      category: "Meus comandos",
      icon: "keyboard",
      parameters: "",
      hint: "Ctrl+Shift+M",
    },
    null,
    "2026-12-01T10:00:00.000Z",
    "c-merge",
  );
  const mergedWithData = mergeWorkspaceState(base, {
    customLibraryActions: [action],
  });
  assert.equal(mergedWithData.customLibraryActions.length, 1);
  assert.equal(mergedWithData.customLibraryActions[0].id, "c-merge");
});
