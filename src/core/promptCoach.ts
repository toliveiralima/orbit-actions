/**
 * Saturnus Prompt Architect — 100% local, zero-API, privacy-first conversational engine.
 * Transforms loose ideas into high-craft, copy-ready prompts through natural
 * multi-turn dialogue, domain blueprints, prompt-engineering techniques, and
 * tailored clickable suggestions in pt-BR and en-US.
 */

import {
  createInitialPromptBuilderState,
  diagnosePromptStructure,
  type PromptBuilderState,
  type PromptOutputFormat,
  type PromptStyleTone,
} from "./promptEngine";

export type CoachLanguage = "pt-BR" | "en-US";

export type IdeaDomain =
  | "email"
  | "code"
  | "summary"
  | "study"
  | "presentation"
  | "writing"
  | "report"
  | "product"
  | "translation"
  | "image"
  | "planning"
  | "career"
  | "decision"
  | "general";

export interface CoachSuggestion {
  id: string;
  label: string;
  message: string;
  patch?: Partial<PromptBuilderState>;
  appendConstraint?: string;
  appendCriteria?: string;
  appendNegative?: string;
  appendContext?: string;
}

export interface CoachMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  changes?: string[];
  suggestions?: CoachSuggestion[];
}

export interface CoachSessionState {
  domain: IdeaDomain;
  builder: PromptBuilderState;
  messages: CoachMessage[];
  historyStack: PromptBuilderState[];
  lastAskedField?: "audience" | "format" | "context" | "constraints" | "criteria" | null;
}

export interface CoachStarterIdea {
  id: string;
  categoryPt: string;
  categoryEn: string;
  labelPt: string;
  labelEn: string;
  promptPt: string;
  promptEn: string;
}

export const COACH_STARTER_IDEAS: readonly CoachStarterIdea[] = [
  {
    id: "starter-email",
    categoryPt: "Comunicação",
    categoryEn: "Communication",
    labelPt: "Cobrar retorno por e-mail",
    labelEn: "Follow-up e-mail",
    promptPt: "Quero escrever um e-mail educado cobrando retorno sobre um prazo em aberto, sem parecer grosseiro",
    promptEn: "I want to write a polite follow-up e-mail asking about an overdue deadline without sounding pushy",
  },
  {
    id: "starter-study",
    categoryPt: "Estudos",
    categoryEn: "Learning",
    labelPt: "Plano de estudos",
    labelEn: "Study roadmap",
    promptPt: "Quero criar um plano de estudos de 2 semanas para aprender SQL na prática com exercícios",
    promptEn: "I want a 2-week practical study plan to learn SQL with hands-on exercises",
  },
  {
    id: "starter-code",
    categoryPt: "Código",
    categoryEn: "Code",
    labelPt: "Revisar código",
    labelEn: "Review code",
    promptPt: "Preciso revisar um código TypeScript para encontrar bugs, simplificar e melhorar desempenho",
    promptEn: "I need to review a TypeScript snippet to find bugs, simplify logic, and improve performance",
  },
  {
    id: "starter-summary",
    categoryPt: "Síntese",
    categoryEn: "Summary",
    labelPt: "Resumir reunião",
    labelEn: "Summarize meeting",
    promptPt: "Tenho anotações soltas de uma reunião e quero resumir decisões, riscos e próximos passos",
    promptEn: "I have messy meeting notes and want to summarize decisions, risks, and next steps",
  },
  {
    id: "starter-product",
    categoryPt: "Produto",
    categoryEn: "Product",
    labelPt: "Estruturar ideia de app",
    labelEn: "Structure an app idea",
    promptPt: "Tenho uma ideia de aplicativo simples de organização pessoal e quero definir MVP e telas",
    promptEn: "I have an idea for a simple personal organization app and want to define the MVP and screens",
  },
  {
    id: "starter-decision",
    categoryPt: "Decisão",
    categoryEn: "Decision",
    labelPt: "Comparar opções e decidir",
    labelEn: "Compare options & decide",
    promptPt: "Preciso comparar duas ferramentas de trabalho avaliando custo, curva de aprendizado e produtividade",
    promptEn: "I need to compare two work tools by evaluating cost, learning curve, and productivity",
  },
];

