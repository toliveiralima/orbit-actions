import test from "node:test";
import assert from "node:assert/strict";
import { createDefaultConfig } from "../src/core/configStore";
import { DEVELOPER_LINK_URLS } from "../src/core/developerLinks";
import {
  AUTOMATION_STEP_META,
  buildSafeExportPayload,
  createInitialWorkspaceState,
  mergeWorkspaceState,
} from "../src/core/workspaceStore";
import { UNIVERSAL_AUTOMATION_TEMPLATES } from "../src/data/automationTemplates";
import { ORBIT_RECIPES } from "../src/data/orbitRecipes";
import { INITIAL_PROMPT_TEMPLATES } from "../src/data/promptTemplates";

// Strictly generic, synthetic pattern guards — never store real personal identifiers in tests.
const DISALLOWED_PATTERNS: readonly { label: string; regex: RegExp }[] = [
  { label: "e-mail address", regex: /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i },
  { label: "personal Windows user directory", regex: /C:\\Users\\(?!%)/i },
  { label: "hardcoded D:\\ drive path", regex: /D:\\/i },
  { label: "GitHub user profile or repo URL", regex: /https?:\/\/(?:www\.)?github\.com\/[a-z0-9_-]+/i },
  { label: "LinkedIn profile URL", regex: /https?:\/\/(?:www\.)?linkedin\.com\//i },
  { label: "hardcoded Code.exe assumption", regex: /\bCode\.exe\b/i },
];

function collectFunctionalDefaultsSerialized(): string {
  return JSON.stringify({
    config: createDefaultConfig(),
    workspace: createInitialWorkspaceState(),
    stepMeta: AUTOMATION_STEP_META,
    automationTemplates: UNIVERSAL_AUTOMATION_TEMPLATES,
    recipes: ORBIT_RECIPES,
    promptTemplates: INITIAL_PROMPT_TEMPLATES,
  });
}

test("Privacy Audit: functional defaults contain zero personal data, personal paths, or presumed apps", () => {
  const serialized = collectFunctionalDefaultsSerialized();
  for (const rule of DISALLOWED_PATTERNS) {
    assert.equal(
      rule.regex.test(serialized),
      false,
      `Functional defaults must not contain ${rule.label}`,
    );
  }
});

test("Privacy Audit: initial workspace starts neutral with empty histories, snippets, automations, and projects", () => {
  const ws = createInitialWorkspaceState();
  assert.deepEqual(ws.automations, []);
  assert.deepEqual(ws.clipboardSnippets, []);
  assert.deepEqual(ws.clipboardHistory, []);
  assert.deepEqual(ws.promptHistory, []);
  assert.deepEqual(ws.promptProjects, []);
  assert.deepEqual(ws.favoriteActionTargets, []);
  assert.deepEqual(ws.recentActionTargets, []);
  assert.deepEqual(ws.privacy.excludedApps, []);
  assert.equal("localProvider" in ws, false);
  assert.equal("allowLocalProviderConnector" in ws.privacy, false);
  assert.equal("allowCustomApiConnector" in ws.privacy, false);
});

test("Privacy Audit: opt-in privacy toggles default to OFF and Orbit Private starts OFF", () => {
  const ws = createInitialWorkspaceState();
  assert.equal(ws.privacy.privateMode, false);
  assert.equal(ws.privacy.saveClipboardHistory, false);
  assert.equal(ws.privacy.savePromptHistory, false);
  assert.equal(ws.privacy.localInsightsEnabled, false);
  assert.equal(ws.privacy.reviewBeforeSharing, true);
});

test("Privacy Audit: safe backup export strips promptHistory, clipboardHistory, and deprecated connector fields", () => {
  const config = createDefaultConfig();
  const ws = createInitialWorkspaceState();
  ws.promptHistory = [
    { id: "h1", title: "Synthetic entry", content: "Synthetic content", createdAt: "10:00" },
  ];
  ws.clipboardHistory = [
    {
      id: "c1",
      title: "Synthetic clip",
      content: "Synthetic secret",
      kind: "text",
      pinned: false,
      updatedAt: "10:00",
    },
  ];

  const legacyInput = {
    ...ws,
    localProvider: {
      provider: "ollama",
      enabled: true,
      endpointUrl: "http://127.0.0.1:0000",
    },
  } as unknown as typeof ws;

  const exported = JSON.parse(buildSafeExportPayload(config, legacyInput)) as {
    workspace: Record<string, unknown>;
  };

  assert.deepEqual(exported.workspace.promptHistory, []);
  assert.deepEqual(exported.workspace.clipboardHistory, []);
  assert.equal("localProvider" in exported.workspace, false);
});

test("Privacy Audit: mergeWorkspaceState clears legacy seeded developer GitHub URL from browser-opening automations", () => {
  const base = createInitialWorkspaceState();
  const merged = mergeWorkspaceState(base, {
    automations: [
      {
        id: "auto-start-work",
        name: "Legacy flow",
        description: "Test",
        stopOnError: true,
        steps: [
          {
            id: "s1",
            type: "open-url",
            label: "Open browser",
            target: DEVELOPER_LINK_URLS.github,
            parameters: "",
            enabled: true,
            timeoutMs: 3000,
            onFailure: "continue",
            requireConfirmation: false,
          },
        ],
      },
    ],
    workspaces: [
      {
        id: "ws-default",
        name: "Default",
        category: "Work",
        summary: "Test",
        avoidDuplicates: true,
        entries: [
          {
            id: "e1",
            kind: "url",
            name: "Browser",
            target: DEVELOPER_LINK_URLS.source,
            monitor: "Monitor 1",
            layout: "Right 50%",
          },
        ],
      },
    ],
  });

  assert.equal(merged.automations[0].steps[0].target, "");
  assert.equal(merged.workspaces[0].entries[0].target, "");
});

