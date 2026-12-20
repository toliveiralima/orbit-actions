import type { AutomationFlow, AutomationStep } from "../core/workspaceStore";

export interface AutomationTemplate {
  id: string;
  namePt: string;
  nameEn: string;
  categoryPt: string;
  categoryEn: string;
  descriptionPt: string;
  descriptionEn: string;
  steps: AutomationStep[];
}

export interface AutomationReadiness {
  ready: boolean;
  missingSteps: Array<{ stepId: string; label: string; reasonPt: string; reasonEn: string }>;
}

const REQUIRED_TARGET_TYPES = new Set([
  "open-app",
  "open-file",
  "open-folder",
  "open-url",
  "run-shortcut",
  "insert-text",
  "wait-window",
]);

export function isStepConfigured(step: AutomationStep): boolean {
  if (!step.enabled) return true;
  const target = step.target.trim();
  if (!REQUIRED_TARGET_TYPES.has(step.type)) return true;
  if (!target) return false;
  const placeholderPatterns = [
    /^escolher\s+/i,
    /^selecionar\s+/i,
    /^adicionar\s+/i,
    /^choose\s+/i,
    /^select\s+/i,
    /^add\s+/i,
  ];
  return !placeholderPatterns.some((re) => re.test(target));
}

export function evaluateAutomationReadiness(flow: AutomationFlow): AutomationReadiness {
  const missingSteps: AutomationReadiness["missingSteps"] = [];
  for (const step of flow.steps) {
    if (!isStepConfigured(step)) {
      missingSteps.push({
        stepId: step.id,
        label: step.label,
        reasonPt: "Defina o destino antes de executar este fluxo.",
        reasonEn: "Configure the target before running this flow.",
      });
    }
  }
  return {
    ready: missingSteps.length === 0 && flow.steps.some((s) => s.enabled),
    missingSteps,
  };
}

