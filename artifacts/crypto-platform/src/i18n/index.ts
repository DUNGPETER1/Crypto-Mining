import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import { locales, LANGUAGES } from "./locales";

const resources = Object.fromEntries(
  Object.entries(locales).map(([code, translation]) => [
    code,
    { translation },
  ])
);

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: "en",
    defaultNS: "translation",
    interpolation: { escapeValue: false },
    detection: {
      order: ["localStorage", "navigator"],
      caches: ["localStorage"],
      lookupLocalStorage: "i18nextLng",
    },
  });

export function setLanguage(code: string) {
  i18n.changeLanguage(code);
  const lang = LANGUAGES.find(l => l.code === code);
  document.documentElement.dir = lang?.rtl ? "rtl" : "ltr";
  document.documentElement.lang = code;
}

// Apply RTL on initial load
const stored = localStorage.getItem("i18nextLng") || navigator.language.split("-")[0];
const isRtl = LANGUAGES.find(l => l.code === stored)?.rtl ?? false;
document.documentElement.dir = isRtl ? "rtl" : "ltr";

export default i18n;