function nowTime(language: CoachLanguage): string {
  try {
    return new Date().toLocaleTimeString(language, { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function appendUniqueLine(existing: string, addition: string): string {
  const cleanAdd = addition.trim();
  if (!cleanAdd) return existing;
  const current = existing.trim();
  if (!current) return cleanAdd;
  if (normalize(current).includes(normalize(cleanAdd))) return current;
  return `${current}\n- ${cleanAdd}`;
}

export function detectIdeaDomain(rawText: string): IdeaDomain {
  const n = normalize(rawText);

  if (/\b(e-?mail|mensagem|cobrar|responder cliente|proposta comercial|follow[- ]?up|assunto)\b/.test(n)) {
    return "email";
  }
  if (/\b(entrevista|curriculo|vaga|carreira|linkedin|feedback profissional|interview|resume|career)\b/.test(n)) {
    return "career";
  }
  if (/\b(comparar|decidir|pros e contras|escolher entre|qual melhor|trade[- ]?off|compare|decide)\b/.test(n)) {
    return "decision";
  }
  if (/\b(estudar|aprender|plano de estudo|revisao para prova|explicar|entender|tutor|study|learn|roadmap)\b/.test(n)) {
    return "study";
  }
  if (/\b(codigo|code|bug|typescript|javascript|python|rust|sql|react|funcao|api|refator\w*|debug|programar|script|componente)\b/.test(n)) {
    return "code";
  }
  if (/\b(imagem|ilustracao|foto|logo|icone|banner|midjourney|dalle|cena visual|picture|image|illustration|render)\b/.test(n)) {
    return "image";
  }
  if (/\b(traduz\w*|translate|translation|versao em ingles|passar para ingles)\b/.test(n)) {
    return "translation";
  }
  if (/\b(resum\w*|sintetiz\w*|ata|reuniao|anotacoes|notes|meeting|summarize|summary|tldr)\b/.test(n)) {
    return "summary";
  }
  if (/\b(apresentacao|slides|pitch|palestra|roteiro de fala|presentation|deck)\b/.test(n)) {
    return "presentation";
  }
  if (/\b(relatorio|indicadores|diagnostico|metricas|analise de dados|report|dashboard|kpi)\b/.test(n)) {
    return "report";
  }
  if (/\b(aplicativo|app|sistema|site|plataforma|produto|mvp|funcionalidade|startup|saas|ferramenta)\b/.test(n)) {
    return "product";
  }
  if (/\b(post|artigo|texto|reescrev\w*|corrigir texto|copy|anuncio|legenda|newsletter|article|blog|rewrite)\b/.test(n)) {
    return "writing";
  }
  if (/\b(planejar|plano|organizar|rotina|cronograma|projeto|metas|checklist|plan|schedule|organize)\b/.test(n)) {
    return "planning";
  }
  return "general";
}

interface DomainBlueprint {
  rolePt: string;
  roleEn: string;
  defaultFormat: PromptOutputFormat;
  defaultTone: PromptStyleTone;
  labelPt: string;
  labelEn: string;
  guidelinesPt: string[];
  guidelinesEn: string[];
  followUpQuestionPt: string;
  followUpQuestionEn: string;
  needsReferenceBlock?: boolean;
  referencePlaceholderPt?: string;
  referencePlaceholderEn?: string;
}

const DOMAIN_BLUEPRINTS: Record<IdeaDomain, DomainBlueprint> = {
  email: {
    rolePt: "Especialista em comunicação profissional clara e diplomática",
    roleEn: "Professional, diplomatic communication specialist",
    defaultFormat: "texto",
    defaultTone: "executivo",
    labelPt: "e-mail / mensagem profissional",
    labelEn: "professional e-mail / message",
    guidelinesPt: [
      "Sugira uma linha de assunto curta e objetiva.",
      "Vá direto ao ponto com cordialidade e proponha um próximo passo claro.",
    ],
    guidelinesEn: [
      "Suggest a short, clear subject line.",
      "Stay polite and concise while proposing a concrete next step.",
    ],
    followUpQuestionPt:
      "Quem vai receber essa mensagem (cliente, equipe, fornecedor) e existe algum detalhe de prazo ou contexto que devo incluir?",
    followUpQuestionEn:
      "Who will receive this message (customer, team, vendor), and is there a specific deadline or context to include?",
  },
  code: {
    rolePt: "Engenheiro de software sênior focado em código limpo, seguro e testável",
    roleEn: "Senior software engineer focused on clean, secure, testable code",
    defaultFormat: "codigo",
    defaultTone: "tecnico",
    labelPt: "desenvolvimento e revisão de código",
    labelEn: "software development & code review",
    guidelinesPt: [
      "Identifique bugs, riscos de borda e oportunidades de simplificação antes de reescrever.",
      "Entregue o código corrigido com explicação breve do que mudou e por quê.",
    ],
    guidelinesEn: [
      "Identify bugs, edge cases, and simplification opportunities before rewriting.",
      "Provide the updated code with a brief explanation of what changed and why.",
    ],
    followUpQuestionPt:
      "Você quer colar um trecho de código aqui agora ou definir algum foco extra (testes, performance ou segurança)?",
    followUpQuestionEn:
      "Would you like to paste a code snippet here or specify an extra focus (tests, performance, or security)?",
    needsReferenceBlock: true,
    referencePlaceholderPt: "[Cole aqui o trecho de código ou mensagem de erro]",
    referencePlaceholderEn: "[Paste your code snippet or error message here]",
  },
  summary: {
    rolePt: "Analista de síntese executiva e organização de informações",
    roleEn: "Executive synthesis and information analyst",
    defaultFormat: "lista",
    defaultTone: "executivo",
    labelPt: "resumo estruturado",
    labelEn: "structured summary",
    guidelinesPt: [
      "Separe claramente: resumo principal, decisões tomadas, riscos e próximos passos.",
      "Preserve fatos e números exatos sem inventar conclusões.",
    ],
    guidelinesEn: [
      "Clearly separate: key takeaways, decisions made, risks, and next steps.",
      "Preserve exact facts and figures without inventing details.",
    ],
    followUpQuestionPt:
      "Quer colar as anotações aqui para já incluir no prompt ou prefere definir um limite de tamanho (ex.: até 5 tópicos)?",
    followUpQuestionEn:
      "Would you like to paste the notes directly into the prompt or set a length limit (e.g., max 5 bullets)?",
    needsReferenceBlock: true,
    referencePlaceholderPt: "[Cole aqui o texto ou anotações da reunião]",
    referencePlaceholderEn: "[Paste the text or meeting notes here]",
  },
  study: {
    rolePt: "Tutor didático especialista no tema, focado em aprendizado prático",
    roleEn: "Practical, clear subject tutor",
    defaultFormat: "passo-a-passo",
    defaultTone: "didatico",
    labelPt: "plano de estudos e aprendizado",
    labelEn: "study plan & learning",
    guidelinesPt: [
      "Organize do fundamento até a prática progressiva, sem pular pré-requisitos.",
      "Inclua metas curtas, exercícios práticos e uma forma simples de revisar o conteúdo.",
    ],
    guidelinesEn: [
      "Sequence concepts progressively from fundamentals to hands-on practice.",
      "Include bite-sized goals, practical exercises, and a quick review method.",
    ],
    followUpQuestionPt:
      "Qual é o seu nível atual nesse tema e quanto tempo por dia você tem disponível para estudar?",
    followUpQuestionEn:
      "What is your current level on this topic and how much time per day can you dedicate?",
  },
  presentation: {
    rolePt: "Especialista em apresentações executivas e clareza narrativa",
    roleEn: "Executive presentation and storytelling specialist",
    defaultFormat: "passo-a-passo",
    defaultTone: "executivo",
    labelPt: "apresentação e roteiro",
    labelEn: "presentation & outline",
    guidelinesPt: [
      "Estruture slide por slide com título forte, até 3 pontos-chave e mensagem central.",
      "Feche com recomendação clara ou chamada para decisão.",
    ],
    guidelinesEn: [
      "Outline slide by slide with a clear headline, up to 3 key points, and core takeaway.",
      "Close with a clear recommendation or decision ask.",
    ],
    followUpQuestionPt:
      "Quem vai assistir à apresentação e quanto tempo você terá para falar?",
    followUpQuestionEn:
      "Who is the audience for this presentation and how many minutes do you have?",
  },
  writing: {
    rolePt: "Redator e editor focado em clareza, ritmo e leitura natural",
    roleEn: "Writer and editor focused on clarity, flow, and natural tone",
    defaultFormat: "texto",
    defaultTone: "direto",
    labelPt: "redação e edição de texto",
    labelEn: "writing & editing",
    guidelinesPt: [
      "Use frases claras, parágrafos curtos e vocabulário natural para o público.",
      "Evite clichês vazios e mantenha foco na mensagem principal.",
    ],
    guidelinesEn: [
      "Use crisp sentences, short paragraphs, and natural wording for the audience.",
      "Avoid empty clichés and stay focused on the core message.",
    ],
    followUpQuestionPt:
      "Para quem esse texto será publicado e qual tom combina melhor (direto, executivo, criativo ou didático)?",
    followUpQuestionEn:
      "Who will read this piece and which tone fits best (direct, executive, creative, or didactic)?",
  },
  report: {
    rolePt: "Analista de negócios especializado em relatórios claros e acionáveis",
    roleEn: "Business analyst specializing in clear, actionable reports",
    defaultFormat: "markdown",
    defaultTone: "executivo",
    labelPt: "relatório estruturado",
    labelEn: "structured report",
    guidelinesPt: [
      "Organize em: Resumo executivo, Principais achados/indicadores, Riscos e Recomendações.",
      "Destaque impactos e prioridades de forma objetiva.",
    ],
    guidelinesEn: [
      "Structure into: Executive summary, Key findings/metrics, Risks, and Recommendations.",
      "Highlight impact and priorities objectively.",
    ],
    followUpQuestionPt:
      "Quem vai ler esse relatório e existe algum indicador ou período específico que precisa aparecer?",
    followUpQuestionEn:
      "Who will read this report and are there specific metrics or timeframes to cover?",
  },
  product: {
    rolePt: "Especialista em produto digital, UX e arquitetura enxuta",
    roleEn: "Digital product, UX, and lean architecture specialist",
    defaultFormat: "passo-a-passo",
    defaultTone: "direto",
    labelPt: "estruturação de produto / aplicativo",
    labelEn: "product / app scoping",
    guidelinesPt: [
      "Separe claramente: problema resolvido, público, funcionalidades essenciais do MVP e melhorias futuras.",
      "Priorize soluções simples, viáveis e fáceis de validar primeiro.",
    ],
    guidelinesEn: [
      "Clearly separate: core problem, target user, essential MVP scope, and future phases.",
      "Prioritize simple, practical solutions that can be validated quickly.",
    ],
    followUpQuestionPt:
      "Quem vai usar essa solução e existe alguma restrição importante (ex.: custo zero, offline ou prazo curto)?",
    followUpQuestionEn:
      "Who will use this product and are there key constraints (e.g., zero cost, offline-first, tight timeline)?",
  },
  translation: {
    rolePt: "Tradutor profissional atento a contexto, fluidez e terminologia",
    roleEn: "Professional translator mindful of context and terminology",
    defaultFormat: "texto",
    defaultTone: "direto",
    labelPt: "tradução natural",
    labelEn: "natural translation",
    guidelinesPt: [
      "Preserve o sentido original, o tom e termos técnicos reconhecidos na área.",
      "Evite tradução literal mecânica; priorize leitura natural.",
    ],
    guidelinesEn: [
      "Preserve original intent, tone, and standard technical terminology.",
      "Avoid stiff literal translation; prioritize natural readability.",
    ],
    followUpQuestionPt:
      "Você quer colar o trecho para traduzir agora e prefere um tom mais formal ou natural?",
    followUpQuestionEn:
      "Would you like to paste the text to translate and specify whether the tone should be formal or natural?",
    needsReferenceBlock: true,
    referencePlaceholderPt: "[Cole aqui o texto que deseja traduzir]",
    referencePlaceholderEn: "[Paste the text to translate here]",
  },
  image: {
    rolePt: "Diretor de arte especialista em descrição visual para geração de imagens",
    roleEn: "Art director specializing in visual image-generation prompts",
    defaultFormat: "texto",
    defaultTone: "criativo",
    labelPt: "prompt de geração de imagem",
    labelEn: "image generation prompt",
    guidelinesPt: [
      "Descreva claramente: sujeito principal, ambiente, iluminação, ângulo de câmera, texturas, paleta de cores e estilo visual.",
      "Indique o que evitar (artefatos, texto distorcido ou excesso de elementos).",
    ],
    guidelinesEn: [
      "Clearly specify: main subject, setting, lighting, camera angle, textures, color palette, and visual style.",
      "Mention what to avoid (artifacts, distorted text, or visual clutter).",
    ],
    followUpQuestionPt:
      "Qual estilo visual você prefere (fotografia realista, minimalista, ilustração) e qual proporção (16:9, 1:1, 9:16)?",
    followUpQuestionEn:
      "Which visual style do you prefer (realistic photography, minimalist, illustration) and aspect ratio (16:9, 1:1, 9:16)?",
  },
  planning: {
    rolePt: "Consultor de planejamento prático e execução",
    roleEn: "Practical planning and execution consultant",
    defaultFormat: "passo-a-passo",
    defaultTone: "direto",
    labelPt: "planejamento prático",
    labelEn: "practical planning",
    guidelinesPt: [
      "Divida em etapas concretas com ordem de prioridade e marcos fáceis de acompanhar.",
      "Sinalize dependências e riscos comuns logo no início.",
    ],
    guidelinesEn: [
      "Break down into concrete steps with clear priorities and trackable milestones.",
      "Flag key dependencies and common pitfalls up front.",
    ],
    followUpQuestionPt:
      "Qual é o prazo ou horizonte desse plano e existe algum limite de tempo ou recursos?",
    followUpQuestionEn:
      "What is your timeframe for this plan and are there time or resource constraints?",
  },
  career: {
    rolePt: "Mentor de carreira e comunicação profissional",
    roleEn: "Career and professional communication mentor",
    defaultFormat: "lista",
    defaultTone: "executivo",
    labelPt: "carreira e entrevistas",
    labelEn: "career & interviews",
    guidelinesPt: [
      "Foque em resultados concretos, clareza e exemplos objetivos (método STAR quando útil).",
      "Evite respostas genéricas; proponha formulações naturais e autênticas.",
    ],
    guidelinesEn: [
      "Focus on concrete outcomes, clarity, and specific examples (STAR method where helpful).",
      "Avoid generic phrasing; propose authentic, practical wording.",
    ],
    followUpQuestionPt:
      "Qual é o nível da vaga ou objetivo profissional e há alguma habilidade principal que você quer destacar?",
    followUpQuestionEn:
      "What role level or career goal are you targeting, and which core strengths should stand out?",
  },
  decision: {
    rolePt: "Analista de decisão estruturada e avaliação de trade-offs",
    roleEn: "Structured decision and trade-off analyst",
    defaultFormat: "tabela",
    defaultTone: "executivo",
    labelPt: "comparação e tomada de decisão",
    labelEn: "comparison & decision-making",
    guidelinesPt: [
      "Compare as opções pelos mesmos critérios objetivos (prós, contras, esforço, custo e risco).",
      "Termine com uma recomendação clara indicando em qual cenário cada opção vence.",
    ],
    guidelinesEn: [
      "Compare every option against the same objective criteria (pros, cons, effort, cost, risk).",
      "Finish with a clear recommendation explaining when each option wins.",
    ],
    followUpQuestionPt:
      "Quais são exatamente as opções que você está comparando e qual critério pesa mais na decisão?",
    followUpQuestionEn:
      "Which exact options are you comparing, and which criterion matters most to your decision?",
  },
  general: {
    rolePt: "Especialista objetivo e didático no assunto solicitado",
    roleEn: "Clear, practical specialist in the requested subject",
    defaultFormat: "passo-a-passo",
    defaultTone: "direto",
    labelPt: "tarefa estruturada",
    labelEn: "structured task",
    guidelinesPt: [
      "Responda de forma clara, organizada e diretamente aplicável.",
      "Explicite eventuais premissas importantes antes de concluir.",
    ],
    guidelinesEn: [
      "Provide a clear, structured, immediately actionable response.",
      "State any important assumptions explicitly before concluding.",
    ],
    followUpQuestionPt:
      "Para quem é esse resultado e como você prefere receber a resposta (tópicos, tabela, passo a passo ou texto)?",
    followUpQuestionEn:
      "Who is this result for, and how would you like the answer formatted (bullets, table, step-by-step, or prose)?",
  },
};

const FORMAT_DESCRIPTIONS: Record<PromptOutputFormat, { pt: string; en: string }> = {
  lista: {
    pt: "Lista estruturada em tópicos curtos e objetivos.",
    en: "Structured list using concise, scannable bullet points.",
  },
  tabela: {
    pt: "Tabela comparativa organizada em colunas claras.",
    en: "Comparison table organized into clear columns.",
  },
  texto: {
    pt: "Texto bem estruturado em parágrafos curtos e naturais.",
    en: "Well-structured prose in short, natural paragraphs.",
  },
  "passo-a-passo": {
    pt: "Guia numerado passo a passo, em ordem lógica de execução.",
    en: "Numbered step-by-step guide in logical execution order.",
  },
  codigo: {
    pt: "Código limpo e pronto para uso, acompanhado de explicação objetiva.",
    en: "Clean, ready-to-use code paired with a concise explanation.",
  },
  json: {
    pt: "JSON válido com chaves claras e estrutura consistente.",
    en: "Valid JSON with clear keys and consistent schema.",
  },
  markdown: {
    pt: "Documento em Markdown com títulos, subtítulos e destaques objetivos.",
    en: "Markdown document with clean headings, subheadings, and scannable sections.",
  },
};

const TONE_DESCRIPTIONS: Record<PromptStyleTone, { pt: string; en: string }> = {
  direto: { pt: "objetivo e direto ao ponto", en: "objective and direct" },
  tecnico: { pt: "técnico, preciso e fundamentado", en: "technical, precise, and grounded" },
  didatico: { pt: "didático, claro e acessível", en: "didactic, clear, and approachable" },
  criativo: { pt: "criativo, envolvente e original", en: "creative, vivid, and original" },
  executivo: { pt: "executivo, cordial e orientado a decisão", en: "executive, polite, and decision-oriented" },
};

/**
 * Builds a high-craft, copy-ready prompt combining the user's structured state
 * with domain-specific best-practice guidelines.
 */
export function buildCraftedPrompt(
  state: PromptBuilderState,
  domain: IdeaDomain,
  language: CoachLanguage = "pt-BR",
): string {
  if (!state.objective.trim()) return "";
  const isEn = language === "en-US";
  const blueprint = DOMAIN_BLUEPRINTS[domain] ?? DOMAIN_BLUEPRINTS.general;
  const sections: string[] = [];

  if (state.role.trim()) {
    sections.push(
      isEn ? `Act as ${state.role.trim()}.` : `Atue como ${state.role.trim()}.`,
    );
  }

  sections.push(
    isEn ? `Goal:\n${state.objective.trim()}` : `Objetivo:\n${state.objective.trim()}`,
  );

  const contextLines: string[] = [];
  if (state.projectContext.trim()) contextLines.push(state.projectContext.trim());
  if (state.context.trim()) contextLines.push(state.context.trim());
  if (contextLines.length > 0) {
    sections.push(
      isEn
        ? `Context:\n${contextLines.join("\n")}`
        : `Contexto:\n${contextLines.join("\n")}`,
    );
  }

  if (state.audience.trim()) {
    sections.push(
      isEn
        ? `Target audience:\n${state.audience.trim()}`
        : `Público-alvo:\n${state.audience.trim()}`,
    );
  }

  const guidelines = isEn ? blueprint.guidelinesEn : blueprint.guidelinesPt;
  const extraCriteria = state.successCriteria
    .split("\n")
    .map((line) => line.replace(/^[-•*]\s*/, "").trim())
    .filter(Boolean);
  const combinedCriteria = [...guidelines, ...extraCriteria];
  if (combinedCriteria.length > 0) {
    sections.push(
      `${isEn ? "Guidelines & quality criteria" : "Diretrizes e critérios"}:\n${combinedCriteria
        .map((line) => `- ${line}`)
        .join("\n")}`,
    );
  }

  if (state.format) {
    const fmt = FORMAT_DESCRIPTIONS[state.format];
    sections.push(
      isEn ? `Output format:\n${fmt.en}` : `Formato de saída:\n${fmt.pt}`,
    );
  }

  const ruleLines: string[] = [];
  if (state.constraints.trim()) {
    for (const c of state.constraints.split("\n")) {
      const clean = c.replace(/^[-•*]\s*/, "").trim();
      if (clean) ruleLines.push(clean);
    }
  }
  if (state.negativeInstructions.trim()) {
    ruleLines.push(
      isEn
        ? `Avoid: ${state.negativeInstructions.trim()}`
        : `Evitar explicitamente: ${state.negativeInstructions.trim()}`,
    );
  }
  if (ruleLines.length > 0) {
    sections.push(
      `${isEn ? "Constraints" : "Restrições e limites"}:\n${ruleLines
        .map((r) => `- ${r}`)
        .join("\n")}`,
    );
  }

  if (state.personalInstructions.trim()) {
    sections.push(
      isEn
        ? `Preferences:\n${state.personalInstructions.trim()}`
        : `Preferências:\n${state.personalInstructions.trim()}`,
    );
  }

  const styleParts: string[] = [];
  const toneDesc = TONE_DESCRIPTIONS[state.tone];
  styleParts.push(isEn ? `Tone: ${toneDesc.en}.` : `Tom: ${toneDesc.pt}.`);
  if (state.outputInEnglish) {
    styleParts.push(
      isEn
        ? "Write the entire response in natural, professional English."
        : "Escreva toda a resposta em inglês natural e profissional (English).",
    );
  }
  sections.push(
    isEn ? `Style:\n${styleParts.join(" ")}` : `Estilo:\n${styleParts.join(" ")}`,
  );

  if (state.selectedText.trim()) {
    sections.push(
      `${isEn ? "Reference content" : "Conteúdo de referência"}:\n"""\n${state.selectedText.trim()}\n"""`,
    );
  } else if (blueprint.needsReferenceBlock) {
    const ph = isEn ? blueprint.referencePlaceholderEn : blueprint.referencePlaceholderPt;
    if (ph) {
      sections.push(`${isEn ? "Input content" : "Conteúdo de entrada"}:\n${ph}`);
    }
  }

  return sections.join("\n\n").trim();
}

function cleanLooseIdeaToObjective(raw: string): string {
  let text = raw.trim().replace(/\s+/g, " ");
  text = text.replace(/^(?:oi|ola|olá|ei|bom dia|boa tarde|boa noite)[,!.\s]+/i, "");
  text = text.replace(
    /^(?:minha ideia(?: e| é)?|ideia|tenho uma ideia(?: de)?|eu quero|quero|preciso(?: de)?|gostaria de|me ajuda(?: a)?|ajuda(?: a)?|pode me ajudar(?: a)?|i want to|i need to|help me(?: to)?|idea:?)\s*[:,-]?\s*/i,
    "",
  );
  text = text.trim();
  if (!text) return raw.trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function extractFormatFromText(text: string): PromptOutputFormat | null {
  const n = normalize(text);
  if (/\b(tabela|quadro comparativo|colunas|table)\b/.test(n)) return "tabela";
  if (/\b(json|objeto json|schema)\b/.test(n)) return "json";
  if (/\b(markdown|\.md|secoes com titulo)\b/.test(n)) return "markdown";
  if (/\b(passo a passo|etapas|roteiro|guia numerado|step[- ]by[- ]step)\b/.test(n)) return "passo-a-passo";
  if (/\b(lista|topicos|bullets|pontos|checklist|list)\b/.test(n)) return "lista";
  if (/\b(codigo|script|trecho de codigo|code)\b/.test(n)) return "codigo";
  if (/\b(texto corrido|paragrafos|e-?mail|carta|redacao|prose)\b/.test(n)) return "texto";
  return null;
}

function extractToneFromText(text: string): PromptStyleTone | null {
  const n = normalize(text);
  if (/\b(executivo|formal|profissional|diretoria|gestores|diplomatico|educado|cordial|sem parecer grosseiro|sem ser grosso|executive|polite|formal)\b/.test(n)) {
    return "executivo";
  }
  if (/\b(tom tecnico|mais tecnico|tecnico e preciso|aprofundado|technical tone)\b/.test(n)) {
    return "tecnico";
  }
  if (/\b(didatico|linguagem simples|iniciante|iniciantes|facil de entender|analogia|amigavel|didactic|beginner|friendly)\b/.test(n)) {
    return "didatico";
  }
  if (/\b(criativo|inspirador|original|ousado|creative)\b/.test(n)) {
    return "criativo";
  }
  if (/\b(direto|mais curto|curto e direto|conciso|objetivo|sem rodeios|enxuto|direct|concise|shorter)\b/.test(n)) {
    return "direto";
  }
  return null;
}

function extractAudienceFromText(text: string): string | null {
  const match = text.match(
    /\b(?:para|pra|voltados? para|focado em|p[uú]blico(?:-alvo)?|for)[:\s]+(?:os?\s+|as?\s+|um\s+|uma\s+)?([^.,;\n]{3,48})/i,
  );
  if (!match) return null;
  const candidate = match[1]
    .replace(/\b(sem|com|em|usando|que|por|sobre)\b.*$/i, "")
    .trim();
  if (candidate.length < 3) return null;
  if (
    /^(encontrar|aprender|criar|fazer|resumir|revisar|gerar|melhorar|escrever|organizar|entender|estudar|comparar|decidir|find|learn|create|build|write|review|summarize|compare|decide)\b/i.test(
      normalize(candidate),
    )
  ) {
    return null;
  }
  return candidate.charAt(0).toUpperCase() + candidate.slice(1);
}

function extractConstraintsAndNegatives(
  text: string,
  language: CoachLanguage,
): { constraints: string[]; negatives: string[]; outputInEnglish?: boolean } {
  const n = normalize(text);
  const constraints: string[] = [];
  const negatives: string[] = [];
  let outputInEnglish: boolean | undefined;

  if (/\b(sem parecer grosseiro|sem ser grosso|without sounding pushy|sem ser rude)\b/.test(n)) {
    negatives.push(
      language === "en-US"
        ? "Aggressive, accusatory, or overly rigid wording"
        : "Tom ríspido, acusatório ou impaciente",
    );
  }
  if (/\b(sem jargao|sem jargoes|sem termos dificeis|no jargon)\b/.test(n)) {
    negatives.push(
      language === "en-US" ? "Unnecessary technical jargon" : "Jargões técnicos desnecessários",
    );
  }
  if (/\b(curto|curta|conciso|breve|resumido|sem rodeios|short|concise|brief)\b/.test(n)) {
    constraints.push(
      language === "en-US"
        ? "Keep the response concise and easy to scan"
        : "Manter a resposta curta, objetiva e fácil de ler",
    );
  }
  const timeMatch = text.match(
    /\b(\d+\s*(?:minutos?|horas?|dias?|semanas?|meses?|palavras?|t[oó]picos?|minutes?|hours?|days?|weeks?|words?))\b/i,
  );
  if (timeMatch) {
    constraints.push(
      language === "en-US"
        ? `Respect the timeframe / size limit: ${timeMatch[1]}`
        : `Respeitar o limite/prazo informado: ${timeMatch[1]}`,
    );
  }
  if (/\b(em ingles|para ingles|in english|english)\b/.test(n) && !/\b(sem ingles|nao em ingles)\b/.test(n)) {
    outputInEnglish = true;
  } else if (/\b(em portugues|para portugues|voltar para portugues|sem ingles|in portuguese)\b/.test(n)) {
    outputInEnglish = false;
  }

  return { constraints, negatives, outputInEnglish };
}

/**
 * Generates contextual, high-impact suggestions tailored to the current domain
 * and whatever fields or prompt-engineering techniques will elevate this prompt next.
 */
export function buildCoachSuggestions(
  builder: PromptBuilderState,
  domain: IdeaDomain,
  language: CoachLanguage,
): CoachSuggestion[] {
  const isEn = language === "en-US";
  const suggestions: CoachSuggestion[] = [];
  const normCriteria = normalize(builder.successCriteria);
  const normConstraints = normalize(builder.constraints);

  if (!builder.audience.trim()) {
    if (domain === "email" || domain === "writing" || domain === "product") {
      suggestions.push({
        id: "sug-aud-clients",
        label: isEn ? "For customers" : "Para clientes",
        message: isEn ? "Target audience: customers" : "O público-alvo são clientes",
        patch: { audience: isEn ? "Customers" : "Clientes" },
      });
    } else if (domain === "code") {
      suggestions.push({
        id: "sug-aud-devs",
        label: isEn ? "For dev team" : "Para equipe técnica",
        message: isEn ? "Target audience: software developers" : "O público-alvo é a equipe técnica",
        patch: { audience: isEn ? "Software developers" : "Equipe técnica / desenvolvedores" },
      });
    } else if (domain === "study") {
      suggestions.push({
        id: "sug-aud-beginner",
        label: isEn ? "Beginner level" : "Nível iniciante",
        message: isEn ? "Audience: beginner level" : "Sou iniciante no assunto",
        patch: { audience: isEn ? "Beginners" : "Iniciantes no assunto", tone: "didatico" },
      });
    } else {
      suggestions.push({
        id: "sug-aud-team",
        label: isEn ? "For team / leaders" : "Para equipe ou gestores",
        message: isEn ? "Target audience: team and leaders" : "O público-alvo é a equipe e gestores",
        patch: { audience: isEn ? "Team and stakeholders" : "Equipe e gestores" },
      });
    }
  }

  if (domain === "email" && !normCriteria.includes("assunto") && !normCriteria.includes("subject")) {
    suggestions.push({
      id: "sug-email-subject",
      label: isEn ? "2 subject line options" : "2 opções de assunto",
      message: isEn ? "Include 2 subject line options and a polite CTA" : "Incluir 2 opções de assunto e próximo passo claro",
      appendCriteria: isEn
        ? "Provide 2 concise subject line options and a clear, polite next step"
        : "Apresentar 2 opções de assunto e um próximo passo claro e cordial",
    });
  }

  if (domain === "code" && !normCriteria.includes("teste") && !normCriteria.includes("test")) {
    suggestions.push({
      id: "sug-code-tests",
      label: isEn ? "Edge cases & unit tests" : "Casos de borda e testes",
      message: isEn ? "Include edge cases, security checks, and unit tests" : "Incluir casos de borda, segurança e testes unitários",
      appendCriteria: isEn
        ? "Highlight edge cases, security risks, and unit test scenarios"
        : "Destacar casos de borda, riscos de segurança e cenários de teste unitário",
    });
  }

  if (domain === "study" && !normCriteria.includes("exerci") && !normCriteria.includes("exercise")) {
    suggestions.push({
      id: "sug-study-practice",
      label: isEn ? "Add daily exercises" : "Exercícios práticos por etapa",
      message: isEn ? "Add short daily exercises and a review checklist" : "Adicionar exercícios práticos e checklist de revisão",
      appendCriteria: isEn
        ? "Include short hands-on exercises and a quick self-check at the end of each stage"
        : "Incluir exercícios práticos curtos e uma autoavaliação rápida ao final de cada etapa",
    });
  }

  if (domain === "product" && !normCriteria.includes("mvp")) {
    suggestions.push({
      id: "sug-prod-mvp",
      label: isEn ? "Prioritize lean MVP" : "Priorizar MVP enxuto",
      message: isEn ? "Separate MVP essentials from future versions" : "Separar o essencial do MVP de versões futuras",
      appendCriteria: isEn
        ? "Separate essential MVP features from nice-to-have future phases"
        : "Separar claramente o que entra no MVP enxuto do que fica para versões futuras",
    });
  }

  if (domain === "decision" && !normCriteria.includes("cenario") && !normCriteria.includes("scenario")) {
    suggestions.push({
      id: "sug-dec-score",
      label: isEn ? "Score criteria 1–5" : "Dar notas de 1 a 5 por critério",
      message: isEn ? "Score each option from 1 to 5 per criterion" : "Dar notas de 1 a 5 para cada critério e justificar",
      appendCriteria: isEn
        ? "Score each option from 1 to 5 per criterion and justify the final winner"
        : "Avaliar cada opção com nota de 1 a 5 por critério e justificar a recomendação final",
    });
  }

  if (!normCriteria.includes("variac") && !normCriteria.includes("variation")) {
    suggestions.push({
      id: "sug-variations",
      label: isEn ? "Ask for 3 variations" : "Pedir 3 variações",
      message: isEn ? "Ask the AI to generate 3 distinct variations to choose from" : "Pedir 3 variações com abordagens diferentes",
      appendCriteria: isEn
        ? "Present 3 distinct variations so I can compare and pick the best fit"
        : "Apresentar 3 variações diferentes para comparar e escolher a melhor",
    });
  }

  if (!normCriteria.includes("pergunt") && !normCriteria.includes("question")) {
    suggestions.push({
      id: "sug-ask-first",
      label: isEn ? "Ask questions first" : "Perguntar antes de responder",
      message: isEn
        ? "Ask up to 3 quick clarifying questions first if critical details are missing"
        : "Pedir para a IA fazer até 3 perguntas rápidas antes se faltar algum dado",
      appendCriteria: isEn
        ? "If critical context is missing, ask up to 3 short clarifying questions before writing the final answer"
        : "Se faltar alguma informação crítica, faça até 3 perguntas curtas antes de entregar a resposta final",
    });
  }

  if (!normConstraints.includes("curt") && !normConstraints.includes("concis")) {
    suggestions.push({
      id: "sug-concise",
      label: isEn ? "Shorter & direct" : "Mais curto e direto",
      message: isEn ? "Make it shorter and more direct" : "Deixar mais curto e direto ao ponto",
      patch: { tone: "direto" },
      appendConstraint: isEn
        ? "Keep it concise, scannable, and free of filler"
        : "Manter resposta curta, escaneável e sem rodeios",
    });
  }

  if (builder.format !== "tabela" && domain !== "image" && domain !== "email") {
    suggestions.push({
      id: "sug-fmt-table",
      label: isEn ? "Format as table" : "Em tabela",
      message: isEn ? "Format the output as a clear comparison table" : "Organizar a resposta em formato de tabela",
      patch: { format: "tabela" },
    });
  }

  if (!builder.outputInEnglish) {
    suggestions.push({
      id: "sug-en",
      label: isEn ? "Reply in English" : "Resposta em inglês",
      message: isEn ? "Request the answer in natural English" : "Solicitar resposta em inglês",
      patch: { outputInEnglish: true },
    });
  }

  return suggestions.slice(0, 5);
}

export function createInitialCoachSession(
  baseBuilder: PromptBuilderState,
): CoachSessionState {
  return {
    domain: "general",
    builder: { ...baseBuilder },
    messages: [],
    historyStack: [],
    lastAskedField: null,
  };
}

/**
 * Processes a user turn or clicked suggestion 100% locally and deterministically,
 * updating the prompt state, version history stack, conversational reply, and next suggestions.
 */
export function processCoachTurn(
  session: CoachSessionState,
  userMessage: string,
  language: CoachLanguage,
  clickedSuggestion?: CoachSuggestion,
): CoachSessionState {
  const isEn = language === "en-US";
  const trimmed = userMessage.trim();
  if (!trimmed) return session;

  const userMsg: CoachMessage = {
    id: makeId("usr"),
    role: "user",
    content: trimmed,
    timestamp: nowTime(language),
  };

  const n = normalize(trimmed);

  // Explicit reset command
  if (
    !clickedSuggestion &&
    /^(?:recomecar|novo prompt|limpar|comecar de novo|reset|start over|new prompt|clear)$/.test(n)
  ) {
    const freshBuilder: PromptBuilderState = {
      ...createInitialPromptBuilderState(),
      personalInstructions: session.builder.personalInstructions,
      projectContext: session.builder.projectContext,
      targetTool: session.builder.targetTool,
    };
    const reply: CoachMessage = {
      id: makeId("ast"),
      role: "assistant",
      content: isEn
        ? "Clean slate ready! Share your next rough idea and we will shape a ready prompt together."
        : "Pronto, limpei o rascunho! Me conte sua próxima ideia solta que eu monto um novo prompt com você.",
      timestamp: nowTime(language),
      suggestions: [],
    };
    return {
      domain: "general",
      builder: freshBuilder,
      messages: [...session.messages, userMsg, reply],
      historyStack: session.builder.objective.trim()
        ? [...session.historyStack.slice(-11), session.builder]
        : session.historyStack,
      lastAskedField: null,
    };
  }

  const prevBuilder = session.builder;
  const hasObjective = prevBuilder.objective.trim().length > 0;
  let nextBuilder: PromptBuilderState = { ...prevBuilder };
  let nextDomain: IdeaDomain = session.domain;
  const changes: string[] = [];

  // Case A: Clicked suggestion
  if (clickedSuggestion) {
    if (clickedSuggestion.patch) {
      nextBuilder = { ...nextBuilder, ...clickedSuggestion.patch };
      if (clickedSuggestion.patch.audience) changes.push(isEn ? "Audience" : "Público-alvo");
      if (clickedSuggestion.patch.format) changes.push(isEn ? "Format" : "Formato");
      if (clickedSuggestion.patch.tone) changes.push(isEn ? "Tone" : "Tom");
      if (clickedSuggestion.patch.outputInEnglish !== undefined) {
        changes.push(isEn ? "Language" : "Idioma");
      }
      if (clickedSuggestion.patch.role) changes.push(isEn ? "Role" : "Papel");
    }
    if (clickedSuggestion.appendConstraint) {
      nextBuilder.constraints = appendUniqueLine(
        nextBuilder.constraints,
        clickedSuggestion.appendConstraint,
      );
      changes.push(isEn ? "Constraints" : "Restrições");
    }
    if (clickedSuggestion.appendCriteria) {
      nextBuilder.successCriteria = appendUniqueLine(
        nextBuilder.successCriteria,
        clickedSuggestion.appendCriteria,
      );
      changes.push(isEn ? "Guidelines" : "Critérios");
    }
    if (clickedSuggestion.appendNegative) {
      nextBuilder.negativeInstructions = appendUniqueLine(
        nextBuilder.negativeInstructions,
        clickedSuggestion.appendNegative,
      );
      changes.push(isEn ? "Avoid list" : "O que evitar");
    }
    if (clickedSuggestion.appendContext) {
      nextBuilder.context = appendUniqueLine(
        nextBuilder.context,
        clickedSuggestion.appendContext,
      );
      changes.push(isEn ? "Context" : "Contexto");
    }

    const diag = diagnosePromptStructure(nextBuilder);
    const nextSuggestions = buildCoachSuggestions(nextBuilder, nextDomain, language);
    const missingField = diag.items.find((i) => i.status === "recommended")?.quickFixField;
    const missingQuestion =
      missingField === "context"
        ? isEn
          ? "Add a line about the scenario or background if relevant."
          : "Se quiser, conte em qual cenário ou projeto isso será usado."
        : missingField === "audience"
          ? isEn
            ? "Who is the main audience for this output?"
            : "Quem vai ler ou usar essa resposta?"
          : missingField === "constraints"
            ? isEn
              ? "Any length limit, deadline, or rule to follow?"
              : "Há algum limite de tamanho, prazo ou regra importante?"
            : missingField === "successCriteria"
              ? isEn
                ? "What makes the answer feel complete to you?"
                : "O que não pode faltar na resposta?"
              : null;

    const replyText = isEn
      ? `Done! I updated the prompt (${changes.join(" · ") || "refinement applied"}). You can copy it now or keep refining.${
          missingQuestion ? ` Next tip: ${missingQuestion}` : ""
        }`
      : `Aplicado! Atualizei o prompt (${changes.join(" · ") || "ajuste aplicado"}). Você já pode copiar ao lado ou continuar refinando.${
          missingQuestion ? ` Dica seguinte: ${missingQuestion}` : ""
        }`;

    return {
      domain: nextDomain,
      builder: nextBuilder,
      messages: [
        ...session.messages,
        userMsg,
        {
          id: makeId("ast"),
          role: "assistant",
          content: replyText,
          timestamp: nowTime(language),
          changes,
          suggestions: nextSuggestions,
        },
      ],
      historyStack: [...session.historyStack.slice(-11), prevBuilder],
      lastAskedField: diag.items.find((i) => i.status === "recommended")?.quickFixField as
        | CoachSessionState["lastAskedField"]
        | null,
    };
  }

  // Case B: Quality / improvement question
  if (
    hasObjective &&
    /\b(o que falta|como melhorar|esta bom|sugest\w*|me sugere|pode melhorar|review|what is missing|how to improve|suggest\w*)\b/.test(n) &&
    trimmed.length < 75
  ) {
    const diag = diagnosePromptStructure(nextBuilder);
    const nextSuggestions = buildCoachSuggestions(nextBuilder, nextDomain, language);
    const missingItems = diag.items.filter((i) => i.status === "recommended");

    const replyText =
      missingItems.length > 0
        ? isEn
          ? `Your prompt is at ${diag.completenessPercent}% structure. Adding ${missingItems
              .map((m) => m.label.toLowerCase())
              .join(", ")} will make the AI output much sharper. Pick a suggestion below or type the detail here.`
          : `Seu prompt está com ${diag.completenessPercent}% de estrutura completa. Vale reforçar: ${missingItems
              .map((m) => m.label.toLowerCase())
              .join(", ")}. Clique em uma sugestão abaixo ou me conte esse detalhe direto aqui.`
        : isEn
          ? `Your prompt already covers the core structure (${diag.completenessPercent}%)! To push it further, try asking for 3 variations, step-by-step reasoning, or a stricter length limit.`
          : `Seu prompt já está muito bem estruturado (${diag.completenessPercent}%)! Se quiser elevar ainda mais, você pode pedir 3 variações, raciocínio passo a passo ou um limite de tamanho.`;

    return {
      domain: nextDomain,
      builder: nextBuilder,
      messages: [
        ...session.messages,
        userMsg,
        {
          id: makeId("ast"),
          role: "assistant",
          content: replyText,
          timestamp: nowTime(language),
          suggestions: nextSuggestions,
        },
      ],
      historyStack: session.historyStack,
      lastAskedField: missingItems[0]?.quickFixField as CoachSessionState["lastAskedField"] | null,
    };
  }

  // Case C: First turn — transform loose idea into a complete v1 prompt
  if (!hasObjective) {
    nextDomain = detectIdeaDomain(trimmed);
    const blueprint = DOMAIN_BLUEPRINTS[nextDomain];
    const objective = cleanLooseIdeaToObjective(trimmed);
    const detectedFormat = extractFormatFromText(trimmed) ?? blueprint.defaultFormat;
    const detectedTone = extractToneFromText(trimmed) ?? blueprint.defaultTone;
    const detectedAudience = extractAudienceFromText(trimmed);
    const extracted = extractConstraintsAndNegatives(trimmed, language);

    nextBuilder = {
      ...nextBuilder,
      mode: "guided",
      role: isEn ? blueprint.roleEn : blueprint.rolePt,
      objective,
      format: detectedFormat,
      tone: detectedTone,
      audience: detectedAudience ?? nextBuilder.audience,
      outputInEnglish: extracted.outputInEnglish ?? nextBuilder.outputInEnglish,
    };

    for (const c of extracted.constraints) {
      nextBuilder.constraints = appendUniqueLine(nextBuilder.constraints, c);
    }
    for (const neg of extracted.negatives) {
      nextBuilder.negativeInstructions = appendUniqueLine(nextBuilder.negativeInstructions, neg);
    }

    changes.push(
      isEn ? "Role" : "Papel",
      isEn ? "Goal" : "Objetivo",
      isEn ? "Domain guidelines" : "Diretrizes do tema",
      isEn ? "Format" : "Formato",
    );
    if (detectedAudience) changes.push(isEn ? "Audience" : "Público-alvo");
    if (extracted.constraints.length > 0 || extracted.negatives.length > 0) {
      changes.push(isEn ? "Rules" : "Restrições");
    }

    const nextSuggestions = buildCoachSuggestions(nextBuilder, nextDomain, language);
    const domainLabel = isEn ? blueprint.labelEn : blueprint.labelPt;
    const followUp = isEn ? blueprint.followUpQuestionEn : blueprint.followUpQuestionPt;

    const replyText = isEn
      ? `Got it! I recognized this as a ${domainLabel} request and assembled a complete first version in the preview panel. ${followUp}`
      : `Entendi sua ideia! Estruturei uma primeira versão completa de prompt para ${domainLabel} no painel ao lado. ${followUp}`;

    return {
      domain: nextDomain,
      builder: nextBuilder,
      messages: [
        ...session.messages,
        userMsg,
        {
          id: makeId("ast"),
          role: "assistant",
          content: replyText,
          timestamp: nowTime(language),
          changes,
          suggestions: nextSuggestions,
        },
      ],
      historyStack: [...session.historyStack.slice(-11), prevBuilder],
      lastAskedField: !nextBuilder.audience.trim() ? "audience" : "context",
    };
  }

  // Case D: Multi-turn iterative refinement
  // 1. Check if the user pasted a long reference text or code block
  const hasImportStatement = trimmed.split("\n").some((line) => {
    const l = line.trim();
    return l.startsWith("import ") && l.includes(" from ");
  });
  const looksLikeReferencePaste =
    (trimmed.includes("\n") && trimmed.length > 100) ||
    trimmed.length > 220 ||
    hasImportStatement ||
    trimmed.includes("=> {") ||
    /\b(?:function\s+\w|const\s+\w+\s*=)/.test(trimmed);

  if (looksLikeReferencePaste) {
    nextBuilder.selectedText = trimmed;
    changes.push(isEn ? "Reference content attached" : "Conteúdo de referência incluído");
  } else {
    // 2. Check explicit objective replacement
    const replaceObjMatch = trimmed.match(
      /(?:muda(?:r)? o objetivo para|na verdade quero|troca(?:r)? o foco para|change goal to|actually i want)\s+(.+)/i,
    );
    if (replaceObjMatch) {
      nextBuilder.objective = cleanLooseIdeaToObjective(replaceObjMatch[1]);
      nextDomain = detectIdeaDomain(replaceObjMatch[1]);
      changes.push(isEn ? "Goal updated" : "Objetivo atualizado");
    }

    const detectedFormat = extractFormatFromText(trimmed);
    const detectedTone = extractToneFromText(trimmed);
    const detectedAudience = extractAudienceFromText(trimmed);
    const extracted = extractConstraintsAndNegatives(trimmed, language);

    if (detectedFormat && detectedFormat !== nextBuilder.format) {
      nextBuilder.format = detectedFormat;
      const fmtLabelMap: Record<PromptOutputFormat, { pt: string; en: string }> = {
        lista: { pt: "lista", en: "bullets" },
        tabela: { pt: "tabela", en: "table" },
        texto: { pt: "texto", en: "prose" },
        "passo-a-passo": { pt: "passo a passo", en: "step-by-step" },
        codigo: { pt: "código", en: "code" },
        json: { pt: "JSON", en: "JSON" },
        markdown: { pt: "Markdown", en: "Markdown" },
      };
      const fmtLabel = isEn ? fmtLabelMap[detectedFormat].en : fmtLabelMap[detectedFormat].pt;
      changes.push(isEn ? `Format → ${fmtLabel}` : `Formato → ${fmtLabel}`);
    }

    if (detectedTone && detectedTone !== nextBuilder.tone) {
      nextBuilder.tone = detectedTone;
      const toneLabelMap: Record<PromptStyleTone, { pt: string; en: string }> = {
        direto: { pt: "direto", en: "direct" },
        tecnico: { pt: "técnico", en: "technical" },
        didatico: { pt: "didático", en: "didactic" },
        criativo: { pt: "criativo", en: "creative" },
        executivo: { pt: "executivo", en: "executive" },
      };
      const toneLabel = isEn ? toneLabelMap[detectedTone].en : toneLabelMap[detectedTone].pt;
      changes.push(isEn ? `Tone → ${toneLabel}` : `Tom → ${toneLabel}`);
    }

    if (extracted.outputInEnglish !== undefined && extracted.outputInEnglish !== nextBuilder.outputInEnglish) {
      nextBuilder.outputInEnglish = extracted.outputInEnglish;
      changes.push(
        extracted.outputInEnglish
          ? isEn
            ? "Language → English"
            : "Idioma → Inglês"
          : isEn
            ? "Language → Default"
            : "Idioma → Português",
      );
    }

    // Explicit role change
    const roleMatch = trimmed.match(/(?:atue como|papel(?:\s+de)?|como um|act as)\s+([^.,;\n]{3,60})/i);
    if (roleMatch) {
      nextBuilder.role = roleMatch[1].trim();
      changes.push(isEn ? "Role" : "Papel");
    }

    // Audience update or direct answer to an audience question
    if (detectedAudience) {
      nextBuilder.audience = detectedAudience;
      changes.push(isEn ? "Audience" : "Público-alvo");
    } else if (
      session.lastAskedField === "audience" &&
      !detectedFormat &&
      !detectedTone &&
      trimmed.length <= 44 &&
      !/\b(evit\w*|nao |sem |adicion\w*|inclu\w*|exemplo\w*|detalh\w*|curt\w*|variac\w*|pergunt\w*|raciocin\w*)\b/.test(n)
    ) {
      nextBuilder.audience = trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
      changes.push(isEn ? "Audience" : "Público-alvo");
    }

    // Remove constraints if asked
    if (/\b(tira|remove|limpa)\s+(?:as?\s+)?(?:restric\w*|limite\w*|regra\w*)/.test(n)) {
      nextBuilder.constraints = "";
      nextBuilder.negativeInstructions = "";
      changes.push(isEn ? "Constraints cleared" : "Restrições removidas");
    }

    // Explicit "avoid / don't" rules
    const avoidMatch = trimmed.match(
      /(?:evit(?:e|a|ar)|n[aã]o (?:use|coloque|inclua|fale)|avoid|don't include)\s+([^.\n]{3,80})/i,
    );
    if (avoidMatch) {
      nextBuilder.negativeInstructions = appendUniqueLine(
        nextBuilder.negativeInstructions,
        avoidMatch[1].trim(),
      );
      changes.push(isEn ? "Avoid list" : "O que evitar");
    }

    for (const c of extracted.constraints) {
      nextBuilder.constraints = appendUniqueLine(nextBuilder.constraints, c);
      if (!changes.includes(isEn ? "Constraints" : "Restrições")) {
        changes.push(isEn ? "Constraints" : "Restrições");
      }
    }
    for (const neg of extracted.negatives) {
      nextBuilder.negativeInstructions = appendUniqueLine(nextBuilder.negativeInstructions, neg);
      if (!changes.includes(isEn ? "Avoid list" : "O que evitar")) {
        changes.push(isEn ? "Avoid list" : "O que evitar");
      }
    }

    // Prompt-engineering techniques via natural language
    if (/\b(exemplo|exemplos|pratico|praticos|example|examples)\b/.test(n)) {
      nextBuilder.successCriteria = appendUniqueLine(
        nextBuilder.successCriteria,
        isEn ? "Include concrete practical examples" : "Incluir exemplos práticos e concretos",
      );
      changes.push(isEn ? "Examples" : "Exemplos práticos");
    }
    if (/\b(mais detalhad\w*|aprofunda\w*|completo|detalhes|more detail\w*|deeper)\b/.test(n)) {
      nextBuilder.successCriteria = appendUniqueLine(
        nextBuilder.successCriteria,
        isEn ? "Provide clear depth with rationale" : "Aprofundar a explicação justificando cada recomendação",
      );
      changes.push(isEn ? "More depth" : "Mais detalhes");
    }
    if (/\b(variac(?:ao|oes)|opcoes|alternativas|options|variations?)\b/.test(n)) {
      nextBuilder.successCriteria = appendUniqueLine(
        nextBuilder.successCriteria,
        isEn ? "Present 3 distinct variations to compare" : "Apresentar 3 variações diferentes para escolha",
      );
      changes.push(isEn ? "3 variations" : "3 variações");
    }
    if (/\b(pergunt(?:a|as) antes|fazer perguntas|clarifying questions)\b/.test(n)) {
      nextBuilder.successCriteria = appendUniqueLine(
        nextBuilder.successCriteria,
        isEn
          ? "Ask up to 3 quick clarifying questions first if critical details are missing"
          : "Antes da resposta final, faça até 3 perguntas curtas se faltar algum dado crítico",
      );
      changes.push(isEn ? "Clarify first" : "Perguntas antes");
    }
    if (/\b(raciocin\w*|pensamento passo a passo|explique o raciocinio|chain of thought|step by step reasoning)\b/.test(n)) {
      nextBuilder.successCriteria = appendUniqueLine(
        nextBuilder.successCriteria,
        isEn
          ? "Explain the reasoning step by step before giving the final answer"
          : "Explique o raciocínio etapa por etapa antes da conclusão final",
      );
      changes.push(isEn ? "Step-by-step reasoning" : "Raciocínio passo a passo");
    }
    if (/\b(revisar a propria|critica|autoavaliacao|self[- ]critique)\b/.test(n)) {
      nextBuilder.successCriteria = appendUniqueLine(
        nextBuilder.successCriteria,
        isEn
          ? "End with a quick self-review noting possible improvements or trade-offs"
          : "Finalize com uma breve revisão crítica indicando possíveis melhorias ou ressalvas",
      );
      changes.push(isEn ? "Self-review" : "Revisão crítica");
    }

    // Any free-form contextual detail enriches context naturally without overwriting objective
    if (changes.length === 0) {
      nextBuilder.context = appendUniqueLine(nextBuilder.context, trimmed);
      changes.push(isEn ? "Context enriched" : "Contexto atualizado");
    }
  }

  const diag = diagnosePromptStructure(nextBuilder);
  const nextSuggestions = buildCoachSuggestions(nextBuilder, nextDomain, language);
  const nextMissing = diag.items.find((i) => i.status === "recommended");

  const replyText = isEn
    ? `Updated! I refined your prompt (${changes.join(" · ")}). Structure is now at ${diag.completenessPercent}%. Keep chatting to tweak anything else or copy the ready prompt on the right.`
    : `Pronto! Atualizei o prompt (${changes.join(" · ")}). A estrutura agora está em ${diag.completenessPercent}%. Continue conversando para ajustar o que quiser ou já copie o prompt pronto ao lado.`;

  return {
    domain: nextDomain,
    builder: nextBuilder,
    messages: [
      ...session.messages,
      userMsg,
      {
        id: makeId("ast"),
        role: "assistant",
        content: replyText,
        timestamp: nowTime(language),
        changes,
        suggestions: nextSuggestions,
      },
    ],
    historyStack: [...session.historyStack.slice(-11), prevBuilder],
    lastAskedField: (nextMissing?.quickFixField as CoachSessionState["lastAskedField"]) ?? null,
  };
}

export function getAssembledCoachPrompt(
  session: CoachSessionState,
  language: CoachLanguage = "pt-BR",
): string {
  return session.builder.objective.trim()
    ? buildCraftedPrompt(session.builder, session.domain, language)
    : "";
}
