import {
  dispatchOrbitAction,
  getNativeForegroundProcess,
  openNativeFile,
  type ExecutionOutcome,
} from "./platformAdapter";
import type { RingActionConfig } from "./types";
import type { AutomationFlow, AutomationStep, AutomationStepType } from "./workspaceStore";

export const NATIVE_EXECUTABLE_STEP_TYPES: ReadonlySet<AutomationStepType> = new Set([
  "open-app",
  "open-file",
  "open-folder",
  "open-url",
  "run-shortcut",
  "wait-delay",
  "insert-text",
  "adjust-volume",
  "arrange-windows",
  "wait-window",
]);

export type StepExecutionStatus = "executed" | "skipped-unsupported" | "failed" | "aborted";

export interface StepExecutionResult {
  step: AutomationStep;
  index: number;
  status: StepExecutionStatus;
  detail: string;
}

export interface FlowExecutionSummary {
  executedCount: number;
  skippedCount: number;
  failedCount: number;
  aborted: boolean;
  lastError: string | null;
}

export interface NativeAutomationRunOptions {
  signal: AbortSignal;
  dispatchAction?: (action: RingActionConfig) => Promise<ExecutionOutcome>;
  openFile?: (path: string) => Promise<ExecutionOutcome>;
  copyText?: (text: string) => Promise<void>;
  sleep?: (ms: number, signal: AbortSignal) => Promise<void>;
  getForegroundProcess?: () => Promise<string | null>;
  onStepStart?: (step: AutomationStep, index: number, total: number) => void;
  onStepComplete?: (result: StepExecutionResult, total: number) => void;
}

/**
 * Parses a wait-delay target string into milliseconds, clamped safely to 50..15000 ms.
 */
export function parseWaitDelayMs(raw: string): number {
  const match = raw.match(/\d+/);
  if (!match) return 500;
  const parsed = Number.parseInt(match[0], 10);
  if (!Number.isFinite(parsed) || parsed <= 0) return 500;
  return Math.max(50, Math.min(15000, parsed));
}

export function resolveVolumeShortcut(raw: string): string | null {
  const normalized = raw.trim().toLowerCase();
  if (
    normalized === "mute" ||
    normalized === "mudo" ||
    normalized === "silenciar" ||
    normalized === "volumemute"
  ) {
    return "VolumeMute";
  }
  if (
    normalized === "down" ||
    normalized === "diminuir" ||
    normalized === "baixar" ||
    normalized === "-" ||
    normalized === "volumedown"
  ) {
    return "VolumeDown";
  }
  if (
    normalized === "up" ||
    normalized === "aumentar" ||
    normalized === "subir" ||
    normalized === "+" ||
    normalized === "volumeup"
  ) {
    return "VolumeUp";
  }
  return null;
}

export function resolveWindowArrangeShortcut(raw: string): string | null {
  const normalized = raw.trim().toLowerCase();
  if (normalized === "left" || normalized === "esquerda" || normalized.includes("esquerda")) {
    return "Win+Left";
  }
  if (normalized === "right" || normalized === "direita" || normalized.includes("direita")) {
    return "Win+Right";
  }
  if (
    normalized === "maximize" ||
    normalized === "maximizar" ||
    normalized === "maximizada" ||
    normalized.includes("maximiz")
  ) {
    return "Win+Up";
  }
  if (
    normalized === "minimize" ||
    normalized === "minimizar" ||
    normalized === "minimizada" ||
    normalized.includes("minimiz")
  ) {
    return "Win+Down";
  }
  return null;
}

export function matchesForegroundProcess(
  foreground: string | null,
  expectedTarget: string,
): boolean {
  if (!foreground) return false;
  const normFg = foreground.trim().toLowerCase().replace(/\.exe$/, "");
  const normExpected = expectedTarget.trim().toLowerCase().replace(/\.exe$/, "");
  if (!normFg || !normExpected) return false;
  return normFg === normExpected || normFg.includes(normExpected);
}

/**
 * Maps a native-capable automation step to a RingActionConfig compatible with `dispatchOrbitAction`.
 */
