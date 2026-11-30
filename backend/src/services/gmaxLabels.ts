/**
 * Etiquetas localizadas para las especies con más de una forma Gigamax.
 *
 * Vive en un módulo propio para que `variants.ts` pueda traducir el nombre de
 * una variante Gigamax sin importar `pokemon.ts`, que a su vez importa el
 * catálogo de variantes.
 */
import { currentLanguage } from "./i18n";

const GMAX_VARIANT_LABELS_ES: Record<string, string> = {
  "toxtricity-amped": "Aguda",
  "toxtricity-low-key": "Grave",
  "urshifu-single-strike": "Brusca",
  "urshifu-rapid-strike": "Fluida",
};

/** Etiquetas oficiales en inglés de las mismas cuatro formas. */
const GMAX_VARIANT_LABELS_EN: Record<string, string> = {
  "toxtricity-amped": "Amped",
  "toxtricity-low-key": "Low Key",
  "urshifu-single-strike": "Single Strike",
  "urshifu-rapid-strike": "Rapid Strike",
};

/** Etiqueta localizada para las especies con más de una forma Gigamax. */
export function gmaxVariantLabel(name: string): string | undefined {
  const key = name.replace(/-gmax$/, "");
  const labels =
    currentLanguage() === "en" ? GMAX_VARIANT_LABELS_EN : GMAX_VARIANT_LABELS_ES;
  return labels[key];
}
