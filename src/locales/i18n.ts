export type AppLanguage = "pt-BR" | "en-US";

export interface TranslationCatalog {
  nav: {
    ring: string;
    library: string;
    automations: string;
    assistant: string;
    controls: string;
    appearance: string;
    settings: string;
    about: string;
    developer: string;
    help: string;
    github: string;
    collapseSidebar: string;
    expandSidebar: string;
    openSearch: string;
    testRing: string;
  };
  headers: {
    ring: { title: string; subtitle: string };
    library: { title: string; subtitle: string };
    automations: { title: string; subtitle: string };
    assistant: { title: string; subtitle: string };
    controls: { title: string; subtitle: string };
    appearance: { title: string; subtitle: string };
    settings: { title: string; subtitle: string };
    about: { title: string; subtitle: string };
    developer: { title: string; subtitle: string };
  };
  common: {
    save: string;
    saved: string;
    cancel: string;
    apply: string;
    reset: string;
    delete: string;
    duplicate: string;
    add: string;
    edit: string;
    close: string;
    copy: string;
    copied: string;
    searchPlaceholder: string;
    undo: string;
    redo: string;
    simulate: string;
    test: string;
    exportJson: string;
    importJson: string;
    localOnlyNotice: string;
    webPreviewNotice: string;
    nativeConnectedNotice: string;
    noResults: string;
  };
}

const PT_BR: TranslationCatalog = {
  nav: {
    ring: "Meus anéis",
    library: "Biblioteca",
    automations: "Automações",
    assistant: "Assistente",
    controls: "Controles",
    appearance: "Aparência",
    settings: "Configurações",
    about: "Sobre",
    developer: "Desenvolvedor",
    help: "Ajuda",
    github: "GitHub",
    collapseSidebar: "Recolher barra lateral",
    expandSidebar: "Expandir barra lateral",
    openSearch: "Pesquisar",
    testRing: "Testar anel",
  },
  headers: {
    ring: {
      title: "Meus anéis",
      subtitle: "Configure posições orbitais, perfis por aplicativo e teste o menu radial.",
    },
    library: {
      title: "Biblioteca",
      subtitle: "Pesquise ações prontas, favoritos e pacotes de produtividade (Orbit Recipes).",
    },
    automations: {
      title: "Automações",
      subtitle: "Personalize modelos universais ou monte sequências seguras com simulação prévia.",
    },
    assistant: {
      title: "Assistente",
      subtitle: "Converse para transformar ideias soltas em prompts prontos, receber sugestões e levar para sua IA.",
    },
    controls: {
      title: "Controles",
      subtitle: "Ajuste ativação por mouse e teclado, perfis, gestos direcionais e Controle giratório.",
    },
    appearance: {
      title: "Aparência",
      subtitle: "Personalize temas, dimensões do anel, opacidade, acessibilidade e prévia ao vivo.",
    },
    settings: {
      title: "Configurações",
      subtitle: "Geral, controles, aparência, acessibilidade, integrações, privacidade, backup e diagnóstico.",
    },
    about: {
      title: "Sobre o Orbit Actions",
      subtitle: "Versão instalada, licença Apache-2.0, arquitetura e compromissos open source.",
    },
    developer: {
      title: "Desenvolvedor",
      subtitle: "Autoria, canais oficiais e informações do projeto Orbit Actions.",
    },
  },
  common: {
    save: "Salvar",
    saved: "Alterações salvas.",
    cancel: "Cancelar",
    apply: "Aplicar",
    reset: "Restaurar",
    delete: "Remover",
    duplicate: "Duplicar",
    add: "Adicionar",
    edit: "Editar",
    close: "Fechar",
    copy: "Copiar",
    copied: "Copiado",
    searchPlaceholder: "Buscar...",
    undo: "Desfazer",
    redo: "Refazer",
    simulate: "Simular",
    test: "Testar",
    exportJson: "Exportar JSON",
    importJson: "Importar JSON",
    localOnlyNotice: "Processamento 100% local e offline.",
    webPreviewNotice: "Prévia web — comandos nativos do Windows são simulados com segurança.",
    nativeConnectedNotice: "Conectado ao host nativo Tauri v2 no Windows.",
    noResults: "Nenhum resultado encontrado.",
  },
};

const EN_US: TranslationCatalog = {
  nav: {
    ring: "My Rings",
    library: "Library",
    automations: "Automations",
    assistant: "Assistant",
    controls: "Controls",
    appearance: "Appearance",
    settings: "Settings",
    about: "About",
    developer: "Developer",
    help: "Help",
    github: "GitHub",
    collapseSidebar: "Collapse sidebar",
    expandSidebar: "Expand sidebar",
    openSearch: "Search",
    testRing: "Test ring",
  },
  headers: {
    ring: {
      title: "My Rings",
      subtitle: "Configure orbital slots, app profiles, and test the radial menu live.",
    },
    library: {
      title: "Library",
      subtitle: "Search built-in actions, favorites, and productivity packages (Orbit Recipes).",
    },
    automations: {
      title: "Automations",
      subtitle: "Customize neutral templates or build safe sequences with dry-run simulation.",
    },
    assistant: {
      title: "Assistant",
      subtitle: "Chat to turn rough ideas into ready-to-use prompts, get suggestions, and hand off to AI.",
    },
    controls: {
      title: "Controls",
      subtitle: "Tune mouse and keyboard triggers, app profiles, directional gestures, and Orbit Dial.",
    },
    appearance: {
      title: "Appearance",
      subtitle: "Customize themes, ring diameter, opacity, accessibility, and live preview.",
    },
    settings: {
      title: "Settings",
      subtitle: "General, controls, appearance, accessibility, integrations, privacy, backup, and diagnostics.",
    },
    about: {
      title: "About Orbit Actions",
      subtitle: "Installed version, Apache-2.0 license, architecture, and open source commitments.",
    },
    developer: {
      title: "Developer",
      subtitle: "Authorship, official channels, and Orbit Actions project information.",
    },
  },
  common: {
    save: "Save",
    saved: "Changes saved.",
    cancel: "Cancel",
    apply: "Apply",
    reset: "Reset",
    delete: "Remove",
    duplicate: "Duplicate",
    add: "Add",
    edit: "Edit",
    close: "Close",
    copy: "Copy",
    copied: "Copied",
    searchPlaceholder: "Search...",
    undo: "Undo",
    redo: "Redo",
    simulate: "Simulate",
    test: "Test",
    exportJson: "Export JSON",
    importJson: "Import JSON",
    localOnlyNotice: "100% local and offline processing.",
    webPreviewNotice: "Web preview — native Windows commands are safely simulated.",
    nativeConnectedNotice: "Connected to native Windows Tauri v2 host.",
    noResults: "No matching results found.",
  },
};

export function getTranslations(lang: AppLanguage): TranslationCatalog {
  return lang === "en-US" ? EN_US : PT_BR;
}

/**
 * Lightweight deterministic bilingual selector for inline UI strings.
 * Keeps pt-BR as default and returns complete English copy when en-US is active.
 */
export function tx(lang: AppLanguage, pt: string, en: string): string {
  return lang === "en-US" ? en : pt;
}