export function mapAutomationStepToRingAction(step: AutomationStep): RingActionConfig | null {
  const target = step.target.trim();
  const parameters = step.parameters.trim();
  const base = {
    id: step.id,
    label: step.label,
    hint: "",
    icon: "open-link" as const,
    parameters,
    restoreFocus: true,
    requireConfirmation: false,
    enabled: step.enabled,
  };

  switch (step.type) {
    case "open-app":
      return { ...base, type: "custom-command", icon: "search", target };
    case "open-folder":
      return { ...base, type: "open-directory", icon: "folder", target };
    case "open-url":
      return { ...base, type: "open-url", icon: "open-link", target };
    case "run-shortcut":
      return { ...base, type: "keyboard-shortcut", icon: "copy", target };
    case "adjust-volume": {
      const volumeKey = resolveVolumeShortcut(target);
      if (!volumeKey) return null;
      return { ...base, type: "keyboard-shortcut", icon: "copy", target: volumeKey, restoreFocus: false };
    }
    case "arrange-windows": {
      const winShortcut = resolveWindowArrangeShortcut(target);
      if (!winShortcut) return null;
      return { ...base, type: "keyboard-shortcut", icon: "copy", target: winShortcut, restoreFocus: false };
    }
    default:
      return null;
  }
}

export function abortableSleep(ms: number, signal: AbortSignal): Promise<void> {
  if (signal.aborted) {
    return Promise.reject(new DOMException("Aborted", "AbortError"));
  }
  return new Promise((resolve, reject) => {
    const timer = globalThis.setTimeout(() => {
      signal.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      globalThis.clearTimeout(timer);
      signal.removeEventListener("abort", onAbort);
      reject(new DOMException("Aborted", "AbortError"));
    };
    signal.addEventListener("abort", onAbort, { once: true });
  });
}

async function defaultCopyText(text: string): Promise<void> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  throw new Error("Clipboard API unavailable");
}

function isAbortError(err: unknown): boolean {
  return err instanceof Error && err.name === "AbortError";
}

/**
 * Executes enabled steps of an AutomationFlow sequentially via native Tauri commands,
 * supporting immediate cancellation via AbortSignal and explicit reporting for unsupported step types.
 */
