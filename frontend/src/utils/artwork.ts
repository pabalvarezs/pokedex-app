import type { Pokemon } from "../services/api";
import artworkOverridesData from "../data/artworkOverrides.json";
import artworkBoundsData from "../data/artworkBounds.json";

interface ArtworkOverride {
  id: number;
  slug: string;
  kind: "artwork" | "base-form" | "avatar-fallback";
  file: string;
  source: string;
  animated: boolean;
  resize: boolean;
}

const artworkOverrides = artworkOverridesData.entries as ArtworkOverride[];
const localArtwork = new Map(
  artworkOverrides
    .filter((entry) => entry.kind === "artwork")
    .map((entry) => [entry.id, entry.file])
);
/** IDs con un asset local animado declarado explícitamente en el manifest. */
const localAnimatedArtwork = new Set(
  artworkOverrides
    .filter((entry) => entry.kind === "artwork" && entry.animated)
    .map((entry) => entry.id)
);
const localBaseForm = new Map(
  artworkOverrides
    .filter((entry) => entry.kind === "base-form")
    .map((entry) => [entry.id, entry.file])
);
const avatarFallback = artworkOverrides.find(
  (entry) => entry.kind === "avatar-fallback"
);

function publicUrl(file: string): string {
  return `${import.meta.env.BASE_URL}${file.replace(/^\//, "")}`;
}

/** URL local del avatar por defecto (Pikachu animado), sin depender de terceros. */
export function fallbackAvatarUrl(): string {
  return avatarFallback ? publicUrl(avatarFallback.file) : publicUrl("pokemon/fallback.gif");
}

/**
 * Resolución centralizada de imágenes de Pokémon.
 *
 * Prioriza un asset local para los casos que antes fallaban, usa GIF animado
 * ligero en miniaturas y deja el WebP de 512px para cuando el usuario pide
 * animación en la ficha. El arte oficial es la base estática universal.
 */

export type ArtworkSource =
  | "official-artwork"
  | "front-sprite"
  | "home"
  | "showdown"
  | "gen-ix"
  | "provided"
  | "base-form"
  | "by-id"
  | "local"
  | "animated";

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
  slug?: string;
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
  /** Contexto de render: las miniaturas favorecen GIF ligero, la ficha arte oficial. */
  mode?: "thumbnail" | "hero" | "lightbox";
  /** El usuario pidió animación; el WebP pesado solo entra aquí. */
  animate?: boolean;
}

const SPRITE_ROOT =
  "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon";

export function officialArtworkUrl(id: number): string {
  return `${SPRITE_ROOT}/other/official-artwork/${id}.png`;
}

export function pokemonSpriteUrl(id: number): string {
  return `${SPRITE_ROOT}/${id}.png`;
}

/** WebP animado de Escarlata/Púrpura (512px, solo bajo demanda). */
export function genIXWebpUrl(id: number): string {
  return `${SPRITE_ROOT}/versions/generation-ix/scarlet-violet/${id}.webp`;
}

/** GIF animado ligero de Showdown; solo para slugs conocidos. */
export function showdownAnimatedUrl(slug?: string): string | null {
  if (!slug) return null;
  return `https://play.pokemonshowdown.com/sprites/ani/${slug}.gif`;
}

/** Acepta URLs absolutas y rutas locales servidas desde `public/`. */
function usableUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const url = value.trim();
  if (!url || url === "null" || url === "undefined") return null;
  if (!/^https?:\/\//i.test(url) && !url.startsWith("/")) return null;
  return url;
}

/**
 * La ficha tiene una animación real: el WebP de Escarlata/Púrpura presente en
 * los sprites o un asset local del manifest marcado como animado. Showdown y
 * el resto de generaciones son solo respaldos estáticos y no cuentan aquí.
 */
export function hasAnimation(pokemon: ArtworkPokemon): boolean {
  if (localAnimatedArtwork.has(pokemon.id)) return true;
  const scarletViolet = pokemon.sprites?.versions?.["generation-ix"]?.["scarlet-violet"];
  return Boolean(
    usableUrl(scarletViolet?.front_default) || usableUrl(scarletViolet?.front_shiny)
  );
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
  const mode = options.mode ?? "hero";
  const animate = options.animate === true;
  const shiny = options.shiny === true;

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

  const pick = (normal?: string | null, shinyValue?: string | null) =>
    shiny ? shinyValue ?? normal ?? undefined : normal ?? shinyValue ?? undefined;

  const sprites = pokemon.sprites;
  const other = sprites?.other;
  const scarletViolet = sprites?.versions?.["generation-ix"]?.["scarlet-violet"];

  // 1. Asset local: cero dependencia de terceros en los casos que antes fallaban.
  const local = localArtwork.get(pokemon.id);
  if (local) add(publicUrl(local), "local");

  // 2. Animación: GIF ligero en miniaturas; WebP de 512px solo bajo demanda.
  if (animate) {
    if (mode === "thumbnail") {
      add(showdownAnimatedUrl(pokemon.slug), "animated");
      add(pick(other?.showdown?.front_default, other?.showdown?.front_shiny), "animated");
    } else if (!localAnimatedArtwork.has(pokemon.id)) {
      // El asset local animado ya se añadió en el paso 1 y tiene prioridad;
      // el WebP remoto solo entra cuando no existe esa animación local.
      add(pick(scarletViolet?.front_default, scarletViolet?.front_shiny), "gen-ix");
      if (!sprites) add(genIXWebpUrl(pokemon.id), "gen-ix");
    }
  }

  // 3. Base estática universal.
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

  // 4. WebP como último recurso; nunca en miniaturas por defecto (pesado).
  if (!animate && mode !== "thumbnail") {
    add(pick(scarletViolet?.front_default, scarletViolet?.front_shiny), "gen-ix");
  }

  // URL ya resuelta por otra capa (familia de variantes, previews, etc.).
  add(pokemon.providedArtwork, "provided");

  // 5. Arte de la especie base: primero copia local, luego remota.
  const baseId = pokemon.variantFamily?.baseId ?? pokemon.speciesId;
  if (baseId && baseId !== pokemon.id) {
    const localBase = localBaseForm.get(baseId);
    if (localBase) add(publicUrl(localBase), "base-form", true);
    const baseArtwork =
      pokemon.baseArtwork ??
      pokemon.variantFamily?.baseArtwork ??
      officialArtworkUrl(baseId);
    add(baseArtwork, "base-form", true);
  }

  // Las tarjetas del listado y las sugerencias solo traen id y nombre.
  if (!sprites) {
    add(officialArtworkUrl(pokemon.id), "by-id");
    add(pokemonSpriteUrl(pokemon.id), "by-id");
    // Sin petición explícita de animación no se inventa un WebP por ID.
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

/**
 * Encuadre medido sobre el WebP de Escarlata/Púrpura para que el dibujo ocupe
 * de forma consistente el área útil de la tarjeta del hero.
 */
export interface ArtworkFit {
  scale: number;
  tx: number;
  ty: number;
  unionFill: number;
  medianFill: number;
}

type ArtworkBoundsEntry = Partial<Record<"normal" | "shiny", ArtworkFit>>;
const artworkBounds = artworkBoundsData.entries as Record<
  string,
  ArtworkBoundsEntry | undefined
>;

/** Ajuste de escala y desplazamiento para un ID, o `null` si no hay medida. */
export function artworkFit(id: number, shiny = false): ArtworkFit | null {
  return artworkBounds[String(id)]?.[shiny ? "shiny" : "normal"] ?? null;
}
