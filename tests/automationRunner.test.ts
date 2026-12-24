import test from "node:test";
import assert from "node:assert/strict";
import {
  mapAutomationStepToRingAction,
  parseWaitDelayMs,
  runNativeAutomationFlow,
} from "../src/core/automationRunner.ts";
import { parseOverlayWorkspacePrefs } from "../src/core/overlayPrefs.ts";
import type { AutomationFlow, AutomationStep } from "../src/core/workspaceStore.ts";

function makeStep(overrides: Partial<AutomationStep>): AutomationStep {
  return {
    id: "step-1",
    type: "open-url",
    label: "Step",
    target: "https://example.com",
    parameters: "",
    enabled: true,
    timeoutMs: 3000,
    ...overrides,
  };
}

test("parseOverlayWorkspacePrefs parses language and dwellActivation safely", () => {
  assert.deepEqual(parseOverlayWorkspacePrefs(null), {
    language: "pt-BR",
    dwellActivation: false,
  });
  assert.deepEqual(parseOverlayWorkspacePrefs("{broken"), {
    language: "pt-BR",
    dwellActivation: false,
  });
  assert.deepEqual(
    parseOverlayWorkspacePrefs(
      JSON.stringify({
        language: "en-US",
        accessibility: { dwellActivation: true },
      }),
    ),
    { language: "en-US", dwellActivation: true },
  );
  assert.deepEqual(parseOverlayWorkspacePrefs("[1,2,3]"), {
    language: "pt-BR",
    dwellActivation: false,
  });
});

test("parseWaitDelayMs clamps values to safe 50..15000 range", () => {
  assert.equal(parseWaitDelayMs(""), 500);
  assert.equal(parseWaitDelayMs("10"), 50);
  assert.equal(parseWaitDelayMs("1200ms"), 1200);
  assert.equal(parseWaitDelayMs("99999"), 15000);
});

test("mapAutomationStepToRingAction maps native step types and returns null for unsupported", () => {
  const app = mapAutomationStepToRingAction(
    makeStep({ type: "open-app", target: "notepad.exe", parameters: "--new" }),
  );
  assert.equal(app?.type, "custom-command");
  assert.equal(app?.target, "notepad.exe");
  assert.equal(app?.parameters, "--new");

  const folder = mapAutomationStepToRingAction(
    makeStep({ type: "open-folder", target: "C:\\Users" }),
  );
  assert.equal(folder?.type, "open-directory");

  const url = mapAutomationStepToRingAction(
    makeStep({ type: "open-url", target: "https://github.com" }),
  );
  assert.equal(url?.type, "open-url");

  const shortcut = mapAutomationStepToRingAction(
    makeStep({ type: "run-shortcut", target: "Ctrl+Shift+P" }),
  );
  assert.equal(shortcut?.type, "keyboard-shortcut");

  assert.equal(
    mapAutomationStepToRingAction(makeStep({ type: "wait-window", target: "Code" })),
    null,
  );
});

test("runNativeAutomationFlow executes native steps, skips unsupported, and respects stopOnError", async () => {
  const dispatched: string[] = [];
  const copied: string[] = [];
  const flow: AutomationFlow = {
    id: "flow-1",
    name: "Test flow",
    description: "",
    stopOnError: true,
    steps: [
      makeStep({ id: "s1", type: "open-url", target: "https://example.com" }),
      makeStep({ id: "s2", type: "insert-text", target: "hello" }),
      makeStep({ id: "s3", type: "wait-window", target: "Editor" }),
      makeStep({ id: "s4", type: "open-app", target: "cmd.exe" }),
      makeStep({ id: "s5", type: "open-folder", target: "C:\\Temp" }),
    ],
  };

  const controller = new AbortController();
  const summary = await runNativeAutomationFlow(flow, {
    signal: controller.signal,
    dispatchAction: async (action) => {
      dispatched.push(`${action.type}:${action.target}`);
      if (action.target === "cmd.exe") {
        return { mode: "native", status: "unsupported", message: "blocked shell" };
      }
      return { mode: "native", status: "executed", message: "ok" };
    },
    copyText: async (txt) => {
      copied.push(txt);
    },
    sleep: async () => undefined,
  });

  assert.deepEqual(dispatched, ["open-url:https://example.com", "custom-command:cmd.exe"]);
  assert.deepEqual(copied, ["hello"]);
  assert.equal(summary.executedCount, 2);
  assert.equal(summary.skippedCount, 1);
  assert.equal(summary.failedCount, 1);
  assert.equal(summary.aborted, false);
  assert.equal(summary.lastError, "blocked shell");
});

test("runNativeAutomationFlow aborts immediately during wait-delay", async () => {
  const controller = new AbortController();
  const flow: AutomationFlow = {
    id: "flow-abort",
    name: "Abort flow",
    description: "",
    stopOnError: true,
    steps: [
      makeStep({ id: "w1", type: "wait-delay", target: "10000" }),
      makeStep({ id: "s2", type: "open-url", target: "https://example.com" }),
    ],
  };

  let secondCalled = false;
  const runPromise = runNativeAutomationFlow(flow, {
    signal: controller.signal,
    dispatchAction: async () => {
      secondCalled = true;
      return { mode: "native", status: "executed", message: "ok" };
    },
  });

  setTimeout(() => controller.abort(), 20);
  const summary = await runPromise;

  assert.equal(summary.aborted, true);
  assert.equal(summary.executedCount, 0);
  assert.equal(secondCalled, false);
});
