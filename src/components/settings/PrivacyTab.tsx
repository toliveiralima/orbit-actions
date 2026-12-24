import { useState } from "react";
import type { PlatformCapabilities } from "../../core/types";
import type { OrbitWorkspaceState } from "../../core/workspaceStore";
import { useLanguage } from "../../locales/LanguageContext";

interface PrivacyTabProps {
  workspace: OrbitWorkspaceState;
  capabilities: PlatformCapabilities;
  onUpdateWorkspace: (next: OrbitWorkspaceState, notice?: string) => void;
  onRequestDeleteAll: () => void;
}

export function PrivacyTab({
  workspace,
  capabilities,
  onUpdateWorkspace,
  onRequestDeleteAll,
}: PrivacyTabProps) {
  const { l } = useLanguage();
  const [newExcludedApp, setNewExcludedApp] = useState("");
  const privacy = workspace.privacy;

  const updatePrivacy = (patch: Partial<OrbitWorkspaceState["privacy"]>, notice?: string) => {
    onUpdateWorkspace(
      { ...workspace, privacy: { ...privacy, ...patch } },
      notice ?? l("Preferência de privacidade atualizada.", "Privacy setting updated."),
    );
  };

  const togglePrivateMode = () => {
    const nextPrivate = !privacy.privateMode;
    onUpdateWorkspace(
      {
        ...workspace,
        privacy: {
          ...privacy,
          privateMode: nextPrivate,
        },
        ...(nextPrivate
          ? {
              promptHistory: [],
              clipboardHistory: [],
            }
          : {}),
      },
      nextPrivate
        ? l(
            "Saturnus Private ativado: históricos, estatísticas e envios externos suspensos.",
            "Saturnus Private enabled: histories, insights, and external sharing suspended.",
          )
        : l("Saturnus Private desativado.", "Saturnus Private disabled."),
    );
  };

  return (
    <div className="form-stack">
      {/* V5.0 Section 02: Non-destructive local review if legacy auto-seeded defaults were detected */}
      {workspace.legacyReviewPending && (
        <div className="notice notice--warning" role="status">
          <span className="notice-title">
            {l(
              "Revisão opcional de dados de uma versão anterior",
              "Optional review of items from an earlier version",
            )}
          </span>
          <span>
            {l(
              "Suas configurações existentes foram preservadas. Se desejar, você pode limpar exemplos herdados mantendo seu anel personalizado intacto.",
              "Your existing settings were preserved. If you prefer, you can dismiss this check after reviewing your saved flows and snippets.",
            )}
          </span>
          <div className="ring-reorder-group" style={{ marginTop: 8 }}>
            <button
              type="button"
              className="btn btn--sm"
              onClick={() =>
                onUpdateWorkspace(
                  { ...workspace, legacyReviewPending: false },
                  l("Revisão concluída — suas configurações foram mantidas.", "Review dismissed — your settings were kept."),
                )
              }
            >
              {l("Manter minhas configurações", "Keep my settings")}
            </button>
          </div>
        </div>
      )}

      {/* Saturnus Private Master Switch */}
      <section
        className="panel form-stack"
        aria-label={l("Saturnus Private — Modo privado", "Saturnus Private mode")}
      >
        <div className="toggle-row" style={{ paddingTop: 0, paddingBottom: 0 }}>
          <div className="toggle-copy">
            <span className="toggle-title" id="privacy-tab-toggle-1">
              {l("Saturnus Private (Modo privado)", "Saturnus Private mode")}
            </span>
            <span className="toggle-desc">
              {l(
                "Suspende históricos, estatísticas, sugestões por uso, compartilhamento externo pelo app e gravação de textos temporários.",
                "Suspends histories, insights, usage-based suggestions, external sharing from the app, and temporary text persistence.",
              )}
            </span>
          </div>
          <button
            type="button"
            role="switch"
            aria-labelledby="privacy-tab-toggle-1"
            className="switch"
            aria-checked={privacy.privateMode}
            onClick={togglePrivateMode}
          >
            <span className="switch-thumb" />
          </button>
        </div>

        <div className="notice">
          <span className="notice-title">
            {l("Limites transparentes do modo privado", "Honest boundaries of private mode")}
          </span>
          <span>
            {l(
              "O Saturnus Private controla exclusivamente os buffers, históricos e integrações internas do Saturnus Actio. Ele não apaga nem controla o histórico próprio do Windows ou de aplicativos externos.",
              "Saturnus Private governs only Saturnus Actio's internal buffers, histories, and handoffs. It cannot erase or control Windows clipboard history or external apps.",
            )}
          </span>
        </div>
      </section>

      <div className="split-grid">
        <section
          className="panel form-stack"
          aria-label={l("Controles de privacidade local-first", "Local-first privacy controls")}
        >
          <div>
            <h2 className="panel-title">{l("Controle de dados locais", "Local data controls")}</h2>
            <p className="panel-desc">
              {l(
                "Padrões seguros: nenhum histórico é gravado e nenhum texto sai do dispositivo sem sua ação explícita.",
                "Safe defaults: no history is stored and no text leaves your device without explicit action.",
              )}
            </p>
          </div>

          <div className="toggle-row">
            <div className="toggle-copy">
              <span className="toggle-title" id="privacy-tab-toggle-2">{l("Histórico de prompts", "Prompt history")}</span>
              <span className="toggle-desc">
                {l(
                  "Desativado por padrão. Salva localmente os prompts copiados para revisão posterior.",
                  "Off by default. Locally stores copied prompts for later review.",
                )}
              </span>
            </div>
            <button
              type="button"
              role="switch"
            aria-labelledby="privacy-tab-toggle-2"
              className="switch"
              disabled={privacy.privateMode}
              aria-checked={!privacy.privateMode && privacy.savePromptHistory}
              onClick={() => updatePrivacy({ savePromptHistory: !privacy.savePromptHistory })}
            >
              <span className="switch-thumb" />
            </button>
          </div>

          <div className="toggle-row">
            <div className="toggle-copy">
              <span className="toggle-title" id="privacy-tab-toggle-3">
                {l(
                  "Histórico local da área de transferência (opt-in)",
                  "Local clipboard history (opt-in)",
                )}
              </span>
              <span className="toggle-desc">
                {l(
                  "Desativado por padrão. Nunca monitora senhas ou área de transferência em segundo plano.",
                  "Off by default. Never monitors passwords or clipboard in the background.",
                )}
              </span>
            </div>
            <button
              type="button"
              role="switch"
            aria-labelledby="privacy-tab-toggle-3"
              className="switch"
              disabled={privacy.privateMode}
              aria-checked={!privacy.privateMode && privacy.saveClipboardHistory}
              onClick={() =>
                updatePrivacy({ saveClipboardHistory: !privacy.saveClipboardHistory })
              }
            >
              <span className="switch-thumb" />
            </button>
          </div>

          <div className="toggle-row">
            <div className="toggle-copy">
              <span className="toggle-title" id="privacy-tab-toggle-4">
                {l(
                  "Uso de texto selecionado apenas sob demanda",
                  "Use selected text only on demand",
                )}
              </span>
              <span className="toggle-desc">
                {l(
                  "O Assistente só lê conteúdo quando você fornece manualmente ou solicita explicitamente.",
                  "Assistant only reads content when you paste it manually or explicitly request it.",
                )}
              </span>
            </div>
            <button
              type="button"
              role="switch"
            aria-labelledby="privacy-tab-toggle-4"
              className="switch"
              aria-checked={privacy.useSelectionOnDemandOnly}
              onClick={() =>
                updatePrivacy({ useSelectionOnDemandOnly: !privacy.useSelectionOnDemandOnly })
              }
            >
              <span className="switch-thumb" />
            </button>
          </div>

          <div className="toggle-row">
            <div className="toggle-copy">
              <span className="toggle-title" id="privacy-tab-toggle-5">
                {l(
                  "Revisar antes de enviar para serviços externos",
                  "Review before sharing with external services",
                )}
              </span>
              <span className="toggle-desc">
                {l(
                  "Exibe prévia editável e alerta de dados sensíveis antes de copiar ou abrir uma IA no navegador.",
                  "Shows an editable preview and sensitive-data alert before copying or opening an AI site.",
                )}
              </span>
            </div>
            <button
              type="button"
              role="switch"
            aria-labelledby="privacy-tab-toggle-5"
              className="switch"
              aria-checked={privacy.reviewBeforeSharing}
              onClick={() => updatePrivacy({ reviewBeforeSharing: !privacy.reviewBeforeSharing })}
            >
              <span className="switch-thumb" />
            </button>
          </div>

          <div className="toggle-row">
            <div className="toggle-copy">
              <span className="toggle-title" id="privacy-tab-toggle-6">
                {l("Estatísticas locais (zero envio externo)", "Local insights (zero external sending)")}
              </span>
              <span className="toggle-desc">
                {l(
                  "Desativado por padrão. Conta apenas neste dispositivo quantos prompts e simulações você usou.",
                  "Off by default. Counts prompt and simulation usage strictly on this device.",
                )}
              </span>
            </div>
            <button
              type="button"
              role="switch"
            aria-labelledby="privacy-tab-toggle-6"
              className="switch"
              disabled={privacy.privateMode}
              aria-checked={!privacy.privateMode && privacy.localInsightsEnabled}
              onClick={() =>
                updatePrivacy({ localInsightsEnabled: !privacy.localInsightsEnabled })
              }
            >
              <span className="switch-thumb" />
            </button>
          </div>
        </section>

        <div className="form-stack">
          <section className="panel form-stack" aria-label={l("Aplicativos excluídos", "Excluded apps")}>
            <div>
              <h2 className="panel-title">{l("Aplicativos excluídos", "Excluded applications")}</h2>
              <p className="panel-desc">
                {l(
                  "Apps onde o Saturnus Actio não intercepta gestos nem ativa menus (ex.: cofres de senha ou jogos).",
                  "Apps where Saturnus Actio never intercepts gestures or opens menus (e.g. password managers or games).",
                )}
              </p>
            </div>

            <div className="ring-reorder-group">
              <input
                id="privacy-tab-field-1"
                className="input input--mono"
                style={{ flex: 1 }}
                aria-label={l("Executável para excluir", "Executable to exclude")}
                placeholder={l("Ex.: gerenciador-senhas.exe", "e.g. password-manager.exe")}
                value={newExcludedApp}
                onChange={(e) => setNewExcludedApp(e.target.value)}
              />
              <button
                type="button"
                className="btn btn--sm"
                onClick={() => {
                  const exe = newExcludedApp.trim();
                  if (!exe || privacy.excludedApps.includes(exe)) return;
                  updatePrivacy(
                    { excludedApps: [...privacy.excludedApps, exe] },
                    l(`${exe} adicionado à lista de exclusão.`, `${exe} added to exclusion list.`),
                  );
                  setNewExcludedApp("");
                }}
              >
                {l("+ Adicionar", "+ Add")}
              </button>
            </div>

            {privacy.excludedApps.length === 0 ? (
              <p className="field-hint">
                {l(
                  "Nenhum aplicativo excluído cadastrado ainda.",
                  "No excluded applications configured yet.",
                )}
              </p>
            ) : (
              <div className="item-list">
                {privacy.excludedApps.map((app) => (
                  <div key={app} className="item-row">
                    <span className="mono-tabular" style={{ fontSize: 13 }}>
                      {app}
                    </span>
                    <button
                      type="button"
                      className="btn btn--ghost btn--sm"
                      onClick={() =>
                        updatePrivacy({
                          excludedApps: privacy.excludedApps.filter((a) => a !== app),
                        })
                      }
                    >
                      {l("Remover", "Remove")}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section
            className="panel form-stack"
            aria-label={l("Limpeza de dados", "Data cleanup")}
          >
            <h2 className="panel-title">
              {l("Limpeza de buffers e dados locais", "Buffer & local data cleanup")}
            </h2>
            <div className="meta-inline meta-inline--spaced mono-tabular">
              <span>
                {l("Histórico de prompts", "Prompt history")}: {workspace.promptHistory.length}
              </span>
              <span>
                {l("Histórico transferência", "Clipboard history")}: {workspace.clipboardHistory.length}
              </span>
              <span>Runtime: {capabilities.runtime}</span>
            </div>

            <div className="ring-reorder-group">
              <button
                type="button"
                className="btn btn--sm"
                onClick={() =>
                  onUpdateWorkspace(
                    { ...workspace, promptHistory: [], clipboardHistory: [] },
                    l("Buffers temporários e históricos locais limpos.", "Temporary buffers and local histories cleared."),
                  )
                }
              >
                {l("Limpar buffers e históricos", "Clear buffers & histories")}
              </button>
              <button
                type="button"
                className="btn btn--danger btn--sm"
                onClick={onRequestDeleteAll}
              >
                {l("Excluir todos os dados locais", "Delete all local data")}
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
