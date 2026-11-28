import i18n from "i18next";
import {
  initReactI18next,
} from "react-i18next";

import en from "./locales/en.json";
import hi from "./locales/hi.json";
import te from "./locales/te.json";

const LANGUAGE_STORAGE_KEY =
  "tezoUserLanguage";

const supportedLanguages = [
  "en",
  "hi",
  "te",
];

const storedLanguage =
  localStorage.getItem(
    LANGUAGE_STORAGE_KEY
  );

const initialLanguage =
  supportedLanguages.includes(
    storedLanguage
  )
    ? storedLanguage
    : "en";

i18n
  .use(initReactI18next)
  .init({
    resources: {
      en: {
        translation: en,
      },
      hi: {
        translation: hi,
      },
      te: {
        translation: te,
      },
    },

    lng: initialLanguage,
    fallbackLng: "en",

    supportedLngs:
      supportedLanguages,

    interpolation: {
      escapeValue: false,
    },

    react: {
      useSuspense: false,
    },
  });

document.documentElement.lang =
  initialLanguage;

export default i18n;