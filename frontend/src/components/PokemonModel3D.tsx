import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { useLanguage } from "../i18n";
import { configureMeshoptDecoder, getModelEntry, modelUrl } from "../data/models";
import PokemonArtwork from "./PokemonArtwork";

export interface PokemonModel3DProps {
  /** ID de la especie; las claves del manifiesto son texto, no número. */
  id: number;
  /** Nombre visible para el texto alternativo del visor. */
  name?: string;
  /** Usa el GLB shiny solo cuando el manifiesto declara uno. */
  shiny?: boolean;
  /** Imagen que se muestra mientras se decodifica el modelo. */
  poster?: string;
  /** Con `true` se desactiva la rotación automática. */
  reduceMotion?: boolean;
  className?: string;
  onLoad?: () => void;
  onError?: () => void;
  /** Avisa de que no hay modelo para este ID (o de que falló la librería). */
  onUnavailable?: () => void;
}

type LoadStatus = "loading" | "ready" | "error";

/**
 * La librería pesa ~1 MB: se importa una sola vez, bajo demanda, desde este
 * efecto. Así nunca entra en el chunk inicial de la aplicación.
 */
let viewerImport: Promise<unknown> | null = null;
function importModelViewer(): Promise<unknown> {
  if (!viewerImport) {
    viewerImport = import("@google/model-viewer")
      .then((module) => {
        // Los GLB usan EXT_meshopt_compression y model-viewer no trae el
        // decodificador activado. La configuración debe fijarse antes de que
        // exista el primer <model-viewer>, por eso va aquí y no en el render.
        const element = customElements.get("model-viewer") as
          | (CustomElementConstructor & { meshoptDecoderLocation?: string })
          | undefined;
        configureMeshoptDecoder(element);
        return module;
      })
      .catch((error: unknown) => {
        viewerImport = null;
        throw error;
      });
  }
  return viewerImport;
}

/** Visor GLB del piloto: nunca deja un custom element roto en pantalla. */
export default function PokemonModel3D({
  id,
  name,
  shiny = false,
  poster,
  reduceMotion,
  className = "",
  onLoad,
  onError,
  onUnavailable,
}: PokemonModel3DProps) {
  const { t } = useLanguage();
  const entry = getModelEntry(id);
  const src = entry
    ? modelUrl(shiny && entry.shinyFile ? entry.shinyFile : entry.file)
    : undefined;
  const sourceKey = `${id}|${src ?? ""}`;

  const [libraryReady, setLibraryReady] = useState(false);
  const [libraryError, setLibraryError] = useState(false);
  const [loadState, setLoadState] = useState<{ key: string; status: LoadStatus }>({
    key: sourceKey,
    status: "loading",
  });

  // Un cambio de Pokémon o de variante reinicia la señal antes de pintar.
  const stale = loadState.key !== sourceKey;
  const status = stale ? "loading" : loadState.status;
  if (stale) setLoadState({ key: sourceKey, status: "loading" });

  const viewerRef = useRef<HTMLElement | null>(null);
  const onLoadRef = useRef(onLoad);
  const onErrorRef = useRef(onError);
  const onUnavailableRef = useRef(onUnavailable);
  onLoadRef.current = onLoad;
  onErrorRef.current = onError;
  onUnavailableRef.current = onUnavailable;

  useEffect(() => {
    if (!entry) {
      onUnavailableRef.current?.();
      return;
    }
    let active = true;
    importModelViewer().then(
      () => {
        if (active) setLibraryReady(true);
      },
      () => {
        if (active) setLibraryError(true);
      }
    );
    return () => {
      active = false;
    };
  }, [entry]);

  useEffect(() => {
    if (!entry || !libraryReady || !src) return;
    const viewer = viewerRef.current;
    if (!viewer) return;

    const handleLoad = () => {
      setLoadState({ key: sourceKey, status: "ready" });
      onLoadRef.current?.();
    };
    const handleError = () => {
      setLoadState({ key: sourceKey, status: "error" });
      onErrorRef.current?.();
    };
    viewer.addEventListener("load", handleLoad);
    viewer.addEventListener("error", handleError);
    return () => {
      viewer.removeEventListener("load", handleLoad);
      viewer.removeEventListener("error", handleError);
    };
  }, [entry, libraryReady, src, sourceKey]);

  const frameClassName = `relative flex h-full w-full items-center justify-center overflow-hidden ${className}`;
  const viewerStyle = {
    width: "100%",
    height: "100%",
    "--poster-color": "transparent",
  } as CSSProperties;

  if (!entry) {
    // Sin entrada en el manifiesto se muestra el arte 2D de siempre; el
    // conmutador de la ficha tampoco aparece, pero esta ruta es defensiva.
    return (
      <div className={frameClassName}>
        <PokemonArtwork
          id={id}
          name={name ?? String(id)}
          mode="hero"
          className="max-h-full max-w-full object-contain drop-shadow-lg"
        />
      </div>
    );
  }

  const failed = libraryError || status === "error";
  const alt = `${t("Modelo 3D")}: ${name ?? entry.slug}`;

  return (
    <div className={frameClassName}>
      {libraryReady && !libraryError && (
        <model-viewer
          ref={viewerRef}
          src={src}
          alt={alt}
          poster={poster}
          style={viewerStyle}
          loading="lazy"
          camera-controls=""
          touch-action="pan-y"
          shadow-intensity="1"
          environment-image="neutral"
          camera-orbit="0deg 75deg 105%"
          min-camera-orbit="auto auto 60%"
          max-camera-orbit="auto auto 140%"
          interaction-prompt="none"
          className={`h-full w-full rounded-full transition-opacity duration-300 motion-reduce:transition-none ${
            failed ? "opacity-0" : "opacity-100"
          }`}
          {...(reduceMotion === false ? { "auto-rotate": "" } : {})}
        />
      )}

      {status === "loading" && !libraryError && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center" role="status">
          <span className="skeleton absolute inset-0 rounded-[inherit]" aria-hidden="true" />
          <span className="relative z-10 rounded-full bg-white/85 px-3 py-1 text-xs font-bold text-ink-600 shadow-sm">
            {t("Cargando modelo 3D…")}
          </span>
        </div>
      )}

      {failed && (
        <div
          className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 rounded-[inherit] bg-slate-100/90 px-4 text-center"
          role="alert"
        >
          <PokemonArtwork
            id={id}
            name={name ?? entry.slug}
            mode="hero"
            className="max-h-20 max-w-20 object-contain opacity-80"
          />
          <p className="text-xs font-bold text-ink-700">{t("No se pudo cargar el modelo 3D")}</p>
        </div>
      )}
    </div>
  );
}
