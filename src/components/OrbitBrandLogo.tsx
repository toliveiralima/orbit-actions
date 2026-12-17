import orbitLogo from "../assets/brand/orbit-actions-transparent.png";

interface OrbitBrandLogoProps {
  height?: number;
  className?: string;
  decorative?: boolean;
}

export function OrbitBrandLogo({
  height = 48,
  className,
  decorative = false,
}: OrbitBrandLogoProps) {
  return (
    <img
      src={orbitLogo}
      width={height * 3}
      height={height}
      alt={decorative ? "" : "Orbit Actions"}
      aria-hidden={decorative ? "true" : undefined}
      className={["orbit-brand-image", className].filter(Boolean).join(" ")}
      draggable={false}
    />
  );
}
