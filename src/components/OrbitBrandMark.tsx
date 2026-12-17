import orbitMark from "../assets/brand/orbit-actions-icon-transparent.png";

interface OrbitBrandMarkProps {
  size?: number;
  className?: string;
}

export function OrbitBrandMark({ size = 40, className }: OrbitBrandMarkProps) {
  return (
    <img
      src={orbitMark}
      width={size}
      height={size}
      alt=""
      aria-hidden="true"
      className={["orbit-brand-mark", className].filter(Boolean).join(" ")}
      draggable={false}
    />
  );
}
