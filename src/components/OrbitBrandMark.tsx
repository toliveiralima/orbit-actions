import { SaturnusMark } from "./SaturnusLogo";

interface OrbitBrandMarkProps {
  size?: number;
  className?: string;
}

/**
 * @deprecated Compatibility wrapper preserved for external/legacy imports.
 * Prefer importing `SaturnusMark` directly from `./SaturnusLogo`.
 */
export function OrbitBrandMark({ size = 40, className }: OrbitBrandMarkProps) {
  return <SaturnusMark size={size} className={className} decorative />;
}
