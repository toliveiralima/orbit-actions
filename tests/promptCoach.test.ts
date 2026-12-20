import test from "node:test";
import assert from "node:assert/strict";
import {
  buildCraftedPrompt,
  COACH_STARTER_IDEAS,
  createInitialCoachSession,
  detectIdeaDomain,
  getAssembledCoachPrompt,
  processCoachTurn,
} from "../src/core/promptCoach";
import { createInitialPromptBuilderState } from "../src/core/promptEngine";

test("detectIdeaDomain identifies key everyday domains accurately", () => {
  assert.equal(detectIdeaDomain("Quero escrever um email cobrando retorno de um prazo"), "email");
  assert.equal(detectIdeaDomain("Preciso revisar um código TypeScript buscando bugs"), "code");
  assert.equal(detectIdeaDomain("Quero um plano de estudos de 2 semanas para aprender SQL"), "study");
  assert.equal(detectIdeaDomain("Resumir anotações de reunião em próximos passos"), "summary");
  assert.equal(detectIdeaDomain("Tenho uma ideia de aplicativo simples de tarefas"), "product");
  assert.equal(detectIdeaDomain("Gerar uma imagem minimalista com luz natural"), "image");
  assert.equal(detectIdeaDomain("Preciso comparar duas ferramentas e decidir qual escolher"), "decision");
  assert.equal(detectIdeaDomain("Me ajuda a preparar respostas para entrevista de emprego"), "career");
  assert.equal(detectIdeaDomain("Preciso criar uma apresentação em slides para diretoria"), "presentation");
  assert.equal(detectIdeaDomain("Quero escrever um artigo claro sobre produtividade"), "writing");
  assert.equal(detectIdeaDomain("Montar um relatório executivo semanal de resultados"), "report");
  assert.equal(detectIdeaDomain("Traduzir este README técnico para inglês natural"), "translation");
  assert.equal(detectIdeaDomain("Organizar um cronograma semanal de entregas e prazos"), "planning");
});

test("processCoachTurn converts a loose idea into a crafted ready prompt with domain guidelines and suggestions", () => {
  const initial = createInitialCoachSession(createInitialPromptBuilderState());
  const turn1 = processCoachTurn(
    initial,
    "quero escrever um e-mail educado cobrando retorno de um prazo para clientes sem ser grosso",
    "pt-BR",
  );

  assert.equal(turn1.domain, "email");
  assert.equal(turn1.messages.length, 2);
  assert.equal(turn1.messages[0].role, "user");
  assert.equal(turn1.messages[1].role, "assistant");
  assert.ok(turn1.builder.role.length > 0);
  assert.ok(turn1.builder.objective.toLowerCase().includes("e-mail"));
  assert.equal(turn1.builder.audience, "Clientes");
  assert.ok(turn1.builder.negativeInstructions.length > 0);

  const readyPrompt = getAssembledCoachPrompt(turn1, "pt-BR");
  assert.ok(readyPrompt.includes("Objetivo:"));
  assert.ok(readyPrompt.includes("Público-alvo:\nClientes"));
  assert.ok(readyPrompt.includes("Diretrizes e critérios:"));
  assert.ok(readyPrompt.includes("linha de assunto"));

  const suggestions = turn1.messages[1].suggestions ?? [];
  assert.ok(suggestions.length >= 2, "Assistant should offer contextual suggestions");
});

