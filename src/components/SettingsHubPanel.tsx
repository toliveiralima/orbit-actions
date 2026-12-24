import { Suspense, lazy, useEffect, useMemo, useState } from "react";
import type { DeveloperLanguage, OrbitConfigV1, PlatformCapabilities } from "../core/types";
import type { ImportPreviewResult, OrbitWorkspaceState } from "../core/workspaceStore";
import { AI_BROWSER_DESTINATIONS } from "../data/promptTemplates";
import { useLanguage } from "../locales/LanguageContext";
import { OrbitConfirmModal } from "./OrbitConfirmModal";
import type { SettingsHubSubArea } from "./OrbitSearchModal";
import { OrbitTabs } from "./OrbitTabs";

const AiIntegrationsTab = lazy(() =>
  import("./assistant/AiIntegrationsTab").then((m) => ({ default: m.AiIntegrationsTab })),
);
const GesturesTab = lazy(() =>
  import("./controls/GesturesTab").then((m) => ({ default: m.GesturesTab })),
);
const MouseKeyboardTab = lazy(() =>
  import("./controls/MouseKeyboardTab").then((m) => ({ default: m.MouseKeyboardTab })),
);
const OrbitDialTab = lazy(() =>
  import("./controls/OrbitDialTab").then((m) => ({ default: m.OrbitDialTab })),
);
const ProfilesTab = lazy(() =>
  import("./controls/ProfilesTab").then((m) => ({ default: m.ProfilesTab })),
);
const AccessibilityTab = lazy(() =>
  import("./settings/AccessibilityTab").then((m) => ({ default: m.AccessibilityTab })),
);
const PerformanceDiagnosticsTab = lazy(() =>
  import("./settings/PerformanceDiagnosticsTab").then((m) => ({
    default: m.PerformanceDiagnosticsTab,
  })),
);
const PrivacyTab = lazy(() =>
  import("./settings/PrivacyTab").then((m) => ({ default: m.PrivacyTab })),
);
const SystemBackupTab = lazy(() =>
  import("./settings/SystemBackupTab").then((m) => ({ default: m.SystemBackupTab })),
);
const AppearancePanel = lazy(() =>
  import("./AppearancePanel").then((m) => ({ default: m.AppearancePanel })),
);
const BrandExplorationLab = lazy(() =>
  import("./settings/BrandExplorationLab").then((m) => ({ default: m.BrandExplorationLab })),
);
const ClipboardToolsTab = lazy(() =>
  import("./settings/ClipboardToolsTab").then((m) => ({ default: m.ClipboardToolsTab })),
);
const AboutPanel = lazy(() => import("./AboutPanel").then((m) => ({ default: m.AboutPanel })));
const DeveloperPanel = lazy(() =>
  import("./DeveloperPanel").then((m) => ({ default: m.DeveloperPanel })),
);

interface SettingsHubPanelProps {
  config: OrbitConfigV1;
  workspace: OrbitWorkspaceState;
  capabilities: PlatformCapabilities;
  initialSubArea?: SettingsHubSubArea;
  searchQuery?: string;
  developerLanguage: DeveloperLanguage;
  onDeveloperLanguageChange: (lang: DeveloperLanguage) => void;
  onUpdateConfig: (next: OrbitConfigV1, notice?: string) => void;
  onUpdateWorkspace: (next: OrbitWorkspaceState, notice?: string, undoAction?: () => void) => void;
  onSelectProfile: (profileId: string) => void;
  onImportBackup: (preview: ImportPreviewResult) => void;
  onResetAllData: () => void;
  onOpenOnboarding: () => void;
}

interface SubAreaMeta {
  id: SettingsHubSubArea;
  labelPt: string;
  labelEn: string;
  keywords: string;
}

