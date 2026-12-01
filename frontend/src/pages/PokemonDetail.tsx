import { useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { m } from "framer-motion";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useLanguage } from "../i18n";
import { useQuery } from "@tanstack/react-query";
import { getPokemon, searchPokemon } from "../services/api";
import FavoriteButton from "../components/FavoriteButton";
import PokemonDetailSkeleton from "../components/PokemonDetailSkeleton";
import { useMinimumLoading } from "../hooks/useMinimumLoading";
import EvolutionChain from "../components/EvolutionChain";
import MegaForms from "../components/MegaForms";
import DynamaxForms from "../components/DynamaxForms";
import SpriteLightbox from "../components/SpriteLightbox";
import type { SpriteItem } from "../components/SpriteLightbox";
import PokemonArtwork from "../components/PokemonArtwork";
import PokemonModel3D from "../components/PokemonModel3D";
import { hasModel3D } from "../data/models";
import MagicRings from "../components/MagicRings";
import { useReducedMotionSafe } from "../hooks/useReducedMotionSafe";
import {
  artworkCandidates,
  artworkFit,
  hasAnimation,
  resolveArtwork,
} from "../utils/artwork";
import VariantsAndForms from "../components/VariantsAndForms";
import {
  DexNextIcon,
  DexPreviousIcon,
} from "../components/layout/DexNavigationIcons";
import { getBadgeBgColor, getTypeBadge, STAT_NAMES, GENERATIONS } from "../utils/pokemon";
import TypeBadge from "../components/TypeBadge";
import AbilityChip from "../components/AbilityChip";
import MovesPanel from "../components/MovesPanel";