test("processCoachTurn supports multi-turn refinements, prompt techniques, and pasted reference snippets", () => {
  const initial = createInitialCoachSession(createInitialPromptBuilderState());
  const turn1 = processCoachTurn(
    initial,
    "Preciso revisar um código TypeScript para encontrar bugs",
    "pt-BR",
  );
  const originalObjective = turn1.builder.objective;
  const v1Prompt = getAssembledCoachPrompt(turn1, "pt-BR");
  assert.ok(v1Prompt.includes("[Cole aqui o trecho de código ou mensagem de erro]"));

  // Turn 2: paste code snippet — attaches to selectedText without replacing objective
  const turn2 = processCoachTurn(
    turn1,
    "export function sum(items: number[]) { return items.reduce((a, b) => a + b, 0); }",
    "pt-BR",
  );
  assert.equal(turn2.builder.objective, originalObjective);
  assert.ok(turn2.builder.selectedText.includes("export function sum"));
  const v2Prompt = getAssembledCoachPrompt(turn2, "pt-BR");
  assert.ok(v2Prompt.includes("Conteúdo de referência:"));
  assert.ok(!v2Prompt.includes("[Cole aqui o trecho de código"));

  // Turn 3: request prompt-engineering techniques & format
  const turn3 = processCoachTurn(
    turn2,
    "muda para formato de tabela, inclui 3 variações, perguntas antes e raciocínio passo a passo",
    "pt-BR",
  );
  assert.equal(turn3.builder.format, "tabela");
  assert.ok(turn3.builder.successCriteria.toLowerCase().includes("3 variações"));
  assert.ok(turn3.builder.successCriteria.toLowerCase().includes("perguntas"));
  assert.ok(turn3.builder.successCriteria.toLowerCase().includes("raciocínio"));

  // Turn 4: add free-form context without hijacking tone
  const turn4 = processCoachTurn(
    turn3,
    "o foco principal é funcionar bem em notebooks simples",
    "pt-BR",
  );
  assert.ok(turn4.builder.context.includes("notebooks simples"));
  assert.equal(turn4.builder.objective, originalObjective);
});

test("processCoachTurn applies clicked suggestions, supports diagnostic Q&A, constraint removal, and reset", () => {
  const initial = createInitialCoachSession(createInitialPromptBuilderState());
  const turn1 = processCoachTurn(initial, "Quero revisar um código TypeScript", "pt-BR");
  const firstSuggestion = turn1.messages[1].suggestions?.[0];
  assert.ok(firstSuggestion, "Expected at least one suggestion");

  const turn2 = processCoachTurn(turn1, firstSuggestion.message, "pt-BR", firstSuggestion);
  assert.equal(turn2.messages.length, 4);
  assert.ok((turn2.messages[3].changes ?? []).length > 0);

  const turn3 = processCoachTurn(turn2, "o que falta melhorar?", "pt-BR");
  assert.ok(turn3.messages[5].content.includes("%"));

  const turn4 = processCoachTurn(turn3, "deixa mais curto", "pt-BR");
  assert.ok(turn4.builder.constraints.length > 0);

  const turn5 = processCoachTurn(turn4, "tira as restrições", "pt-BR");
  assert.equal(turn5.builder.constraints, "");

  const resetTurn = processCoachTurn(turn5, "novo prompt", "pt-BR");
  assert.equal(resetTurn.builder.objective, "");
  assert.equal(getAssembledCoachPrompt(resetTurn), "");
});

test("processCoachTurn and buildCraftedPrompt support English locale cleanly", () => {
  const initial = createInitialCoachSession(createInitialPromptBuilderState());
  const turn1 = processCoachTurn(
    initial,
    "I want to build a 2-week study roadmap to learn TypeScript for beginners",
    "en-US",
  );
  assert.equal(turn1.domain, "study");
  assert.ok(turn1.messages[1].content.includes("preview panel"));
  assert.ok((turn1.messages[1].suggestions ?? []).length > 0);

  const enPrompt = buildCraftedPrompt(turn1.builder, turn1.domain, "en-US");
  assert.ok(enPrompt.includes("Goal:"));
  assert.ok(enPrompt.includes("Guidelines & quality criteria:"));
});

test("COACH_STARTER_IDEAS provides diverse zero-API starter ideas", () => {
  assert.ok(COACH_STARTER_IDEAS.length >= 6);
  for (const idea of COACH_STARTER_IDEAS) {
    assert.ok(idea.promptPt.trim().length > 10);
    assert.ok(idea.promptEn.trim().length > 10);
  }
});
