export type PromptCategory =
  | "Programação"
  | "Design"
  | "Escrita"
  | "Excel"
  | "Estudos"
  | "Carreira"
  | "Engenharia"
  | "Negócios"
  | "Imagens"
  | "Vídeos"
  | "Pesquisa"
  | "Agentes de IA"
  | "Produtividade"
  | "Tradução";

export const PROMPT_CATEGORIES: readonly PromptCategory[] = [
  "Programação",
  "Design",
  "Escrita",
  "Excel",
  "Estudos",
  "Carreira",
  "Engenharia",
  "Negócios",
  "Imagens",
  "Vídeos",
  "Pesquisa",
  "Agentes de IA",
  "Produtividade",
  "Tradução",
];

export interface PromptTemplateItem {
  id: string;
  name: string;
  version: string;
  description: string;
  category: PromptCategory;
  template: string;
  example: string;
  expectedFormat: string;
  tags: string[];
  language: "pt-BR" | "en-US";
  favorite?: boolean;
  rating?: number;
  shortcut?: string;
}

export const INITIAL_PROMPT_TEMPLATES: readonly PromptTemplateItem[] = [
  // Programação
  {
    id: "tpl-code-review",
    name: "Revisar código",
    version: "1.0",
    description: "Analisa bugs, segurança, legibilidade e sugere correções mínimas.",
    category: "Programação",
    template:
      "Atue como engenheiro de software sênior em {{especialidade}}.\n\nObjetivo: revisar o código do projeto {{nome_projeto}}.\nContexto: {{contexto}}\n\nCódigo:\n{{texto_selecionado}}\n\nFormato esperado: {{formato}}. Liste problemas por severidade (Alta, Média, Baixa) e proponha correções objetivas.",
    example: "Revisão de função TypeScript de validação de entrada com foco em segurança.",
    expectedFormat: "Lista por severidade + trecho corrigido",
    tags: ["codigo", "review", "seguranca", "bugs"],
    language: "pt-BR",
    favorite: true,
    shortcut: "Ctrl+Alt+1",
  },
  {
    id: "tpl-debug-root-cause",
    name: "Investigar causa raiz de bug",
    version: "1.0",
    description: "Mapeia hipóteses verificáveis e plano de correção com teste de regressão.",
    category: "Programação",
    template:
      "Objetivo: diagnosticar a causa raiz do erro abaixo em {{especialidade}}.\nContexto do ambiente: {{contexto}}\nErro/Log:\n{{texto_selecionado}}\n\nRestrições: {{restricoes}}\nEntregue: 1) Causas mais prováveis; 2) Como confirmar; 3) Correção mínima; 4) Teste de regressão.",
    example: "Falha intermitente de foco em janela desktop Windows.",
    expectedFormat: "Passo a passo numerado",
    tags: ["debug", "erro", "diagnostico", "teste"],
    language: "pt-BR",
  },
  {
    id: "tpl-unit-tests",
    name: "Gerar casos de teste unitário",
    version: "1.0",
    description: "Cria matriz de cenários válidos, inválidos e de fronteira.",
    category: "Programação",
    template:
      "Objetivo: criar casos de teste unitário para {{objetivo}}.\nStack e framework: {{especialidade}}\nCódigo ou regra:\n{{texto_selecionado}}\n\nInclua casos felizes, entradas inválidas e limites extremos no formato {{formato}}.",
    example: "Testes para função de conversão de coordenadas DPI.",
    expectedFormat: "Código + tabela de casos",
    tags: ["testes", "qa", "unitario", "fronteira"],
    language: "pt-BR",
  },
  // Design
  {
    id: "tpl-ux-critique",
    name: "Auditoria de UX e acessibilidade",
    version: "1.0",
    description: "Avalia hierarquia visual, fricção de cliques e conformidade WCAG 2.2 AA.",
    category: "Design",
    template:
      "Atue como Product Designer especialista em interfaces desktop e WCAG 2.2 AA.\nObjetivo: avaliar {{objetivo}}.\nPúblico-alvo: {{publico}}\nContexto da tela: {{contexto}}\n\nAponte os 5 principais pontos de melhoria ordenados por impacto, com sugestão prática para cada um.",
    example: "Revisão de tela de configurações com barra lateral recolhível.",
    expectedFormat: "Lista priorizada por impacto",
    tags: ["ux", "ui", "acessibilidade", "wcag"],
    language: "pt-BR",
    favorite: true,
  },
  {
    id: "tpl-design-tokens",
    name: "Estruturar sistema de tokens",
    version: "1.0",
    description: "Define paleta semântica, escala tipográfica e contraste acessível.",
    category: "Design",
    template:
      "Objetivo: definir tokens de design para {{nome_projeto}}.\nEstilo desejado: {{contexto}}\nPúblico: {{publico}}\nRestrições: {{restricoes}}\n\nEntregue em {{formato}} com variáveis CSS semânticas e verificação de contraste.",
    example: "Tokens de tema escuro minimalista para aplicativo desktop.",
    expectedFormat: "Tabela + bloco CSS",
    tags: ["tokens", "design system", "cores", "tipografia"],
    language: "pt-BR",
  },
  // Escrita
  {
    id: "tpl-reply-email",
    name: "Responder e-mail profissional",
    version: "1.0",
    description: "Redige resposta clara, educada e objetiva com próximos passos.",
    category: "Escrita",
    template:
      "Objetivo: escrever uma resposta profissional para o e-mail abaixo.\nPúblico/Remetente: {{publico}}\nPontos que preciso confirmar: {{objetivo}}\nE-mail recebido:\n{{texto_selecionado}}\n\nRestrições: {{restricoes}}. Entregue pronto para envio com assunto sugerido.",
    example: "Resposta a cliente confirmando prazo de entrega e escopo.",
    expectedFormat: "Texto pronto para envio",
    tags: ["email", "comunicacao", "trabalho", "resposta"],
    language: "pt-BR",
    favorite: true,
  },
  {
    id: "tpl-rewrite-clear",
    name: "Reescrever com clareza executiva",
    version: "1.0",
    description: "Elimina redundâncias e melhora a leitura para decisões rápidas.",
    category: "Escrita",
    template:
      "Reescreva o texto abaixo para {{publico}} com foco em clareza e concisão.\nTexto original:\n{{texto_selecionado}}\n\nFormato: {{formato}}. Não invente números ou fatos novos.",
    example: "Resumo de atualização semanal de projeto.",
    expectedFormat: "Texto + 3 tópicos-chave",
    tags: ["texto", "reescrever", "clareza", "resumo"],
    language: "pt-BR",
  },
  // Excel
  {
    id: "tpl-excel-formula",
    name: "Criar fórmula Excel explicada",
    version: "1.0",
    description: "Monta fórmulas modernas (PROCX, FILTRO, SOMASES) compatíveis com PT-BR/EN.",
    category: "Excel",
    template:
      "Objetivo: criar uma fórmula de Excel para {{objetivo}}.\nEstrutura das colunas e abas: {{contexto}}\nRestrições (versão do Excel/idioma): {{restricoes}}\n\nForneça a fórmula em português (com ponto e vírgula) e em inglês, explicando cada argumento e como tratar erros (#N/D).",
    example: "Cruzamento de estoque por código com soma condicional mensal.",
    expectedFormat: "Fórmula + explicação",
    tags: ["excel", "formula", "planilha", "procx"],
    language: "pt-BR",
    favorite: true,
  },
  {
    id: "tpl-excel-dashboard",
    name: "Estruturar planilha de indicadores",
    version: "1.0",
    description: "Organiza abas de entrada, base tratada e painel de KPIs sem macros complexas.",
    category: "Excel",
    template:
      "Objetivo: estruturar planilha de controle para {{objetivo}}.\nDados disponíveis: {{contexto}}\nPúblico que vai consultar: {{publico}}\n\nEntregue em {{formato}} a arquitetura das abas, colunas recomendadas e fórmulas essenciais.",
    example: "Controle de custos mensais de manutenção industrial.",
    expectedFormat: "Tabela de arquitetura",
    tags: ["excel", "kpi", "dashboard", "dados"],
    language: "pt-BR",
  },
  // Estudos
  {
    id: "tpl-study-plan",
    name: "Plano de estudos estruturado",
    version: "1.0",
    description: "Divide um tema em blocos práticos com exercícios e critérios de domínio.",
    category: "Estudos",
    template:
      "Objetivo: criar um plano de estudos prático sobre {{objetivo}}.\nNível atual e tempo disponível: {{contexto}}\nCritérios de sucesso: {{criterios}}\n\nOrganize por semana com teoria essencial, prática recomendada e perguntas de revisão.",
    example: "Aprender fundamentos de Rust para aplicativos desktop em 4 semanas.",
    expectedFormat: "Cronograma em tabela",
    tags: ["estudos", "aprendizado", "plano", "revisao"],
    language: "pt-BR",
  },
  {
    id: "tpl-feynman-explain",
    name: "Explicar conceito complexo",
    version: "1.0",
    description: "Usa analogias reais, exemplos graduais e checagem de entendimento.",
    category: "Estudos",
    template:
      "Explique {{objetivo}} para {{publico}}.\nContexto: {{contexto}}\n\nEstrutura: 1) Explicação simples em 1 parágrafo; 2) Analogia cotidiana; 3) Exemplo técnico; 4) Erros comuns ao aprender.",
    example: "Explicar hooks de baixo nível do Windows e fila de mensagens.",
    expectedFormat: "Seções numeradas",
    tags: ["explicar", "didatico", "estudo"],
    language: "pt-BR",
  },
  // Carreira
  {
    id: "tpl-interview-prep",
    name: "Preparar entrevista técnica",
    version: "1.0",
    description: "Simula perguntas prováveis da vaga e roteiro STAR com base no currículo.",
    category: "Carreira",
    template:
      "Objetivo: preparar minha entrevista para a vaga de {{objetivo}}.\nDescrição da vaga / contexto: {{contexto}}\nMinha experiência relevante:\n{{texto_selecionado}}\n\nGere 8 perguntas prováveis (técnicas e comportamentais) e sugestões de estrutura STAR para responder.",
    example: "Entrevista para Desenvolvedor Full-Stack Júnior/Pleno.",
    expectedFormat: "Lista de perguntas + roteiro STAR",
    tags: ["entrevista", "carreira", "curriculo", "vaga"],
    language: "pt-BR",
    favorite: true,
  },
  {
    id: "tpl-resume-bullets",
    name: "Melhorar realizações do currículo",
    version: "1.0",
    description: "Reescreve experiências com foco em impacto verificável sem exageros.",
    category: "Carreira",
    template:
      "Objetivo: aprimorar tópicos de currículo para a área de {{objetivo}}.\nRascunho atual:\n{{texto_selecionado}}\n\nRestrições: não invente métricas que não estejam no texto; destaque onde posso inserir números reais.",
    example: "Descrição de projetos open source e automação industrial.",
    expectedFormat: "Lista de bullets revisados",
    tags: ["curriculo", "linkedin", "carreira"],
    language: "pt-BR",
  },
  // Engenharia
  {
    id: "tpl-eng-checklist",
    name: "Checklist técnico de projeto",
    version: "1.0",
    description: "Cria lista de verificação de requisitos, riscos, segurança e comissionamento.",
    category: "Engenharia",
    template:
      "Atue como especialista em {{especialidade}}.\nObjetivo: elaborar checklist técnico para {{objetivo}}.\nContexto operacional: {{contexto}}\nRestrições e normas aplicáveis: {{restricoes}}\n\nEntregue em {{formato}} separado por fase (Planejamento, Execução, Validação).",
    example: "Checklist de inspeção de painel de automação antes do start-up.",
    expectedFormat: "Tabela de verificação",
    tags: ["engenharia", "checklist", "qualidade", "industria"],
    language: "pt-BR",
  },
  {
    id: "tpl-eng-rca",
    name: "Relatório 5 Porquês / Ishikawa",
    version: "1.0",
    description: "Estrutura análise de falha operacional com ações corretivas e preventivas.",
    category: "Engenharia",
    template:
      "Objetivo: estruturar análise de causa raiz para a ocorrência {{objetivo}}.\nFatos observados: {{contexto}}\n\nOrganize em: Descrição objetiva, 5 Porquês, Causas potenciais (6M) e Plano de ação 5W2H.",
    example: "Parada recorrente em sensor fotoelétrico de linha.",
    expectedFormat: "Markdown com tabela 5W2H",
    tags: ["engenharia", "falha", "5w2h", "processos"],
    language: "pt-BR",
  },
  // Negócios
  {
    id: "tpl-biz-proposal",
    name: "Proposta comercial enxuta",
    version: "1.0",
    description: "Organiza diagnóstico, escopo, entregáveis, cronograma e premissas.",
    category: "Negócios",
    template:
      "Objetivo: estruturar proposta comercial para {{objetivo}}.\nCliente / Público: {{publico}}\nContexto e necessidades: {{contexto}}\nRestrições: {{restricoes}}\n\nEntregue em seções claras: Resumo, Escopo, Entregáveis, Etapas e Premissas.",
    example: "Proposta de site institucional para indústria metalúrgica.",
    expectedFormat: "Documento estruturado",
    tags: ["negocios", "proposta", "escopo", "cliente"],
    language: "pt-BR",
  },
  {
    id: "tpl-biz-meeting-summary",
    name: "Ata de reunião com ações",
    version: "1.0",
    description: "Extrai decisões, responsáveis, prazos e pendências de anotações soltas.",
    category: "Negócios",
    template:
      "Transforme as anotações abaixo em uma ata objetiva para {{publico}}.\nData: {{data_atual}}\nAnotações:\n{{texto_selecionado}}\n\nSepare em: Decisões tomadas, Tabela de ações (Item / Responsável / Prazo) e Pontos em aberto.",
    example: "Notas de alinhamento semanal de produto.",
    expectedFormat: "Tópicos + tabela de ações",
    tags: ["reuniao", "ata", "negocios", "gestao"],
    language: "pt-BR",
  },
  // Imagens
  {
    id: "tpl-image-brief",
    name: "Briefing visual para geração de imagem",
    version: "1.0",
    description: "Descreve sujeito, composição, iluminação, materiais e restrições de estilo.",
    category: "Imagens",
    template:
      "Crie uma descrição visual detalhada para imagem sobre {{objetivo}}.\nEstilo e atmosfera: {{contexto}}\nO que evitar: {{restricoes}}\n\nInclua: assunto principal, enquadramento, paleta de cores, iluminação, textura e proporção recomendada.",
    example: "Ilustração minimalista de produto tecnológico em estúdio escuro.",
    expectedFormat: "Prompt pronto PT-BR e EN",
    tags: ["imagem", "ilustracao", "direcao de arte"],
    language: "pt-BR",
  },
  // Vídeos
  {
    id: "tpl-video-script",
    name: "Roteiro curto de demonstração",
    version: "1.0",
    description: "Cria roteiro de 60–90 segundos com gancho, demonstração real e fechamento.",
    category: "Vídeos",
    template:
      "Objetivo: criar roteiro de vídeo demonstrativo de {{objetivo}}.\nPúblico: {{publico}}\nDiferenciais reais: {{contexto}}\n\nFormate em tabela com: Tempo, O que aparece na tela, Narração falada.",
    example: "Vídeo de 60 segundos mostrando o menu radial do Saturnus Actio.",
    expectedFormat: "Tabela Cena x Narração",
    tags: ["video", "roteiro", "demo", "produto"],
    language: "pt-BR",
  },
  // Pesquisa
  {
    id: "tpl-research-compare",
    name: "Matriz comparativa técnica",
    version: "1.0",
    description: "Compara opções com critérios objetivos, prós, contras e riscos.",
    category: "Pesquisa",
    template:
      "Objetivo: comparar alternativas para {{objetivo}}.\nCritérios prioritários: {{criterios}}\nContexto e limitações: {{contexto}}\n\nApresente uma tabela comparativa neutra e indique em quais cenários cada opção faz mais sentido.",
    example: "Comparativo de formatos de empacotamento Windows (NSIS vs MSI vs Portable).",
    expectedFormat: "Tabela comparativa + recomendação",
    tags: ["pesquisa", "comparacao", "decisao", "arquitetura"],
    language: "pt-BR",
  },
  // Agentes de IA
  {
    id: "tpl-agent-spec",
    name: "Especificar instrução de agente",
    version: "1.0",
    description: "Define escopo, limites de segurança, ferramentas permitidas e critérios de parada.",
    category: "Agentes de IA",
    template:
      "Objetivo: redigir especificação de comportamento para um agente focado em {{objetivo}}.\nContexto do projeto: {{nome_projeto}} — {{contexto}}\nLimites de segurança e restrições: {{restricoes}}\n\nInclua: Papel, Entradas esperadas, Regras obrigatórias, Limites explícitos e Formato de saída.",
    example: "Instruções para agente revisor de pull requests open source.",
    expectedFormat: "Especificação Markdown",
    tags: ["agentes", "system prompt", "ia", "automacao"],
    language: "pt-BR",
  },
  {
    id: "tpl-agent-eval",
    name: "Roteiro de avaliação de prompts",
    version: "1.0",
    description: "Cria conjunto de testes para validar consistência e reduzir alucinações.",
    category: "Agentes de IA",
    template:
      "Objetivo: criar rubrica de teste para avaliar respostas de {{objetivo}}.\nCritérios de sucesso: {{criterios}}\n\nMonte 5 casos de teste (incluindo 2 casos ambíguos ou fora do escopo) com comportamento esperado.",
    example: "Avaliação de assistente de documentação técnica.",
    expectedFormat: "Tabela de casos de teste",
    tags: ["agentes", "eval", "qualidade", "ia"],
    language: "pt-BR",
  },
  // Produtividade
  {
    id: "tpl-daily-priority",
    name: "Priorizar tarefas do dia",
    version: "1.0",
    description: "Organiza lista bruta de tarefas em blocos de foco realistas.",
    category: "Produtividade",
    template:
      "Organize minhas tarefas de {{data_atual}} considerando {{contexto}}.\nLista atual:\n{{texto_selecionado}}\n\nSepare em: 3 prioridades essenciais, Tarefas rápidas (<15 min) e Itens para adiar ou delegar.",
    example: "Lista de tarefas misturando bugs, documentação e estudos.",
    expectedFormat: "Blocos de foco",
    tags: ["produtividade", "rotina", "prioridades", "foco"],
    language: "pt-BR",
  },
  {
    id: "tpl-sop-doc",
    name: "Documentar procedimento padrão",
    version: "1.0",
    description: "Transforma um processo recorrente em guia passo a passo replicável.",
    category: "Produtividade",
    template:
      "Objetivo: criar procedimento operacional padrão (POP) para {{objetivo}}.\nPúblico: {{publico}}\nEtapas brutas: {{contexto}}\n\nInclua: Pré-requisitos, Passo a passo numerado, Verificação final e Solução de problemas comuns.",
    example: "Procedimento de publicação de draft prerelease no GitHub.",
    expectedFormat: "Guia passo a passo",
    tags: ["documentacao", "processo", "guia", "pop"],
    language: "pt-BR",
  },
  // Tradução
  {
    id: "tpl-translate-tech",
    name: "Tradução técnica PT-BR ↔ EN",
    version: "1.0",
    description: "Traduz documentação, README ou interface preservando terminologia de software.",
    category: "Tradução",
    template:
      "Traduza o texto abaixo para {{idioma}} mantendo precisão técnica e naturalidade para {{publico}}.\nTermos que devem permanecer inalterados: {{restricoes}}\n\nTexto:\n{{texto_selecionado}}",
    example: "Tradução de README.md e changelog open source para inglês.",
    expectedFormat: "Texto traduzido + glossário de termos",
    tags: ["traducao", "ingles", "portugues", "readme"],
    language: "pt-BR",
  },
];

