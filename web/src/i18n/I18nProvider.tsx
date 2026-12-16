import { useEffect, type ReactNode } from "react";
import { I18nextProvider } from "react-i18next";
import i18n from "./i18next";
import { useLanguage } from "./useLanguage";

export function I18nProvider({ children }: { children: ReactNode }) {
  const { language } = useLanguage();

  useEffect(() => {
    // Keeps useTranslation() on the same language as useLanguage().
    void i18n.changeLanguage(language);
  }, [language]);

  return <I18nextProvider i18n={i18n}>{children}</I18nextProvider>;
}
