import type { DialModeId } from "./workspaceStore";

export interface DialModeMeta {
  id: DialModeId;
  labelPt: string;
  labelEn: string;
  unitPt: string;
  unitEn: string;
  defaultVal: number;
  max: number;
}

export const DIAL_MODE_SPECS: readonly DialModeMeta[] = [
  { id: "volume", labelPt: "Volume", labelEn: "Volume", unitPt: "%", unitEn: "%", defaultVal: 65, max: 100 },
  { id: "zoom", labelPt: "Zoom", labelEn: "Zoom", unitPt: "%", unitEn: "%", defaultVal: 100, max: 200 },
  { id: "tabs", labelPt: "Alternar abas", labelEn: "Switch tabs", unitPt: " abas", unitEn: " tabs", defaultVal: 3, max: 12 },
  { id: "windows", labelPt: "Alternar janelas", labelEn: "Switch windows", unitPt: " janelas", unitEn: " windows", defaultVal: 2, max: 8 },
  {
    id: "horizontal-scroll",
    labelPt: "Rolagem horizontal",
    labelEn: "Horizontal scroll",
    unitPt: "%",
    unitEn: "%",
    defaultVal: 40,
    max: 100,
  },
  { id: "brightness", labelPt: "Brilho", labelEn: "Brightness", unitPt: "%", unitEn: "%", defaultVal: 75, max: 100 },
  { id: "media", labelPt: "Multimídia", labelEn: "Media", unitPt: "%", unitEn: "%", defaultVal: 50, max: 100 },
  {
    id: "desktops",
    labelPt: "Áreas de trabalho",
    labelEn: "Virtual desktops",
    unitPt: "",
    unitEn: "",
    defaultVal: 1,
    max: 4,
  },
];

export function getDialModeMeta(mode: DialModeId): DialModeMeta {
  return DIAL_MODE_SPECS.find((m) => m.id === mode) ?? DIAL_MODE_SPECS[0];
}

/**
 * Pure rotary dial wheel adjustment.
 * Scroll up (`deltaY < 0`) increases value; scroll down (`deltaY > 0`) decreases value.
 * Result is clamped strictly to `[0, max]`.
 */
export function stepDialValue(current: number, deltaY: number, stepSize: number, max: number): number {
  const safeMax = Number.isFinite(max) && max > 0 ? max : 100;
  const safeStep = Number.isFinite(stepSize) && stepSize > 0 ? stepSize : 5;
  const safeCurrent = Number.isFinite(current) ? current : 0;
  if (deltaY === 0) return Math.max(0, Math.min(safeMax, safeCurrent));
  const delta = deltaY < 0 ? safeStep : -safeStep;
  return Math.max(0, Math.min(safeMax, Math.round(safeCurrent + delta)));
}
