import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { DeveloperLanguage, PlatformCapabilities, SettingsSection } from "../core/types";
import { useAppVersion } from "../core/useAppVersion";
import { getTranslations, type AppLanguage } from "../locales/i18n";
import { SaturnusMark } from "./SaturnusLogo";

export type PrimaryV5Section = "ring" | "library" | "automations" | "assistant" | "settings";
export type TabTransitionDirection = "initial" | "forward" | "backward";

interface NavIndicatorState {
  top: number;
  height: number;
  ready: boolean;
}

interface SettingsShellProps {
  activeSection: SettingsSection;
  onSelectSection: (section: PrimaryV5Section) => void;
  language: AppLanguage;
  developerLanguage: DeveloperLanguage;
  sidebarCollapsed: boolean;
  onToggleSidebar: () => void;
  suspended: boolean;
  privateMode: boolean;
  onTogglePrivateMode: () => void;
  capabilities: PlatformCapabilities;
  saveNotice: string | null;
  saveNoticeAction?: { label: string; onClick: () => void } | null;
  onOpenSearch: () => void;
  onOpenOnboarding: () => void;
  /** Contextual header controls rendered according to the active section (V5.0 Section 08). */
  headerActions?: ReactNode;
  children: ReactNode;
}

const PRIMARY_SECTIONS: readonly PrimaryV5Section[] = [
  "ring",
  "library",
  "automations",
  "assistant",
  "settings",
];

function NavIcon({ section }: { section: PrimaryV5Section | "help" | "private" }) {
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
    case "library":
      return (
        <svg {...common}>
          <rect x="3" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="3" width="7" height="7" rx="1.5" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" />
          <rect x="14" y="14" width="7" height="7" rx="1.5" />
        </svg>
      );
    case "automations":
      return (
        <svg {...common}>
          <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" />
        </svg>
      );
    case "assistant":
      return (
        <svg {...common}>
          <path d="M12 3l1.9 5.3L19 10.2l-5.1 1.9L12 17.5l-1.9-5.4L5 10.2l5.1-1.9L12 3Z" />
          <path d="M18.5 16.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2Z" />
        </svg>
      );
    case "settings":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
        </svg>
      );
    case "help":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M9.5 9.5a2.5 2.5 0 0 1 5 .5c0 1.5-2.5 2-2.5 3.5" />
          <path d="M12 17h.01" />
        </svg>
      );
    case "private":
      return (
        <svg {...common}>
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
        </svg>
      );
  }
}

export function normalizePrimarySection(section: SettingsSection): PrimaryV5Section {
  if (
    section === "ring" ||
    section === "library" ||
    section === "automations" ||
    section === "assistant"
  ) {
    return section;
  }
  return "settings";
}