const SETTINGS_SUBAREAS: readonly SubAreaMeta[] = [
  { id: "general", labelPt: "Geral", labelEn: "General", keywords: "idioma windows onboarding clipboard area transferencia ferramentas calculadora" },
  { id: "controls", labelPt: "Mouse e teclado", labelEn: "Mouse & keyboard", keywords: "atalho global clique segurar botao perfis perfil troca automatica" },
  { id: "gestures", labelPt: "Gestos", labelEn: "Gestures", keywords: "direcoes gesto arrastar treinar" },
  { id: "dial", labelPt: "Saturnus Ring", labelEn: "Saturnus Ring", keywords: "dial saturnus ring controle giratorio roda volume zoom abas brilho" },
  { id: "appearance", labelPt: "Aparência", labelEn: "Appearance", keywords: "tema lunar alchemy claro contraste tamanho anel marca saturno brand lab" },
  { id: "accessibility", labelPt: "Acessibilidade", labelEn: "Accessibility", keywords: "wcag contraste canhoto dwell permanencia escala texto movimento reduzido learn" },
  { id: "integrations", labelPt: "Integrações", labelEn: "Integrations", keywords: "ia chatgpt gemini claude copilot perplexity aistudio navegador" },
  { id: "privacy", labelPt: "Privacidade", labelEn: "Privacy", keywords: "modo privado private historico apps excluidos limpar dados" },
  { id: "backup", labelPt: "Backup", labelEn: "Backup", keywords: "exportar importar json restaurar" },
  { id: "performance", labelPt: "Desempenho", labelEn: "Performance", keywords: "leve celeron ram suspender animacoes" },
  { id: "diagnostics", labelPt: "Diagnóstico", labelEn: "Diagnostics", keywords: "tauri web preview validacao anel capacidades" },
  { id: "about", labelPt: "Sobre", labelEn: "About", keywords: "licenca apache open source gratuito versao" },
  { id: "developer", labelPt: "Desenvolvedor", labelEn: "Developer", keywords: "autoria creditos links oficiais github" },
];

