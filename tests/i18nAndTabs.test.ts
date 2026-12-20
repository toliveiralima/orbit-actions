import assert from "node:assert/strict";
import test from "node:test";
import { resolveTabKeyIndex } from "../src/core/tabNavigation";
import {
  SUPPORTED_LANGUAGES,
  TRANSLATION_CATALOGS,
  getTranslations,
  tx,
} from "../src/locales/i18n";

function collectLeafEntries(obj: Record<string, unknown>, prefix = ""): [string, unknown][] {
  const out: [string, unknown][] = [];
  for (const [key, value] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === "object" && !Array.isArray(value)) {
      out.push(...collectLeafEntries(value as Record<string, unknown>, path));
    } else {
      out.push([path, value]);
    }
  }
  return out;
}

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

test("external JSON locale catalogs share identical keys with non-empty strings", () => {
  const baseEntries = collectLeafEntries(TRANSLATION_CATALOGS["pt-BR"] as unknown as Record<string, unknown>);
  const baseKeys = baseEntries.map(([k]) => k).sort();

  for (const lang of SUPPORTED_LANGUAGES) {
    const entries = collectLeafEntries(TRANSLATION_CATALOGS[lang] as unknown as Record<string, unknown>);
    const keys = entries.map(([k]) => k).sort();
    assert.deepEqual(keys, baseKeys, `Key mismatch in locale ${lang}`);
    for (const [key, value] of entries) {
      assert.equal(typeof value, "string", `${lang}:${key} must be a string`);
      assert.ok((value as string).trim().length > 0, `${lang}:${key} must not be empty`);
    }
  }
});
