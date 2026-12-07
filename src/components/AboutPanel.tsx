import { OrbitSigil } from "./OrbitSigil";

interface AboutPanelProps {
  silent: boolean;
}

/**
 * AboutPanel — Displays exclusively verified repository metadata from package.json,
 * LICENSE, DESIGN.md, and docs/STATUS.md.
 */
export function AboutPanel({ silent }: AboutPanelProps) {
  return (
    <div className="settings-two-col">
      <section className="panel" aria-label="Informações do aplicativo">
        <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 16 }}>
          <OrbitSigil size={68} simplified={silent} />
          <div>
            <h2 className="panel-title" style={{ fontSize: 18 }}>
              Orbit Actions
            </h2>
            <p className="panel-desc">Your actions. Within reach.</p>
          </div>
        </div>

        <div className="form-stack" style={{ gap: 10 }}>
          <div className="meta-inline">
            <strong>Versão:</strong>
            <span className="mono-tabular">v0.1.0-alpha.1</span>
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

      <section className="panel" aria-label="Identidade visual Orbit Sigil">
        <h2 className="panel-title">Identidade visual — Orbit Sigil</h2>
        <p className="panel-desc" style={{ marginBottom: 16 }}>
          Variantes vetoriais locais em 16 px, 28 px e 40 px para bandeja do sistema, barra de
          título e ícone do aplicativo (sem animações contínuas).
        </p>

        <div className="sigil-showcase">
          <div className="sigil-sample">
            <OrbitSigil size={16} simplified />
            <span className="field-hint mono-tabular">16 px · Bandeja</span>
          </div>
          <div className="sigil-sample">
            <OrbitSigil size={28} simplified={silent} />
            <span className="field-hint mono-tabular">28 px · Interface</span>
          </div>
          <div className="sigil-sample">
            <OrbitSigil size={40} simplified={silent} />
            <span className="field-hint mono-tabular">40 px · Ícone</span>
          </div>
          <div className="sigil-sample">
            <OrbitSigil size={40} simplified monochrome />
            <span className="field-hint mono-tabular">40 px · Mono</span>
          </div>
        </div>

        <hr className="hairline-divider" />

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
