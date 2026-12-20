import enUS from "./en-US.json";
import ptBR from "./pt-BR.json";

export const SUPPORTED_LANGUAGES = ["pt-BR", "en-US"] as const;
export type AppLanguage = (typeof SUPPORTED_LANGUAGES)[number];

export type TranslationCatalog = typeof ptBR;

export const TRANSLATION_CATALOGS: Record<AppLanguage, TranslationCatalog> = {
  "pt-BR": ptBR,
  "en-US": enUS,
};

export function getTranslations(lang: AppLanguage): TranslationCatalog {
  return TRANSLATION_CATALOGS[lang] ?? ptBR;
}

/**
 * Lightweight deterministic bilingual selector for inline UI strings.
 * Keeps pt-BR as default and returns complete English copy when en-US is active.
 */
export function tx(lang: AppLanguage, pt: string, en: string): string {
  return lang === "en-US" ? en : pt;
}
