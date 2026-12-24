import { useEffect, useMemo, useRef, useState } from "react";
import { assignEntry, searchLibrary, type Entry } from "../core/actionLibrary";
import type { CustomLibraryAction, RingSnapshot } from "../core/libraryWorkspace";
import { evaluateSafeMath, evaluateUnitConversion } from "../core/safeCalc";
import type { OrbitConfigV1, RingActionConfig, SettingsSection } from "../core/types";
import type {
  AutomationFlow,
  ExtendedTheme,
  OrbitWorkspacePreset,
  RingProfile,
} from "../core/workspaceStore";
import { UNIVERSAL_AUTOMATION_TEMPLATES } from "../data/automationTemplates";
import { ORBIT_RECIPES } from "../data/orbitRecipes";
import { INITIAL_PROMPT_TEMPLATES } from "../data/promptTemplates";
import { useLanguage } from "../locales/LanguageContext";

export type SettingsHubSubArea =
  | "general"
  | "controls"
  | "gestures"
  | "dial"
  | "appearance"
  | "accessibility"
  | "integrations"
  | "privacy"
  | "backup"
  | "performance"
  | "diagnostics"
  | "about"
  | "developer";

interface SearchResultItem {
  id: string;
  kind:
    | "calc"
    | "unit"
    | "command"
    | "action"
    | "recipe"
    | "prompt"
    | "automation"
    | "template"
    | "profile"
    | "workspace"
    | "section";
  title: string;
  subtitle: string;
  shortcut?: string;
  entry?: Entry;
  onExecute: () => void;
}

interface OrbitSearchModalProps {
  open: boolean;
  initialQuery?: string;
  config: OrbitConfigV1;
  profiles: RingProfile[];
  automations: AutomationFlow[];
  workspaces: OrbitWorkspacePreset[];
  customActions?: CustomLibraryAction[];
  ringSnapshots?: RingSnapshot[];
  activeTheme?: ExtendedTheme;
  privateMode?: boolean;
  onClose: () => void;
  onNavigateSection: (section: SettingsSection, settingsSubArea?: SettingsHubSubArea) => void;
  onSelectProfile: (profileId: string) => void;
  onAssignActionToFreeSlot: (slotIndex: number, nextSlot: RingActionConfig) => void;
  onExecuteSimulatedAction: (label: string, target: string) => void;
  onOpenPromptTemplate: (templateId: string) => void;
  onRestoreSnapshot?: (snapshot: RingSnapshot) => void;
  onSelectTheme?: (theme: ExtendedTheme) => void;
  onTogglePrivateMode?: () => void;
}

