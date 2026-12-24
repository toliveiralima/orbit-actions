import { useMemo } from "react";
import { validateActionConfig } from "../../core/actionValidation";
import type { OrbitConfigV1, PlatformCapabilities } from "../../core/types";
import type { OrbitWorkspaceState } from "../../core/workspaceStore";
import { useLanguage } from "../../locales/LanguageContext";

interface PerformanceDiagnosticsTabProps {
  mode: "performance" | "diagnostics";
  config: OrbitConfigV1;
  workspace: OrbitWorkspaceState;
  capabilities: PlatformCapabilities;
  onUpdateConfig: (next: OrbitConfigV1, notice?: string) => void;
  onUpdateWorkspace: (next: OrbitWorkspaceState, notice?: string) => void;
}

export function PerformanceDiagnosticsTab({
  mode,
  config,
  workspace,
  capabilities,
  onUpdateConfig,
  onUpdateWorkspace,
}: PerformanceDiagnosticsTabProps) {
  const { l } = useLanguage();

  const ringAudit = useMemo(() => {
    const activeSlots = config.slots.slice(0, config.slotCount);
    const configured = activeSlots.filter((s) => s.type !== "empty");
    const issues = configured
      .map((slot, idx) => ({
        slot,
        index: idx,
        result: validateActionConfig(slot),
      }))
      .filter((entry) => !entry.result.valid);
    return {
      total: config.slotCount,
      configured: configured.length,
      empty: config.slotCount - configured.length,
      issues,
    };
  }, [config.slots, config.slotCount]);

  if (mode === "performance") {
    return (
      <div className="split-grid">
        <section className="panel form-stack" aria-label={l("Desempenho em hardware real", "Real-hardware performance")}>
          <div>
            <h2 className="panel-title">{l("Desempenho e leveza", "Performance & lightness")}</h2>
            <p className="panel-desc">
              {l(
                "O Saturnus Actio evita blur pesado, animações contínuas em repouso e telemetria. Otimizado para notebooks modestos (ex.: 4 núcleos / 8 GB de RAM).",
                "Saturnus Actio avoids heavy blur, idle loop animations, and telemetry. Optimized for modest notebooks (e.g., 4 cores / 8 GB RAM).",
              )}
            </p>
          </div>

          <div className="toggle-row">
            <div className="toggle-copy">
              <span className="toggle-title" id="performance-diagnostics-tab-toggle-1">{l("Modo leve (Movimento reduzido)", "Lightweight mode (Reduced motion)")}</span>
              <span className="toggle-desc">
                {l(
                  "Elimina transições visuais do anel e das telas para máxima responsividade em GPUs integradas.",
                  "Disables ring and screen transitions for maximum responsiveness on integrated GPUs.",
                )}
              </span>
            </div>
            <button
              type="button"
              role="switch"
            aria-labelledby="performance-diagnostics-tab-toggle-1"
              className="switch"
              aria-checked={config.appearance.reducedMotion}
              onClick={() =>
                onUpdateConfig(
                  {
                    ...config,
                    appearance: {
                      ...config.appearance,
                      reducedMotion: !config.appearance.reducedMotion,
                    },
                  },
                  l("Modo de movimento atualizado.", "Motion mode updated."),
                )
              }
            >
              <span className="switch-thumb" />
            </button>
          </div>

          <div className="toggle-row">
            <div className="toggle-copy">
              <span className="toggle-title" id="performance-diagnostics-tab-toggle-2">{l("Suspender temporariamente gatilhos", "Temporarily suspend triggers")}</span>
              <span className="toggle-desc">
                {l(
                  "Útil em jogos em tela cheia ou edição pesada sem precisar encerrar o aplicativo.",
                  "Useful during fullscreen games or heavy editing without closing the app.",
                )}
              </span>
            </div>
            <button
              type="button"
              role="switch"
            aria-labelledby="performance-diagnostics-tab-toggle-2"
              className="switch"
              aria-checked={workspace.suspended}
              onClick={() =>
                onUpdateWorkspace(
                  { ...workspace, suspended: !workspace.suspended },
                  workspace.suspended
                    ? l("Gatilhos reativados.", "Triggers resumed.")
                    : l("Gatilhos suspensos temporariamente.", "Triggers temporarily suspended."),
                )
              }
            >
              <span className="switch-thumb" />
            </button>
          </div>

          <div className="toggle-row">
            <div className="toggle-copy">
              <span className="toggle-title" id="performance-diagnostics-tab-toggle-3">{l("Estatísticas locais opcionais", "Optional local insights")}</span>
              <span className="toggle-desc">
                {l(
                  "Desligado por padrão. Mantém apenas contadores locais sem qualquer envio externo.",
                  "Off by default. Keeps local-only counters with zero external transmission.",
                )}
              </span>
            </div>
            <button
              type="button"
              role="switch"
            aria-labelledby="performance-diagnostics-tab-toggle-3"
              className="switch"
              aria-checked={workspace.privacy.localInsightsEnabled}
              onClick={() =>
                onUpdateWorkspace({
                  ...workspace,
                  privacy: {
                    ...workspace.privacy,
                    localInsightsEnabled: !workspace.privacy.localInsightsEnabled,
                  },
                })
              }
            >
              <span className="switch-thumb" />
            </button>
          </div>
        </section>

        <section className="panel form-stack" aria-label={l("Arquitetura de baixo consumo", "Low-footprint architecture")}>
          <h2 className="panel-title">{l("Princípios de baixo consumo", "Low-footprint principles")}</h2>
          <div className="item-list">
            <div className="item-row">
              <div className="item-row-copy">
                <span className="item-row-title">{l("Carregamento sob demanda", "On-demand module loading")}</span>
                <span className="item-row-sub item-row-sub--wrap">
                  {l(
                    "O overlay do anel (?view=radial) carrega isoladamente sem incluir telas de configurações ou modelos.",
                    "The radial overlay (?view=radial) loads in isolation without settings panels or templates.",
                  )}
                </span>
              </div>
            </div>
            <div className="item-row">
              <div className="item-row-copy">
                <span className="item-row-title">{l("Superfícies sólidas sem backdrop-filter", "Solid matte surfaces without backdrop-filter")}</span>
                <span className="item-row-sub item-row-sub--wrap">
                  {l(
                    "Evita custo extra de composição em WebView2 e mantém leitura nítida em 1280×720 até 1920×1080.",
                    "Avoids extra WebView2 compositing cost and preserves crisp legibility from 1280×720 to 1920×1080.",
                  )}
                </span>
              </div>
            </div>
            <div className="item-row">
              <div className="item-row-copy">
                <span className="item-row-title">{l("Zero telemetria e zero polling ocioso", "Zero telemetry and zero idle polling")}</span>
                <span className="item-row-sub item-row-sub--wrap">
                  {l(
                    "Nenhuma conexão de rede em segundo plano nem leituras periódicas da área de transferência.",
                    "No background network connections and no periodic clipboard polling.",
                  )}
                </span>
              </div>
            </div>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="split-grid">
      <section className="panel form-stack" aria-label={l("Diagnóstico do ambiente", "Runtime diagnostics")}>
        <div>
          <h2 className="panel-title">{l("Diagnóstico do ambiente", "Environment diagnostics")}</h2>
          <p className="panel-desc">
            {l(
              "Mostra com transparência o que funciona no modo atual (Prévia Web ou Windows nativo Tauri v2).",
              "Transparently shows what is available in the current runtime (Web Preview or native Windows Tauri v2).",
            )}
          </p>
        </div>

        <div className="item-list">
          <div className="item-row">
            <div className="item-row-copy">
              <span className="item-row-title">{l("Ambiente atual", "Current runtime")}</span>
              <span className="item-row-sub item-row-sub--wrap">
                {capabilities.runtime === "tauri"
                  ? l("Aplicativo desktop Windows (Tauri v2)", "Windows desktop app (Tauri v2)")
                  : l("Prévia interativa no navegador (simulação segura)", "Interactive browser preview (safe simulation)")}
              </span>
            </div>
            <span className="orbit-kbd">
              {capabilities.runtime === "tauri" ? "Tauri v2" : l("Prévia Web", "Web Preview")}
            </span>
          </div>
          <div className="item-row">
            <div className="item-row-copy">
              <span className="item-row-title">{l("Atalho global do sistema", "Global system shortcut")}</span>
              <span className="item-row-sub">{config.activation.globalShortcut}</span>
            </div>
            <span className="orbit-kbd">
              {capabilities.nativeShortcutRegistration ? l("Nativo", "Native") : l("Simulado", "Simulated")}
            </span>
          </div>
          <div className="item-row">
            <div className="item-row-copy">
              <span className="item-row-title">{l("Hook de botão do mouse", "Mouse hold hook")}</span>
              <span className="item-row-sub">{config.activation.holdThresholdMs} ms</span>
            </div>
            <span className="orbit-kbd">
              {capabilities.runtime === "tauri" ? l("Disponível", "Available") : l("Windows nativo", "Native Windows")}
            </span>
          </div>
          <div className="item-row">
            <div className="item-row-copy">
              <span className="item-row-title">{l("Execução real de comandos", "Real OS command execution")}</span>
              <span className="item-row-sub item-row-sub--wrap">
                {capabilities.nativeActionExecution
                  ? l("Conectado ao backend Rust com menor privilégio.", "Connected to least-privilege Rust backend.")
                  : l("No navegador, todas as ações são apenas simuladas com segurança.", "In browser preview, all actions are safely simulated.")}
              </span>
            </div>
            <span className="orbit-kbd">
              {capabilities.nativeActionExecution ? l("Ativo", "Active") : l("Simulação", "Simulation")}
            </span>
          </div>
        </div>
      </section>

      <section className="panel form-stack" aria-label={l("Auditoria local do anel", "Local ring audit")}>
        <div>
          <h2 className="panel-title">{l("Verificação do anel ativo", "Active ring self-check")}</h2>
          <p className="panel-desc">
            {l(
              `${ringAudit.configured} de ${ringAudit.total} posições configuradas · ${ringAudit.empty} livres.`,
              `${ringAudit.configured} of ${ringAudit.total} slots configured · ${ringAudit.empty} free.`,
            )}
          </p>
        </div>

        {ringAudit.issues.length === 0 ? (
          <div className="notice notice--success">
            <span className="notice-title">
              {l("Todas as ações do anel ativo estão válidas", "All active ring actions are valid")}
            </span>
            <span>
              {l(
                "Nenhum alvo inválido ou bloqueado por regra de segurança foi encontrado.",
                "No invalid targets or security rule violations were found.",
              )}
            </span>
          </div>
        ) : (
          <div className="item-list">
            {ringAudit.issues.map(({ slot, index, result }) => (
              <div key={`${slot.id}-${index}`} className="notice notice--warning">
                <span className="notice-title">
                  {l(`Posição ${index + 1}`, `Slot ${index + 1}`)} · {slot.label}
                </span>
                <span>{result.issues.map((i) => i.message).join(" · ")}</span>
              </div>
            ))}
          </div>
        )}

        <div className="notice">
          <span className="notice-title">{l("Estado de privacidade", "Privacy state")}</span>
          <span>
            {workspace.privacy.privateMode
              ? l("Modo privado (Saturnus Private) ATIVO.", "Private mode (Saturnus Private) ACTIVE.")
              : l(
                  "Modo padrão · histórico de área de transferência e prompts desligados até ativação explícita.",
                  "Default mode · clipboard and prompt histories stay off until explicitly enabled.",
                )}
          </span>
        </div>
      </section>
    </div>
  );
}
