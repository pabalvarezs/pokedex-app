import type { Pokemon } from "../services/api";

/**
 * Resolución centralizada de imágenes de Pokémon.
 *
 * La ficha de algunas formas nuevas (por ejemplo la familia de Ogerpon) no trae
 * `official-artwork` ni sprites clásicos: la única imagen válida vive en
 * `sprites.versions["generation-ix"]["scarlet-violet"]` y es WebP. Construir la
 * URL por ID en ese caso produce un 404, así que aquí solo se generan URLs
 * propias cuando la ficha no ha entregado ningún objeto `sprites` (tarjetas del
 * catálogo) o cuando se trata de la especie base.
 */

export type ArtworkSource =
  | "official-artwork"
  | "front-sprite"
  | "home"
  | "showdown"
  | "gen-ix"
  | "provided"
  | "base-form"
  | "by-id";

export interface ArtworkCandidate {
  url: string;
  source: ArtworkSource;
  /** La imagen es de la especie base, no de la forma que se está mostrando. */
  isBaseForm: boolean;
}

/** Forma mínima que necesita el resolvedor; `Pokemon` cumple esta interfaz. */
export interface ArtworkPokemon {
  id: number;
  name?: string;
  speciesId?: number;
  sprites?: Pokemon["sprites"];
  variantFamily?: Pokemon["variantFamily"];
  /** URL que entrega otra capa (por ejemplo `variant.artwork` o `preview.artwork`). */
  providedArtwork?: string;
  /** Arte de la especie base cuando no viene dentro de `variantFamily`. */
  baseArtwork?: string;
}

export interface ArtworkOptions {
  /** Prefiere los campos shiny; si no existen, cae a los normales. */
  shiny?: boolean;
}

const SPRITE_ROOT =
  "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon";

export function officialArtworkUrl(id: number): string {
  return `${SPRITE_ROOT}/other/official-artwork/${id}.png`;
}

export function pokemonSpriteUrl(id: number): string {
  return `${SPRITE_ROOT}/${id}.png`;
}

/**
 * Las formas recientes (por ejemplo 10264, 10268 o 10270) no tienen artwork
 * oficial ni sprite clásico: su única ilustración es el WebP de Escarlata y
 * Púrpura. Es un patrón determinista, así que también se ofrece cuando solo
 * conocemos el ID (tarjetas y sugerencias del buscador).
 */
export function genIXWebpUrl(id: number): string {
  return `${SPRITE_ROOT}/versions/generation-ix/scarlet-violet/${id}.webp`;
}

/** Descarta valores vacíos, nulos y rutas relativas que sabemos que no cargan. */
function usableUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const url = value.trim();
  if (!url || url === "null" || url === "undefined") return null;
  if (!/^https?:\/\//i.test(url)) return null;
  return url;
}

/**
 * Devuelve, en orden de preferencia, todas las imágenes utilizables.
 * Las URLs se deduplican y no se inventa un artwork por ID cuando la ficha ya
 * indicó que no tiene uno (ese es el 404 conocido de las formas nuevas).
 */
export function artworkCandidates(
  pokemon: ArtworkPokemon,
  options: ArtworkOptions = {}
): ArtworkCandidate[] {
  const candidates: ArtworkCandidate[] = [];
  const seen = new Set<string>();

  const add = (
    value: unknown,
    source: ArtworkSource,
    isBaseForm = false
  ): void => {
    const url = usableUrl(value);
    if (!url || seen.has(url)) return;
    seen.add(url);
    candidates.push({ url, source, isBaseForm });
  };

  const shiny = options.shiny === true;
  const pick = (normal?: string | null, shinyValue?: string | null) =>
    shiny ? shinyValue ?? normal ?? undefined : normal ?? shinyValue ?? undefined;

  const sprites = pokemon.sprites;
  const other = sprites?.other;
  const scarletViolet = sprites?.versions?.["generation-ix"]?.["scarlet-violet"];

  // 1. Arte oficial, 2. sprite clásico, 3. HOME / Showdown,
  // 4. WebP de Escarlata y Púrpura.
  add(
    pick(
      other?.["official-artwork"]?.front_default,
      other?.["official-artwork"]?.front_shiny
    ),
    "official-artwork"
  );
  add(pick(sprites?.front_default, sprites?.front_shiny), "front-sprite");
  add(pick(other?.home?.front_default, other?.home?.front_shiny), "home");
  add(pick(other?.showdown?.front_default, other?.showdown?.front_shiny), "showdown");
  add(pick(scarletViolet?.front_default, scarletViolet?.front_shiny), "gen-ix");

  // URL ya resuelta por otra capa (familia de variantes, previews, etc.).
  add(pokemon.providedArtwork, "provided");

  // 5. Arte de la especie base: se señala para poder mostrar la leyenda.
  const baseId = pokemon.variantFamily?.baseId ?? pokemon.speciesId;
  if (baseId && baseId !== pokemon.id) {
    const baseArtwork =
      pokemon.baseArtwork ??
      pokemon.variantFamily?.baseArtwork ??
      officialArtworkUrl(baseId);
    add(baseArtwork, "base-form", true);
  }

  // Las tarjetas del listado y las sugerencias solo traen id y nombre: ahí sí
  // construimos las URLs canónicas, incluido el WebP de generación IX como
  // último recurso antes del placeholder. Con una ficha cargada no se inventan:
  // se prefiere el WebP o el arte base antes que un 404.
  if (!sprites) {
    add(officialArtworkUrl(pokemon.id), "by-id");
    add(pokemonSpriteUrl(pokemon.id), "by-id");
    add(genIXWebpUrl(pokemon.id), "gen-ix");
  }

  return candidates;
}

/** Primera imagen utilizable, o `null` cuando solo queda el placeholder. */
export function resolveArtwork(
  pokemon: ArtworkPokemon,
  options: ArtworkOptions = {}
): string | null {
  return artworkCandidates(pokemon, options)[0]?.url ?? null;
}