export function OrbitSearchModal({
  open,
  initialQuery = "",
  config,
  profiles,
  automations,
  workspaces,
  customActions = [],
  ringSnapshots = [],
  activeTheme,
  privateMode = false,
  onClose,
  onNavigateSection,
  onSelectProfile,
  onAssignActionToFreeSlot,
  onExecuteSimulatedAction,
  onOpenPromptTemplate,
  onRestoreSnapshot,
  onSelectTheme,
  onTogglePrivateMode,
}: OrbitSearchModalProps) {
  const { l } = useLanguage();
  const [query, setQuery] = useState(initialQuery);
  const [activeIndex, setActiveIndex] = useState(0);
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setQuery(initialQuery);
    setActiveIndex(0);
    setCopyFeedback(null);
    window.setTimeout(() => {
      inputRef.current?.focus();
      if (initialQuery && inputRef.current) {
        const len = initialQuery.length;
        inputRef.current.setSelectionRange(len, len);
      }
    }, 20);
  }, [open, initialQuery]);

  const results = useMemo<SearchResultItem[]>(() => {
    const trimmed = query.trim();
    const list: SearchResultItem[] = [];

    if (trimmed) {
      const calc = evaluateSafeMath(trimmed);
      if (calc.ok) {
        list.push({
          id: "calc-result",
          kind: "calc",
          title: `= ${calc.formatted}`,
          subtitle: `${l("Calculadora segura", "Safe calculator")} · ${trimmed}`,
          shortcut: l("Enter copiar", "Enter copy"),
          onExecute: () => {
            navigator.clipboard?.writeText(calc.formatted).catch(() => undefined);
            setCopyFeedback(l(`Resultado ${calc.formatted} copiado.`, `Result ${calc.formatted} copied.`));
          },
        });
      }

      const unit = evaluateUnitConversion(trimmed);
      if (unit) {
        const summary = `${unit.inputValue} ${unit.fromUnit} = ${unit.formatted}`;
        list.push({
          id: "unit-result",
          kind: "unit",
          title: summary,
          subtitle: l("Conversor de unidades offline", "Offline unit converter"),
          shortcut: l("Enter copiar", "Enter copy"),
          onExecute: () => {
            navigator.clipboard?.writeText(summary).catch(() => undefined);
            setCopyFeedback(l(`Conversão "${summary}" copiada.`, `Conversion "${summary}" copied.`));
          },
        });
      }
    }

    const matchedActions = searchLibrary(trimmed).slice(0, trimmed ? 5 : 4);
    for (const entry of matchedActions) {
      list.push({
        id: `act-${entry[1]}-${entry[0]}`,
        kind: "action",
        title: entry[0],
        subtitle: `${l("Ação do anel", "Ring action")} · ${entry[2]}`,
        shortcut: entry[1],
        entry,
        onExecute: () => {
          onExecuteSimulatedAction(entry[0], entry[1]);
          onClose();
        },
      });
    }

    const q = trimmed.toLowerCase();

    if (onTogglePrivateMode) {
      const keywords = "modo privado private mode orbit private privacidade privacy sigilo";
      const title = privateMode
        ? l("Desativar modo privado (Saturnus Private)", "Disable private mode (Saturnus Private)")
        : l("Ativar modo privado (Saturnus Private)", "Enable private mode (Saturnus Private)");
      if (!q || title.toLowerCase().includes(q) || keywords.includes(q)) {
        list.push({
          id: "cmd-toggle-private",
          kind: "command",
          title,
          subtitle: l(
            "Comando rápido · pausa histórico e sugestões locais",
            "Quick command · pauses local history and suggestions",
          ),
          shortcut: privateMode ? l("Ativo", "On") : l("Inativo", "Off"),
          onExecute: () => {
            onTogglePrivateMode();
            onClose();
          },
        });
      }
    }

    if (onSelectTheme) {
      const themes: Array<{
        id: ExtendedTheme;
        labelPt: string;
        labelEn: string;
        keywords: string;
      }> = [
        { id: "lunar", labelPt: "Lunar", labelEn: "Lunar", keywords: "tema theme escuro dark violeta saturno lunar" },
        { id: "alchemy", labelPt: "Alchemy", labelEn: "Alchemy", keywords: "tema theme escuro dark dourado gold alchemy" },
        { id: "light", labelPt: "Claro", labelEn: "Light", keywords: "tema theme claro light dia branco" },
        { id: "system", labelPt: "Sistema", labelEn: "System", keywords: "tema theme sistema system auto automatico" },
        {
          id: "high-contrast",
          labelPt: "Alto contraste",
          labelEn: "High contrast",
          keywords: "tema theme alto contraste high contrast acessibilidade wcag",
        },
      ];
      for (const theme of themes) {
        const title = l(`Tema: ${theme.labelPt}`, `Theme: ${theme.labelEn}`);
        if (q && (title.toLowerCase().includes(q) || theme.keywords.includes(q))) {
          const isCurrent = activeTheme === theme.id;
          list.push({
            id: `cmd-theme-${theme.id}`,
            kind: "command",
            title,
            subtitle: l("Comando rápido · alternar aparência imediatamente", "Quick command · switch appearance immediately"),
            shortcut: isCurrent ? l("Ativo", "Active") : l("Aplicar", "Apply"),
            onExecute: () => {
              onSelectTheme(theme.id);
              onClose();
            },
          });
        }
      }
    }

    if (q) {
      for (const custom of customActions) {
        if (
          custom.label.toLowerCase().includes(q) ||
          custom.target.toLowerCase().includes(q) ||
          custom.category.toLowerCase().includes(q) ||
          "personalizado custom comando command".includes(q)
        ) {
          list.push({
            id: `custom-${custom.id}`,
            kind: "action",
            title: custom.label,
            subtitle: `${l("Comando personalizado", "Custom command")} · ${custom.category}`,
            shortcut: custom.target,
            onExecute: () => {
              onExecuteSimulatedAction(custom.label, custom.target);
              onClose();
            },
          });
        }
      }
    }

    if (onRestoreSnapshot && ringSnapshots.length > 0) {
      const snapMatches = q
        ? ringSnapshots.filter(
            (s) =>
              s.label.toLowerCase().includes(q) ||
              s.profileName.toLowerCase().includes(q) ||
              "snapshot restaurar restore backup".includes(q),
          )
        : [];
      for (const snap of snapMatches.slice(0, 3)) {
        list.push({
          id: `snap-${snap.id}`,
          kind: "command",
          title: l(`Restaurar snapshot: ${snap.label}`, `Restore snapshot: ${snap.label}`),
          subtitle: `${snap.profileName} · ${snap.slotCount} ${l("posições", "slots")}`,
          shortcut: l("Restaurar", "Restore"),
          onExecute: () => {
            onRestoreSnapshot(snap);
            onClose();
          },
        });
      }
    }

    for (const profile of profiles) {
      if (!q || profile.name.toLowerCase().includes(q) || profile.description.toLowerCase().includes(q)) {
        list.push({
          id: `prof-${profile.id}`,
          kind: "profile",
          title: `${l("Perfil", "Profile")}: ${profile.name}`,
          subtitle:
            profile.executables.length > 0
              ? profile.executables.join(", ")
              : l("Perfil manual/global", "Manual/global profile"),
          onExecute: () => {
            onSelectProfile(profile.id);
            onNavigateSection("ring");
            onClose();
          },
        });
      }
    }

    if (q) {
      for (const recipe of ORBIT_RECIPES) {
        if (
          recipe.namePt.toLowerCase().includes(q) ||
          recipe.nameEn.toLowerCase().includes(q) ||
          recipe.descriptionPt.toLowerCase().includes(q) ||
          recipe.relatedPromptTags.some((tag) => tag.toLowerCase().includes(q))
        ) {
          list.push({
            id: `recipe-${recipe.id}`,
            kind: "recipe",
            title: l(recipe.namePt, recipe.nameEn),
            subtitle: `${l("Pacote Saturnus Recipes", "Saturnus Recipes pack")} · ${recipe.suggestedActions.length} ${l("ações", "actions")}`,
            onExecute: () => {
              onNavigateSection("library");
              onClose();
            },
          });
        }
      }
    }

    const matchedPrompts = INITIAL_PROMPT_TEMPLATES.filter(
      (tpl) =>
        !q ||
        tpl.name.toLowerCase().includes(q) ||
        tpl.category.toLowerCase().includes(q) ||
        tpl.tags.some((tag) => tag.toLowerCase().includes(q)),
    ).slice(0, 3);

    for (const tpl of matchedPrompts) {
      list.push({
        id: `tpl-${tpl.id}`,
        kind: "prompt",
        title: tpl.name,
        subtitle: `${l("Modelo de prompt", "Prompt template")} · ${tpl.category}`,
        onExecute: () => {
          onOpenPromptTemplate(tpl.id);
          onNavigateSection("assistant");
          onClose();
        },
      });
    }

    for (const flow of automations) {
      if (!q || flow.name.toLowerCase().includes(q) || flow.description.toLowerCase().includes(q)) {
        list.push({
          id: `auto-${flow.id}`,
          kind: "automation",
          title: flow.name,
          subtitle: `${l("Automação", "Automation")} · ${flow.steps.length} ${l("etapas", "steps")}`,
          onExecute: () => {
            onNavigateSection("automations");
            onClose();
          },
        });
      }
    }

    if (q) {
      for (const tpl of UNIVERSAL_AUTOMATION_TEMPLATES) {
        if (
          tpl.namePt.toLowerCase().includes(q) ||
          tpl.nameEn.toLowerCase().includes(q) ||
          tpl.descriptionPt.toLowerCase().includes(q)
        ) {
          list.push({
            id: `autotpl-${tpl.id}`,
            kind: "template",
            title: l(tpl.namePt, tpl.nameEn),
            subtitle: `${l("Modelo de automação", "Automation template")} · ${tpl.steps.length} ${l("etapas", "steps")}`,
            onExecute: () => {
              onNavigateSection("automations");
              onClose();
            },
          });
        }
      }
    }

    for (const ws of workspaces) {
      if (!q || ws.name.toLowerCase().includes(q) || ws.summary.toLowerCase().includes(q)) {
        list.push({
          id: `ws-${ws.id}`,
          kind: "workspace",
          title: `${l("Ambiente", "Workspace")}: ${ws.name}`,
          subtitle: ws.summary,
          onExecute: () => {
            onNavigateSection("automations");
            onClose();
          },
        });
      }
    }

    const sections: Array<[SettingsSection, SettingsHubSubArea | undefined, string, string]> = [
      ["ring", undefined, l("Meus anéis", "My Rings"), l("Editar posições e perfis", "Edit slots and profiles")],
      ["library", undefined, l("Biblioteca e Saturnus Recipes", "Library & Saturnus Recipes"), l("Ações prontas e pacotes temáticos", "Ready actions and themed packs")],
      ["automations", undefined, l("Automações e Ambientes", "Automations & Workspaces"), l("Fluxos passo a passo e 8 modelos neutros", "Step-by-step flows & 8 neutral templates")],
      ["assistant", undefined, l("Saturnus Assistant", "Saturnus Assistant"), l("Criar, modelos, fluxos, projetos e histórico", "Create, templates, flows, projects & history")],
      ["settings", "general", l("Configurações → Geral", "Settings → General"), l("Idioma, inicialização e ferramentas rápidas", "Language, startup & quick tools")],
      ["settings", "controls", l("Configurações → Mouse e teclado", "Settings → Mouse & keyboard"), l("Atalho global, clique e perfis", "Global shortcut, hold & profiles")],
      ["settings", "gestures", l("Configurações → Gestos", "Settings → Gestures"), l("8 direções e treinamento", "8 directions & training")],
      ["settings", "dial", l("Configurações → Saturnus Ring", "Settings → Saturnus Ring"), l("Volume, zoom e abas na roda do mouse", "Volume, zoom & tabs on mouse wheel")],
      ["settings", "appearance", l("Configurações → Aparência & Brand Lab", "Settings → Appearance & Brand Lab"), l("Temas, tamanho do anel e exploração visual", "Themes, ring size & brand exploration")],
      ["settings", "accessibility", l("Configurações → Acessibilidade", "Settings → Accessibility"), l("Alto contraste, canhoto, dwell e escala", "High contrast, left-handed, dwell & scale")],
      ["settings", "integrations", l("Configurações → Integrações", "Settings → Integrations"), l("Destinos gratuitos no navegador (100% offline)", "Free browser destinations (100% offline)")],
      ["settings", "privacy", l("Configurações → Privacidade (Saturnus Private)", "Settings → Privacy (Saturnus Private)"), l("Modo privado, apps excluídos e limpeza", "Private mode, excluded apps & cleanup")],
      ["settings", "backup", l("Configurações → Backup", "Settings → Backup"), l("Exportar e importar JSON seguro", "Export and import safe JSON")],
      ["settings", "performance", l("Configurações → Desempenho", "Settings → Performance"), l("Otimizações para hardware modesto", "Modest-hardware optimizations")],
      ["settings", "diagnostics", l("Configurações → Diagnóstico", "Settings → Diagnostics"), l("Capacidades do ambiente e validação do anel", "Runtime capabilities & ring validation")],
      ["settings", "about", l("Configurações → Sobre", "Settings → About"), l("Licença Apache-2.0 e informações do produto", "Apache-2.0 license & product info")],
      ["settings", "developer", l("Configurações → Desenvolvedor", "Settings → Developer"), l("Créditos institucionais e links oficiais", "Institutional credits & official links")],
    ];
    for (const [sec, sub, title, subtitle] of sections) {
      if (!q || title.toLowerCase().includes(q) || subtitle.toLowerCase().includes(q)) {
        list.push({
          id: `sec-${sec}-${sub ?? "root"}`,
          kind: "section",
          title,
          subtitle,
          onExecute: () => {
            onNavigateSection(sec, sub);
            onClose();
          },
        });
      }
    }

    return list.slice(0, 18);
  }, [
    query,
    profiles,
    automations,
    workspaces,
    customActions,
    ringSnapshots,
    activeTheme,
    privateMode,
    l,
    onExecuteSimulatedAction,
    onClose,
    onSelectProfile,
    onNavigateSection,
    onOpenPromptTemplate,
    onRestoreSnapshot,
    onSelectTheme,
    onTogglePrivateMode,
  ]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  if (!open) return null;

  const currentItem = results[activeIndex] ?? results[0];

  const handleAssignCurrentToRing = () => {
    if (!currentItem?.entry) return;
    const freeIdx = config.slots.findIndex((s) => s.type === "empty");
    const slotIdx = freeIdx !== -1 ? freeIdx : config.slots.length - 1;
    const targetSlot = config.slots[slotIdx];
    if (!targetSlot || targetSlot.locked) return;
    onAssignActionToFreeSlot(slotIdx, assignEntry(targetSlot, currentItem.entry));
    onClose();
  };

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="search-palette"
        role="dialog"
        aria-modal="true"
        aria-label="Saturnus Quick"
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.preventDefault();
            onClose();
          } else if (e.key === "ArrowDown") {
            e.preventDefault();
            setActiveIndex((prev) => (results.length === 0 ? 0 : (prev + 1) % results.length));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActiveIndex((prev) =>
              results.length === 0 ? 0 : (prev - 1 + results.length) % results.length,
            );
          } else if (e.key === "Enter" && currentItem) {
            e.preventDefault();
            currentItem.onExecute();
          } else if (e.key === "Tab" && currentItem?.entry) {
            e.preventDefault();
            handleAssignCurrentToRing();
          }
        }}
      >
        <div className="search-palette-head">
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="var(--orbit-accent)"
            strokeWidth="2"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            id="orbit-search-modal-field-1"
            ref={inputRef}
            type="text"
            className="search-palette-input"
            placeholder={l(
              "Ações, receitas, modelos ou contas (240*15%, 10 km em mi)...",
              "Actions, recipes, templates or math (240*15%, 10 km to mi)...",
            )}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label={l("Campo de busca do Saturnus Quick", "Saturnus Quick search input")}
          />
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={onClose}
            aria-label={l("Fechar Saturnus Quick", "Close Saturnus Quick")}
          >
            Esc
          </button>
        </div>

        <div
          className="search-palette-body"
          role="listbox"
          aria-label={l("Resultados do Saturnus Quick", "Saturnus Quick results")}
        >
          {copyFeedback && (
            <div className="notice notice--success" role="status">
              <span className="notice-title">{copyFeedback}</span>
            </div>
          )}

          {results.length === 0 ? (
            <div className="notice">
              <span className="notice-title">{l("Nenhum resultado encontrado", "No results found")}</span>
              <span>
                {l(
                  'Tente buscar por “captura”, “privacidade”, “acessibilidade” ou digite uma conta como ',
                  'Try searching for “snip”, “privacy”, “accessibility”, or enter math like ',
                )}
                <span className="mono-tabular">(1280 / 4) + 32</span>.
              </span>
            </div>
          ) : (
            results.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                role="option"
                aria-selected={idx === activeIndex}
                data-active={idx === activeIndex}
                className="search-palette-item"
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={item.onExecute}
              >
                <div className="item-row-copy">
                  <span className="item-row-title">{item.title}</span>
                  <span className="item-row-sub">{item.subtitle}</span>
                </div>
                {item.shortcut && <span className="orbit-kbd">{item.shortcut}</span>}
              </button>
            ))
          )}
        </div>

        <div className="search-palette-footer">
          <span>
            <span className="orbit-kbd">↑↓</span> {l("navegar", "navigate")} ·{" "}
            <span className="orbit-kbd">Enter</span> {l("executar", "run")} ·{" "}
            <span className="orbit-kbd">Tab</span> {l("adicionar ação ao anel", "add action to ring")}
          </span>
          <span>{l("100% local · sem envio de consultas", "100% local · zero queries sent")}</span>
        </div>
      </div>
    </div>
  );
}
