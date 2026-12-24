import { useState } from "react";
import { useLanguage } from "../../locales/LanguageContext";
import { SaturnusLogo, SaturnusMark } from "../SaturnusLogo";

export type BrandProposalId = "classic" | "radial" | "minimal" | "signature" | "radial-signature";

interface BrandProposalMeta {
  id: BrandProposalId;
  code: string;
  namePt: string;
  nameEn: string;
  rationalePt: string;
  rationaleEn: string;
}

const PROPOSALS: readonly BrandProposalMeta[] = [
  {
    id: "classic",
    code: "A — Classic",
    namePt: "Saturno minimalista refinado",
    nameEn: "Refined minimalist Saturn",
    rationalePt: "Esfera sólida equilibrada com anel inclinado de traço uniforme, otimizada para 16–32 px.",
    rationaleEn: "Balanced core sphere with clean inclined ring stroke, tuned for 16–32 px legibility.",
  },
  {
    id: "radial",
    code: "B — Radial",
    namePt: "Saturno integrado à geometria do menu radial",
    nameEn: "Saturn integrated with radial menu geometry",
    rationalePt: "Une o núcleo planetário a 4 segmentos radiais simétricos que remetem diretamente ao anel de ações.",
    rationaleEn: "Pairs the planetary core with 4 symmetrical radial arcs directly echoing the action wheel.",
  },
  {
    id: "minimal",
    code: "C — Minimal",
    namePt: "Símbolo orbital monocromático",
    nameEn: "Monochrome orbital mark",
    rationalePt: "Traço geométrico puro de alto contraste, ideal para ícones de bandeja e contextos monocromáticos.",
    rationaleEn: "Pure high-contrast geometric stroke, ideal for system tray icons and monochrome contexts.",
  },
  {
    id: "signature",
    code: "D — Signature",
    namePt: "Letra O com órbita inclinada e segmentos discretos",
    nameEn: "Letter O with tilted orbit and radial ticks",
    rationalePt: "Monograma O com anel orbital inclinado e marcas discretas nos quadrantes cardeais.",
    rationaleEn: "O monogram crossed by an inclined orbit with subtle cardinal radial ticks.",
  },
  {
    id: "radial-signature",
    code: "B + D — Híbrida",
    namePt: "Radial Signature (combinação B e D)",
    nameEn: "Radial Signature (B + D synthesis)",
    rationalePt: "Combina o monograma O inclinado com arcos radiais externos, unindo reconhecimento da marca e função do produto.",
    rationaleEn: "Combines the tilted O monogram with outer radial arcs, uniting brand mark and radial launcher form.",
  },
];

const PIXEL_SIZES = [16, 24, 32, 48, 64, 128, 256] as const;

