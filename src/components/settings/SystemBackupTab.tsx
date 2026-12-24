import { useRef, useState } from "react";
import type { OrbitConfigV1 } from "../../core/types";
import {
  buildSafeExportPayload,
  previewImportedBackup,
  type ImportPreviewResult,
  type OrbitWorkspaceState,
} from "../../core/workspaceStore";
import { useLanguage } from "../../locales/LanguageContext";
import { OrbitConfirmModal } from "../OrbitConfirmModal";

interface SystemBackupTabProps {
  config: OrbitConfigV1;
  workspace: OrbitWorkspaceState;
  onUpdateConfig: (next: OrbitConfigV1, notice?: string) => void;
  onUpdateWorkspace: (next: OrbitWorkspaceState, notice?: string) => void;
  onImportBackup: (preview: ImportPreviewResult) => void;
  onOpenOnboarding: () => void;
}

export function SystemBackupTab({
  config,
  workspace,
  onUpdateConfig,
  onUpdateWorkspace,
  onImportBackup,
  onOpenOnboarding,
}: SystemBackupTabProps) {
  const { l } = useLanguage();
  const [importJsonText, setImportJsonText] = useState("");
  const [importPreview, setImportPreview] = useState<ImportPreviewResult | null>(null);
  const [confirmApply, setConfirmApply] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleExportJson = () => {
    const json = buildSafeExportPayload(config, workspace);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "saturnus-actio-backup.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const loadBackupFile = (file: File) => {
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === "string" ? reader.result : "";
      setImportJsonText(content);
      setImportPreview(previewImportedBackup(content));
    };
    reader.onerror = () => {
      setImportPreview({
        valid: false,
        error: l("Não foi possível ler o arquivo selecionado.", "Could not read selected file."),
      });
    };
    reader.readAsText(file);
  };

  return (
    <div className="split-grid">
      <section
        className="panel form-stack"
        aria-label={l("Idioma e comportamento do sistema", "Language and system behavior")}
      >
        <h2 className="panel-title">{l("Sistema e Idioma", "System & Language")}</h2>

        <div className="field">
          <span className="field-label">{l("Idioma da interface", "Interface language")}</span>
          <div
            className="segmented"
            role="group"
            aria-label={l("Selecionar idioma da interface", "Select interface language")}
          >
            <button
              type="button"
              className="segmented-btn"
              aria-pressed={workspace.language === "pt-BR"}
              onClick={() =>
                onUpdateWorkspace(
                  { ...workspace, language: "pt-BR" },
                  "Idioma: Português (Brasil).",
                )
              }
            >
              Português (BR)
            </button>
            <button
              type="button"
              className="segmented-btn"
              aria-pressed={workspace.language === "en-US"}
              onClick={() =>
                onUpdateWorkspace(
                  { ...workspace, language: "en-US" },
                  "Language: English (US).",
                )
              }
            >
              English (US)
            </button>
          </div>
        </div>

        <div className="toggle-row">
          <div className="toggle-copy">
            <span className="toggle-title" id="system-backup-tab-toggle-1">{l("Iniciar com o Windows", "Start with Windows")}</span>
            <span className="toggle-desc">
              {l(
                "Inicia discretamente na bandeja do sistema ao entrar na conta do Windows.",
                "Starts quietly in the Windows system tray on login.",
              )}
            </span>
          </div>
          <button
            type="button"
            role="switch"
            aria-labelledby="system-backup-tab-toggle-1"
            className="switch"
            aria-checked={config.preferences.startWithWindows}
            onClick={() =>
              onUpdateConfig({
                ...config,
                preferences: {
                  ...config.preferences,
                  startWithWindows: !config.preferences.startWithWindows,
                },
              })
            }
          >
            <span className="switch-thumb" />
          </button>
        </div>

        <div className="ring-reorder-group">
          <button type="button" className="btn btn--sm" onClick={onOpenOnboarding}>
            {l("Reabrir guia de primeiro acesso", "Reopen getting-started guide")}
          </button>
        </div>
      </section>

      <section
        className="panel form-stack"
        aria-label={l("Exportação e importação JSON", "JSON export and import")}
      >
        <div>
          <h2 className="panel-title">{l("Backup portável em JSON", "Portable JSON backup")}</h2>
          <p className="panel-desc">
            {l(
              "Exporta anéis, perfis, comandos personalizados, snapshots, automações e temas removendo históricos sensíveis.",
              "Exports rings, profiles, custom commands, snapshots, automations, and themes while stripping sensitive histories.",
            )}
          </p>
        </div>

        <div className="ring-reorder-group">
          <button type="button" className="btn btn--primary btn--sm" onClick={handleExportJson}>
            {l("Exportar backup JSON", "Export JSON backup")}
          </button>
          <button
            type="button"
            className="btn btn--sm"
            onClick={() => fileInputRef.current?.click()}
          >
            {l("Carregar arquivo .json", "Upload .json file")}
          </button>
          <input
            id="system-backup-tab-field-1"
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            style={{ display: "none" }}
            aria-label={l("Selecionar arquivo de backup JSON", "Select JSON backup file")}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) loadBackupFile(file);
              e.target.value = "";
            }}
          />
        </div>

        <div
          className="backup-dropzone"
          data-drag-active={dragActive ? "true" : "false"}
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragActive(false);
            const file = e.dataTransfer.files?.[0];
            if (file) loadBackupFile(file);
          }}
        >
          <span>
            {fileName
              ? l(`Arquivo carregado: ${fileName}`, `Loaded file: ${fileName}`)
              : l(
                  "Arraste um arquivo saturnus-actio-backup.json (ou orbit-actions-backup.json legado) aqui ou cole o conteúdo abaixo.",
                  "Drop a saturnus-actio-backup.json file (or legacy orbit-actions-backup.json) here or paste its contents below.",
                )}
          </span>
        </div>

        <div className="field">
          <label className="field-label" htmlFor="import-json-area">
            {l("Importar backup JSON (com prévia)", "Import JSON backup (with preview)")}
          </label>
          <textarea
            id="import-json-area"
            className="textarea textarea--mono"
            placeholder={l(
              'Cole aqui o conteúdo de "saturnus-actio-backup.json" ou backup legado...',
              'Paste the contents of "saturnus-actio-backup.json" or legacy backup here...',
            )}
            value={importJsonText}
            onChange={(e) => {
              setImportJsonText(e.target.value);
              setImportPreview(null);
              setFileName(null);
            }}
          />
        </div>

        <div className="ring-reorder-group">
          <button
            type="button"
            className="btn btn--sm"
            disabled={!importJsonText.trim()}
            onClick={() => setImportPreview(previewImportedBackup(importJsonText))}
          >
            {l("Validar e pré-visualizar", "Validate & preview")}
          </button>
        </div>

        {importPreview && (
          <div className={`notice ${importPreview.valid ? "notice--success" : "notice--error"}`}>
            <span className="notice-title">
              {importPreview.valid
                ? l("Backup válido pronto para aplicar", "Valid backup ready to apply")
                : l("Backup inválido", "Invalid backup")}
            </span>
            <span>
              {importPreview.valid
                ? `${importPreview.profileCount ?? 0} ${l("perfis", "profiles")} · ${
                    importPreview.automationCount ?? 0
                  } ${l("automações", "automations")} · ${
                    importPreview.workspaceCount ?? 0
                  } ${l("ambientes", "workspaces")} · ${
                    importPreview.customActionCount ?? 0
                  } ${l("comandos", "commands")} · ${
                    importPreview.snapshotCount ?? 0
                  } snapshots${
                    importPreview.deprecatedIntegrationsDetected
                      ? l(
                          " · conectores descontinuados serão removidos na importação",
                          " · deprecated connectors will be removed on import",
                        )
                      : ""
                  }`
                : importPreview.error}
            </span>
            {importPreview.valid && (
              <div style={{ marginTop: 8 }}>
                <button
                  type="button"
                  className="btn btn--primary btn--sm"
                  onClick={() => setConfirmApply(true)}
                >
                  {l("Aplicar backup agora...", "Apply backup now...")}
                </button>
              </div>
            )}
          </div>
        )}
      </section>

      <OrbitConfirmModal
        open={confirmApply && Boolean(importPreview?.valid)}
        title={l("Aplicar backup JSON?", "Apply JSON backup?")}
        description={l(
          "Um snapshot local do anel atual será salvo automaticamente antes da importação. Você também poderá desfazer imediatamente pelo aviso.",
          "A local snapshot of your current ring will be saved automatically before importing. You can also undo immediately from the notice.",
        )}
        confirmLabel={l("Aplicar backup", "Apply backup")}
        cancelLabel={l("Cancelar", "Cancel")}
        onConfirm={() => {
          if (importPreview) {
            onImportBackup(importPreview);
          }
          setConfirmApply(false);
          setImportPreview(null);
          setImportJsonText("");
          setFileName(null);
        }}
        onCancel={() => setConfirmApply(false)}
      />
    </div>
  );
}
