import { dictionaryCache } from "./dictionaryCache";
import { EN_MESSAGES } from "./messages/en";

export type Language = "es" | "en";

let activeLanguage: Language = "es";

/** Permite que utilidades no-React compartan el idioma del proveedor. */
export function setRuntimeLanguage(language: Language): void {
  activeLanguage = language;
}

export function getRuntimeLanguage(): Language {
  return activeLanguage;
}

export function getRuntimeLocale(): string {
  return activeLanguage === "en" ? "en-US" : "es-CL";
}

/** Traduce un texto propio de la UI; sin entrada devuelve el original. */
export function translate(spanish: string): string {
  return activeLanguage === "es" ? spanish : EN_MESSAGES[spanish] ?? spanish;
}

/** Descripción oficial de un movimiento/habilidad en el idioma activo. */
export function effectFor(
  section: "move" | "ability",
  slug: string,
  spanishFallback?: string
): string | undefined {
  const value = dictionaryCache.data?.effects[section]?.[slug.toLowerCase()];
  return value?.[activeLanguage] ?? value?.en ?? spanishFallback;
}
