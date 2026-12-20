import { useId, useMemo, useRef, useState } from "react";
import { processCustomIconFile } from "../core/customIcon";
import type { ActionIconId } from "../core/types";
import { AVAILABLE_ACTION_ICONS, ActionIcon } from "./ActionIcon";
import { useLanguage } from "../locales/LanguageContext";

interface IconPickerProps {
  selectedIcon: ActionIconId;
  customIconDataUrl?: string;
  customIconName?: string;
  compact?: boolean;
  onSelectBuiltIn: (iconId: ActionIconId) => void;
  onUploadCustomIcon: (dataUrl: string, fileName: string) => void;
  onClearCustomIcon: () => void;
}

export function IconPicker({
  selectedIcon,
  customIconDataUrl,
  customIconName,
  compact = false,
  onSelectBuiltIn,
  onUploadCustomIcon,
  onClearCustomIcon,
}: IconPickerProps) {
  const { l } = useLanguage();
  const [query, setQuery] = useState("");
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [expanded, setExpanded] = useState(!compact);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const searchInputId = useId();
  const fileInputId = useId();

  const builtInIcons = useMemo(
    () => AVAILABLE_ACTION_ICONS.filter((item) => item.id !== "empty"),
    [],
  );

  const filteredIcons = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return builtInIcons;
    return builtInIcons.filter(
      (item) =>
        item.label.toLowerCase().includes(normalized) ||
        item.id.toLowerCase().includes(normalized) ||
        item.keywords.toLowerCase().includes(normalized),
    );
  }, [builtInIcons, query]);

  const activeBuiltInLabel =
    builtInIcons.find((item) => item.id === selectedIcon)?.label ??
    l("Ícone padrão", "Default icon");

  const hasCustomIcon = Boolean(customIconDataUrl);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setIsProcessing(true);
    setUploadError(null);
    try {
      const result = await processCustomIconFile(file);
      if (!result.ok || !result.dataUrl) {
        setUploadError(
          result.error ?? l("Não foi possível carregar este ícone.", "Could not load this icon."),
        );
        return;
      }
      onUploadCustomIcon(result.dataUrl, result.name ?? "custom-icon");
    } finally {
      setIsProcessing(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  return (
    <div className="field">
      <div className="ring-stage-actions">
        <span className="field-label">{l("Ícone do slot", "Slot icon")}</span>
        <span className="field-hint">
          {hasCustomIcon
            ? l("Personalizado ativo", "Custom icon active")
            : l(
                `Biblioteca local (${builtInIcons.length})`,
                `Local library (${builtInIcons.length})`,
              )}
        </span>
      </div>

      <div
        className="icon-picker-box"
        data-dragging={isDraggingOver ? "true" : undefined}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDraggingOver(true);
        }}
        onDragLeave={() => setIsDraggingOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDraggingOver(false);
          const dropped = e.dataTransfer.files?.[0];
          void handleFile(dropped);
        }}
      >
        {/* Active Icon Preview & Custom Upload Controls */}
        <div className="icon-picker-header">
          <div className="icon-picker-current">
            <div className="icon-picker-preview" data-testid="selected-icon-preview">
              <ActionIcon
                id={selectedIcon}
                customIconDataUrl={customIconDataUrl}
                size={22}
              />
            </div>
            <div className="icon-picker-meta">
              <span className="icon-picker-name" data-testid="selected-icon-name">
                {hasCustomIcon
                  ? customIconName || l("Ícone personalizado", "Custom icon")
                  : activeBuiltInLabel}
              </span>
              <span className="field-hint">
                {hasCustomIcon
                  ? l("Imagem local validada", "Validated local image")
                  : l(
                      "PNG, SVG, WebP, JPG ou ICO (até 256 KB)",
                      "PNG, SVG, WebP, JPG, or ICO (up to 256 KB)",
                    )}
              </span>
            </div>
          </div>

          <div className="icon-picker-actions">
            {compact && (
              <button
                type="button"
                className="btn btn--sm"
                aria-expanded={expanded}
                onClick={() => setExpanded((open) => !open)}
              >
                {expanded ? l("Ocultar", "Hide") : l("Trocar ícone", "Change icon")}
              </button>
            )}
            <input
              ref={fileInputRef}
              id={fileInputId}
              type="file"
              accept=".png,.svg,.webp,.jpg,.jpeg,.ico,image/png,image/svg+xml,image/webp,image/jpeg,image/x-icon"
              className="sr-only-input"
              aria-label={l("Carregar arquivo de ícone personalizado", "Upload custom icon file")}
              onChange={(e) => {
                void handleFile(e.target.files?.[0]);
              }}
            />
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              disabled={isProcessing}
              onClick={() => fileInputRef.current?.click()}
            >
              {isProcessing
                ? l("Validando...", "Validating...")
                : hasCustomIcon
                  ? l("Trocar imagem", "Replace image")
                  : l("Carregar", "Upload")}
            </button>
            {hasCustomIcon && (
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => {
                  setUploadError(null);
                  onClearCustomIcon();
                }}
              >
                {l("Usar padrão", "Use default")}
              </button>
            )}
          </div>
        </div>

        {uploadError && (
          <div className="notice notice--error" role="alert" data-testid="icon-upload-error">
            <span className="notice-title">{l("Arquivo rejeitado", "File rejected")}</span>
            <span>{uploadError}</span>
          </div>
        )}

        {(!compact || expanded) && (
          <>
            {/* Filter Built-In Library */}
            <div className="icon-picker-search-row">
              <label htmlFor={searchInputId} className="sr-only-input">
                {l("Filtrar ícones da biblioteca", "Filter library icons")}
              </label>
              <input
                id={searchInputId}
                type="search"
                className="input icon-picker-search"
                value={query}
                placeholder={l(
                  "Filtrar ícones (ex.: código, pasta, áudio, janela)...",
                  "Filter icons (e.g., code, folder, audio, window)...",
                )}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (compact && e.key === "Escape") {
                    e.stopPropagation();
                    setExpanded(false);
                  }
                }}
              />
            </div>

            {/* Local Vector Icon Grid */}
            {filteredIcons.length > 0 ? (
              <div
                className="icon-picker-grid"
                role="group"
                aria-label={l("Escolher ícone da ação", "Choose action icon")}
              >
                {filteredIcons.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className="icon-choice"
                    aria-label={l(`Ícone ${item.label}`, `Icon ${item.label}`)}
                    aria-pressed={!hasCustomIcon && selectedIcon === item.id}
                    title={item.label}
                    onClick={() => {
                      setUploadError(null);
                      onSelectBuiltIn(item.id);
                      if (compact) setExpanded(false);
                    }}
                  >
                    <ActionIcon id={item.id} size={18} />
                  </button>
                ))}
              </div>
            ) : (
              <div className="icon-picker-empty">
                <span className="field-hint">
                  {l(
                    `Nenhum ícone corresponde a "${query}". Limpe a busca ou carregue uma imagem acima.`,
                    `No icons match "${query}". Clear your search or upload an image above.`,
                  )}
                </span>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
