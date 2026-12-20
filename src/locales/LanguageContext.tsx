import { createContext, useContext, useMemo, type ReactNode } from "react";
import { getTranslations, tx, type AppLanguage, type TranslationCatalog } from "./i18n";

interface LanguageContextValue {
  language: AppLanguage;
  t: TranslationCatalog;
  l: (pt: string, en: string) => string;
}

const DEFAULT_VALUE: LanguageContextValue = {
  language: "pt-BR",
  t: getTranslations("pt-BR"),
  l: (pt: string) => pt,
};

const LanguageContext = createContext<LanguageContextValue>(DEFAULT_VALUE);

export function LanguageProvider({
  language,
  children,
}: {
  language: AppLanguage;
  children: ReactNode;
}) {
  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      t: getTranslations(language),
      l: (pt: string, en: string) => tx(language, pt, en),
    }),
    [language],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}
