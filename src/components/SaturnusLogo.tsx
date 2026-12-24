import type { CSSProperties } from "react";

export type SaturnusLogoVariant =
  | "theme"
  | "violet"
  | "alchemy"
  | "mono-white"
  | "mono-black"
  | "light"
  | "dark"
  | "tray";

export interface SaturnusMarkProps {
  size?: number;
  variant?: SaturnusLogoVariant;
  className?: string;
  decorative?: boolean;
  label?: string;
}

function resolveColors(variant: SaturnusLogoVariant) {
  switch (variant) {
    case "violet":
      return {
        dome: "#A78BFA",
        crescent: "#7B50F7",
        ringFront: "#7B50F7",
        ringBack: "#C4B5FD",
        textPrimary: "#F8FAFC",
        textAccent: "#A78BFA",
      };
    case "alchemy":
      return {
        dome: "#EEE6D7",
        crescent: "#D9A441",
        ringFront: "#D9A441",
        ringBack: "#DFC793",
        textPrimary: "#EEE6D7",
        textAccent: "#D9A441",
      };
    case "mono-white":
    case "tray":
      return {
        dome: "#FFFFFF",
        crescent: "#FFFFFF",
        ringFront: "#FFFFFF",
        ringBack: "#FFFFFF",
        textPrimary: "#FFFFFF",
        textAccent: "#FFFFFF",
      };
    case "mono-black":
      return {
        dome: "#111827",
        crescent: "#111827",
        ringFront: "#111827",
        ringBack: "#111827",
        textPrimary: "#111827",
        textAccent: "#111827",
      };
    case "light":
      return {
        dome: "#111827",
        crescent: "#7B50F7",
        ringFront: "#7B50F7",
        ringBack: "#7B50F7",
        textPrimary: "#111827",
        textAccent: "#7B50F7",
      };
    case "dark":
      return {
        dome: "#F8FAFC",
        crescent: "#C4B5FD",
        ringFront: "#7B50F7",
        ringBack: "#A78BFA",
        textPrimary: "#F8FAFC",
        textAccent: "#A78BFA",
      };
    case "theme":
    default:
      return {
        dome: "var(--orbit-on-bg)",
        crescent: "var(--orbit-accent)",
        ringFront: "var(--orbit-primary)",
        ringBack: "var(--orbit-accent)",
        textPrimary: "var(--orbit-on-bg)",
        textAccent: "var(--orbit-accent)",
      };
  }
}

export function SaturnusMark({
  size = 40,
  variant = "theme",
  className,
  decorative = true,
  label = "Saturnus Actio",
}: SaturnusMarkProps) {
  const c = resolveColors(variant);
  const strokeWidth = variant === "tray" ? 5.2 : 4.2;
  const backOpacity = variant === "mono-black" ? 0.55 : variant === "mono-white" ? 0.62 : 0.72;
  const style: CSSProperties = { display: "block", flexShrink: 0 };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={["orbit-brand-mark", className].filter(Boolean).join(" ")}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : label}
      aria-hidden={decorative ? "true" : undefined}
      style={style}
    >
      <g transform="rotate(-22 32 32)">
        <path
          d="M 4.50 32 A 27.5 5.4 0 0 1 14.49 27.84"
          stroke={c.ringBack}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          opacity={backOpacity}
        />
        <path
          d="M 49.51 27.84 A 27.5 5.4 0 0 1 59.50 32"
          stroke={c.ringBack}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          opacity={backOpacity}
        />
        <path
          d="M 17.20 32.35 A 14.8 14.8 0 1 1 46.80 32.35 A 27.5 5.4 0 0 1 17.20 32.35 Z"
          fill={c.dome}
        />
        <path
          d="M 20.32 41.09 A 27.5 5.4 0 0 0 43.68 41.09 A 14.8 14.8 0 0 1 20.32 41.09 Z"
          fill={c.crescent}
        />
        <path
          d="M 4.50 32 A 27.5 5.4 0 0 0 59.50 32"
          stroke={c.ringFront}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

export interface SaturnusLogoProps {
  height?: number;
  variant?: SaturnusLogoVariant;
  className?: string;
  decorative?: boolean;
}

export function SaturnusLogo({
  height = 48,
  variant = "theme",
  className,
  decorative = false,
}: SaturnusLogoProps) {
  const c = resolveColors(variant);
  const width = Math.round(height * 5);

  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 320 64"
      fill="none"
      className={["orbit-brand-image", className].filter(Boolean).join(" ")}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : "Saturnus Actio"}
      aria-hidden={decorative ? "true" : undefined}
      style={{ display: "block", flexShrink: 0, maxWidth: "100%", height: "auto" }}
    >
      <g transform="rotate(-22 32 32)">
        <path
          d="M 4.50 32 A 27.5 5.4 0 0 1 14.49 27.84"
          stroke={c.ringBack}
          strokeWidth="4.2"
          strokeLinecap="round"
          opacity="0.72"
        />
        <path
          d="M 49.51 27.84 A 27.5 5.4 0 0 1 59.50 32"
          stroke={c.ringBack}
          strokeWidth="4.2"
          strokeLinecap="round"
          opacity="0.72"
        />
        <path
          d="M 17.20 32.35 A 14.8 14.8 0 1 1 46.80 32.35 A 27.5 5.4 0 0 1 17.20 32.35 Z"
          fill={c.dome}
        />
        <path
          d="M 20.32 41.09 A 27.5 5.4 0 0 0 43.68 41.09 A 14.8 14.8 0 0 1 20.32 41.09 Z"
          fill={c.crescent}
        />
        <path
          d="M 4.50 32 A 27.5 5.4 0 0 0 59.50 32"
          stroke={c.ringFront}
          strokeWidth="4.2"
          strokeLinecap="round"
        />
      </g>
      <text
        x="76"
        y="40"
        fill={c.textPrimary}
        fontFamily="var(--font-ui)"
        fontSize="27"
        fontWeight="600"
        letterSpacing="-0.5"
      >
        Saturnus{" "}
        <tspan fill={c.textAccent} fontWeight="400" letterSpacing="-0.3">
          Actio
        </tspan>
      </text>
    </svg>
  );
}