export function SettingsHubPanel({
  config,
  workspace,
  capabilities,
  initialSubArea = "general",
  searchQuery = "",
  developerLanguage,
  onDeveloperLanguageChange,
  onUpdateConfig,
  onUpdateWorkspace,
  onSelectProfile,
  onImportBackup,
  onResetAllData,
  onOpenOnboarding,
}: SettingsHubPanelProps) {
  const { l } = useLanguage();
  const [subArea, setSubArea] = useState<SettingsHubSubArea>(initialSubArea);
  const [generalTab, setGeneralTab] = useState<"system" | "clipboard">("system");
  const [controlsTab, setControlsTab] = useState<"triggers" | "profiles">("triggers");
  const [appearanceTab, setAppearanceTab] = useState<"themes" | "brand-lab">("themes");
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);
  const [integrationsToast, setIntegrationsToast] = useState<string | null>(null);

  useEffect(() => {
    setSubArea(initialSubArea);
  }, [initialSubArea]);

  const filteredAreas = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return SETTINGS_SUBAREAS;
    return SETTINGS_SUBAREAS.filter(
      (item) =>
        item.labelPt.toLowerCase().includes(q) ||
        item.labelEn.toLowerCase().includes(q) ||
        item.keywords.includes(q),
    );
  }, [searchQuery]);

  useEffect(() => {
    if (filteredAreas.length > 0 && !filteredAreas.some((a) => a.id === subArea)) {
      setSubArea(filteredAreas[0].id);
    }
  }, [filteredAreas, subArea]);

  const allDestinations = useMemo(
    () => [
      ...AI_BROWSER_DESTINATIONS,
      ...workspace.customAiDestinations.map((d) => ({
        ...d,
        note: l("Destino personalizado adicionado por você.", "Custom destination added by you."),
        custom: true,
      })),
    ],
    [workspace.customAiDestinations, l],
  );

  const selectedDestination =
    allDestinations.find((d) => d.id === workspace.preferredAiDestinationId) ?? allDestinations[0];

  const showIntegrationsToast = (msg: string) => {
    setIntegrationsToast(msg);
    window.setTimeout(() => setIntegrationsToast(null), 3200);
  };

  const fallback = (
    <div className="panel" role="status" aria-live="polite" style={{ padding: 24 }}>
      <p className="panel-desc" style={{ margin: 0 }}>
        {l("Carregando painel...", "Loading panel...")}
      </p>
    </div>
  );

  return (
    <div className="settings-hub-grid">
      <nav
        className="settings-hub-nav"
        aria-label={l("Seções de Configurações", "Settings sections")}
      >
        {filteredAreas.length === 0 ? (
          <div className="notice" style={{ fontSize: 12 }}>
            <span className="notice-title">{l("Nada encontrado", "No matches")}</span>
            <span>{l("Limpe a busca no topo para ver as 13 áreas.", "Clear top search to see all 13 areas.")}</span>
          </div>
        ) : (
          filteredAreas.map((item) => (
            <button
              key={item.id}
              type="button"
              className="settings-hub-nav-btn"
              aria-current={subArea === item.id ? "page" : undefined}
              onClick={() => setSubArea(item.id)}
            >
              <span>{l(item.labelPt, item.labelEn)}</span>
            </button>
          ))
        )}
      </nav>

      <div className="form-stack" style={{ minWidth: 0 }}>
        <Suspense fallback={fallback}>
          {subArea === "general" && (
            <div className="form-stack">
              <OrbitTabs
                ariaLabel={l("Opções gerais", "General options")}
                activeId={generalTab}
                onSelect={setGeneralTab}
                items={[
                  { id: "system", label: l("Sistema e Idioma", "System & Language") },
                  { id: "clipboard", label: l("Área de transferência e Ferramentas", "Clipboard & Quick Tools") },
                ]}
              />
              {generalTab === "system" ? (
                <SystemBackupTab
                  config={config}
                  workspace={workspace}
                  onUpdateConfig={onUpdateConfig}
                  onUpdateWorkspace={onUpdateWorkspace}
                  onImportBackup={onImportBackup}
                  onOpenOnboarding={onOpenOnboarding}
                />
              ) : (
                <ClipboardToolsTab workspace={workspace} onUpdateWorkspace={onUpdateWorkspace} />
              )}
            </div>
          )}

          {subArea === "controls" && (
            <div className="form-stack">
              <OrbitTabs
                ariaLabel={l("Controles e perfis", "Controls and profiles")}
                activeId={controlsTab}
                onSelect={setControlsTab}
                items={[
                  { id: "triggers", label: l("Mouse e Teclado", "Mouse & Keyboard") },
                  {
                    id: "profiles",
                    label: l(
                      `Perfis por aplicativo (${workspace.profiles.length})`,
                      `App profiles (${workspace.profiles.length})`,
                    ),
                  },
                ]}
              />
              {controlsTab === "triggers" ? (
                <MouseKeyboardTab
                  config={config}
                  workspace={workspace}
                  capabilities={capabilities}
                  onUpdateConfig={onUpdateConfig}
                  onUpdateWorkspace={onUpdateWorkspace}
                  onOpenPrivacy={() => setSubArea("privacy")}
                />
              ) : (
                <ProfilesTab
                  config={config}
                  workspace={workspace}
                  onUpdateWorkspace={onUpdateWorkspace}
                  onSelectProfile={onSelectProfile}
                />
              )}
            </div>
          )}

          {subArea === "gestures" && (
            <GesturesTab
              config={config}
              workspace={workspace}
              onUpdateWorkspace={onUpdateWorkspace}
            />
          )}

          {subArea === "dial" && (
            <OrbitDialTab workspace={workspace} onUpdateWorkspace={onUpdateWorkspace} />
          )}

          {subArea === "appearance" && (
            <div className="form-stack">
              <OrbitTabs
                ariaLabel={l("Aparência e exploração de marca", "Appearance and brand exploration")}
                activeId={appearanceTab}
                onSelect={setAppearanceTab}
                items={[
                  { id: "themes", label: l("Temas e Anel", "Themes & Ring") },
                  {
                    id: "brand-lab",
                    label: l("Exploração visual da marca (5 propostas)", "Brand Exploration Lab (5 proposals)"),
                  },
                ]}
              />
              {appearanceTab === "themes" ? (
                <AppearancePanel
                  config={config}
                  workspace={workspace}
                  onUpdateConfig={onUpdateConfig}
                  onUpdateWorkspace={onUpdateWorkspace}
                />
              ) : (
                <BrandExplorationLab />
              )}
            </div>
          )}

          {subArea === "accessibility" && (
            <AccessibilityTab
              config={config}
              workspace={workspace}
              onUpdateConfig={onUpdateConfig}
              onUpdateWorkspace={onUpdateWorkspace}
            />
          )}

          {subArea === "integrations" && (
            <div className="form-stack">
              {integrationsToast && (
                <div className="notice notice--success" role="status">
                  <span className="notice-title">{integrationsToast}</span>
                </div>
              )}
              <AiIntegrationsTab
                workspace={workspace}
                allDestinations={allDestinations}
                selectedDestination={selectedDestination}
                activePromptText=""
                onUpdateWorkspace={onUpdateWorkspace}
                onOpenInAiBrowser={() =>
                  showIntegrationsToast(
                    l(
                      `Destino padrão pronto: ${selectedDestination.name}. Abra o Assistente para enviar um prompt.`,
                      `Default destination ready: ${selectedDestination.name}. Open Assistant to send a prompt.`,
                    ),
                  )
                }
                onShowToast={showIntegrationsToast}
              />
            </div>
          )}

          {subArea === "privacy" && (
            <PrivacyTab
              workspace={workspace}
              capabilities={capabilities}
              onUpdateWorkspace={onUpdateWorkspace}
              onRequestDeleteAll={() => setConfirmDeleteAll(true)}
            />
          )}

          {subArea === "backup" && (
            <SystemBackupTab
              config={config}
              workspace={workspace}
              onUpdateConfig={onUpdateConfig}
              onUpdateWorkspace={onUpdateWorkspace}
              onImportBackup={onImportBackup}
              onOpenOnboarding={onOpenOnboarding}
            />
          )}

          {subArea === "performance" && (
            <PerformanceDiagnosticsTab
              mode="performance"
              config={config}
              workspace={workspace}
              capabilities={capabilities}
              onUpdateConfig={onUpdateConfig}
              onUpdateWorkspace={onUpdateWorkspace}
            />
          )}

          {subArea === "diagnostics" && (
            <PerformanceDiagnosticsTab
              mode="diagnostics"
              config={config}
              workspace={workspace}
              capabilities={capabilities}
              onUpdateConfig={onUpdateConfig}
              onUpdateWorkspace={onUpdateWorkspace}
            />
          )}

          {subArea === "about" && <AboutPanel />}

          {subArea === "developer" && (
            <DeveloperPanel
              language={developerLanguage}
              onLanguageChange={onDeveloperLanguageChange}
            />
          )}
        </Suspense>
      </div>

      <OrbitConfirmModal
        open={confirmDeleteAll}
        tone="danger"
        title={l("Excluir todos os dados locais?", "Delete all local data?")}
        description={l(
          "Todos os anéis personalizados, perfis, automações, trechos e preferências voltarão para os padrões neutros. Esta ação não pode ser desfeita.",
          "All custom rings, profiles, automations, snippets, and preferences will reset to neutral defaults. This action cannot be undone.",
        )}
        confirmLabel={l("Confirmar exclusão", "Confirm deletion")}
        cancelLabel={l("Cancelar", "Cancel")}
        onConfirm={() => {
          onResetAllData();
          setConfirmDeleteAll(false);
        }}
        onCancel={() => setConfirmDeleteAll(false)}
      />
    </div>
  );
}