export interface PromptFlowStep {
  id: string;
  title: string;
  description: string;
  promptTemplate: string;
  status: "pending" | "active" | "completed" | "skipped";
  userResult: string;
}

export interface PromptFlowDefinition {
  id: string;
  name: string;
  goal: string;
  category: string;
  steps: PromptFlowStep[];
}

export const INITIAL_PROMPT_FLOWS: readonly PromptFlowDefinition[] = [
  {
    id: "flow-build-app",
    name: "Desenvolver um aplicativo",
    goal: "Da ideia inicial até requisitos, arquitetura, protótipo e plano de testes.",
    category: "Programação",
    steps: [
      {
        id: "s1",
        title: "Ideia e problema real",
        description: "Delimite qual dor real o aplicativo resolve e quem vai utilizá-lo.",
        promptTemplate:
          "Ajude a refinar a proposta do aplicativo {{nome_projeto}}: defina o problema real do usuário, público principal, 3 funcionalidades essenciais do MVP e o que NÃO deve entrar na primeira versão.",
        status: "completed",
        userResult: "",
      },
      {
        id: "s2",
        title: "Requisitos",
        description: "Descreva os requisitos funcionais e não funcionais do app.",
        promptTemplate:
          "Liste os requisitos funcionais e não funcionais do aplicativo {{nome_projeto}} em linguagem clara e objetiva, considerando desempenho em hardware modesto, acessibilidade e privacidade local-first.",
        status: "active",
        userResult: "",
      },
      {
        id: "s3",
        title: "Protótipo e arquitetura",
        description: "Estruture módulos, fluxos principais de tela e modelo de dados.",
        promptTemplate:
          "Com base nos requisitos definidos para {{nome_projeto}}, proponha uma arquitetura modular simples, organização de pastas e mapa das telas essenciais.",
        status: "pending",
        userResult: "",
      },
      {
        id: "s4",
        title: "Testes e lançamento",
        description: "Defina critérios de aceitação, testes de regressão e checklist de release.",
        promptTemplate:
          "Crie um plano de testes unitários, visuais e de usabilidade para {{nome_projeto}}, incluindo critérios objetivos de conclusão antes da primeira release.",
        status: "pending",
        userResult: "",
      },
    ],
  },
  {
    id: "flow-create-website",
    name: "Criar um site",
    goal: "Estruturar posicionamento, copy, layout e checklist de publicação de um site.",
    category: "Design",
    steps: [
      {
        id: "w1",
        title: "Objetivo e público",
        description: "Defina a ação principal esperada do visitante.",
        promptTemplate:
          "Defina a arquitetura de conteúdo para um site sobre {{nome_projeto}} voltado para {{publico}}, indicando objetivo principal e 5 seções essenciais.",
        status: "active",
        userResult: "",
      },
      {
        id: "w2",
        title: "Textos e proposta de valor",
        description: "Escreva títulos diretos e copy sem exageros.",
        promptTemplate:
          "Escreva os textos das seções principais do site {{nome_projeto}} em tom claro, confiável e objetivo, sem jargões vazios.",
        status: "pending",
        userResult: "",
      },
      {
        id: "w3",
        title: "Revisão de SEO e acessibilidade",
        description: "Garanta títulos semânticos, meta tags e contraste.",
        promptTemplate:
          "Monte um checklist de acessibilidade WCAG 2.2 AA, desempenho e SEO essencial para publicar o site {{nome_projeto}}.",
        status: "pending",
        userResult: "",
      },
    ],
  },
  {
    id: "flow-career-application",
    name: "Preparar candidatura profissional",
    goal: "Alinhar currículo, carta de apresentação e treino de entrevista para uma vaga.",
    category: "Carreira",
    steps: [
      {
        id: "c1",
        title: "Análise da vaga",
        description: "Mapeie requisitos obrigatórios e diferenciais.",
        promptTemplate:
          "Analise os requisitos da vaga {{objetivo}} e liste as 6 competências mais críticas junto aos pontos do meu perfil que se conectam a elas.",
        status: "active",
        userResult: "",
      },
      {
        id: "c2",
        title: "Ajuste de currículo",
        description: "Destaque entregas reais com clareza.",
        promptTemplate:
          "Sugira ajustes honestos no resumo profissional e nos projetos do currículo para a vaga {{objetivo}} sem inventar experiências.",
        status: "pending",
        userResult: "",
      },
      {
        id: "c3",
        title: "Simulação de entrevista",
        description: "Pratique respostas objetivas com método STAR.",
        promptTemplate:
          "Crie 6 perguntas realistas de entrevista para {{objetivo}} e estruture um guia de resposta STAR para cada uma.",
        status: "pending",
        userResult: "",
      },
    ],
  },
  {
    id: "flow-github-review",
    name: "Revisar projeto GitHub",
    goal: "Auditar README, código, segurança e experiência de contribuição.",
    category: "Programação",
    steps: [
      {
        id: "g1",
        title: "Documentação e primeiro impacto",
        description: "Avalie README, instalação e proposta de valor.",
        promptTemplate:
          "Revise a apresentação do repositório {{nome_projeto}} e aponte melhorias para que qualquer desenvolvedor entenda o propósito e rode o projeto em até 3 minutos.",
        status: "active",
        userResult: "",
      },
      {
        id: "g2",
        title: "Qualidade e segurança",
        description: "Verifique CI, licença, dependências e superfície de ataque.",
        promptTemplate:
          "Monte um checklist de auditoria open source (segurança, licença, CI/CD, testes e contribuição) para {{nome_projeto}}.",
        status: "pending",
        userResult: "",
      },
    ],
  },
  {
    id: "flow-study-tech",
    name: "Estudar uma tecnologia",
    goal: "Aprender fundamentos, construir um mini-projeto e consolidar revisão.",
    category: "Estudos",
    steps: [
      {
        id: "e1",
        title: "Mapa de fundamentos",
        description: "Identifique os 20% essenciais que geram 80% do domínio.",
        promptTemplate:
          "Crie um mapa enxuto de fundamentos para aprender {{objetivo}} do zero ao nível prático, destacando pré-requisitos e armadilhas iniciais.",
        status: "active",
        userResult: "",
      },
      {
        id: "e2",
        title: "Projeto prático guiado",
        description: "Aplique o conhecimento em algo útil.",
        promptTemplate:
          "Proponha um projeto prático pequeno usando {{objetivo}} dividido em 5 marcos incrementais testáveis.",
        status: "pending",
        userResult: "",
      },
    ],
  },
  {
    id: "flow-create-docs",
    name: "Criar documentação",
    goal: "Produzir guia de arquitetura, uso e solução de problemas.",
    category: "Escrita",
    steps: [
      {
        id: "d1",
        title: "Índice e público",
        description: "Estruture o documento por tarefa do leitor.",
        promptTemplate:
          "Proponha a estrutura de documentação técnica para {{nome_projeto}} voltada para {{publico}}.",
        status: "active",
        userResult: "",
      },
      {
        id: "d2",
        title: "Redação e exemplos",
        description: "Escreva instruções diretas com comandos verificáveis.",
        promptTemplate:
          "Redija a seção principal da documentação de {{nome_projeto}} com passos numerados e exemplos objetivos.",
        status: "pending",
        userResult: "",
      },
    ],
  },
  {
    id: "flow-plan-business",
    name: "Planejar um negócio",
    goal: "Validar proposta, custos, operação e primeiros clientes.",
    category: "Negócios",
    steps: [
      {
        id: "b1",
        title: "Proposta e diferencial",
        description: "Defina oferta, público e modelo de entrega.",
        promptTemplate:
          "Estruture um canvas enxuto para {{objetivo}} detalhando problema, proposta de valor, canais e custos essenciais.",
        status: "active",
        userResult: "",
      },
      {
        id: "b2",
        title: "Plano de validação",
        description: "Teste demanda com risco mínimo.",
        promptTemplate:
          "Crie um plano de 30 dias para validar {{objetivo}} com custo mínimo e métricas reais de aprendizado.",
        status: "pending",
        userResult: "",
      },
    ],
  },
  {
    id: "flow-visual-identity",
    name: "Criar identidade visual",
    goal: "Definir conceito, paleta, tipografia e regras de uso consistente.",
    category: "Design",
    steps: [
      {
        id: "v1",
        title: "Direção criativa",
        description: "Estabeleça personalidade e restrições estéticas.",
        promptTemplate:
          "Defina a direção visual de {{nome_projeto}} listando 5 atributos de marca, 5 anti-padrões a evitar e referências conceituais.",
        status: "active",
        userResult: "",
      },
      {
        id: "v2",
        title: "Paleta e tipografia",
        description: "Escolha cores acessíveis e hierarquia tipográfica.",
        promptTemplate:
          "Sugira paleta semântica (fundo, superfície, destaque, estados) e par tipográfico acessível para {{nome_projeto}}.",
        status: "pending",
        userResult: "",
      },
    ],
  },
  {
    id: "flow-prepare-report",
    name: "Preparar relatório",
    goal: "Transformar dados brutos em síntese executiva e plano de ação.",
    category: "Produtividade",
    steps: [
      {
        id: "r1",
        title: "Síntese dos fatos",
        description: "Organize resultados e desvios com clareza.",
        promptTemplate:
          "Organize os dados e fatos de {{objetivo}} em um resumo executivo de 1 página para {{publico}}.",
        status: "active",
        userResult: "",
      },
      {
        id: "r2",
        title: "Recomendações e próximos passos",
        description: "Priorize ações com prazo e responsável.",
        promptTemplate:
          "Com base no resumo de {{objetivo}}, estruture recomendações priorizadas em tabela com impacto, esforço e próximo passo.",
        status: "pending",
        userResult: "",
      },
    ],
  },
  {
    id: "flow-work-routine",
    name: "Organizar rotina profissional",
    goal: "Estruturar blocos de foco, revisões semanais e atalhos recorrentes.",
    category: "Produtividade",
    steps: [
      {
        id: "rt1",
        title: "Mapeamento de demandas",
        description: "Classifique tarefas recorrentes e gargalos de tempo.",
        promptTemplate:
          "Analise minha rotina descrita abaixo e identifique gargalos de foco e tarefas candidatas a atalhos ou automação: {{contexto}}",
        status: "active",
        userResult: "",
      },
      {
        id: "rt2",
        title: "Agenda semanal sustentável",
        description: "Monte blocos de trabalho profundo e revisões curtas.",
        promptTemplate:
          "Monte um modelo realista de semana produtiva considerando {{contexto}} com blocos de foco, pausas e revisão na sexta-feira.",
        status: "pending",
        userResult: "",
      },
    ],
  },
];

