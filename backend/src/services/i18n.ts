import { AsyncLocalStorage } from "node:async_hooks";
import localizedNames from "../data/localizedNames.json";

/** Idiomas que soporta la aplicación. El orden define la preferencia al normalizar. */
export const SUPPORTED_LANGUAGES = ["es", "en"] as const;
export type Language = (typeof SUPPORTED_LANGUAGES)[number];

const DEFAULT_LANGUAGE: Language = "es";
const languageStorage = new AsyncLocalStorage<Language>();

/**
 * El idioma viaja con el contexto asíncrono de cada petición, de modo que los
 * servicios puedan traducir sin arrastrar un parámetro por toda la cadena.
 * Fuera de una petición (tests, tareas en segundo plano) se usa español.
 */
export function withLanguage<T>(language: Language, run: () => T): T {
  return languageStorage.run(language, run);
}

export function currentLanguage(): Language {
  return languageStorage.getStore() ?? DEFAULT_LANGUAGE;
}

export function isLanguage(value: unknown): value is Language {
  return SUPPORTED_LANGUAGES.includes(value as Language);
}

/** Normaliza tanto códigos exactos (`en`) como etiquetas del navegador (`en-US`). */
export function normalizeLanguage(value: unknown): Language {
  if (typeof value !== "string") return DEFAULT_LANGUAGE;
  const normalized = value.trim().toLowerCase();
  if (isLanguage(normalized)) return normalized;
  const base = normalized.split("-")[0];
  return isLanguage(base) ? base : DEFAULT_LANGUAGE;
}

interface LocalizedEntry {
  language?: { name?: string };
  name?: string | null;
  flavor_text?: string | null;
  effect?: string | null;
  short_effect?: string | null;
  description?: string | null;
  genus?: string | null;
  text?: string | null;
}

export type LocalizedField = "name" | "flavor_text" | "effect" | "short_effect" | "description" | "genus" | "text";

function readField(entry: LocalizedEntry, field: LocalizedField): string | undefined {
  const value = entry[field];
  return typeof value === "string" && value.trim() ? value : undefined;
}

/**
 * Selecciona la variante de un array localizado de PokéAPI. Nunca devuelve texto
 * vacío: prueba el idioma pedido, luego inglés, luego español y finalmente la
 * primera entrada con contenido.
 */
export function pickLocalized<T extends LocalizedEntry>(
  entries: T[] | undefined,
  field: LocalizedField,
  language: Language = currentLanguage()
): string | undefined {
  if (!Array.isArray(entries)) return undefined;

  const byLanguage = (code: Language | string) => {
    for (const entry of entries) {
      if (entry.language?.name === code) {
        const value = readField(entry, field);
        if (value) return value;
      }
    }
    return undefined;
  };

  return (
    byLanguage(language) ??
    (language === "en" ? byLanguage("es") : byLanguage("en")) ??
    byLanguage(DEFAULT_LANGUAGE) ??
    entries.map((entry) => readField(entry, field)).find(Boolean)
  );
}

type NameSection = "pokemon" | "move" | "ability" | "item" | "type" | "berry";
type NameDictionary = Record<string, Partial<Record<Language, string>>>;

const dictionaries = localizedNames.names as Record<NameSection, NameDictionary>;

/** Nombre localizado de un slug, ya presente en el diccionario generado. */
export function localizedName(
  section: NameSection,
  slug: string,
  language: Language = currentLanguage()
): string | undefined {
  const names = dictionaries[section]?.[slug.toLowerCase()];
  return names?.[language] ?? names?.en ?? names?.es;
}

/** Igual que `localizedName`, con un último recurso legible si no hay entrada. */
export function localizedNameOr(
  section: NameSection,
  slug: string,
  fallback: string,
  language: Language = currentLanguage()
): string {
  return localizedName(section, slug, language) ?? fallback;
}

/**
 * Textos propios que no existen en PokéAPI (mensajes, etiquetas y frases
 * generadas). La clave es el texto español canónico: si no hay traducción se
 * muestra ese mismo texto, así una traducción incompleta nunca rompe la UI.
 */
const EN_MESSAGES: Record<string, string> = {
  "Tipo de Pokémon inválido": "Invalid Pokémon type",
  "Tipo de Pokémon no encontrado": "Pokémon type not found",
  "Generación inválida (debe ser 1 a 9)": "Invalid generation (must be 1 to 9)",
  "Generación no encontrada": "Generation not found",
  "Debes indicar un nombre o número de Pokémon": "Enter a Pokémon name or number",
  "La búsqueda es demasiado larga": "Search query is too long",
  "Nombre de Pokémon inválido": "Invalid Pokémon name",
  "Pokémon no encontrado": "Pokémon not found",
  "ID inválido": "Invalid ID",
  "Categoría del Centro de Datos no encontrada": "Data Center category not found",
  "Recurso o ID inválido": "Invalid resource or ID",
  "Recurso no encontrado": "Resource not found",
  "Debes indicar al menos un ID": "Provide at least one ID",
  "IDs inválidos": "Invalid IDs",
  "Física": "Physical",
  "Especial": "Special",
  "Estado": "Status",
  "Mixta": "Mixed",
  "empatados": "tied",
  "Baya": "Berry",
  "Categoría": "Category",
  "Precio": "Price",
  "Propiedades": "Attributes",
  "Potencia al lanzar": "Fling power",
  "Firmeza": "Firmness",
  "Tiempo de crecimiento": "Growth time",
  "Cosecha máxima": "Max harvest",
  "Días para secar": "Soil dryness",
  "Tamaño": "Size",
  "Suavidad": "Smoothness",
  "Potencia del regalo": "Natural Gift power",
  "Tipo del regalo": "Natural Gift type",
  "Sabores": "Flavors",
  "horas": "hours",
  "mm": "mm",
  "Nivel": "Level",
  "Amistad": "Friendship",
  "Afecto": "Affection",
  "Belleza": "Beauty",
  "Con lluvia": "In rain",
  "De día": "During the day",
  "De noche": "At night",
  "En": "In",
  "Cerca de roca especial": "Near a special rock",
  "Sabe": "Knows",
  "Movimiento": "Move",
  "Ataque > Defensa": "Attack > Defense",
  "Ataque < Defensa": "Attack < Defense",
  "Ataque = Defensa": "Attack = Defense",
  "Hembra": "Female",
  "Macho": "Male",
  "Multijugador": "Multiplayer",
  "Consola girada": "Console flipped",
  "pasos": "steps",
  "Recibir": "Take",
  "de daño": "damage",
  "Usar el movimiento": "Use the move",
  "veces": "times",
  "Usar": "Use",
  "Subir de nivel": "Level up",
  "un objeto": "an item",
  "Intercambio por": "Trade for",
  "Intercambio": "Trade",
  "Con": "With",
  "Mudar": "Shed",
  "Girar": "Spin",
  "Torre de la Oscuridad": "Tower of Darkness",
  "Torre de las Aguas": "Tower of Waters",
  "golpes críticos": "critical hits",
  "Recibir daño": "Take damage",
  "Estilo ágil": "Agile Style",
  "Estilo fuerte": "Strong Style",
  "Se incluyen todos los empatados con el último puesto; desempate por ID nacional ascendente":
    "All entries tied with the last position are included; ties broken by ascending national ID",
  "Error desconocido": "Unknown error",
};

export function msg(
  spanish: string,
  language: Language = currentLanguage()
): string {
  return language === "es" ? spanish : EN_MESSAGES[spanish] ?? spanish;
}
