import { SaturnusLogo } from "./SaturnusLogo";

interface OrbitBrandLogoProps {
  height?: number;
  className?: string;
  decorative?: boolean;
}

/**
 * @deprecated Compatibility wrapper preserved for external/legacy imports.
 * Prefer importing `SaturnusLogo` directly from `./SaturnusLogo`.
 */
export function OrbitBrandLogo({
  height = 48,
  className,
  decorative = false,
}: OrbitBrandLogoProps) {
  return <SaturnusLogo height={height} className={className} decorative={decorative} />;
}
