import test from "node:test";
import assert from "node:assert/strict";
import {
  mapAutomationStepToRingAction,
  matchesForegroundProcess,
  parseWaitDelayMs,
  resolveVolumeShortcut,
  resolveWindowArrangeShortcut,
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

test("resolveVolumeShortcut, resolveWindowArrangeShortcut, and matchesForegroundProcess", () => {
  assert.equal(resolveVolumeShortcut("mute"), "VolumeMute");
  assert.equal(resolveVolumeShortcut("aumentar"), "VolumeUp");
  assert.equal(resolveVolumeShortcut("diminuir"), "VolumeDown");
  assert.equal(resolveVolumeShortcut("invalid"), null);

  assert.equal(resolveWindowArrangeShortcut("Esquerda 50%"), "Win+Left");
  assert.equal(resolveWindowArrangeShortcut("Direita 50%"), "Win+Right");
  assert.equal(resolveWindowArrangeShortcut("Maximizada"), "Win+Up");
  assert.equal(resolveWindowArrangeShortcut("Minimizar"), "Win+Down");
  assert.equal(resolveWindowArrangeShortcut("unknown"), null);

  assert.equal(matchesForegroundProcess("Code.exe", "code"), true);
  assert.equal(matchesForegroundProcess("notepad.exe", "Notepad.exe"), true);
  assert.equal(matchesForegroundProcess(null, "code"), false);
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

  const vol = mapAutomationStepToRingAction(
    makeStep({ type: "adjust-volume", target: "mudo" }),
  );
  assert.equal(vol?.type, "keyboard-shortcut");
  assert.equal(vol?.target, "VolumeMute");

  const win = mapAutomationStepToRingAction(
    makeStep({ type: "arrange-windows", target: "esquerda" }),
  );
  assert.equal(win?.type, "keyboard-shortcut");
  assert.equal(win?.target, "Win+Left");

  assert.equal(
    mapAutomationStepToRingAction(makeStep({ type: "show-notification", target: "Done" })),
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
      makeStep({ id: "s3", type: "adjust-volume", target: "up" }),
      makeStep({ id: "s4", type: "arrange-windows", target: "direita" }),
      makeStep({ id: "s5", type: "show-notification", target: "Done" }),
      makeStep({ id: "s6", type: "open-app", target: "cmd.exe" }),
      makeStep({ id: "s7", type: "open-folder", target: "C:\\Temp" }),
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

  assert.deepEqual(dispatched, [
    "open-url:https://example.com",
    "keyboard-shortcut:VolumeUp",
    "keyboard-shortcut:Win+Right",
    "custom-command:cmd.exe",
  ]);
  assert.deepEqual(copied, ["hello"]);
  assert.equal(summary.executedCount, 4);
  assert.equal(summary.skippedCount, 1);
  assert.equal(summary.failedCount, 1);
  assert.equal(summary.aborted, false);
  assert.equal(summary.lastError, "blocked shell");
});

test("runNativeAutomationFlow wait-window resolves on foreground match and fails on timeout", async () => {
  const controller = new AbortController();
  let calls = 0;
  const okFlow: AutomationFlow = {
    id: "flow-wait-ok",
    name: "Wait ok",
    description: "",
    stopOnError: true,
    steps: [makeStep({ id: "w1", type: "wait-window", target: "Code", timeoutMs: 1000 })],
  };
  const okSummary = await runNativeAutomationFlow(okFlow, {
    signal: controller.signal,
    getForegroundProcess: async () => {
      calls += 1;
      return calls >= 2 ? "Code.exe" : "explorer.exe";
    },
    sleep: async () => undefined,
  });
  assert.equal(okSummary.executedCount, 1);
  assert.equal(okSummary.failedCount, 0);

  const timeoutFlow: AutomationFlow = {
    id: "flow-wait-timeout",
    name: "Wait timeout",
    description: "",
    stopOnError: true,
    steps: [makeStep({ id: "w2", type: "wait-window", target: "Code", timeoutMs: 500 })],
  };
  const timeoutSummary = await runNativeAutomationFlow(timeoutFlow, {
    signal: controller.signal,
    getForegroundProcess: async () => "explorer.exe",
    sleep: async (ms) => new Promise((resolve) => setTimeout(resolve, Math.min(ms, 10))),
  });
  assert.equal(timeoutSummary.executedCount, 0);
  assert.equal(timeoutSummary.failedCount, 1);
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

test("runNativeAutomationFlow executes open-file and propagates blocked/missing file errors", async () => {
  const controller = new AbortController();
  const opened: string[] = [];
  const flow: AutomationFlow = {
    id: "flow-open-file",
    name: "Open file flow",
    description: "",
    stopOnError: true,
    steps: [
      makeStep({ id: "f1", type: "open-file", target: "C:\\Docs\\readme.md" }),
      makeStep({ id: "f2", type: "open-file", target: "C:\\Temp\\bad.ps1" }),
      makeStep({ id: "f3", type: "open-file", target: "C:\\Docs\\after.txt" }),
    ],
  };

  const summary = await runNativeAutomationFlow(flow, {
    signal: controller.signal,
    openFile: async (path) => {
      opened.push(path);
      if (path.endsWith(".ps1")) {
        return { mode: "native", status: "unsupported", message: "blocked extension" };
      }
      return { mode: "native", status: "executed", message: "ok" };
    },
  });

  assert.deepEqual(opened, ["C:\\Docs\\readme.md", "C:\\Temp\\bad.ps1"]);
  assert.equal(summary.executedCount, 1);
  assert.equal(summary.failedCount, 1);
  assert.equal(summary.lastError, "blocked extension");
});
