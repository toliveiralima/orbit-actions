import assert from "node:assert/strict";
import test from "node:test";
import { createDefaultConfig } from "../src/core/configStore.ts";
import {
  AUTOMATION_STEP_META,
  buildSafeExportPayload,
  classifyGestureVector,
  createInitialWorkspaceState,
  mergeWorkspaceState,
  previewImportedBackup,
} from "../src/core/workspaceStore.ts";

test("initial workspace state enforces safe privacy defaults and complete V4.0 catalogs", () => {
  const ws = createInitialWorkspaceState();
  assert.equal(ws.privacy.savePromptHistory, false);
  assert.equal(ws.privacy.saveClipboardHistory, false);
  assert.equal(ws.privacy.useSelectionOnDemandOnly, true);
  assert.equal(ws.privacy.reviewBeforeSharing, true);
  assert.equal(ws.privacy.localInsightsEnabled, false);
  assert.equal("localProvider" in ws, false);
  assert.equal("allowLocalProviderConnector" in ws.privacy, false);
  assert.equal("allowCustomApiConnector" in ws.privacy, false);
  assert.equal(ws.dial.onlyWhenOrbitActive, true);
  assert.equal(ws.profiles.length, 7);
  assert.equal(ws.workspaces.length, 3);
  assert.equal(Object.keys(AUTOMATION_STEP_META).length, 16);
  assert.equal(ws.appearanceExtras.ringSizePx, 380);
});

test("classifyGestureVector accurately classifies 8 directions and respects cancel zone", () => {
  assert.equal(classifyGestureVector(0, -80, 40, 20), "N");
  assert.equal(classifyGestureVector(0, 80, 40, 20), "S");
  assert.equal(classifyGestureVector(80, 0, 40, 20), "E");
  assert.equal(classifyGestureVector(-80, 0, 40, 20), "W");
  assert.equal(classifyGestureVector(70, -70, 40, 20), "NE");
  assert.equal(classifyGestureVector(-70, -70, 40, 20), "NW");
  assert.equal(classifyGestureVector(70, 70, 40, 20), "SE");
  assert.equal(classifyGestureVector(-70, 70, 40, 20), "SW");
  // Inside cancel zone or below min distance -> null
  assert.equal(classifyGestureVector(10, 10, 40, 20), null);
  assert.equal(classifyGestureVector(25, 0, 40, 20), null);
});

test("buildSafeExportPayload strips sensitive history and legacy provider keys cleanly", () => {
  const ws = createInitialWorkspaceState();
  ws.promptHistory = [{ id: "1", title: "Secret", content: "Private", createdAt: "10:00" }];
  ws.clipboardHistory = [
    { id: "2", title: "Clip", content: "Private clip", kind: "text", pinned: false, updatedAt: "10:00" },
  ];

  const legacyWithProviders = {
    ...ws,
    privacy: {
      ...ws.privacy,
      allowLocalProviderConnector: true,
      allowCustomApiConnector: true,
    },
    localProvider: {
      provider: "ollama",
      enabled: true,
      endpointUrl: "http://localhost:11434",
      modelName: "example-model",
    },
  } as unknown as typeof ws;

  const exported = buildSafeExportPayload(createDefaultConfig(), legacyWithProviders);
  const parsed = JSON.parse(exported);
  assert.deepEqual(parsed.workspace.promptHistory, []);
  assert.deepEqual(parsed.workspace.clipboardHistory, []);
  assert.equal("localProvider" in parsed.workspace, false);
  assert.equal("allowLocalProviderConnector" in parsed.workspace.privacy, false);
  assert.equal("allowCustomApiConnector" in parsed.workspace.privacy, false);

  const previewOk = previewImportedBackup(exported);
  assert.equal(previewOk.valid, true);
  assert.equal(previewOk.profileCount, 7);
  assert.equal(previewOk.workspaceCount, 3);
  assert.equal(previewOk.deprecatedIntegrationsDetected, false);

  const previewBad = previewImportedBackup("{invalid json");
  assert.equal(previewBad.valid, false);
});

test("mergeWorkspaceState removes deprecated connectors while preserving user prompts, projects, and templates", () => {
  const base = createInitialWorkspaceState();
  const legacyCandidate = {
    preferredAiDestinationId: "gemini",
    promptHistory: [{ id: "p1", title: "Nota", content: "Meu prompt salvo", createdAt: "09:00" }],
    promptProjects: [{ id: "pr1", name: "Projeto A", summary: "Resumo", instructions: "Regras", createdAt: "2026" }],
    customPromptTemplates: [
      { id: "t1", name: "Modelo A", category: "Escrita", description: "Desc", template: "Texto {{objetivo}}" },
    ],
    privacy: {
      savePromptHistory: true,
      allowLocalProviderConnector: true,
      allowCustomApiConnector: true,
    },
    localProvider: {
      provider: "lm-studio",
      enabled: true,
      endpointUrl: "http://localhost:1234/v1",
      modelName: "legacy-local",
    },
  } as unknown as Partial<typeof base>;

  const migrated = mergeWorkspaceState(base, legacyCandidate);
  assert.equal(migrated.deprecatedIntegrationsRemoved, true);
  assert.equal("localProvider" in migrated, false);
  assert.equal("allowLocalProviderConnector" in migrated.privacy, false);
  assert.equal("allowCustomApiConnector" in migrated.privacy, false);
  assert.equal(migrated.preferredAiDestinationId, "gemini");
  assert.equal(migrated.promptHistory.length, 1);
  assert.equal(migrated.promptProjects.length, 1);
  assert.equal(migrated.customPromptTemplates.length, 1);
  assert.equal(migrated.privacy.savePromptHistory, true);
});
