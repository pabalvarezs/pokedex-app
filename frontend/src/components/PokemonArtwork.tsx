import { useEffect, useMemo, useRef, useState } from "react";
import { useLanguage } from "../i18n";
import {
  artworkCandidates,
  type ArtworkFit,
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
  /** Avisa de que el frame ya está decodificado y pintado (útil para skeleton). */
  onLoaded?: () => void;
  /** Avisa de cada cambio de estado: `true` al empezar, `false` al estar listo. */
  onLoadingChange?: (loading: boolean) => void;
  /** Encuadre medido del WebP; solo se aplica cuando se pasa explícitamente. */
  fit?: ArtworkFit | null;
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
  onLoaded,
  onLoadingChange,
  fit,
}: PokemonArtworkProps) {
  const { t, language } = useLanguage();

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
  // El idioma también invalida la señal aunque la URL no cambie: la ficha
  // puede volver a pedir los datos y conviene repetir la comprobación.
  const resetKey = `${signature}|${language}`;

  // `cycle` identifica cada intento de carga. Las promesas de decode() que
  // lleguen tarde se descartan comparando su generación con la actual.
  const [loadState, setLoadState] = useState({
    key: resetKey,
    index: 0,
    loaded: false,
    cycle: 0,
  });

  const stale = loadState.key !== resetKey;
  const index = stale ? 0 : loadState.index;
  const loaded = stale ? false : loadState.loaded;
  const cycle = stale ? loadState.cycle + 1 : loadState.cycle;

  if (stale) {
    // Ajustar durante el render evita pintar un candidato del Pokémon anterior.
    setLoadState({ key: resetKey, index: 0, loaded: false, cycle });
  }

  const current = candidates[index];
  const cycleRef = useRef(cycle);
  cycleRef.current = cycle;
  const imageRef = useRef<HTMLImageElement>(null);
  const onLoadedRef = useRef(onLoaded);
  const onLoadingChangeRef = useRef(onLoadingChange);
  onLoadedRef.current = onLoaded;
  onLoadingChangeRef.current = onLoadingChange;

  useEffect(() => {
    onLoadingChangeRef.current?.(!loaded);
    if (loaded) onLoadedRef.current?.();
  }, [loaded, cycle]);

  const confirmLoaded = (generation: number) => {
    if (generation !== cycleRef.current) return;
    setLoadState((state) =>
      !state.loaded && generation === state.cycle
        ? { ...state, loaded: true }
        : state
    );
  };

  /**
   * `onLoad` solo avisa de que la petición terminó; con WebP pesados eso puede
   * ser antes de que haya un frame pintado. `decode()` espera a ese frame.
   */
  const markReady = (image: HTMLImageElement) => {
    const generation = cycleRef.current;
    if (typeof image.decode === "function") {
      image.decode().then(
        () => confirmLoaded(generation),
        () => {
          // decode() puede rechazarse en animaciones o navegadores antiguos.
          if (image.complete && image.naturalWidth > 0) confirmLoaded(generation);
        }
      );
    } else if (image.complete && image.naturalWidth > 0) {
      confirmLoaded(generation);
    } else {
      // Sin decode() (o sin medidas, como en jsdom) el evento load es la
      // única señal de que la imagen ya se puede mostrar.
      confirmLoaded(generation);
    }
  };

  // Las imágenes en caché pueden terminar antes de que React enlace onLoad;
  // `cycle` fuerza la recomprobación tras un error, un cambio de candidato o
  // un cambio de idioma con la misma URL.
  useEffect(() => {
    const image = imageRef.current;
    if (image?.complete && image.naturalWidth > 0) markReady(image);
  }, [current?.url, cycle]);

  // Sin candidatos, el placeholder es el estado final: no dejamos el skeleton
  // colgado esperando una imagen que no existe.
  useEffect(() => {
    if (current) return;
    setLoadState((state) => (state.loaded ? state : { ...state, loaded: true }));
  }, [current, cycle]);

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
        style={
          fit
            ? {
                transform: `translate(${fit.tx}%, ${fit.ty}%) scale(${fit.scale})`,
                transformOrigin: "center",
              }
            : undefined
        }
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        draggable={false}
        onLoad={() => {
          const image = imageRef.current;
          if (image) markReady(image);
        }}
        onError={() => {
          // Volvemos a estado de carga y probamos el siguiente respaldo; el
          // cambio de `cycle` invalida cualquier decode() pendiente.
          setLoadState((state) => ({
            ...state,
            index: index + 1,
            loaded: false,
            cycle: state.cycle + 1,
          }));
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
