import namesData from "./localizedNames.json";
import { dictionaryCache, type DictionaryData } from "./dictionaryCache";

/** Carga el diccionario local una vez. Solo se importa de forma dinámica. */
export function loadDictionaries(): DictionaryData {
  if (!dictionaryCache.data) {
    dictionaryCache.data = namesData as DictionaryData;
  }
  return dictionaryCache.data;
}
