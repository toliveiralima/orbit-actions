import { useAppVersion } from "../core/useAppVersion";
import { OrbitBrandLogo } from "./OrbitBrandLogo";

/**
 * AboutPanel — Displays exclusively verified repository metadata from package.json,
 * LICENSE, DESIGN.md, and docs/STATUS.md.
 */
export function AboutPanel() {
  const { version, error } = useAppVersion();

  return (
    <div className="settings-two-col">
      <section className="panel" aria-label="Informações do aplicativo">
        <div className="about-brand">
          <OrbitBrandLogo height={68} />
        </div>

        <div className="form-stack" style={{ gap: 10 }}>
          <div className="meta-inline">
            <strong>Versão:</strong>
            <span className="mono-tabular">v{version}</span>
          </div>
          <div className="meta-inline">
            <strong>Autor:</strong>
            <span>Thiago Oliveira Lima</span>
          </div>
          <div className="meta-inline">
            <strong>Licença:</strong>
            <span>Apache License 2.0 (open source, gratuito)</span>
          </div>
          <div className="meta-inline">
            <strong>Repositório oficial:</strong>
            <span className="mono-tabular">https://github.com/toliveiralima/orbit-actions</span>
          </div>
          <div className="meta-inline">
            <strong>Arquitetura:</strong>
            <span>Tauri v2 · Rust · React 19 · TypeScript · Windows 10/11 (x64)</span>
          </div>
          <div className="meta-inline">
            <strong>Design System:</strong>
            <span>Saturn Design System (Lunar, Alchemy e modo Silent)</span>
          </div>
          {error && (
            <span className="developer-version-error" role="status">
              Não foi possível consultar a versão do aplicativo: {error}
            </span>
          )}
        </div>

        <hr className="hairline-divider" />

        <div className="notice">
          <span className="notice-title">Privacidade e modelo de custo zero</span>
          <span>
            Aplicativo desktop 100% gratuito, offline e local-first. Não coleta telemetria, não
            exige cadastro, não utiliza servidores remotos e não executa keylogging.
          </span>
        </div>
      </section>

      <section className="panel" aria-label="Identidade do aplicativo">
        <h2 className="panel-title">Identidade visual</h2>
        <p className="panel-desc">
          Logotipo oficial do Orbit Actions e recorte fiel do Saturno renderizados com transparência
          real na interface, no favicon, na bandeja, no executável e no instalador, preservando os
          arquivos originais do portfólio no repositório.
        </p>
        <div className="form-stack" style={{ gap: 6 }}>
          <span className="field-label">Ordem ergonômica preservada (8 posições)</span>
          <span className="field-hint">
            12h Copiar · 1h30 Buscar · 3h Capturar · 4h30 Nova nota · 6h Colar · 7h30 Pasta · 9h
            Desfazer · 10h30 Abrir link.
          </span>
        </div>
      </section>
    </div>
  );
}
