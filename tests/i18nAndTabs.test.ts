import assert from "node:assert/strict";
import test from "node:test";
import { resolveTabKeyIndex } from "../src/core/tabNavigation";
import { getTranslations, tx } from "../src/locales/i18n";

test("resolveTabKeyIndex handles ArrowRight, ArrowLeft, Home, End with wrap-around", () => {
  assert.equal(resolveTabKeyIndex(0, 4, "ArrowRight"), 1);
  assert.equal(resolveTabKeyIndex(3, 4, "ArrowRight"), 0);
  assert.equal(resolveTabKeyIndex(0, 4, "ArrowLeft"), 3);
  assert.equal(resolveTabKeyIndex(2, 4, "ArrowLeft"), 1);
  assert.equal(resolveTabKeyIndex(3, 4, "Home"), 0);
  assert.equal(resolveTabKeyIndex(0, 4, "End"), 3);
  assert.equal(resolveTabKeyIndex(1, 4, "Enter"), null);
  assert.equal(resolveTabKeyIndex(0, 0, "ArrowRight"), null);
});

test("i18n translations and tx helper resolve pt-BR and en-US cleanly", () => {
  const pt = getTranslations("pt-BR");
  const en = getTranslations("en-US");

  assert.equal(pt.nav.ring, "Meus anéis");
  assert.equal(en.nav.ring, "My Rings");
  assert.equal(pt.headers.assistant.title, "Assistente");
  assert.equal(en.headers.assistant.title, "Assistant");

  assert.equal(tx("pt-BR", "Salvar", "Save"), "Salvar");
  assert.equal(tx("en-US", "Salvar", "Save"), "Save");
});
