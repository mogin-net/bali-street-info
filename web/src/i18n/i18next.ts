import { createInstance } from "i18next";
import { initReactI18next } from "react-i18next";
import { byIndonesianText } from "./adapter";
import enMessages from "./locales/en/translation.json";
import idMessages from "./locales/id/translation.json";

const i18n = createInstance();

void i18n.use(initReactI18next).init({
  lng: "id",
  fallbackLng: "id",
  supportedLngs: ["id", "en"],
  resources: {
    // "translation" is keyed by "section.key"; "text" is the same messages keyed by Indonesian text.
    id: { translation: idMessages, text: byIndonesianText(idMessages, idMessages) },
    en: { translation: enMessages, text: byIndonesianText(idMessages, enMessages) },
  },
  interpolation: {
    escapeValue: false,
  },
  react: {
    useSuspense: false,
  },
});

export default i18n;