export const UNIVERSAL_AUTOMATION_TEMPLATES: readonly AutomationTemplate[] = [
  {
    id: "tpl-start-work",
    namePt: "Iniciar trabalho",
    nameEn: "Start work",
    categoryPt: "Rotina",
    categoryEn: "Routine",
    descriptionPt: "Abre seu aplicativo principal, pasta de trabalho, endereço opcional e organiza janelas.",
    descriptionEn: "Opens your primary app, work folder, optional URL, and arranges windows.",
    steps: [
      {
        id: "t-sw-1",
        type: "open-app",
        label: "Escolher aplicativo",
        target: "",
        parameters: "",
        enabled: true,
        timeoutMs: 5000,
        onFailure: "stop",
        requireConfirmation: false,
      },
      {
        id: "t-sw-2",
        type: "open-folder",
        label: "Escolher pasta",
        target: "",
        parameters: "",
        enabled: true,
        timeoutMs: 3000,
        onFailure: "continue",
        requireConfirmation: false,
      },
      {
        id: "t-sw-3",
        type: "open-url",
        label: "Escolher endereço opcional",
        target: "",
        parameters: "",
        enabled: false,
        timeoutMs: 3000,
        onFailure: "continue",
        requireConfirmation: false,
      },
      {
        id: "t-sw-4",
        type: "arrange-windows",
        label: "Organizar janelas",
        target: "lado-a-lado",
        parameters: "50/50",
        enabled: true,
        timeoutMs: 2000,
        onFailure: "continue",
        requireConfirmation: false,
      },
    ],
  },
  {
    id: "tpl-prepare-meeting",
    namePt: "Preparar reunião",
    nameEn: "Prepare meeting",
    categoryPt: "Reuniões",
    categoryEn: "Meetings",
    descriptionPt: "Abre o aplicativo de reunião, ajusta áudio opcional e abre agenda opcional.",
    descriptionEn: "Opens your meeting app, optionally adjusts audio, and opens your calendar.",
    steps: [
      {
        id: "t-pm-1",
        type: "open-app",
        label: "Escolher aplicativo de reunião",
        target: "",
        parameters: "",
        enabled: true,
        timeoutMs: 5000,
        onFailure: "stop",
        requireConfirmation: false,
      },
      {
        id: "t-pm-2",
        type: "adjust-volume",
        label: "Configurar áudio opcional",
        target: "55%",
        parameters: "",
        enabled: false,
        timeoutMs: 1500,
        onFailure: "continue",
        requireConfirmation: false,
      },
      {
        id: "t-pm-3",
        type: "open-url",
        label: "Abrir agenda opcional",
        target: "",
        parameters: "",
        enabled: false,
        timeoutMs: 3000,
        onFailure: "continue",
        requireConfirmation: false,
      },
    ],
  },
  {
    id: "tpl-development",
    namePt: "Desenvolvimento",
    nameEn: "Development",
    categoryPt: "Código",
    categoryEn: "Coding",
    descriptionPt: "Abre seu editor, pasta do projeto, terminal opcional e navegador configurado.",
    descriptionEn: "Opens your editor, project folder, optional terminal, and preferred browser.",
    steps: [
      {
        id: "t-dev-1",
        type: "open-app",
        label: "Escolher editor",
        target: "",
        parameters: "",
        enabled: true,
        timeoutMs: 5000,
        onFailure: "stop",
        requireConfirmation: false,
      },
      {
        id: "t-dev-2",
        type: "open-folder",
        label: "Escolher projeto",
        target: "",
        parameters: "",
        enabled: true,
        timeoutMs: 3000,
        onFailure: "stop",
        requireConfirmation: false,
      },
      {
        id: "t-dev-3",
        type: "open-app",
        label: "Escolher terminal opcional",
        target: "",
        parameters: "",
        enabled: false,
        timeoutMs: 3000,
        onFailure: "continue",
        requireConfirmation: false,
      },
      {
        id: "t-dev-4",
        type: "open-url",
        label: "Escolher navegador / referência",
        target: "",
        parameters: "",
        enabled: false,
        timeoutMs: 3000,
        onFailure: "continue",
        requireConfirmation: false,
      },
    ],
  },
  {
    id: "tpl-studies",
    namePt: "Estudos",
    nameEn: "Studies",
    categoryPt: "Aprendizado",
    categoryEn: "Learning",
    descriptionPt: "Abre o material de estudo, aplicativo de notas e inicia um temporizador opcional.",
    descriptionEn: "Opens study material, your notes app, and starts an optional focus timer.",
    steps: [
      {
        id: "t-st-1",
        type: "open-folder",
        label: "Escolher material",
        target: "",
        parameters: "",
        enabled: true,
        timeoutMs: 3000,
        onFailure: "stop",
        requireConfirmation: false,
      },
      {
        id: "t-st-2",
        type: "open-app",
        label: "Escolher aplicativo de notas",
        target: "",
        parameters: "",
        enabled: true,
        timeoutMs: 3000,
        onFailure: "continue",
        requireConfirmation: false,
      },
      {
        id: "t-st-3",
        type: "show-notification",
        label: "Iniciar temporizador opcional",
        target: "Sessão de foco de 25 minutos iniciada.",
        parameters: "",
        enabled: false,
        timeoutMs: 1500,
        onFailure: "continue",
        requireConfirmation: false,
      },
    ],
  },
  {
    id: "tpl-documents",
    namePt: "Documentos",
    nameEn: "Documents",
    categoryPt: "Escritório",
    categoryEn: "Office",
    descriptionPt: "Abre a pasta de documentos, o editor de texto e o modelo escolhido.",
    descriptionEn: "Opens your documents folder, text editor, and chosen document template.",
    steps: [
      {
        id: "t-doc-1",
        type: "open-folder",
        label: "Escolher pasta",
        target: "",
        parameters: "",
        enabled: true,
        timeoutMs: 3000,
        onFailure: "stop",
        requireConfirmation: false,
      },
      {
        id: "t-doc-2",
        type: "open-app",
        label: "Escolher editor",
        target: "",
        parameters: "",
        enabled: true,
        timeoutMs: 4000,
        onFailure: "stop",
        requireConfirmation: false,
      },
      {
        id: "t-doc-3",
        type: "open-file",
        label: "Escolher modelo de documento",
        target: "",
        parameters: "",
        enabled: false,
        timeoutMs: 3000,
        onFailure: "continue",
        requireConfirmation: false,
      },
    ],
  },
  {
    id: "tpl-design",
    namePt: "Design",
    nameEn: "Design",
    categoryPt: "Criação",
    categoryEn: "Creative",
    descriptionPt: "Abre seu aplicativo gráfico, pasta de recursos e referências visuais.",
    descriptionEn: "Opens your graphics app, assets folder, and visual references.",
    steps: [
      {
        id: "t-ds-1",
        type: "open-app",
        label: "Escolher aplicativo gráfico",
        target: "",
        parameters: "",
        enabled: true,
        timeoutMs: 5000,
        onFailure: "stop",
        requireConfirmation: false,
      },
      {
        id: "t-ds-2",
        type: "open-folder",
        label: "Escolher pasta de recursos",
        target: "",
        parameters: "",
        enabled: true,
        timeoutMs: 3000,
        onFailure: "continue",
        requireConfirmation: false,
      },
      {
        id: "t-ds-3",
        type: "open-url",
        label: "Escolher referências",
        target: "",
        parameters: "",
        enabled: false,
        timeoutMs: 3000,
        onFailure: "continue",
        requireConfirmation: false,
      },
    ],
  },
  {
    id: "tpl-support",
    namePt: "Atendimento",
    nameEn: "Customer Support",
    categoryPt: "Comunicação",
    categoryEn: "Communication",
    descriptionPt: "Abre a ferramenta de comunicação e prepara respostas rápidas.",
    descriptionEn: "Opens your communication tool and prepares quick responses.",
    steps: [
      {
        id: "t-sp-1",
        type: "open-app",
        label: "Escolher ferramenta de comunicação",
        target: "",
        parameters: "",
        enabled: true,
        timeoutMs: 4000,
        onFailure: "stop",
        requireConfirmation: false,
      },
      {
        id: "t-sp-2",
        type: "ask-input",
        label: "Selecionar respostas rápidas",
        target: "Assunto do atendimento",
        parameters: "",
        enabled: true,
        timeoutMs: 3000,
        onFailure: "continue",
        requireConfirmation: false,
      },
    ],
  },
  {
    id: "tpl-custom-workspace",
    namePt: "Ambiente personalizado",
    nameEn: "Custom environment",
    categoryPt: "Livre",
    categoryEn: "Custom",
    descriptionPt: "Comece do zero com uma sequência livre sob medida para a sua rotina.",
    descriptionEn: "Start from scratch with a custom sequence tailored to your routine.",
    steps: [
      {
        id: "t-cu-1",
        type: "show-notification",
        label: "Aviso de início",
        target: "Fluxo personalizado pronto.",
        parameters: "",
        enabled: true,
        timeoutMs: 1500,
        onFailure: "continue",
        requireConfirmation: false,
      },
    ],
  },
];

export function instantiateAutomationTemplate(
  template: AutomationTemplate,
  language: "pt-BR" | "en-US",
): AutomationFlow {
  const stamp = Date.now();
  return {
    id: `auto-${stamp}`,
    name: language === "en-US" ? template.nameEn : template.namePt,
    description: language === "en-US" ? template.descriptionEn : template.descriptionPt,
    stopOnError: true,
    templateOriginId: template.id,
    steps: template.steps.map((step, idx) => ({
      ...step,
      id: `st-${stamp}-${idx + 1}`,
    })),
  };
}
