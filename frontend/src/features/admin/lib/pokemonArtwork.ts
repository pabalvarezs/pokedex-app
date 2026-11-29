import { fallbackAvatarUrl } from "../../../utils/artwork";

/**
 * El panel ya no genera URLs por su cuenta: ambas funciones son alias del
 * resolvedor centralizado, así que comparten assets locales y respaldos.
 */
export {
  officialArtworkUrl as artworkUrl,
  pokemonSpriteUrl as spriteUrl,
} from "../../../utils/artwork";

/** Pikachu animado servido desde `public/`, sin depender de terceros. */
export const DEFAULT_POKEMON_AVATAR = fallbackAvatarUrl();

export function isUsableImageUrl(value: string | null | undefined): value is string {
  return typeof value === "string" && /^https?:\/\//i.test(value.trim());
}
