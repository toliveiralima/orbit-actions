import { useState } from "react";
import type { OrbitWorkspaceState } from "../../core/workspaceStore";
import { useLanguage } from "../../locales/LanguageContext";

export interface AiDestinationOption {
  id: string;
  name: string;
  url: string;
  note: string;
  custom?: boolean;
}

interface AiIntegrationsTabProps {
  workspace: OrbitWorkspaceState;
  allDestinations: AiDestinationOption[];
  selectedDestination: AiDestinationOption;
  activePromptText: string;
  onUpdateWorkspace: (next: OrbitWorkspaceState, notice?: string) => void;
  onOpenInAiBrowser: (text: string) => void;
  onShowToast: (msg: string) => void;
}

export function AiIntegrationsTab({
  workspace,
  allDestinations,
  selectedDestination,
  activePromptText,
  onUpdateWorkspace,
  onOpenInAiBrowser,
  onShowToast,
}: AiIntegrationsTabProps) {
  const { l } = useLanguage();
  const [customDestName, setCustomDestName] = useState("");
  const [customDestUrl, setCustomDestUrl] = useState("");

  return (
    <div className="split-grid">
      <section className="panel form-stack" aria-label={l("Abrir prompt no navegador", "Open prompt in browser")}>
        <div>
          <h2 className="panel-title">
            {l("Abrir no navegador (Custo zero)", "Open in browser (Zero cost)")}
          </h2>
          <p className="panel-desc">
            {l(
              "Escolha o destino preferido. O Saturnus copia o prompt revisado e você envia manualmente no navegador — sem armazenar credenciais, cookies ou tokens.",
              "Choose your preferred destination. Saturnus copies the reviewed prompt and you submit it manually in your browser — without storing credentials, cookies, or tokens.",
            )}
          </p>
        </div>

        <div className="ai-dest-grid" role="group" aria-label={l("Destinos de IA no navegador", "Browser AI destinations")}>
          {allDestinations.map((dest) => (
            <button
              key={dest.id}
              type="button"
              className="ai-dest-card"
              aria-pressed={workspace.preferredAiDestinationId === dest.id}
              onClick={() =>
                onUpdateWorkspace(
                  { ...workspace, preferredAiDestinationId: dest.id },
                  l(`Destino padrão definido: ${dest.name}.`, `Default destination set: ${dest.name}.`),
                )
              }
            >
              <span className="item-row-title">{dest.name}</span>
              <span className="item-row-sub mono-tabular" style={{ maxWidth: "100%" }}>
                {dest.url.replace(/^https?:\/\//, "").replace(/\/$/, "")}
              </span>
            </button>
          ))}
        </div>

        <div className="notice">
          <span className="notice-title">
            {l("Destino ativo", "Active destination")}: {selectedDestination.name}
          </span>
          <span>
            {l(
              selectedDestination.note,
              selectedDestination.custom
                ? selectedDestination.note
                : `Opens ${selectedDestination.name} in your default browser. You review, paste, and send manually.`,
            )}
          </span>
        </div>

        <div className="ring-reorder-group">
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => onOpenInAiBrowser(activePromptText)}
          >
            {l(
              `Copiar prompt atual para ${selectedDestination.name}`,
              `Copy current prompt for ${selectedDestination.name}`,
            )}
          </button>
          <a className="btn" href={selectedDestination.url} target="_blank" rel="noreferrer">
            {l("Abrir site no navegador", "Open site in browser")}
          </a>
        </div>

        <hr className="hairline-divider" style={{ margin: "6px 0" }} />

        <div className="field-row">
          <input
            id="ai-integrations-tab-field-1"
            className="input"
            placeholder={l("Nome (ex.: Poe, Mistral)", "Name (e.g., Poe, Mistral)")}
            value={customDestName}
            onChange={(e) => setCustomDestName(e.target.value)}
          />
          <input
            id="ai-integrations-tab-field-2"
            className="input"
            placeholder="https://..."
            value={customDestUrl}
            onChange={(e) => setCustomDestUrl(e.target.value)}
          />
        </div>
        <div>
          <button
            type="button"
            className="btn btn--sm"
            onClick={() => {
              const name = customDestName.trim();
              const url = customDestUrl.trim();
              if (!name || !/^https?:\/\//i.test(url)) {
                onShowToast(
                  l("Informe nome e endereço HTTP/HTTPS válido.", "Enter a valid name and HTTP/HTTPS URL."),
                );
                return;
              }
              onUpdateWorkspace(
                {
                  ...workspace,
                  customAiDestinations: [
                    ...workspace.customAiDestinations,
                    { id: `custom-${Date.now()}`, name, url },
                  ],
                },
                l(`Destino "${name}" adicionado.`, `Destination "${name}" added.`),
              );
              setCustomDestName("");
              setCustomDestUrl("");
            }}
          >
            {l("+ Adicionar destino personalizado", "+ Add custom destination")}
          </button>
        </div>
      </section>

      <section className="panel form-stack" aria-label={l("Arquitetura offline e custo zero", "Offline & zero-cost architecture")}>
        <div>
          <h2 className="panel-title">
            {l("Modo 100% local e gratuito", "100% local & free mode")}
          </h2>
          <p className="panel-desc">
            {l(
              "O Saturnus Actio monta, diagnostica e refina prompts diretamente no seu dispositivo — sem APIs pagas, sem login, sem chaves ocultas e sem servidores locais de IA.",
              "Saturnus Actio builds, diagnoses, and refines prompts directly on your device — with no paid APIs, no login, no hidden keys, and no local LLM servers required.",
            )}
          </p>
        </div>

        {workspace.deprecatedIntegrationsRemoved && (
          <div className="notice notice--warning" role="status">
            <span className="notice-title">
              {l(
                "Integrações descontinuadas removidas com segurança",
                "Deprecated integrations safely removed",
              )}
            </span>
            <span>
              {l(
                "Configurações antigas de conectores descontinuados foram desativadas e limpas durante a migração. Seus prompts, projetos e modelos foram preservados.",
                "Legacy deprecated connector settings were disabled and cleaned during migration. Your prompts, projects, and templates were preserved.",
              )}
            </span>
            <div style={{ marginTop: 8 }}>
              <button
                type="button"
                className="btn btn--sm"
                onClick={() =>
                  onUpdateWorkspace(
                    { ...workspace, deprecatedIntegrationsRemoved: false },
                    l("Aviso de migração dispensado.", "Migration notice dismissed."),
                  )
                }
              >
                {l("Entendi", "Dismiss")}
              </button>
            </div>
          </div>
        )}

        <div className="form-stack" style={{ gap: 10 }}>
          <div className="notice">
            <span className="notice-title">
              {l("Processamento determinístico offline", "Deterministic offline processing")}
            </span>
            <span>
              {l(
                "Estúdio conversacional, 14 domínios, diagnóstico estrutural e revisão de dados sensíveis rodam localmente sem rede.",
                "Conversational studio, 14 domains, structural diagnostics, and sensitive-data checks run locally without network access.",
              )}
            </span>
          </div>
          <div className="notice">
            <span className="notice-title">
              {l("Envio manual para o navegador", "Manual browser handoff")}
            </span>
            <span>
              {l(
                "Nenhum prompt é enviado automaticamente. O Saturnus copia o texto revisado para você colar no destino que escolher.",
                "No prompt is ever transmitted automatically. Saturnus copies the reviewed text so you can paste it into your chosen destination.",
              )}
            </span>
          </div>
          <div className="notice">
            <span className="notice-title">
              {l("Sem chaves de API nem conectores externos", "No API keys or external connectors")}
            </span>
            <span>
              {l(
                "Não há campos de token, credenciais pessoais ou endpoints locais ativos no aplicativo.",
                "There are no active token fields, personal credentials, or local endpoints in the app.",
              )}
            </span>
          </div>
        </div>

        <div className="notice">
          <span className="notice-title">
            {l("Compromisso de honestidade técnica", "Technical honesty commitment")}
          </span>
          <span>
            {l(
              "O Saturnus Actio nunca usa chaves ocultas, nunca envia dados em segundo plano e nunca finge respostas de modelos externos.",
              "Saturnus Actio never embeds hidden keys, never sends data in the background, and never fakes external model responses.",
            )}
          </span>
        </div>
      </section>
    </div>
  );
}
