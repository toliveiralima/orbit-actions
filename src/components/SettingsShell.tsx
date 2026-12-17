import type { ReactNode } from "react";
import type { DeveloperLanguage, PlatformCapabilities, SettingsSection } from "../core/types";
import { OrbitBrandLogo } from "./OrbitBrandLogo";

interface SettingsShellProps {
  activeSection: SettingsSection;
  onSelectSection: (section: SettingsSection) => void;
  developerLanguage: DeveloperLanguage;
  capabilities: PlatformCapabilities;
  saveNotice: string | null;
  onOpenOverlayTest: () => void;
  onOpenOnboarding: () => void;
  children: ReactNode;
}

const SECTION_META: Record<
  SettingsSection,
  { navLabel: string; title: string; subtitle: string }
> = {
  ring: {
    navLabel: "Meu anel",
    title: "Meu anel",
    subtitle: "Organize as posições orbitais, edite ações e teste o menu radial em tempo real.",
  },
  activation: {
    navLabel: "Ativação",
    title: "Ativação",
    subtitle: "Defina como abrir e cancelar o menu radial com mouse, teclado ou ambos.",
  },
  preferences: {
    navLabel: "Preferências",
    title: "Preferências",
    subtitle: "Ajuste tema, modo Silent, movimento reduzido, posicionamento e comportamento.",
  },
  about: {
    navLabel: "Sobre",
    title: "Sobre o Orbit Actions",
    subtitle: "Informações verificadas da versão, licença, identidade visual e arquitetura.",
  },
  developer: {
    navLabel: "Desenvolvedor",
    title: "Desenvolvedor",
    subtitle: "Autoria, canais oficiais e informações do projeto Orbit Actions.",
  },
};

function NavIcon({ section }: { section: SettingsSection }) {
  const common = {
    width: 17,
    height: 17,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.75,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };

  switch (section) {
    case "ring":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      );
    case "activation":
      return (
        <svg {...common}>
          <rect x="2" y="6" width="20" height="12" rx="2" />
          <path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01" />
          <path d="M8 14h8" />
        </svg>
      );
    case "preferences":
      return (
        <svg {...common}>
          <path d="M4 6h16M4 12h16M4 18h16" />
          <circle cx="9" cy="6" r="2" fill="var(--orbit-bg)" />
          <circle cx="15" cy="12" r="2" fill="var(--orbit-bg)" />
          <circle cx="11" cy="18" r="2" fill="var(--orbit-bg)" />
        </svg>
      );
    case "about":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 16v-4" />
          <path d="M12 8h.01" />
        </svg>
      );
    case "developer":
      return (
        <svg {...common}>
          <circle cx="12" cy="8" r="3.5" />
          <path d="M4.5 20v-1.5a7.5 7.5 0 0 1 15 0V20z" />
        </svg>
      );
  }
}

export function SettingsShell({
  activeSection,
  onSelectSection,
  developerLanguage,
  capabilities,
  saveNotice,
  onOpenOverlayTest,
  onOpenOnboarding,
  children,
}: SettingsShellProps) {
  const developerMeta =
    developerLanguage === "en-US"
      ? {
          navLabel: "Developer",
          title: "Developer",
          subtitle: "Authorship, official channels, and Orbit Actions project information.",
        }
      : SECTION_META.developer;
  const meta = activeSection === "developer" ? developerMeta : SECTION_META[activeSection];
  const primarySections: SettingsSection[] = [
    "ring",
    "activation",
    "preferences",
    "about",
    "developer",
  ];

  return (
    <div className="orbit-shell">
      <aside className="orbit-sidebar" aria-label="Navegação de configurações">
        <div className="orbit-sidebar-top">
          <div className="orbit-brand">
            <OrbitBrandLogo height={44} className="orbit-brand-logo" />
          </div>

          <nav className="orbit-nav" aria-label="Seções principais">
            {primarySections.map((section) => (
              <button
                key={section}
                type="button"
                className="orbit-nav-item"
                aria-current={activeSection === section ? "page" : undefined}
                onClick={() => onSelectSection(section)}
              >
                <NavIcon section={section} />
                <span>
                  {section === "developer"
                    ? developerMeta.navLabel
                    : SECTION_META[section].navLabel}
                </span>
              </button>
            ))}
          </nav>
        </div>

        <div className="orbit-sidebar-footer">
          <div className="orbit-status-block" aria-live="polite">
            <span className="orbit-status-heading">
              {capabilities.runtime === "tauri" ? "Orbit ativo no Windows" : "Modo de prévia web"}
            </span>
            <span className="orbit-status-detail">
              {capabilities.runtime === "tauri"
                ? "Menu radial e bandeja conectados ao host nativo Tauri v2."
                : "Ambiente demonstrativo no navegador. Ações do Windows não são executadas."}
            </span>
          </div>

          <div className="orbit-sidebar-actions">
            <button
              type="button"
              className="btn btn--sm btn--block"
              onClick={onOpenOverlayTest}
            >
              Testar menu radial
            </button>
            <button
              type="button"
              className="btn btn--ghost btn--sm btn--block"
              onClick={onOpenOnboarding}
            >
              Guia inicial
            </button>
          </div>
        </div>
      </aside>

      <div className="orbit-workspace">
        <header className="orbit-header">
          <div className="orbit-header-titles">
            <h1 className="orbit-page-title">{meta.title}</h1>
            <p className="orbit-page-subtitle">{meta.subtitle}</p>
          </div>

          <div className="orbit-header-controls">
            {saveNotice && (
              <span className="meta-inline" role="status" aria-live="polite">
                {saveNotice}
              </span>
            )}
            <button
              type="button"
              className="btn btn--primary"
              onClick={onOpenOverlayTest}
            >
              Testar meu anel
            </button>
          </div>
        </header>

        <main className="orbit-scroll-area" id="orbit-main-content" key={activeSection}>
          <div className="surface-enter">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
