import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import { dictionaryCache, type NameSection } from "./dictionaryCache";
import { EN_MESSAGES } from "./messages/en";
import { setRuntimeLanguage } from "./runtime";
import { setApiLanguage } from "../services/api";

export type { NameSection } from "./dictionaryCache";

export const SUPPORTED_LANGUAGES = ["es", "en"] as const;
export type Language = (typeof SUPPORTED_LANGUAGES)[number];

const STORAGE_KEY = "pokedex_lang";
const DEFAULT_LANGUAGE: Language = "es";

export function normalizeLanguage(value: unknown): Language {
  const raw = typeof value === "string" ? value.trim().toLowerCase() : "";
  if (raw === "en" || raw.startsWith("en-")) return "en";
  return "es";
}

function detectLanguage(): Language {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) return normalizeLanguage(stored);
  } catch {
    // localStorage puede estar bloqueado: se continúa con el navegador.
  }
  return normalizeLanguage(
    typeof navigator === "undefined" ? DEFAULT_LANGUAGE : navigator.language
  );
}

function localeFor(language: Language): string {
  return language === "en" ? "en-US" : "es-CL";
}

interface LanguageContextValue {
  language: Language;
  locale: string;
  setLanguage: (language: Language) => void;
  /** Traduce un texto propio de la UI; sin entrada devuelve el original. */
  t: (spanish: string) => string;
  /** Nombre localizado de un slug de PokéAPI. */
  localizedName: (section: NameSection, slug: string, fallback?: string) => string;
  /** Descripción oficial localizada (movimientos y habilidades). */
  localizedEffect: (section: "move" | "ability", slug: string, fallback?: string) => string;
}

const Context = createContext<LanguageContextValue>({
  language: DEFAULT_LANGUAGE,
  locale: localeFor(DEFAULT_LANGUAGE),
  setLanguage: () => {},
  t: (spanish) => spanish,
  localizedName: (_section, _slug, fallback) => fallback ?? "",
  localizedEffect: (_section, _slug, fallback) => fallback ?? "",
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>(detectLanguage);
  const [dictionaryReady, setDictionaryReady] = useState(false);
  const queryClient = useQueryClient();

  useEffect(() => {
    // El diccionario se carga en segundo plano para no engordar el chunk inicial.
    void import("./dictionaries").then(({ loadDictionaries }) => {
      loadDictionaries();
      setDictionaryReady(true);
    });
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, language);
    } catch {
      // Almacenamiento no disponible: la preferencia vive solo en memoria.
    }
    document.documentElement.lang = language;
    setRuntimeLanguage(language);
    setApiLanguage(language);
    // Las respuestas ya cacheadas tienen el idioma anterior: se refrescan.
    void queryClient.invalidateQueries();
  }, [language, queryClient]);

  const setLanguage = useCallback((next: Language) => {
    setLanguageState(normalizeLanguage(next));
  }, []);

  const t = useCallback(
    (spanish: string) => (language === "es" ? spanish : EN_MESSAGES[spanish] ?? spanish),
    [language]
  );

  const localizedName = useCallback(
    (section: NameSection, slug: string, fallback?: string) => {
      const key = slug.toLowerCase();
      const value = dictionaryCache.data?.names[section]?.[key];
      return value?.[language] ?? value?.en ?? value?.es ?? fallback ?? slug;
    },
    [language]
  );

  const localizedEffect = useCallback(
    (section: "move" | "ability", slug: string, fallback?: string) => {
      const value = dictionaryCache.data?.effects[section]?.[slug.toLowerCase()];
      return value?.[language] ?? value?.en ?? fallback ?? "";
    },
    [language]
  );

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      locale: localeFor(language),
      setLanguage,
      t,
      localizedName,
      localizedEffect,
    }),
    [language, setLanguage, t, localizedName, localizedEffect, dictionaryReady]
  );

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useLanguage(): LanguageContextValue {
  return useContext(Context);
}
