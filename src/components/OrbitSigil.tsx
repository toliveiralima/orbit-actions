import { useId } from "react";

interface OrbitSigilProps {
  /** Logical pixel width (supports 16–72px across tray, sidebar, SafeCenter, and showcase). */
  size?: number;
  /** Simplified vector geometry for Silent mode and small tray sizes (16px). */
  simplified?: boolean;
  /** Render monochrome using currentColor instead of theme primary token. */
  monochrome?: boolean;
  className?: string;
}

/**
 * Orbit Sigil — Official Saturn vector mark of Orbit Actions.
 * Bold, unmistakable circular sphere (r = 18.2 in 64x54) with crisp 360-degree definition,
 * SVG-masked front/back ring occlusion, subtle metallic satin shading adapted to Lunar
 * (matte silver) and Alchemy (aged gold), and a clean Titan satellite dot.
 * Strictly static (zero looping animations) and pointer-events: none.
 */
export function OrbitSigil({
  size = 28,
  simplified = false,
  monochrome = false,
  className,
}: OrbitSigilProps) {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, "");

  const height = Math.round((size * 54) / 64);
  const useMinimal = simplified || size <= 18;
  const showInnerCassini = !useMinimal && size >= 28;
  const showMoon = !useMinimal && size >= 22;

  const planetGradId = `${uid}-planet`;
  const ringFrontGradId = `${uid}-ring-front`;
  const ringBackGradId = `${uid}-ring-back`;
  const sphereMaskId = `${uid}-sphere-mask`;
  const sphereClipId = `${uid}-sphere-clip`;

  const planetRadius = 18.2;

  return (
    <svg
      width={size}
      height={height}
      viewBox="0 0 64 54"
      fill="none"
      aria-hidden="true"
      className={className}
      style={{ pointerEvents: "none", flexShrink: 0 }}
    >
      <defs>
        {/* Clean negative-space cutout where the foreground ring sweeps across the sphere */}
        <mask id={sphereMaskId}>
          <rect width="64" height="54" fill="white" />
          <g transform="rotate(-22 32 27)">
            <path
              d="M 61.4 27 A 29.4 9.2 0 0 1 2.6 27"
              stroke="black"
              strokeWidth={useMinimal ? 8.2 : 7.4}
              strokeLinecap="round"
              fill="none"
            />
          </g>
        </mask>

        <clipPath id={sphereClipId}>
          <circle cx="32" cy="27" r={planetRadius} />
        </clipPath>

        {!monochrome && (
          <>
            {/* Sculpted satin-metallic sphere shading — stays luminous around the full circle */}
            <radialGradient
              id={planetGradId}
              cx="35%"
              cy="28%"
              r="76%"
              fx="30%"
              fy="24%"
            >
              <stop offset="0%" style={{ stopColor: "var(--orbit-on-bg)" }} stopOpacity="1" />
              <stop offset="46%" style={{ stopColor: "var(--orbit-primary)" }} stopOpacity="1" />
              <stop offset="100%" style={{ stopColor: "var(--orbit-ornament)" }} stopOpacity="1" />
            </radialGradient>

            {/* Luminous metallic ribbon for the foreground ring */}
            <linearGradient
              id={ringFrontGradId}
              x1="4"
              y1="38"
              x2="60"
              y2="16"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" style={{ stopColor: "var(--orbit-primary)" }} stopOpacity="0.95" />
              <stop offset="50%" style={{ stopColor: "var(--orbit-on-bg)" }} stopOpacity="1" />
              <stop offset="100%" style={{ stopColor: "var(--orbit-focus)" }} stopOpacity="0.98" />
            </linearGradient>

            {/* Softer depth ribbon for the ring passing behind Saturn */}
            <linearGradient
              id={ringBackGradId}
              x1="4"
              y1="27"
              x2="60"
              y2="27"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" style={{ stopColor: "var(--orbit-primary)" }} stopOpacity="0.72" />
              <stop offset="50%" style={{ stopColor: "var(--orbit-ornament)" }} stopOpacity="0.45" />
              <stop offset="100%" style={{ stopColor: "var(--orbit-primary)" }} stopOpacity="0.78" />
            </linearGradient>
          </>
        )}
      </defs>

      {/* Back half of Saturn's ring (passes cleanly behind the sphere) */}
      <g transform="rotate(-22 32 27)">
        <path
          d="M 2.6 27 A 29.4 9.2 0 0 1 61.4 27"
          stroke={monochrome ? "currentColor" : `url(#${ringBackGradId})`}
          strokeWidth={useMinimal ? 3.4 : 3.0}
          strokeOpacity={monochrome ? 0.52 : 1}
          strokeLinecap="round"
        />
      </g>

      {/* Dominant, crisp circular Saturn sphere with clean masked separation */}
      <g mask={`url(#${sphereMaskId})`}>
        <g clipPath={`url(#${sphereClipId})`}>
          <circle
            cx="32"
            cy="27"
            r={planetRadius}
            fill={monochrome ? "currentColor" : `url(#${planetGradId})`}
          />

          {/* Single refined satin atmospheric curve for subtle sculptural depth */}
          {!useMinimal && !monochrome && (
            <g transform="rotate(-22 32 27)">
              <path
                d="M 12 20.5 Q 32 24.5 52 20.5"
                stroke="var(--orbit-on-bg)"
                strokeWidth="2.0"
                strokeOpacity="0.22"
                fill="none"
              />
              <path
                d="M 12 34.5 Q 32 38.2 52 34.5"
                stroke="var(--orbit-bg)"
                strokeWidth="1.8"
                strokeOpacity="0.24"
                fill="none"
              />
            </g>
          )}
        </g>

        {/* Crisp 360-degree circular contour so the sphere edge is always clearly defined */}
        {!monochrome && (
          <circle
            cx="32"
            cy="27"
            r={planetRadius - 0.55}
            stroke="var(--orbit-on-bg)"
            strokeWidth="1.1"
            strokeOpacity="0.48"
          />
        )}
      </g>

      {/* Front half of Saturn's ring (sweeps cleanly in front of the sphere) */}
      <g transform="rotate(-22 32 27)">
        <path
          d="M 61.4 27 A 29.4 9.2 0 0 1 2.6 27"
          stroke={monochrome ? "currentColor" : `url(#${ringFrontGradId})`}
          strokeWidth={useMinimal ? 4.2 : 3.8}
          strokeLinecap="round"
        />
        {showInnerCassini && (
          <path
            d="M 55.6 27 A 23.6 6.4 0 0 1 8.4 27"
            stroke={monochrome ? "currentColor" : "var(--orbit-primary)"}
            strokeWidth="1.1"
            strokeOpacity={monochrome ? 0.6 : 0.72}
            strokeLinecap="round"
          />
        )}
      </g>

      {/* Single clean orbiting satellite (Titan) — balanced weight, zero visual noise */}
      {showMoon && (
        <circle
          cx="54.2"
          cy="11.4"
          r="3.1"
          fill={monochrome ? "currentColor" : "var(--orbit-on-bg)"}
        />
      )}
    </svg>
  );
}
