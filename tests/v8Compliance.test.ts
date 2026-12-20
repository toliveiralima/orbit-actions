import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { validateActionConfig } from "../src/core/actionValidation.ts";
import { createDefaultConfig } from "../src/core/configStore.ts";
import { getPlatformCapabilities } from "../src/core/platformAdapter.ts";
import {
  buildSafeExportPayload,
  createInitialWorkspaceState,
  mergeWorkspaceState,
  previewImportedBackup,
} from "../src/core/workspaceStore.ts";
import { AI_BROWSER_DESTINATIONS } from "../src/data/promptTemplates.ts";

const PROHIBITED_TOOL_PATTERNS: readonly { name: string; regex: RegExp }[] = [
  { name: "OpenAI Codex", regex: /\bopenai[- ]?codex\b/i },
  { name: "OpenRouter", regex: /\bopenrouter\b/i },
  { name: "NVIDIA API / NIM", regex: /\bnvidia\b/i },
  { name: "Groq", regex: /\bgroq\b/i },
  { name: "OpenCode", regex: /\bopencode\b/i },
  { name: "Ollama", regex: /\bollama\b/i },
  { name: "LM Studio", regex: /\blm[- ]?studio\b/i },
  { name: "Ollama localhost port", regex: /:11434\b/ },
  { name: "LM Studio localhost endpoint", regex: /:1234\/v1\b/i },
  { name: "BYOK UI reference", regex: /\bbyok\b/i },
  { name: "Deprecated LocalAiProviderConfig", regex: /\bLocalAiProviderConfig\b/ },
  { name: "Deprecated custom-openai-compatible", regex: /custom-openai-compatible/i },
];

const LEGACY_MIGRATION_KEYS: readonly { name: string; regex: RegExp }[] = [
  { name: "Deprecated localProvider field", regex: /\blocalProvider\b/ },
  { name: "Deprecated allowLocalProviderConnector", regex: /\ballowLocalProviderConnector\b/ },
  { name: "Deprecated allowCustomApiConnector", regex: /\ballowCustomApiConnector\b/ },
];

const PROHIBITED_PATTERNS = [...PROHIBITED_TOOL_PATTERNS, ...LEGACY_MIGRATION_KEYS];

function collectSourceFiles(dir: string): string[] {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectSourceFiles(full));
    } else if (/\.(ts|tsx|js|mjs|css|html|json)$/i.test(entry.name)) {
      files.push(full);
    }
  }
  return files;
}

test("V8.0 Compliance: src/ contains zero active prohibited integrations or deprecated connectors", () => {
  const srcDir = path.resolve(process.cwd(), "src");
  const files = collectSourceFiles(srcDir);
  assert.ok(files.length > 20, "Expected to inspect all src/ modules");

  for (const file of files) {
    const rel = path.relative(process.cwd(), file).replace(/\\/g, "/");
    const content = fs.readFileSync(file, "utf8");
    for (const rule of PROHIBITED_TOOL_PATTERNS) {
      assert.equal(
        rule.regex.test(content),
        false,
        `Found prohibited tool reference (${rule.name}) in ${rel}`,
      );
    }
    if (rel !== "src/core/workspaceStore.ts") {
      for (const rule of LEGACY_MIGRATION_KEYS) {
        assert.equal(
          rule.regex.test(content),
          false,
          `Found deprecated connector key (${rule.name}) outside migration module in ${rel}`,
        );
      }
    }
  }
});

test("V8.0 Compliance: AI_BROWSER_DESTINATIONS uses HTTPS only and excludes prohibited tools", () => {
  assert.ok(AI_BROWSER_DESTINATIONS.length >= 5);
  for (const dest of AI_BROWSER_DESTINATIONS) {
    assert.ok(dest.url.startsWith("https://"), `Expected HTTPS URL for ${dest.name}`);
    for (const rule of PROHIBITED_PATTERNS) {
      assert.equal(
        rule.regex.test(`${dest.id} ${dest.name} ${dest.url} ${dest.note}`),
        false,
        `Destination ${dest.name} must not match prohibited pattern ${rule.name}`,
      );
    }
  }
});

test("V8.0 Compliance: previewImportedBackup flags deprecated legacy providers and sanitizes workspace", () => {
  const legacyPayload = JSON.stringify({
    orbitBackupVersion: 2,
    config: createDefaultConfig(),
    workspace: {
      ...createInitialWorkspaceState(),
      preferredAiDestinationId: "claude",
      promptProjects: [
        { id: "proj-1", name: "Keep me", summary: "Summary", instructions: "Rules", createdAt: "2026" },
      ],
      privacy: {
        ...createInitialWorkspaceState().privacy,
        allowLocalProviderConnector: true,
      },
      localProvider: {
        provider: "custom-openai-compatible",
        enabled: true,
        endpointUrl: "http://127.0.0.1:1234/v1",
        modelName: "legacy-model",
      },
    },
  });

  const preview = previewImportedBackup(legacyPayload);
  assert.equal(preview.valid, true);
  assert.equal(preview.deprecatedIntegrationsDetected, true);
  assert.ok(preview.parsedWorkspace);
  assert.equal("localProvider" in (preview.parsedWorkspace ?? {}), false);

  const merged = mergeWorkspaceState(createInitialWorkspaceState(), preview.parsedWorkspace ?? {});
  assert.equal(merged.preferredAiDestinationId, "claude");
  assert.equal(merged.promptProjects.length, 1);
  assert.equal("localProvider" in merged, false);

  const reExported = buildSafeExportPayload(createDefaultConfig(), merged);
  for (const rule of PROHIBITED_PATTERNS) {
    assert.equal(rule.regex.test(reExported), false, `Export must not contain ${rule.name}`);
  }
});

test("V8.0 Compliance: platform capabilities report honest web-preview limitations", () => {
  const caps = getPlatformCapabilities();
  assert.equal(caps.runtime, "web-preview");
  assert.equal(caps.nativeActionExecution, false);
  assert.equal(caps.nativeAppearanceSync, false);
  assert.equal(caps.nativeAutostartControl, false);
  assert.equal(caps.nativeConfigPersistence, false);
  assert.equal(caps.nativeCustomRingLayout, false);
  assert.equal(caps.nativeShortcutRegistration, false);
});

test("V8.0 Compliance: action validation blocks shell interpreters, chaining, and unsafe URLs", () => {
  const shellAction = validateActionConfig({
    id: "bad-shell",
    label: "Run",
    hint: "",
    type: "custom-command",
    icon: "terminal",
    target: "powershell.exe",
    parameters: "-NoProfile",
    restoreFocus: false,
    requireConfirmation: false,
    enabled: true,
  });
  assert.equal(shellAction.valid, false);

  const chainedAction = validateActionConfig({
    id: "bad-chain",
    label: "Chain",
    hint: "",
    type: "custom-command",
    icon: "terminal",
    target: "app.exe",
    parameters: "arg1 && arg2",
    restoreFocus: false,
    requireConfirmation: false,
    enabled: true,
  });
  assert.equal(chainedAction.valid, false);

  const unsafeUrl = validateActionConfig({
    id: "bad-url",
    label: "Bad",
    hint: "",
    type: "open-url",
    icon: "globe",
    target: "javascript:alert(1)",
    parameters: "",
    restoreFocus: false,
    requireConfirmation: false,
    enabled: true,
  });
  assert.equal(unsafeUrl.valid, false);
});