export default function PokemonDetail() {
  const { id, name } = useParams();
  const navigate = useNavigate();
  const { t, language } = useLanguage();
  const pokemonId = id ? Number(id) : undefined;
  const [showShiny, setShowShiny] = useState(false);
  const [isPlayingCry, setIsPlayingCry] = useState(false);
  const reduceMotion = useReducedMotionSafe();

  // La animación es bajo demanda: el hero y el lightbox comparten este estado.
  const [animateArtwork, setAnimateArtwork] = useState(false);
  // Vista del marco del hero. Solo los IDs del piloto ofrecen el modelo 3D.
  const [viewMode, setViewMode] = useState<"art" | "3d">("art");

  // Estado del Modal de Sprites
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedSprite, setSelectedSprite] = useState<SpriteItem | null>(null);
  const modalTimerRef = useRef<number | null>(null);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["pokemon", "detail", pokemonId ?? name],
    queryFn: () => (pokemonId ? getPokemon(pokemonId) : searchPokemon(name!)),
    enabled: !!id || !!name,
  });

  // Un mínimo de 650 ms evita el parpadeo en respuestas muy rápidas; si la
  // petición tarda más, el skeleton desaparece en cuanto llegan los datos.
  const showingSkeleton = useMinimumLoading(isLoading);

  // Una ficha sin objeto `sprites` no debe inventar URLs por ID.
  const heroPokemon = useMemo(
    () => (data ? { ...data, sprites: data.sprites ?? {} } : null),
    [data]
  );
  // Las miniaturas fuerzan su vista concreta y el resolvedor solo aporta
  // respaldos; por eso viaja un objeto sin `sprites`.
  const galleryPokemon = useMemo(
    () => ({ id: data?.id ?? 0, name: data?.name ?? "", sprites: {} }),
    [data?.id, data?.name]
  );

  // Solo cuenta como animación el WebP de Escarlata/Púrpura o un asset local
  // del manifest; Showdown y gen V siguen siendo respaldos estáticos.
  const canAnimate = useMemo(
    () => (heroPokemon ? hasAnimation(heroPokemon) : false),
    [heroPokemon]
  );

  // Al abrir la ficha se muestra la animación cuando existe, salvo con
  // movimiento reducido. El conmutador sigue disponible si el usuario la pide.
  useEffect(() => {
    setAnimateArtwork(canAnimate && !reduceMotion);
  }, [pokemonId, name, canAnimate]);

  useEffect(() => {
    if (reduceMotion) setAnimateArtwork(false);
  }, [reduceMotion]);

  // Al cambiar de Pokémon el marco vuelve al arte: el visor 3D es pilotado
  // y no debe arrastrarse de una ficha a otra.
  useEffect(() => {
    setViewMode("art");
  }, [pokemonId, name]);

  // Si la ficha se desmonta mientras corre el retardo, cancelamos la apertura.
  useEffect(
    () => () => {
      if (modalTimerRef.current !== null) {
        window.clearTimeout(modalTimerRef.current);
      }
    },
    []
  );

  // El marco mantiene su skeleton hasta que el hero confirma que el frame ya
  // está decodificado. Cualquier cambio de candidato reinicia la señal antes
  // de pintar, para que nunca quede un fondo vacío a la espera del WebP.
  const [heroArtworkReady, setHeroArtworkReady] = useState(false);
  const heroArtworkKey = `${data?.id ?? ""}|${data?.name ?? ""}|${data?.speciesId ?? ""}|${language}|${showShiny}|${animateArtwork}`;
  const [trackedHeroKey, setTrackedHeroKey] = useState(heroArtworkKey);
  if (trackedHeroKey !== heroArtworkKey) {
    setTrackedHeroKey(heroArtworkKey);
    setHeroArtworkReady(false);
  }

  const playCry = (url?: string) => {
    if (!url) return;
    try {
      setIsPlayingCry(true);
      const audio = new Audio(url);
      audio.onended = () => setIsPlayingCry(false);
      audio.onerror = () => setIsPlayingCry(false);
      audio.play().catch(() => setIsPlayingCry(false));
    } catch {
      setIsPlayingCry(false);
    }
  };

  if (showingSkeleton) return <PokemonDetailSkeleton />;

  if (isError || !data)
    return (
      <div className="glass-surface glass-blur mx-auto mt-8 max-w-md rounded-card border border-line bg-surface p-8 text-center shadow-card">
        <span className="mb-4 block text-5xl">🔍</span>
        <h2 className="mb-2 text-xl font-bold text-ink-900">
          {t("¡Chuta! No pillamos ese Pokémon")}
        </h2>
        <p className="mb-6 text-sm text-ink-500">
          {t("Revisa que el nombre o ID esté bien escrito, o vuelve a la portada para explorar.")}
        </p>
        <Link
          to="/"
          className="inline-block rounded-control bg-red-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-red-700"
        >
          {t("Volver a la portada al tiro 👈")}
        </Link>
      </div>
    );

  const formattedId = String(data.id).padStart(3, "0");
  const has3DModel = hasModel3D(data.id);
  // El visor usa el mismo arte 2D como póster mientras carga el GLB.
  const heroPoster = heroPokemon
    ? resolveArtwork(heroPokemon, { mode: "hero", shiny: showShiny })
    : null;
  const primaryType = getTypeBadge(data.types?.[0] ?? "");
  const heroAccent = primaryType.accent;
  const genInfo = data.generation ? GENERATIONS.find((g) => g.id === data.generation) : null;

  // La navegación por ID cubre solo las especies 1–1025; las formas con ID
  // superior no enlazan a fichas inexistentes.
  const previousId = data.id - 1;
  const nextId = data.id + 1;
  const hasPrevious = previousId >= 1 && previousId <= 1025;
  const hasNext = nextId >= 1 && nextId <= 1025;

  // Recopilar lista de todos los sprites disponibles para el modal
  const allSprites: SpriteItem[] = [];
  if (data.sprites?.front_default) {
    allSprites.push({ key: "front_default", label: t("Frente"), url: data.sprites.front_default });
  }
  if (data.sprites?.back_default) {
    allSprites.push({ key: "back_default", label: t("Espalda"), url: data.sprites.back_default });
  }
  if (data.sprites?.front_shiny) {
    allSprites.push({ key: "front_shiny", label: t("Frente shiny ✨"), url: data.sprites.front_shiny });
  }
  if (data.sprites?.back_shiny) {
    allSprites.push({ key: "back_shiny", label: t("Espalda shiny ✨"), url: data.sprites.back_shiny });
  }
  if (data.sprites?.other?.showdown?.front_default) {
    allSprites.push({ key: "showdown_front", label: t("Animado pa' pelear (GIF)"), url: data.sprites.other.showdown.front_default });
  }
  if (data.sprites?.other?.showdown?.front_shiny) {
    allSprites.push({ key: "showdown_shiny", label: t("Animado pa' pelear shiny ✨"), url: data.sprites.other.showdown.front_shiny });
  }
  if (data.sprites?.other?.["official-artwork"]?.front_default) {
    allSprites.push({ key: "official", label: t("Arte oficial"), url: data.sprites.other["official-artwork"].front_default });
  }
  // La generación IX guarda su arte como WebP y es la única imagen de algunas
  // formas: va temprano para que aparezca entre las cuatro miniaturas visibles.
  const scarletVioletArt = data.sprites?.versions?.["generation-ix"]?.["scarlet-violet"]?.front_default;
  if (scarletVioletArt) {
    allSprites.push({ key: "gen9_scarlet_violet", label: t("Arte de Escarlata y Púrpura (WebP)"), url: scarletVioletArt });
  }
  if (data.sprites?.other?.["official-artwork"]?.front_shiny) {
    allSprites.push({ key: "official_shiny", label: t("Arte oficial shiny ✨"), url: data.sprites.other["official-artwork"].front_shiny });
  }
  if (data.sprites?.other?.home?.front_default) {
    allSprites.push({ key: "home", label: t("Modelo 3D HOME"), url: data.sprites.other.home.front_default });
  }

  const baseFormArt = artworkCandidates({
    ...data,
    sprites: data.sprites ?? {},
  }).find((candidate) => candidate.isBaseForm);
  if (baseFormArt) {
    allSprites.push({ key: "base_form", label: t("Arte de la forma base"), url: baseFormArt.url });
  }
  // El lightbox necesita la ficha completa para seguir probando candidatos
  // cuando una de estas vistas concretas falla.
  for (const sprite of allSprites) sprite.pokemon = heroPokemon ?? undefined;

  const openSpriteModal = (sprite?: SpriteItem) => {
    // Si se abre desde la ilustración principal, arrancamos con el arte
    // oficial (o el modelo 3D HOME) en lugar del sprite pequeño de 96 px.
    const fallback =
      allSprites.find((s) => s.key === (showShiny ? "official_shiny" : "official")) ||
      allSprites.find((s) => s.key === "official") ||
      allSprites.find((s) => s.key === "official_shiny") ||
      allSprites.find((s) => s.key === "home") ||
      allSprites.find((s) => s.key === "gen9_scarlet_violet") ||
      allSprites.find((s) => s.key === "base_form") ||
      allSprites.find((s) =>
        showShiny ? s.key === "front_shiny" : s.key === "front_default"
      ) ||
      allSprites[0] ||
      null;

    setSelectedSprite(sprite || fallback);

    // Un nuevo intento cancela cualquier apertura diferida anterior.
    if (modalTimerRef.current !== null) {
      window.clearTimeout(modalTimerRef.current);
      modalTimerRef.current = null;
    }

    if (reduceMotion) {
      setModalOpen(true);
    } else {
      // Dejamos ver el clickBurst de MagicRings antes de tapar el hero.
      modalTimerRef.current = window.setTimeout(() => {
        setModalOpen(true);
        modalTimerRef.current = null;
      }, 450);
    }
  };

  const totalStats = (data.stats ?? []).reduce((acc, s) => acc + s.base_stat, 0);

  // La comparación de Megaevoluciones solo tiene sentido cuando estamos en la
  // ficha de la especie original (no en la ficha de una Mega concreta).
  const baseArtwork =
    resolveArtwork({ ...data, sprites: data.sprites ?? {} }) ?? undefined;
  const canCompareMega =
    data.megaForms?.some((form) => form.baseName === data.name) ?? false;

  // El marco conserva tamaño y círculo en las dos vistas; solo cambia el hijo.
  const heroFrameBaseClass =
    "artwork-frame relative mx-auto flex aspect-square w-full max-w-[432px] items-center justify-center overflow-hidden rounded-full p-3 transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-red-200 sm:p-4";
  const heroFrameStyle = { "--type-accent": heroAccent } as CSSProperties;

  return (
    <div className="mx-auto w-full max-w-ficha pb-12">
      {/* Botón Volver y favorito */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 rounded-control border border-line bg-white px-4 py-2 text-sm font-bold text-ink-700 shadow-sm transition hover:border-red-200 hover:text-red-600"
        >
          <span>←</span>
          <span>{t("Volver")} 👈</span>
        </button>
        <div className="flex items-center gap-2">
          <FavoriteButton pokemonId={data.id} name={data.name} />
        </div>
      </div>

      {/* Tarjeta Principal Hero */}
      <div className="glass-surface glass-blur overflow-hidden rounded-card border border-line bg-surface shadow-card">
        {/* Banner con gradiente de color */}
        <div className="relative overflow-hidden bg-gradient-to-r from-red-600 via-rose-500 to-amber-500 px-20 py-8 text-white sm:px-28 sm:py-10 lg:px-32">
          {/* Navegación entre especies: solo iconos, pegada a los bordes del header. */}
          <nav
            aria-label={t("Navegación entre Pokémon")}
            className="pointer-events-none absolute inset-0 z-10 flex items-center justify-between px-2 sm:px-4"
          >
            <Link
              to={`/pokemon/${previousId}`}
              aria-label={t("Pokémon anterior")}
              title={t("Pokémon anterior")}
              aria-disabled={!hasPrevious}
              tabIndex={hasPrevious ? undefined : -1}
              onClick={(event) => {
                if (!hasPrevious) event.preventDefault();
              }}
              className={`dex-btn focus-accent pointer-events-auto ${
                hasPrevious ? "" : "cursor-not-allowed opacity-40"
              }`}
            >
              <DexPreviousIcon />
            </Link>
            <Link
              to={`/pokemon/${nextId}`}
              aria-label={t("Pokémon siguiente")}
              title={t("Pokémon siguiente")}
              aria-disabled={!hasNext}
              tabIndex={hasNext ? undefined : -1}
              onClick={(event) => {
                if (!hasNext) event.preventDefault();
              }}
              className={`dex-btn focus-accent pointer-events-auto ${
                hasNext ? "" : "cursor-not-allowed opacity-40"
              }`}
            >
              <DexNextIcon />
            </Link>
          </nav>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-20 -top-28 h-72 w-72 rounded-full border-[44px] border-white/10"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-32 right-24 h-64 w-64 rounded-full bg-white/10 blur-3xl"
          />

          <div className="relative flex flex-col items-center gap-3 text-center sm:gap-4">
            {/* Zona de identidad: número, nombre, metadatos y tipos, todo centrado
                entre los botones laterales para que nada quede bajo la nav. */}
            <div className="flex min-w-0 flex-col items-center text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold text-white/95 ring-1 ring-inset ring-white/30 backdrop-blur-sm">
                <span className="text-[10px] font-medium uppercase tracking-wider text-white/75">
                  {t("Pokédex")}
                </span>{" "}
                <span className="font-bold tabular-nums">#{formattedId}</span>
              </span>
              <h1 className="detail-hero-title mt-2 max-w-full break-words text-balance font-extrabold capitalize text-white">
                {data.name}
              </h1>
              {genInfo && (
                <p className="mt-2 flex max-w-full flex-wrap items-center justify-center gap-x-2 gap-y-1 text-section font-medium text-white/85">
                  <span>{genInfo.name}</span>
                  <span className="h-1 w-1 rounded-full bg-white/45" aria-hidden="true" />
                  <span>{t("Región de")} {genInfo.region}</span>
                </p>
              )}

              {/* Tipos justo bajo la generación, centrados y con salto de línea. */}
              <div className="mt-3 flex max-w-full flex-wrap justify-center gap-2 sm:mt-4">
                {(data.types ?? []).map((type) => (
                  <Link
                    key={type}
                    to={`/type/${type}`}
                    className="inline-flex items-center rounded-full transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
                  >
                    <TypeBadge type={type} size="md" />
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Cuerpo de la tarjeta */}
        <div className="grid grid-cols-1 gap-8 p-6 sm:p-8 md:grid-cols-12 lg:gap-10 lg:p-10">
          {/* Columna izquierda: imagen con MagicRings */}
          <div className="flex flex-col md:col-span-6">
            {viewMode === "3d" ? (
              <div className={`${heroFrameBaseClass} cursor-default`} style={heroFrameStyle}>
                <PokemonModel3D
                  id={data.id}
                  name={data.name}
                  shiny={showShiny}
                  poster={heroPoster ?? undefined}
                  reduceMotion={reduceMotion}
                  className="h-full w-full rounded-full"
                  onUnavailable={() => setViewMode("art")}
                />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => openSpriteModal()}
                disabled={allSprites.length === 0}
                title={t("Haz clic para ver en pantalla completa")}
                aria-label={`${t("Ampliar la ilustración de")} ${data.name}`}
                className={`${heroFrameBaseClass} ${
                  allSprites.length > 0 ? "cursor-pointer" : "cursor-default"
                }`}
                style={heroFrameStyle}
              >
                {/* preset="halo" de React Bits aplicado a mano: breathe, 5 anillos,
                    línea fina, glow suave y taper 1.25. Paleta PokeChile sobre fondo claro.
                    Los anillos siguen la identidad del tipo principal, como el borde. */}
                <MagicRings
                  className="absolute inset-0 pointer-events-none"
                  style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
                  color={getTypeBadge(data.types?.[0] ?? "").accent}
                  colorTwo={getBadgeBgColor(data.types?.[0] ?? "")}
                  motion="breathe"
                  ringCount={5}
                  speed={1}
                  lineThickness={1.5}
                  glow={0.6}
                  hoverScale={1.2}
                  clickBurst
                  baseRadius={0.35}
                  radiusStep={0.1}
                  expansion={0.1}
                  taper={1.25}
                  rotation={0}
                  spin={0}
                  tilt={0}
                  dispersion={0}
                  grain={0}
                  opacity={1}
                  followMouse={true}
                  mouseInfluence={0.1}
                  hoverIntensity={1}
                  parallax={0.05}
                  intro={false}
                  theme="light"
                />
                {!heroArtworkReady && (
                  <span
                    aria-hidden="true"
                    className="skeleton pointer-events-none absolute inset-0 z-20 rounded-[inherit]"
                  />
                )}
                <PokemonArtwork
                  id={data.id}
                  name={data.name}
                  slug={data.name}
                  pokemon={heroPokemon ?? undefined}
                  speciesId={data.speciesId}
                  mode="hero"
                  animate={animateArtwork}
                  shiny={showShiny}
                  fit={artworkFit(data.id, showShiny)}
                  priority
                  className="relative z-10 max-h-full max-w-full object-contain drop-shadow-lg"
                  onLoaded={() => setHeroArtworkReady(true)}
                  onLoadingChange={(loading) => setHeroArtworkReady(!loading)}
                />
              </button>
            )}

            {/* Controles: vista 3D, shiny, animación y grito */}
            <div className="mt-6 flex w-full flex-col gap-2 sm:flex-row">
              <button
                type="button"
                onClick={() => setShowShiny(!showShiny)}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-control border px-3 py-2.5 text-xs font-bold transition ${
                  showShiny
                    ? "border-amber-300 bg-amber-100 text-amber-900 shadow-sm"
                    : "border-line bg-slate-100 text-ink-700 hover:bg-slate-200"
                }`}
              >
                <span>✨</span>
                <span>{showShiny ? t("Versión normal") : t("Ver variocolor (shiny)")}</span>
              </button>

              {has3DModel && (
                <button
                  type="button"
                  onClick={() => setViewMode((current) => (current === "art" ? "3d" : "art"))}
                  aria-pressed={viewMode === "3d"}
                  title={t("Modelo 3D")}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-control border px-3 py-2.5 text-xs font-bold transition ${
                    viewMode === "3d"
                      ? "border-red-300 bg-red-100 text-red-900 shadow-sm"
                      : "border-line bg-slate-100 text-ink-700 hover:bg-slate-200"
                  }`}
                >
                  <span aria-hidden="true">🧊</span>
                  <span>{viewMode === "3d" ? t("Volver al arte") : t("Ver modelo 3D")}</span>
                </button>
              )}

              {canAnimate && viewMode === "art" && (
                <button
                  type="button"
                  onClick={() => setAnimateArtwork((current) => !current)}
                  aria-pressed={animateArtwork}
                  title={
                    animateArtwork
                      ? t("Volver al arte estático, más ligero")
                      : t("Carga la animación completa solo cuando la pides")
                  }
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-control border px-3 py-2.5 text-xs font-bold transition ${
                    animateArtwork
                      ? "border-red-300 bg-red-100 text-red-900 shadow-sm"
                      : "border-line bg-slate-100 text-ink-700 hover:bg-slate-200"
                  }`}
                >
                  <span aria-hidden="true">{animateArtwork ? "🖼️" : "🎬"}</span>
                  <span>{animateArtwork ? t("Ver arte estático") : t("Ver animación")}</span>
                </button>
              )}

              {data.cries?.latest && (
                <button
                  type="button"
                  onClick={() => playCry(data.cries?.latest)}
                  disabled={isPlayingCry}
                  title={t("Escuchar sonido / grito del Pokémon")}
                  className="flex items-center justify-center gap-1.5 rounded-control border border-line bg-slate-100 px-4 py-2.5 text-xs font-bold text-ink-700 transition hover:bg-slate-200"
                >
                  <span>{isPlayingCry ? "🔊 ..." : `🔊 ${t("Grito")}`}</span>
                </button>
              )}
            </div>

            {/* Galería de Sprites miniatura con apertura de modal */}
            <div className="mt-6 w-full border-t border-line-soft pt-6">
              <div className="mb-3 flex items-center justify-between gap-2">
                <p className="text-xs font-bold uppercase tracking-wider text-ink-500">
                  {t("Sprites del juego")}
                </p>
                {allSprites.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => openSpriteModal()}
                    className="text-xs font-bold text-red-600 hover:underline"
                  >
                    {t("Ver en modal")} 🔍
                  </button>
                ) : (
                  <span className="text-xs font-bold text-ink-500">
                    {t("Sin vistas disponibles")}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap justify-center gap-2">
                {allSprites.slice(0, 4).map((sprite) => (
                  <button
                    type="button"
                    key={sprite.key}
                    onClick={() => openSpriteModal(sprite)}
                    title={`${t("Clic para ver")} ${sprite.label}`}
                    className="group relative rounded-control border border-line bg-slate-50 p-1 text-center transition hover:border-red-300 hover:bg-red-50"
                  >
                    <PokemonArtwork
                      id={data.id}
                      name={`${data.name} — ${sprite.label}`}
                      slug={data.name}
                      src={sprite.url}
                      pokemon={galleryPokemon}
                      mode="lightbox"
                      className="h-14 w-14 object-contain transition group-hover:scale-110 motion-reduce:transform-none motion-reduce:transition-none"
                    />
                    <span className="block max-w-[60px] truncate text-[10px] font-semibold text-ink-500 group-hover:text-red-600">
                      {sprite.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Columna Derecha: Descripción, Datos, Estadísticas y Habilidades */}
          <div className="flex flex-col gap-6 md:col-span-6">
            {/* Descripción oficial en español */}
            {data.description && (
              <div className="rounded-card border border-amber-200/80 bg-amber-50/70 p-6 shadow-sm">
                <p className="mb-2 flex items-center gap-1.5 text-meta font-bold uppercase tracking-wider text-amber-800">
                  <span>📖</span>
                  <span>{t("Entrá de la Pokédex:")}</span>
                </p>
                <p className="text-body italic leading-relaxed text-ink-700">
                  &ldquo;{data.description}&rdquo;
                </p>
              </div>
            )}

            {/* Ficha Biológica rápida */}
            <div className="glass-surface grid grid-cols-3 gap-3 rounded-card border border-line-soft bg-slate-50/80 p-6 text-center shadow-sm">
              <div>
                <span className="block text-xs font-bold uppercase tracking-wider text-ink-500">
                  {t("Alto")}
                </span>
                <span className="text-value font-bold text-ink-900">
                  {data.height ? `${data.height / 10} m` : t("Desconocida")}
                </span>
              </div>
              <div>
                <span className="block text-xs font-bold uppercase tracking-wider text-ink-500">
                  {t("Pesado")}
                </span>
                <span className="text-value font-bold text-ink-900">
                  {data.weight ? `${data.weight / 10} kg` : t("Desconocido")}
                </span>
              </div>
              <div>
                <span className="block text-xs font-bold uppercase tracking-wider text-ink-500">
                  {t("Exp. Base")}
                </span>
                <span className="text-value font-bold text-ink-900">
                  {data.base_experience ? `${data.base_experience} XP` : "N/A"}
                </span>
              </div>
            </div>

            {/* Estadísticas Base */}
            <div>
              <div className="mb-2 flex items-baseline justify-between">
                <h3 className="text-section font-bold uppercase tracking-wider text-ink-500">
                  {t("Stats de combate")}
                </h3>
                <span className="text-sm font-semibold text-ink-700">
                  {t("Total:")} <span className="text-value font-extrabold text-red-600">{totalStats}</span>
                </span>
              </div>

              <div className="space-y-2.5">
                {(data.stats ?? []).map((s) => {
                  const statLabel = t(STAT_NAMES[s.name] || s.name);
                  const percentage = Math.min(100, Math.round((s.base_stat / 200) * 100));

                  const barColor =
                    s.base_stat >= 110
                      ? "bg-emerald-500"
                      : s.base_stat >= 80
                      ? "bg-blue-500"
                      : s.base_stat >= 50
                      ? "bg-amber-500"
                      : "bg-red-500";

                  return (
                    <div key={s.name} className="flex items-center text-xs">
                      <span className="w-28 text-gray-600 font-semibold capitalize truncate">
                        {statLabel}
                      </span>
                      <span className="w-10 font-black text-gray-900 text-right pr-2">
                        {s.base_stat}
                      </span>
                      <div className="flex-1 bg-gray-100 rounded-full h-2.5 overflow-hidden">
                        <m.div
                          className={`h-full rounded-full origin-left ${barColor}`}
                          style={{ width: `${percentage}%` }}
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: 1 }}
                          transition={{ duration: 0.5, ease: "easeOut" }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Habilidades en Español */}
            {data.abilities && data.abilities.length > 0 && (
              <div>
                <h3 className="mb-2 text-section font-bold uppercase tracking-wider text-ink-500">
                  {t("Habilidades")}
                </h3>
                <div className="flex flex-wrap gap-2">
                  {data.abilities.map((a) => (
                    <AbilityChip
                      key={a.name}
                      name={a.name}
                      slug={a.slug}
                      isHidden={a.is_hidden}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Movimientos destacados: fila completa bajo la cuadrícula de dos columnas */}
        {data.moves && data.moves.length > 0 && (
          <div className="border-t border-line-soft bg-slate-50/70 p-6 sm:p-8">
            <h3 className="mb-3 text-section font-bold uppercase tracking-wider text-ink-500">
              {t("Movimientos destacados")}
            </h3>
            <MovesPanel
              moves={data.moves}
              moveSlugs={data.moveSlugs}
              types={data.types}
            />
          </div>
        )}

        {/* Cadena evolutiva: ocupa todo el ancho de la ficha */}
        {data.evolutionChain && data.evolutionChain.length > 0 && (
          <div className="border-t border-line-soft bg-slate-50/70 p-6 sm:p-8">
            <EvolutionChain
              stages={data.evolutionChain}
              currentId={data.evolutionCurrentId ?? data.speciesId ?? data.id}
            />
          </div>
        )}
      </div>

      {/* Variantes y formas: justo debajo de la cadena evolutiva */}
      {data.variantFamily && <VariantsAndForms family={data.variantFamily} />}

      {/* Ficha aparte de Megaevoluciones */}
      {data.megaForms && data.megaForms.length > 0 && (
        <MegaForms
          forms={data.megaForms}
          base={
            canCompareMega
              ? {
                  id: data.id,
                  name: data.name,
                  types: data.types ?? [],
                  stats: data.stats,
                  artwork: baseArtwork,
                }
              : undefined
          }
        />
      )}

      {/* Ficha aparte de Dinamax y Gigamax */}
      <DynamaxForms
        forms={data.gmaxForms ?? []}
        base={{
          id: data.id,
          name: data.name,
          types: data.types ?? [],
          stats: data.stats,
          artwork: baseArtwork,
          height: data.height,
        }}
        speciesId={data.speciesId}
        gmaxRelatives={data.gmaxRelatives ?? []}
      />

      {/* VENTANA MODAL DE VISTA AMPLIADA DE SPRITES */}
      <SpriteLightbox
        open={modalOpen}
        pokemonName={data.name}
        pokemonId={formattedId}
        sprites={allSprites}
        selected={selectedSprite}
        onSelect={setSelectedSprite}
        onClose={() => setModalOpen(false)}
        animate={animateArtwork}
        hasAnimation={canAnimate}
        shiny={showShiny}
        onAnimateChange={setAnimateArtwork}
      />
    </div>
  );
}
