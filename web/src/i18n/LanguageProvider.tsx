import { useEffect, useMemo, useState, type ReactNode } from "react";
import { LanguageContext, type Language } from "./LanguageContext";
import idMessages from "./locales/id.json";
import enMessages from "./locales/en.json";

type Messages = typeof idMessages;
const messageSets: Record<Language, Messages> = { id: idMessages, en: enMessages };

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>(() => localStorage.getItem("site-language") === "en" ? "en" : "id");
  useEffect(() => {
    localStorage.setItem("site-language", language);
    document.documentElement.lang = language;
  }, [language]);
  const value = useMemo(() => ({
    language,
    setLanguage,
    t: (text: string) => {
      if (language === "id") return text;
      const source = messageSets.id as unknown as Record<string, Record<string, string>>;
      const target = messageSets.en as unknown as Record<string, Record<string, string>>;
      for (const [sectionName, section] of Object.entries(source)) {
        const entry = Object.entries(section).find(([key, value]) => key === text || value === text);
        if (entry) return target[sectionName]?.[entry[0]] ?? text;
      }
      return text;
    },
  }), [language]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

