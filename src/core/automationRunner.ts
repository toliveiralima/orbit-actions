import { dispatchOrbitAction, type ExecutionOutcome } from "./platformAdapter";
import type { RingActionConfig } from "./types";
import type { AutomationFlow, AutomationStep, AutomationStepType } from "./workspaceStore";

export const NATIVE_EXECUTABLE_STEP_TYPES: ReadonlySet<AutomationStepType> = new Set([
  "open-app",
  "open-folder",
  "open-url",
  "run-shortcut",
  "wait-delay",
  "insert-text",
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
  copyText?: (text: string) => Promise<void>;
  sleep?: (ms: number, signal: AbortSignal) => Promise<void>;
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
  const copyText = options.copyText ?? defaultCopyText;
  const sleep = options.sleep ?? abortableSleep;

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

      const ringAction = mapAutomationStepToRingAction(step);
      if (!ringAction) {
        skippedCount += 1;
        options.onStepComplete?.(
          { step, index: idx, status: "skipped-unsupported", detail: step.type },
          enabledSteps.length,
        );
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
