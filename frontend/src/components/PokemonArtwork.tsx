import { useEffect, useMemo, useRef, useState } from "react";
import { useLanguage } from "../i18n";
import {
  artworkCandidates,
  type ArtworkOptions,
  type ArtworkPokemon,
} from "../utils/artwork";
import NoImagePlaceholder from "./NoImagePlaceholder";

interface PokemonArtworkProps extends ArtworkOptions {
  id: number;
  name: string;
  /** Fuente preferida (por ejemplo, el artwork que ya entrega la API). */
  src?: string;
  className?: string;
  /** Se usa en la tarjeta que representa la ficha actual. */
  priority?: boolean;
  /** Ficha completa cuando está disponible: habilita el WebP y el arte base. */
  pokemon?: ArtworkPokemon;
  /** Arte de la especie base para formas sin ilustración propia. */
  baseArtwork?: string;
  speciesId?: number;
  /** Slug de PokéAPI, necesario para el GIF animado de Showdown. */
  slug?: string;
}

/**
 * Ilustración con respaldo centralizado: asset local, GIF animado ligero,
 * artwork oficial, sprite, HOME, WebP bajo demanda y, como último recurso, el
 * arte de la especie base antes del placeholder. Evita íconos rotos.
 */
export default function PokemonArtwork({
  id,
  name,
  src,
  className = "",
  priority = false,
  pokemon,
  baseArtwork,
  speciesId,
  slug,
  mode = "hero",
  animate = false,
  shiny = false,
}: PokemonArtworkProps) {
  const { t } = useLanguage();

  const candidates = useMemo(
    () =>
      artworkCandidates(
        {
          id,
          name,
          slug: slug ?? pokemon?.slug,
          speciesId: pokemon?.speciesId ?? speciesId,
          sprites: pokemon?.sprites,
          variantFamily: pokemon?.variantFamily,
          providedArtwork: src ?? pokemon?.providedArtwork,
          baseArtwork: pokemon?.baseArtwork ?? baseArtwork,
        },
        { mode, animate, shiny }
      ),
    [id, name, slug, src, pokemon, speciesId, baseArtwork, mode, animate, shiny]
  );
  const signature = candidates.map((candidate) => candidate.url).join("|");

  const [index, setIndex] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const imageRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    setIndex(0);
    setLoaded(false);
  }, [signature]);

  // Las imágenes en caché pueden terminar antes de que React enlace onLoad.
  useEffect(() => {
    const image = imageRef.current;
    if (image?.complete && image.naturalWidth > 0) setLoaded(true);
  }, [index, signature]);

  const current = candidates[index];

  if (!current) {
    return <NoImagePlaceholder name={name} className={className} />;
  }

  return (
    <>
      {!loaded && (
        <span
          aria-hidden="true"
          className="absolute inset-0 animate-pulse rounded-[inherit] bg-slate-100 motion-reduce:animate-none"
        />
      )}
      <img
        ref={imageRef}
        key={current.url}
        src={current.url}
        alt={name}
        className={`transition-opacity duration-300 motion-reduce:transition-none ${
          loaded ? "opacity-100" : "opacity-0"
        } ${className}`}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        draggable={false}
        onLoad={() => setLoaded(true)}
        onError={() => {
          setLoaded(false);
          setIndex((value) => value + 1);
        }}
      />
      {current.isBaseForm && (
        <span className="absolute bottom-2 left-2 z-10 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-bold text-ink-600 shadow-sm backdrop-blur-sm">
          {t("Arte de la forma base")}
        </span>
      )}
    </>
  );
}