export async function runNativeAutomationFlow(
  flow: AutomationFlow,
  options: NativeAutomationRunOptions,
): Promise<FlowExecutionSummary> {
  const enabledSteps = flow.steps.filter((s) => s.enabled);
  const dispatchAction = options.dispatchAction ?? dispatchOrbitAction;
  const openFile = options.openFile ?? openNativeFile;
  const copyText = options.copyText ?? defaultCopyText;
  const sleep = options.sleep ?? abortableSleep;
  const getForeground = options.getForegroundProcess ?? getNativeForegroundProcess;

  let executedCount = 0;
  let skippedCount = 0;
  let failedCount = 0;
  let lastError: string | null = null;

  for (let idx = 0; idx < enabledSteps.length; idx += 1) {
    if (options.signal.aborted) {
      return { executedCount, skippedCount, failedCount, aborted: true, lastError };
    }

    const step = enabledSteps[idx];
    options.onStepStart?.(step, idx, enabledSteps.length);

    if (!NATIVE_EXECUTABLE_STEP_TYPES.has(step.type)) {
      skippedCount += 1;
      options.onStepComplete?.(
        {
          step,
          index: idx,
          status: "skipped-unsupported",
          detail: step.type,
        },
        enabledSteps.length,
      );
      continue;
    }

    try {
      if (step.type === "wait-delay") {
        const ms = parseWaitDelayMs(step.target);
        await sleep(ms, options.signal);
        executedCount += 1;
        options.onStepComplete?.(
          { step, index: idx, status: "executed", detail: `${ms} ms` },
          enabledSteps.length,
        );
        continue;
      }

      if (step.type === "insert-text") {
        await copyText(step.target);
        executedCount += 1;
        options.onStepComplete?.(
          { step, index: idx, status: "executed", detail: "clipboard" },
          enabledSteps.length,
        );
        continue;
      }

      if (step.type === "open-file") {
        const outcome = await openFile(step.target.trim());
        if (outcome.status === "unsupported") {
          failedCount += 1;
          lastError = outcome.message;
          options.onStepComplete?.(
            { step, index: idx, status: "failed", detail: outcome.message },
            enabledSteps.length,
          );
          if (flow.stopOnError) {
            return { executedCount, skippedCount, failedCount, aborted: false, lastError };
          }
          continue;
        }
        executedCount += 1;
        options.onStepComplete?.(
          { step, index: idx, status: "executed", detail: outcome.message },
          enabledSteps.length,
        );
        continue;
      }

      if (step.type === "wait-window") {
        const timeoutMs = Math.max(500, Math.min(30000, step.timeoutMs || 3000));
        const pollMs = 250;
        const deadline = Date.now() + timeoutMs;
        let matchedProc: string | null = null;

        while (!options.signal.aborted) {
          const fg = await getForeground();
          if (matchesForegroundProcess(fg, step.target)) {
            matchedProc = fg;
            break;
          }
          if (Date.now() >= deadline) break;
          await sleep(Math.min(pollMs, Math.max(50, deadline - Date.now())), options.signal);
        }

        if (options.signal.aborted) {
          options.onStepComplete?.(
            { step, index: idx, status: "aborted", detail: "aborted" },
            enabledSteps.length,
          );
          return { executedCount, skippedCount, failedCount, aborted: true, lastError };
        }

        if (matchedProc) {
          executedCount += 1;
          options.onStepComplete?.(
            { step, index: idx, status: "executed", detail: matchedProc },
            enabledSteps.length,
          );
        } else {
          const errMsg = `Timeout (${timeoutMs} ms) waiting for "${step.target}"`;
          failedCount += 1;
          lastError = errMsg;
          options.onStepComplete?.(
            { step, index: idx, status: "failed", detail: errMsg },
            enabledSteps.length,
          );
          if (flow.stopOnError) {
            return { executedCount, skippedCount, failedCount, aborted: false, lastError };
          }
        }
        continue;
      }

      const ringAction = mapAutomationStepToRingAction(step);
      if (!ringAction) {
        const errMsg = `Invalid target "${step.target}" for ${step.type}`;
        failedCount += 1;
        lastError = errMsg;
        options.onStepComplete?.(
          { step, index: idx, status: "failed", detail: errMsg },
          enabledSteps.length,
        );
        if (flow.stopOnError) {
          return { executedCount, skippedCount, failedCount, aborted: false, lastError };
        }
        continue;
      }

      const outcome = await dispatchAction(ringAction);
      if (outcome.status === "unsupported") {
        failedCount += 1;
        lastError = outcome.message;
        options.onStepComplete?.(
          { step, index: idx, status: "failed", detail: outcome.message },
          enabledSteps.length,
        );
        if (flow.stopOnError) {
          return { executedCount, skippedCount, failedCount, aborted: false, lastError };
        }
        continue;
      }

      executedCount += 1;
      options.onStepComplete?.(
        { step, index: idx, status: "executed", detail: outcome.message },
        enabledSteps.length,
      );
    } catch (err) {
      if (isAbortError(err) || options.signal.aborted) {
        options.onStepComplete?.(
          { step, index: idx, status: "aborted", detail: "aborted" },
          enabledSteps.length,
        );
        return { executedCount, skippedCount, failedCount, aborted: true, lastError };
      }
      const message = err instanceof Error ? err.message : String(err);
      failedCount += 1;
      lastError = message;
      options.onStepComplete?.(
        { step, index: idx, status: "failed", detail: message },
        enabledSteps.length,
      );
      if (flow.stopOnError) {
        return { executedCount, skippedCount, failedCount, aborted: false, lastError };
      }
    }
  }

  return {
    executedCount,
    skippedCount,
    failedCount,
    aborted: options.signal.aborted,
    lastError,
  };
}
