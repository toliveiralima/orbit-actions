import type { OrbitActionId } from "../data/defaultActions";

export type OrbitTheme = "lunar" | "alchemy";

export type RingSlotCount = 4 | 6 | 8;

export type ActionType =
  | "open-url"
  | "keyboard-shortcut"
  | "system-tool"
  | "open-directory"
  | "custom-command"
  | "global-search"
  | "empty";

export type ActionIconId =
  | OrbitActionId
  | "globe"
  | "keyboard"
  | "terminal"
  | "settings"
  | "file"
  | "bookmark"
  | "bolt"
  | "camera"
  | "lock"
  | "code"
  | "mail"
  | "calendar"
  | "volume"
  | "home"
  | "window"
  | "download"
  | "empty";

export type SlotVisualState =
  | "idle"
  | "hover"
  | "selected"
  | "confirmed"
  | "cancelled"
  | "empty"
  | "unavailable"
  | "locked"
  | "error";

export type ActivationMethod = "keyboard" | "mouse" | "both";

export type MouseTriggerButton = "right-hold" | "middle-click" | "xbutton1" | "xbutton2";

export type SettingsSection =
  | "ring"
  | "library"
  | "automations"
  | "assistant"
  | "controls"
  | "appearance"
  | "settings"
  | "activation"
  | "preferences"
  | "about"
  | "developer";

export type DeveloperLanguage = "pt-BR" | "en-US";

export type SystemToolPreset =
  | "notepad"
  | "snipping-tool"
  | "file-explorer"
  | "calculator"
  | "task-manager";

export interface RingActionConfig {
  /** Stable slot identifier; matches OrbitActionId for the 8 built-in native defaults. */
  id: string;
  /** Optional native v0.1.0-alpha.1 action ID supported directly by src-tauri/src/actions.rs. */
  nativeActionId?: OrbitActionId;
  label: string;
  hint: string;
  type: ActionType;
  icon: ActionIconId;
  /** Optional validated local data URL for a user-uploaded custom icon (PNG, SVG, WebP, JPG, ICO). */
  customIconDataUrl?: string;
  /** Optional sanitized filename of the uploaded custom icon. */
  customIconName?: string;
  /** Primary target value (URL, shortcut chord, directory path, tool preset, command, or search scope). */
  target: string;
  /** Optional arguments or secondary parameter (e.g., command args, fallback URL, or focus restore flag). */
  parameters: string;
  /** Restore foreground window focus before dispatching keyboard shortcuts. */
  restoreFocus: boolean;
  /** Ask for explicit confirmation before executing. */
  requireConfirmation: boolean;
  /** Whether the slot is currently active and executable. */
  enabled: boolean;
  /** Optional locked indicator (e.g., protected slot or restricted state). */
  locked?: boolean;
}

export interface ActivationConfig {
  method: ActivationMethod;
  globalShortcut: string;
  mouseButton: MouseTriggerButton;
  holdThresholdMs: number;
  dragTolerancePx: number;
  cancelOnSafeCenter: boolean;
  cancelOnEscape: boolean;
  cancelOnOutsideClick: boolean;
}

export interface AppearanceConfig {
  theme: OrbitTheme;
  silent: boolean;
  reducedMotion: boolean;
  showLabels: boolean;
  /** Radial menu opacity level (0.1 to 1.0). */
  opacity: number;
  previewScale: 100 | 125 | 150;
}

export interface PreferencesConfig {
  startWithWindows: boolean;
  showOnboardingOnFirstRun: boolean;
  onboardingCompleted: boolean;
  language: "pt-BR";
}

export interface OrbitConfigV1 {
  schemaVersion: 1;
  slotCount: RingSlotCount;
  /** Active ordered slots (clockwise starting at 12 o'clock). */
  slots: RingActionConfig[];
  /** Preserves customized slots hidden when switching from 8 -> 6 or 4 positions. */
  slotArchive: Record<number, RingActionConfig>;
  activation: ActivationConfig;
  appearance: AppearanceConfig;
  preferences: PreferencesConfig;
}

export interface ValidationIssue {
  field: "label" | "target" | "parameters" | "type";
  message: string;
  suggestion: string;
}

export interface ActionValidationResult {
  valid: boolean;
  issues: ValidationIssue[];
}

export interface ShortcutConflictInfo {
  severity: "none" | "warning" | "high";
  reason: string;
  suggestion?: string;
}

export interface PlatformCapabilities {
  runtime: "tauri" | "web-preview";
  nativeActionExecution: boolean;
  nativeAppearanceSync: boolean;
  nativeAutostartControl: boolean;
  nativeConfigPersistence: boolean;
  nativeCustomRingLayout: boolean;
  nativeShortcutRegistration: boolean;
}
