import test from "node:test";
import assert from "node:assert/strict";
import { evaluateOrbitContext } from "../src/core/orbitContext";
import {
  createInitialWorkspaceState,
  mergeWorkspaceState,
  type OrbitWorkspaceState,
} from "../src/core/workspaceStore";
import {
  UNIVERSAL_AUTOMATION_TEMPLATES,
  evaluateAutomationReadiness,
  instantiateAutomationTemplate,
} from "../src/data/automationTemplates";
import { ORBIT_RECIPES } from "../src/data/orbitRecipes";

test("V5.0 Templates: exactly 8 neutral universal automation templates exist and require customization when unconfigured", () => {
  assert.equal(UNIVERSAL_AUTOMATION_TEMPLATES.length, 8);
  const first = UNIVERSAL_AUTOMATION_TEMPLATES[0];
  const instantiated = instantiateAutomationTemplate(first);
  assert.equal(instantiated.templateOriginId, first.id);
  const readiness = evaluateAutomationReadiness(instantiated);
  assert.equal(readiness.ready, false);
  assert.ok(readiness.missingSteps.length > 0);

  const missingIds = new Set(readiness.missingSteps.map((m) => m.stepId));
  for (const step of instantiated.steps) {
    if (missingIds.has(step.id)) {
      step.target = step.type === "open-url" ? "https://example.com" : "example.exe";
    }
  }
  const afterReadiness = evaluateAutomationReadiness(instantiated);
  assert.equal(afterReadiness.ready, true);
  assert.equal(afterReadiness.missingSteps.length, 0);
});

test("V5.0 Orbit Recipes: 11 neutral productivity packs are provided with valid suggested actions", () => {
  assert.equal(ORBIT_RECIPES.length, 11);
  for (const recipe of ORBIT_RECIPES) {
    assert.ok(recipe.id.length > 0);
    assert.ok(recipe.suggestedActions.length > 0 && recipe.suggestedActions.length <= recipe.slotCount);
    assert.ok(recipe.namePt.length > 0 && recipe.nameEn.length > 0);
  }
});

test("V5.0 Orbit Context: deterministically classifies link, number, file, folder, code, and text", () => {
  assert.equal(evaluateOrbitContext("").kind, "empty");
  assert.equal(evaluateOrbitContext("https://example.com/docs").kind, "link");
  const numCtx = evaluateOrbitContext("240 * 15%");
  assert.equal(numCtx.kind, "number");
  assert.ok(numCtx.suggestions.some((s) => s.actionKind === "calculate"));
  assert.equal(evaluateOrbitContext("C:\\Example\\report.pdf").kind, "file");
  assert.equal(evaluateOrbitContext("%USERPROFILE%\\Documents").kind, "folder");
  assert.equal(
    evaluateOrbitContext("export function add(a: number, b: number) { return a + b; }").kind,
    "code",
  );
  assert.equal(
    evaluateOrbitContext("Resumo executivo da reunião trimestral de planejamento.").kind,
    "text",
  );
});

test("V5.0 Non-destructive migration: preserves existing user data and sets legacyReviewPending on older seeded entries", () => {
  const base = createInitialWorkspaceState();
  const legacySaved: Partial<OrbitWorkspaceState> = {
    schemaVersion: 1,
    clipboardSnippets: [
      {
        id: "snip-1",
        title: "Old seeded snippet",
        content: "Synthetic content",
        kind: "text",
        pinned: true,
        updatedAt: "Anterior",
      },
    ],
  };

  const merged = mergeWorkspaceState(base, legacySaved);
  assert.equal(merged.clipboardSnippets.length, 1);
  assert.equal(merged.clipboardSnippets[0].id, "snip-1");
  assert.equal(merged.legacyReviewPending, true);
});
