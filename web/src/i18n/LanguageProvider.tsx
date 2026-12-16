import { useEffect, useMemo, useState, type ReactNode } from "react";
import { LanguageContext, type Language } from "./LanguageContext";
import i18n from "./i18next";

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>(() => localStorage.getItem("site-language") === "en" ? "en" : "id");
  useEffect(() => {
    localStorage.setItem("site-language", language);
    document.documentElement.lang = language;
  }, [language]);
  const value = useMemo(() => {
    // Bound to the chosen language, so it is already correct on the render that switches.
    const translate = i18n.getFixedT(language, "text");
    return {
      language,
      setLanguage,
      // Sentences contain "." and ":", which i18next would otherwise read as key paths.
      t: (text: string, values?: Record<string, string | number>) =>
        translate(text, { ...values, keySeparator: false, nsSeparator: false }),
    };
  }, [language]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

