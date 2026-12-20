import assert from "node:assert/strict";
import test from "node:test";
import {
  CONTEXTUAL_ASSISTANT_SLOTS,
  buildContextualAssistantInstruction,
  buildDeterministicPrompt,
  createInitialPromptBuilderState,
  detectSensitiveData,
  diagnosePromptStructure,
  extractTemplateVariables,
  improvePromptStructure,
  renderPromptTemplate,
} from "../src/core/promptEngine.ts";
import {
  AI_BROWSER_DESTINATIONS,
  INITIAL_PROMPT_FLOWS,
  INITIAL_PROMPT_TEMPLATES,
  PROMPT_CATEGORIES,
} from "../src/data/promptTemplates.ts";

test("extractTemplateVariables and renderPromptTemplate substitute variables safely", () => {
  const tpl = "Projeto {{nome_projeto}} para {{publico}} com {{nome_projeto}}.";
  assert.deepEqual(extractTemplateVariables(tpl), ["nome_projeto", "publico"]);

  const partial = renderPromptTemplate(tpl, { nome_projeto: "Orbit Actions" });
  assert.equal(partial.rendered, "Projeto Orbit Actions para {{publico}} com Orbit Actions.");
  assert.deepEqual(partial.missingVariables, ["publico"]);

  const full = renderPromptTemplate(tpl, { nome_projeto: "Orbit", publico: "devs" });
  assert.equal(full.missingVariables.length, 0);
  assert.equal(full.rendered, "Projeto Orbit para devs com Orbit.");
});

test("detectSensitiveData identifies API keys, tokens, passwords, CPF, emails, and phones", () => {
  const sample =
    "Use sk-1234567890abcdefghij, Bearer abcdefghij123456, senha=MinhaSenha123, CPF 123.456.789-00, user@example.com e (11) 99999-8888.";
  const warnings = detectSensitiveData(sample);
  const kinds = new Set(warnings.map((w) => w.kind));
  assert.equal(kinds.has("api-key"), true);
  assert.equal(kinds.has("token"), true);
  assert.equal(kinds.has("password"), true);
  assert.equal(kinds.has("cpf"), true);
  assert.equal(kinds.has("email"), true);
  assert.equal(kinds.has("phone"), true);
});

test("buildDeterministicPrompt, improvePromptStructure, and diagnosePromptStructure work honestly", () => {
  const state = {
    ...createInitialPromptBuilderState(),
    objective: "Criar checklist de acessibilidade WCAG 2.2 AA",
    audience: "Engenheiros frontend",
    format: "lista" as const,
    context: "Aplicativo desktop Tauri",
    outputInEnglish: true,
  };
  const prompt = buildDeterministicPrompt(state);
  assert.ok(prompt.includes("Objetivo:"));
  assert.ok(prompt.includes("Público-alvo:"));
  assert.ok(prompt.includes("Formato de saída:"));
  assert.ok(prompt.includes("English"));

  const diag = diagnosePromptStructure(state);
  assert.ok(diag.completenessPercent >= 80);
  assert.equal(diag.items.find((i) => i.id === "format")?.status, "present");

  const improved = improvePromptStructure("Explique Rust");
  assert.ok(improved.includes("Objetivo:"));
  assert.ok(improved.includes("Formato de saída:"));
});

test("contextual assistant slots and curated templates/flows satisfy V4.0 coverage", () => {
  assert.equal(CONTEXTUAL_ASSISTANT_SLOTS.length, 8);
  const instr = buildContextualAssistantInstruction("summarize", "Texto de exemplo.");
  assert.ok(instr.includes("Texto de exemplo."));

  assert.ok(INITIAL_PROMPT_TEMPLATES.length >= 25);
  const coveredCategories = new Set(INITIAL_PROMPT_TEMPLATES.map((t) => t.category));
  for (const cat of PROMPT_CATEGORIES) {
    assert.equal(coveredCategories.has(cat), true, `Missing category: ${cat}`);
  }

  assert.equal(INITIAL_PROMPT_FLOWS.length, 10);
  assert.ok(AI_BROWSER_DESTINATIONS.length >= 7);
});
