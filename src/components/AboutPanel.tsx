import { useAppVersion } from "../core/useAppVersion";
import { useLanguage } from "../locales/LanguageContext";
import { SaturnusLogo } from "./SaturnusLogo";

/**
 * AboutPanel — Displays exclusively verified repository metadata from package.json,
 * LICENSE, DESIGN.md, and docs/STATUS.md.
 */
export function AboutPanel() {
  const { l } = useLanguage();
  const { version, error } = useAppVersion();

  return (
    <div className="settings-two-col">
      <section className="panel" aria-label={l("Informações do aplicativo", "Application information")}>
        <div className="about-brand">
          <SaturnusLogo height={68} />
        </div>

        <div className="form-stack" style={{ gap: 10 }}>
          <div className="meta-inline">
            <strong>{l("Versão", "Version")}:</strong>
            <span className="mono-tabular">v{version}</span>
          </div>
          <div className="meta-inline">
            <strong>{l("Autor", "Author")}:</strong>
            <span>Thiago Oliveira Lima</span>
          </div>
          <div className="meta-inline">
            <strong>{l("Licença", "License")}:</strong>
            <span>{l("Apache License 2.0 (open source, gratuito)", "Apache License 2.0 (open source, free)")}</span>
          </div>
          <div className="meta-inline">
            <strong>{l("Repositório oficial", "Official repository")}:</strong>
            <span className="mono-tabular">https://github.com/toliveiralima/orbit-actions</span>
          </div>
          <div className="meta-inline">
            <strong>{l("Arquitetura", "Architecture")}:</strong>
            <span>Tauri v2 · Rust · React 19 · TypeScript · Windows 10/11 (x64)</span>
          </div>
          <div className="meta-inline">
            <strong>Design System:</strong>
            <span>
              {l(
                "Saturnus Design System (Lunar, Alchemy, Claro, Alto contraste e modo Silent)",
                "Saturnus Design System (Lunar, Alchemy, Light, High contrast, and Silent mode)",
              )}
            </span>
          </div>
          {error && (
            <span className="developer-version-error" role="status">
              {l(
                `Não foi possível consultar a versão do aplicativo: ${error}`,
                `Could not query application version: ${error}`,
              )}
            </span>
          )}
        </div>

        <hr className="hairline-divider" />

        <div className="notice">
          <span className="notice-title">
            {l("Privacidade e modelo de custo zero", "Privacy & zero-cost model")}
          </span>
          <span>
            {l(
              "Aplicativo desktop 100% gratuito, offline e local-first. Não coleta telemetria, não exige cadastro, não utiliza servidores remotos e não executa keylogging.",
              "100% free, offline, local-first desktop app. Zero telemetry, no account required, no remote servers, and no keylogging.",
            )}
          </span>
        </div>
      </section>

      <section className="panel" aria-label={l("Identidade do aplicativo", "Application identity")}>
        <h2 className="panel-title">{l("Identidade visual", "Visual identity")}</h2>
        <p className="panel-desc">
          {l(
            "Sistema de logotipos vetoriais Saturnus Actio (15 variantes SVG) com transparência real na interface, favicon, bandeja, executável e instalador — preservando compatibilidade com os ativos históricos Orbit Actions.",
            "Saturnus Actio vector logo system (15 SVG variants) with true transparency across the UI, favicon, system tray, executable, and installer — preserving compatibility with historical Orbit Actions assets.",
          )}
        </p>
        <div className="form-stack" style={{ gap: 6 }}>
          <span className="field-label">
            {l("Ordem ergonômica preservada (8 posições)", "Preserved ergonomic order (8 slots)")}
          </span>
          <span className="field-hint">
            {l(
              "12h Copiar · 1h30 Buscar · 3h Capturar · 4h30 Nova nota · 6h Colar · 7h30 Pasta · 9h Desfazer · 10h30 Abrir link.",
              "12h Copy · 1h30 Search · 3h Snip · 4h30 New note · 6h Paste · 7h30 Folder · 9h Undo · 10h30 Open link.",
            )}
          </span>
        </div>
      </section>
    </div>
  );
}
