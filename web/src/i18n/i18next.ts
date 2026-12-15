import { createInstance } from "i18next";
import { initReactI18next } from "react-i18next";

const i18n = createInstance();

void i18n.use(initReactI18next).init({
  lng: "id",
  fallbackLng: "id",
  supportedLngs: ["id", "en"],
  // Kamus akan dihubungkan pada tahap berikutnya melalui tools dari mentor.
  resources: {},
  interpolation: {
    escapeValue: false,
  },
  react: {
    useSuspense: false,
  },
});

export default i18n;
