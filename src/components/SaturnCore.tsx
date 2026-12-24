import { SafeCenter, type SafeCenterProps } from "./SafeCenter";

export type SaturnCoreProps = SafeCenterProps;

/**
 * SaturnCore — Preserved public component name from v0.1.0-alpha.1,
 * now composed directly with SafeCenter and the official Saturnus Actio mark.
 */
export function SaturnCore(props: SaturnCoreProps) {
  return <SafeCenter {...props} />;
}