export function SettingsShell({
  activeSection,
  onSelectSection,
  language,
  sidebarCollapsed,
  onToggleSidebar,
  suspended,
  privateMode,
  onTogglePrivateMode,
  capabilities,
  saveNotice,
  saveNoticeAction,
  onOpenSearch,
  onOpenOnboarding,
  headerActions,
  children,
}: SettingsShellProps) {
  const t = getTranslations(language);
  const { version } = useAppVersion();

  const primarySection = normalizePrimarySection(activeSection);
  const headerMeta = t.headers[primarySection];

  const scrollAreaRef = useRef<HTMLElement | null>(null);
  const navRef = useRef<HTMLElement | null>(null);
  const navButtonRefs = useRef<Partial<Record<PrimaryV5Section, HTMLButtonElement | null>>>({});
  const [navIndicator, setNavIndicator] = useState<NavIndicatorState>({
    top: 0,
    height: 0,
    ready: false,
  });

  const prevSectionRef = useRef<PrimaryV5Section>(primarySection);
  const lastDirRef = useRef<TabTransitionDirection>("initial");

  let transitionDirection: TabTransitionDirection = lastDirRef.current;
  if (prevSectionRef.current !== primarySection) {
    const prevIdx = PRIMARY_SECTIONS.indexOf(prevSectionRef.current);
    const nextIdx = PRIMARY_SECTIONS.indexOf(primarySection);
    transitionDirection = nextIdx > prevIdx ? "forward" : "backward";
  }

  useLayoutEffect(() => {
    prevSectionRef.current = primarySection;
    lastDirRef.current = transitionDirection;
  }, [primarySection, transitionDirection]);

  useLayoutEffect(() => {
    const updateIndicator = () => {
      const activeButton = navButtonRefs.current[primarySection];
      if (!activeButton || activeButton.offsetHeight <= 0) {
        setNavIndicator((prev) => (prev.ready ? { ...prev, ready: false } : prev));
        return;
      }
      const nextTop = activeButton.offsetTop;
      const nextHeight = activeButton.offsetHeight;
      setNavIndicator((prev) => {
        if (prev.ready && prev.top === nextTop && prev.height === nextHeight) {
          return prev;
        }
        return { top: nextTop, height: nextHeight, ready: true };
      });
    };

    updateIndicator();

    const navEl = navRef.current;
    if (typeof ResizeObserver === "undefined" || !navEl) return;
    const observer = new ResizeObserver(updateIndicator);
    observer.observe(navEl);
    return () => observer.disconnect();
  }, [primarySection, sidebarCollapsed, language]);

  useLayoutEffect(() => {
    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTop = 0;
    }
  }, [primarySection]);

  const getNavLabel = (section: PrimaryV5Section) => {
    switch (section) {
      case "ring":
        return t.nav.ring;
      case "library":
        return t.nav.library;
      case "automations":
        return t.nav.automations;
      case "assistant":
        return t.nav.assistant;
      case "settings":
        return t.nav.settings;
    }
  };

  return (
    <div className="orbit-shell" data-collapsed={sidebarCollapsed ? "true" : "false"}>
      <aside
        className="orbit-sidebar"
        aria-label={language === "en-US" ? "Saturnus Actio primary navigation" : "Navegação principal do Saturnus Actio"}
      >
        <div className="orbit-sidebar-top">
          <div className="orbit-brand-row">
            <div className="orbit-brand" title="Saturnus Actio">
              <SaturnusMark size={28} decorative />
              {!sidebarCollapsed && <span className="orbit-brand-name">Saturnus Actio</span>}
            </div>
            <button
              type="button"
              className="orbit-collapse-btn"
              onClick={onToggleSidebar}
              aria-label={sidebarCollapsed ? t.nav.expandSidebar : t.nav.collapseSidebar}
              title={sidebarCollapsed ? t.nav.expandSidebar : t.nav.collapseSidebar}
            >
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                {sidebarCollapsed ? <path d="M9 18l6-6-6-6" /> : <path d="M15 18l-6-6 6-6" />}
              </svg>
            </button>
          </div>

          <nav
            ref={navRef}
            className="orbit-nav"
            data-indicator-ready={navIndicator.ready ? "true" : "false"}
            aria-label={language === "en-US" ? "Main areas" : "Áreas principais"}
          >
            <span
              className="orbit-nav-indicator"
              data-ready={navIndicator.ready ? "true" : "false"}
              aria-hidden="true"
              style={{
                height: navIndicator.height || undefined,
                transform: `translate3d(0, ${navIndicator.top}px, 0)`,
              }}
            />
            {PRIMARY_SECTIONS.map((section) => {
              const label = getNavLabel(section);
              const isCurrent = primarySection === section;
              return (
                <button
                  key={section}
                  ref={(el) => {
                    navButtonRefs.current[section] = el;
                  }}
                  type="button"
                  className="orbit-nav-item"
                  aria-current={isCurrent ? "page" : undefined}
                  aria-label={label}
                  title={sidebarCollapsed ? label : undefined}
                  onClick={() => onSelectSection(section)}
                >
                  <NavIcon section={section} />
                  {!sidebarCollapsed && <span>{label}</span>}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="orbit-sidebar-footer">
          <div
            className="orbit-footer-links"
            aria-label={language === "en-US" ? "Privacy and help" : "Privacidade e ajuda"}
          >
            <button
              type="button"
              className="orbit-nav-item orbit-footer-item"
              aria-pressed={privateMode}
              data-private-active={privateMode ? "true" : "false"}
              title={
                privateMode
                  ? language === "en-US"
                    ? "Saturnus Private active — click to disable"
                    : "Saturnus Private ativo — clique para desativar"
                  : language === "en-US"
                    ? "Enable Saturnus Private mode"
                    : "Ativar modo Saturnus Private"
              }
              aria-label={
                privateMode
                  ? language === "en-US"
                    ? "Saturnus Private active"
                    : "Modo privado ativo"
                  : language === "en-US"
                    ? "Saturnus Private off"
                    : "Modo privado"
              }
              onClick={onTogglePrivateMode}
            >
              <NavIcon section="private" />
              {!sidebarCollapsed && (
                <span>
                  {privateMode
                    ? language === "en-US"
                      ? "Private mode · On"
                      : "Modo privado · Ativo"
                    : language === "en-US"
                      ? "Private mode"
                      : "Modo privado"}
                </span>
              )}
            </button>

            <button
              type="button"
              className="orbit-nav-item orbit-footer-item"
              title={sidebarCollapsed ? t.nav.help : undefined}
              aria-label={t.nav.help}
              onClick={onOpenOnboarding}
            >
              <NavIcon section="help" />
              {!sidebarCollapsed && <span>{t.nav.help}</span>}
            </button>
          </div>

          <div
            className="orbit-version-line"
            title={
              capabilities.runtime === "tauri"
                ? t.common.nativeConnectedNotice
                : t.common.webPreviewNotice
            }
          >
            <span className="mono-tabular">
              v{sidebarCollapsed ? (version ?? "0.4.0").split("-")[0] : (version ?? "0.4.0")}
            </span>
            {!sidebarCollapsed && (
              <span>{capabilities.runtime === "tauri" ? "Windows" : "Web"}</span>
            )}
          </div>
        </div>
      </aside>

      <div className="orbit-workspace">
        <header className="orbit-header">
          <div
            className="orbit-header-titles tab-header-enter"
            key={primarySection}
            data-tab-dir={transitionDirection}
          >
            <h1 className="orbit-page-title">{headerMeta.title}</h1>
            <p className="orbit-page-subtitle">{headerMeta.subtitle}</p>
          </div>

          <div
            className="orbit-header-controls"
          >
            {privateMode && (
              <span className="orbit-private-indicator" role="status">
                {language === "en-US" ? "Saturnus Private" : "Modo privado"}
              </span>
            )}
            {suspended && (
              <span className="meta-inline" style={{ color: "var(--orbit-warning)" }}>
                {language === "en-US" ? "Activation paused" : "Ativação pausada"}
              </span>
            )}

            <button
              type="button"
              className="orbit-search-trigger"
              onClick={onOpenSearch}
              aria-label={
                language === "en-US"
                  ? "Open Saturnus Quick Search (Ctrl+K)"
                  : "Abrir pesquisa universal Saturnus Quick (Ctrl+K)"
              }
              title={
                language === "en-US"
                  ? "Saturnus Quick Search (Ctrl+K)"
                  : "Pesquisa universal Saturnus Quick (Ctrl+K)"
              }
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
              <span className="orbit-search-trigger-label">{t.nav.openSearch}</span>
              <span className="orbit-kbd">Ctrl+K</span>
            </button>

            {headerActions && (
              <div className="orbit-header-actions-slot tab-actions-enter" key={primarySection}>
                {headerActions}
              </div>
            )}
          </div>
        </header>

        <main className="orbit-scroll-area" id="orbit-main-content" ref={scrollAreaRef}>
          <div
            className="tab-panel-enter"
            key={primarySection}
            data-tab-dir={transitionDirection}
          >
            {children}
          </div>
        </main>

        {saveNotice && (
          <div className="orbit-floating-toast" role="status" aria-live="polite">
            <span>{saveNotice}</span>
            {saveNoticeAction && (
              <button
                type="button"
                className="orbit-toast-undo-btn"
                onClick={saveNoticeAction.onClick}
              >
                {saveNoticeAction.label}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