export function BrandProposalMark({
  proposal,
  size = 48,
  mono = false,
  tone = "dark",
}: {
  proposal: BrandProposalId;
  size?: number;
  mono?: boolean;
  tone?: "dark" | "light";
}) {
  const accent = mono
    ? tone === "dark"
      ? "#F5F5F7"
      : "#111114"
    : tone === "dark"
      ? "#B497FF"
      : "#6D28D9";
  const secondary = mono
    ? tone === "dark"
      ? "#A1A1AA"
      : "#52525B"
    : tone === "dark"
      ? "#8B5CF6"
      : "#7C3AED";
  const core = tone === "dark" ? "#F5F5F7" : "#111114";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      style={{ display: "block", flexShrink: 0 }}
    >
      {proposal === "classic" && (
        <>
          <circle cx="32" cy="32" r="14" fill={core} />
          <ellipse
            cx="32"
            cy="32"
            rx="27"
            ry="9.5"
            transform="rotate(-24 32 32)"
            stroke={accent}
            strokeWidth="4.2"
          />
          <path
            d="M21 25a14 14 0 0 1 20.5 0"
            stroke={core}
            strokeWidth="5"
            strokeLinecap="round"
          />
        </>
      )}

      {proposal === "radial" && (
        <>
          <path d="M32 6A26 26 0 0 1 56.5 23" stroke={secondary} strokeWidth="4" strokeLinecap="round" />
          <path d="M58 32A26 26 0 0 1 41 56.5" stroke={accent} strokeWidth="4" strokeLinecap="round" />
          <path d="M32 58A26 26 0 0 1 7.5 41" stroke={secondary} strokeWidth="4" strokeLinecap="round" />
          <path d="M6 32A26 26 0 0 1 23 7.5" stroke={accent} strokeWidth="4" strokeLinecap="round" />
          <circle cx="32" cy="32" r="11" fill={core} />
          <ellipse
            cx="32"
            cy="32"
            rx="21"
            ry="7"
            transform="rotate(-24 32 32)"
            stroke={accent}
            strokeWidth="3.2"
          />
        </>
      )}

      {proposal === "minimal" && (
        <>
          <circle cx="32" cy="32" r="13" stroke={core} strokeWidth="4.2" />
          <ellipse
            cx="32"
            cy="32"
            rx="26"
            ry="9"
            transform="rotate(-26 32 32)"
            stroke={accent}
            strokeWidth="3.6"
          />
          <circle cx="53" cy="21" r="3.2" fill={accent} />
        </>
      )}

      {proposal === "signature" && (
        <>
          <circle cx="32" cy="32" r="16" stroke={core} strokeWidth="5" />
          <ellipse
            cx="32"
            cy="32"
            rx="27"
            ry="9"
            transform="rotate(-24 32 32)"
            stroke={accent}
            strokeWidth="3.8"
          />
          <line x1="32" y1="5" x2="32" y2="11" stroke={secondary} strokeWidth="3" strokeLinecap="round" />
          <line x1="32" y1="53" x2="32" y2="59" stroke={secondary} strokeWidth="3" strokeLinecap="round" />
          <line x1="5" y1="32" x2="11" y2="32" stroke={secondary} strokeWidth="3" strokeLinecap="round" />
          <line x1="53" y1="32" x2="59" y2="32" stroke={secondary} strokeWidth="3" strokeLinecap="round" />
        </>
      )}

      {proposal === "radial-signature" && (
        <>
          <path d="M22 8.5A25.5 25.5 0 0 1 42 8.5" stroke={secondary} strokeWidth="3.4" strokeLinecap="round" />
          <path d="M55.5 22A25.5 25.5 0 0 1 55.5 42" stroke={accent} strokeWidth="3.4" strokeLinecap="round" />
          <path d="M42 55.5A25.5 25.5 0 0 1 22 55.5" stroke={secondary} strokeWidth="3.4" strokeLinecap="round" />
          <path d="M8.5 42A25.5 25.5 0 0 1 8.5 22" stroke={accent} strokeWidth="3.4" strokeLinecap="round" />
          <circle cx="32" cy="32" r="13.5" stroke={core} strokeWidth="4.6" />
          <ellipse
            cx="32"
            cy="32"
            rx="24"
            ry="8"
            transform="rotate(-24 32 32)"
            stroke={accent}
            strokeWidth="3.6"
          />
        </>
      )}
    </svg>
  );
}

