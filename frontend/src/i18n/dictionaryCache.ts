export type NameSection = "pokemon" | "move" | "ability" | "item" | "type" | "berry";
export type NameDictionary = Record<string, Record<string, string>>;

export interface DictionaryData {
  names: Record<NameSection, NameDictionary>;
  effects: Partial<Record<NameSection, NameDictionary>>;
}

/**
 * Se llena con `loadDictionaries()`. Vivir en un módulo sin el JSON evita que
 * el diccionario (varios cientos de KB) entre en el chunk principal.
 */
export const dictionaryCache: { data: DictionaryData | null } = { data: null };
