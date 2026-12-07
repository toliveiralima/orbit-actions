import { useId, useMemo, useRef, useState } from "react";
import { processCustomIconFile } from "../core/customIcon";
import type { ActionIconId } from "../core/types";
import { AVAILABLE_ACTION_ICONS, ActionIcon } from "./ActionIcon";

interface IconPickerProps {
  selectedIcon: ActionIconId;
  customIconDataUrl?: string;
  customIconName?: string;
  onSelectBuiltIn: (iconId: ActionIconId) => void;
  onUploadCustomIcon: (dataUrl: string, fileName: string) => void;
  onClearCustomIcon: () => void;
}

export function IconPicker({
  selectedIcon,
  customIconDataUrl,
  customIconName,
  onSelectBuiltIn,
  onUploadCustomIcon,
  onClearCustomIcon,
}: IconPickerProps) {
  const [query, setQuery] = useState("");
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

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
    builtInIcons.find((item) => item.id === selectedIcon)?.label ?? "Ícone padrão";

  const hasCustomIcon = Boolean(customIconDataUrl);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setIsProcessing(true);
    setUploadError(null);
    try {
      const result = await processCustomIconFile(file);
      if (!result.ok || !result.dataUrl) {
        setUploadError(result.error ?? "Não foi possível carregar este ícone.");
        return;
      }
      onUploadCustomIcon(result.dataUrl, result.name ?? "icone-personalizado");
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
        <span className="field-label">Ícone do slot</span>
        <span className="field-hint">
          {hasCustomIcon ? "Personalizado ativo" : `Biblioteca local (${builtInIcons.length})`}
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
                {hasCustomIcon ? customIconName || "Ícone personalizado" : activeBuiltInLabel}
              </span>
              <span className="field-hint">
                {hasCustomIcon
                  ? "Imagem local validada"
                  : "PNG, SVG, WebP, JPG ou ICO (até 256 KB)"}
              </span>
            </div>
          </div>

          <div className="icon-picker-actions">
            <input
              ref={fileInputRef}
              id={fileInputId}
              type="file"
              accept=".png,.svg,.webp,.jpg,.jpeg,.ico,image/png,image/svg+xml,image/webp,image/jpeg,image/x-icon"
              className="sr-only-input"
              aria-label="Carregar arquivo de ícone personalizado"
              onChange={(e) => {
                void handleFile(e.target.files?.[0]);
              }}
            />
            <button
              type="button"
              className="btn btn--sm"
              disabled={isProcessing}
              onClick={() => fileInputRef.current?.click()}
            >
              {isProcessing ? "Validando..." : hasCustomIcon ? "Trocar imagem" : "Carregar ícone"}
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
                Usar padrão
              </button>
            )}
          </div>
        </div>

        {uploadError && (
          <div className="notice notice--error" role="alert" data-testid="icon-upload-error">
            <span className="notice-title">Arquivo rejeitado</span>
            <span>{uploadError}</span>
          </div>
        )}

        {/* Filter Built-In Library */}
        <div className="icon-picker-search-row">
          <label htmlFor={searchInputId} className="sr-only-input">
            Filtrar ícones da biblioteca
          </label>
          <input
            id={searchInputId}
            type="search"
            className="input icon-picker-search"
            value={query}
            placeholder="Filtrar ícones (ex.: código, pasta, áudio, janela)..."
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        {/* Local Vector Icon Grid */}
        {filteredIcons.length > 0 ? (
          <div className="icon-picker-grid" role="group" aria-label="Escolher ícone da ação">
            {filteredIcons.map((item) => (
              <button
                key={item.id}
                type="button"
                className="icon-choice"
                aria-label={`Ícone ${item.label}`}
                aria-pressed={!hasCustomIcon && selectedIcon === item.id}
                title={item.label}
                onClick={() => {
                  setUploadError(null);
                  onSelectBuiltIn(item.id);
                }}
              >
                <ActionIcon id={item.id} size={18} />
              </button>
            ))}
          </div>
        ) : (
          <div className="icon-picker-empty">
            <span className="field-hint">
              Nenhum ícone corresponde a "{query}". Limpe a busca ou carregue uma imagem acima.
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