export interface AiBrowserDestination {
  id: string;
  name: string;
  url: string;
  note: string;
  custom?: boolean;
}

export const AI_BROWSER_DESTINATIONS: readonly AiBrowserDestination[] = [
  {
    id: "chatgpt",
    name: "ChatGPT",
    url: "https://chatgpt.com/",
    note: "Abre no navegador padrão. Você revisa, cola e envia.",
  },
  {
    id: "gemini",
    name: "Gemini",
    url: "https://gemini.google.com/",
    note: "Abre o Google Gemini no navegador sem compartilhar sessão.",
  },
  {
    id: "claude",
    name: "Claude",
    url: "https://claude.ai/",
    note: "Abre o Claude no navegador. Nenhuma credencial é armazenada.",
  },
  {
    id: "copilot",
    name: "Microsoft Copilot",
    url: "https://copilot.microsoft.com/",
    note: "Fluxo manual seguro no navegador.",
  },
  {
    id: "github-copilot",
    name: "GitHub Copilot",
    url: "https://github.com/copilot",
    note: "Ideal para revisão técnica e prompts de código.",
  },
  {
    id: "perplexity",
    name: "Perplexity",
    url: "https://www.perplexity.ai/",
    note: "Útil para prompts de pesquisa com fontes.",
  },
  {
    id: "aistudio",
    name: "Google AI Studio",
    url: "https://aistudio.google.com/",
    note: "Ambiente para testar prompts estruturados.",
  },
];