export function BrandExplorationLab() {
  const { language, l } = useLanguage();
  const [selected, setSelected] = useState<BrandProposalId>("radial-signature");
  const [mono, setMono] = useState(false);

  const meta = PROPOSALS.find((p) => p.id === selected) ?? PROPOSALS[0];

  return (
    <div className="form-stack">
      <section className="panel form-stack" aria-label={l("Sistema oficial Saturnus Actio", "Official Saturnus Actio brand system")}>
        <div className="panel-header" style={{ marginBottom: 4 }}>
          <div>
            <h2 className="panel-title">
              {l("Identidade oficial · Saturnus Actio", "Official identity · Saturnus Actio")}
            </h2>
            <p className="panel-desc">
              {l(
                "15 variantes vetoriais SVG em src/assets/brand/saturnus/ com geometria orbital pura e transparência real (offline, sem rasterização obrigatória em runtime).",
                "15 SVG vector variants in src/assets/brand/saturnus/ with pure orbital geometry and true transparency (offline, zero raster overhead at runtime).",
              )}
            </p>
          </div>
        </div>

        <div className="brand-surface-grid">
          <div className="brand-surface-card brand-surface-card--dark">
            <span className="meta-inline">{l("Escuro · Violeta (#7B50F7)", "Dark · Violet (#7B50F7)")}</span>
            <SaturnusLogo variant="violet" height={34} />
            <span style={{ fontSize: 11, color: "#A78BFA" }}>{l("Suas ações. Ao seu alcance.", "Your actions. Within reach.")}</span>
          </div>
          <div className="brand-surface-card brand-surface-card--dark">
            <span className="meta-inline">{l("Escuro · Alchemy Gold (#D9A441)", "Dark · Alchemy Gold (#D9A441)")}</span>
            <SaturnusLogo variant="alchemy" height={34} />
            <span style={{ fontSize: 11, color: "#D9A441" }}>{l("Suas ações. Ao seu alcance.", "Your actions. Within reach.")}</span>
          </div>
          <div className="brand-surface-card brand-surface-card--light">
            <span className="meta-inline" style={{ color: "#475569" }}>{l("Claro · #111827", "Light · #111827")}</span>
            <SaturnusLogo variant="light" height={34} />
            <span style={{ fontSize: 11, color: "#475569" }}>{l("Suas ações. Ao seu alcance.", "Your actions. Within reach.")}</span>
          </div>
          <div className="brand-surface-card brand-surface-card--dark">
            <span className="meta-inline">{l("Mono branco · Bandeja", "Mono white · Tray")}</span>
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <SaturnusMark variant="mono-white" size={32} />
              <SaturnusMark variant="tray" size={24} />
              <SaturnusMark variant="tray" size={16} />
              <span className="mono-tabular" style={{ fontSize: 11, color: "var(--orbit-secondary)", whiteSpace: "nowrap" }}>32 / 24 / 16px</span>
            </div>
          </div>
          <div className="brand-surface-card brand-surface-card--light">
            <span className="meta-inline" style={{ color: "#475569" }}>{l("Mono preto", "Mono black")}</span>
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <SaturnusMark variant="mono-black" size={32} />
              <SaturnusMark variant="mono-black" size={24} />
              <SaturnusMark variant="mono-black" size={16} />
              <span className="mono-tabular" style={{ fontSize: 11, color: "#475569", whiteSpace: "nowrap" }}>32 / 24 / 16px</span>
            </div>
          </div>
          <div className="brand-surface-card brand-surface-card--dark">
            <span className="meta-inline">{l("Escala do símbolo oficial", "Official mark scale")}</span>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <SaturnusMark variant="theme" size={16} />
              <SaturnusMark variant="theme" size={24} />
              <SaturnusMark variant="theme" size={32} />
              <SaturnusMark variant="theme" size={48} />
            </div>
          </div>
        </div>
      </section>

      <div className="notice">
        <span className="notice-title">
          {l("Área separada de exploração visual", "Isolated visual exploration lab")}
        </span>
        <span>
          {l(
            "Os assets oficiais do Saturnus Actio permanecem intactos acima. Estas 5 propostas vetoriais (A–D e composição B+D) são mantidas apenas para comparação histórica.",
            "Official Saturnus Actio brand assets remain intact above. These 5 vector concepts (A–D plus B+D synthesis) are kept strictly for historical comparison.",
          )}
        </span>
      </div>

      <section className="panel form-stack">
        <div className="panel-header" style={{ marginBottom: 4 }}>
          <div>
            <h2 className="panel-title">
              {l("Propostas de identidade (Saturno & Órbita)", "Identity proposals (Saturn & Orbit)")}
            </h2>
            <p className="panel-desc">
              {language === "en-US" ? meta.rationaleEn : meta.rationalePt}
            </p>
          </div>

          <button
            type="button"
            className="btn btn--sm"
            aria-pressed={mono}
            onClick={() => setMono((prev) => !prev)}
          >
            {mono
              ? l("Modo: Monocromático", "Mode: Monochrome")
              : l("Modo: Colorido", "Mode: Color")}
          </button>
        </div>

        <div className="theme-cards-5" role="group" aria-label={l("Selecionar proposta visual", "Select visual proposal")}>
          {PROPOSALS.map((item) => (
            <button
              key={item.id}
              type="button"
              className="ai-dest-card"
              aria-pressed={selected === item.id}
              onClick={() => setSelected(item.id)}
              style={{ alignItems: "center", textAlign: "center", gap: 8 }}
            >
              <BrandProposalMark proposal={item.id} size={42} mono={mono} tone="dark" />
              <span className="item-row-title">{item.code}</span>
              <span className="item-row-sub" style={{ whiteSpace: "normal" }}>
                {language === "en-US" ? item.nameEn : item.namePt}
              </span>
            </button>
          ))}
        </div>

        {/* Dark / Light / Horizontal / App Icon / Tray / Radial Center applications */}
        <div className="brand-surface-grid">
          <div className="brand-surface-card brand-surface-card--dark">
            <span className="meta-inline">{l("Versão escura · Horizontal", "Dark · Horizontal")}</span>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <BrandProposalMark proposal={selected} size={32} mono={mono} tone="dark" />
              <div>
                <div style={{ fontWeight: 600, fontSize: 15 }}>Saturnus Actio</div>
                <div style={{ fontSize: 11, color: "#A1A1AA" }}>Your actions. Within reach.</div>
              </div>
            </div>
          </div>

          <div className="brand-surface-card brand-surface-card--light">
            <span className="meta-inline" style={{ color: "#52525B" }}>
              {l("Versão clara · Horizontal", "Light · Horizontal")}
            </span>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <BrandProposalMark proposal={selected} size={32} mono={mono} tone="light" />
              <div>
                <div style={{ fontWeight: 600, fontSize: 15 }}>Saturnus Actio</div>
                <div style={{ fontSize: 11, color: "#52525B" }}>Your actions. Within reach.</div>
              </div>
            </div>
          </div>

          <div className="brand-surface-card brand-surface-card--dark">
            <span className="meta-inline">
              {l("Aplicação · Barra lateral, Bandeja & Ícone", "Context · Sidebar, Tray & App Icon")}
            </span>
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <div
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: 12,
                  background: "#17181C",
                  border: "1px solid #33343B",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
                title={l("Ícone de aplicativo", "App icon")}
              >
                <BrandProposalMark proposal={selected} size={36} mono={mono} tone="dark" />
              </div>
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: "9999px",
                  background: "#0E0F12",
                  border: "1.5px solid #8B5CF6",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
                title={l("Centro do menu radial", "Radial menu center")}
              >
                <BrandProposalMark proposal={selected} size={26} mono={mono} tone="dark" />
              </div>
              <div
                style={{
                  padding: "6px 10px",
                  borderRadius: 6,
                  background: "#17181C",
                  border: "1px solid #27282D",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  fontSize: 11,
                }}
                title={l("Bandeja do Windows (16 px)", "Windows system tray (16 px)")}
              >
                <BrandProposalMark proposal={selected} size={16} mono={true} tone="dark" />
                <span className="mono-tabular">16px</span>
              </div>
            </div>
          </div>
        </div>

        {/* Exact pixel grid: 16, 24, 32, 48, 64, 128, 256 px */}
        <div className="field">
          <span className="field-label">
            {l("Teste de reconhecimento por tamanho (16 a 256 px)", "Multi-size legibility grid (16 to 256 px)")}
          </span>
          <div className="brand-size-strip">
            {PIXEL_SIZES.map((px) => (
              <div key={px} className="brand-size-cell">
                <BrandProposalMark proposal={selected} size={px} mono={mono} tone="dark" />
                <span className="mono-tabular" style={{ fontSize: 11, color: "var(--orbit-secondary)" }}>
                  {px}px
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
