import { useEffect, useMemo, useRef, useState } from "react";
import { RefreshCw, Trophy } from "lucide-react";
import { toast } from "sonner";
import { getApiErrorMessage } from "../../../../services/api";
import { cn } from "../../../admin/lib/cn";
import { useLanguage } from "../../../../i18n";
import {
  DataCenterEmpty,
  DataCenterError,
  DataCenterSkeleton,
} from "../../components/DataCenterState";
import { useDataCenterPokemon } from "../../hooks/useDataCenterPokemon";
import { formatDate, formatNumber, RANKING_LABELS } from "../../lib/format";
import {
  RANKING_KEYS,
  type PokemonDataCenterFilters,
} from "../../lib/types";
import { GENERATIONS, getTypeBadge } from "../../../../utils/pokemon";
import InsightsPanels from "./InsightsPanels";
import PokemonFilters, { INITIAL_FILTERS } from "./PokemonFilters";
import RankingTable from "./RankingTable";
import RecordCards from "./RecordCards";

const ACCENTS = {
  total: "#dc2626",
  hp: "#16a34a",
  attack: "#ea580c",
  defense: "#2563eb",
  specialAttack: "#db2777",
  specialDefense: "#7c3aed",
  speed: "#d97706",
} as const;

export default function PokemonCategory() {
  const { t, localizedName } = useLanguage();
  const [filters, setFilters] = useState<PokemonDataCenterFilters>(INITIAL_FILTERS);
  const queryFilters = useMemo(
    () => ({
      limit: filters.limit,
      type: filters.type,
      generation: filters.generation,
      includeVariants: filters.includeVariants,
      types: filters.types,
      generations: filters.generations,
      typeMode: filters.typeMode,
      genMode: filters.genMode,
    }),
    [filters]
  );
  const {
    data,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
    status,
    isPolling,
    refresh,
  } = useDataCenterPokemon(queryFilters);

  const wasRefreshing = useRef(false);
  useEffect(() => {
    const refreshing = Boolean(status?.refreshing);
    if (wasRefreshing.current && !refreshing) {
      if (status?.lastError) {
        toast.error(t("No se pudo actualizar el dataset"), {
          description: status.lastError,
        });
      } else if (status?.generatedAt) {
        toast.success(t("Dataset actualizado"), {
          description: `${formatNumber(status.count)} ${t("Pokémon")} · ${formatDate(status.generatedAt)}`,
        });
      }
    }
    wasRefreshing.current = refreshing;
  }, [status]);

  const handleRefresh = () => {
    refresh.mutate(undefined, {
      onSuccess: () => {
        toast.info(t("Actualización iniciada"), {
          description: t(
            "Puede tardar un minuto; los datos actuales siguen disponibles."
          ),
        });
      },
      onError: (err) => {
        toast.error(getApiErrorMessage(err, t("No se pudo iniciar la actualización.")));
      },
    });
  };

  if (isLoading) return <DataCenterSkeleton />;

  if (isError || !data) {
    return (
      <DataCenterError
        message={getApiErrorMessage(error, t("No se pudo cargar el dataset de Pokémon."))}
        onRetry={() => void refetch()}
      />
    );
  }

  const { meta, rankings, records, insights } = data;
  const busy = refresh.isPending || isPolling || isFetching;

  // El resumen usa el estado local (puede haber datos en caché de otra
  // consulta), con los campos simples del servidor como respaldo.
  const selectedTypes = filters.types ?? [];
  const typeFilterText = (() => {
    if (selectedTypes.length === 0) {
      return meta.type
        ? ` · ${t("tipo")} ${localizedName("type", meta.type, getTypeBadge(meta.type).es)}`
        : "";
    }
    const labels = selectedTypes
      .map((type) => localizedName("type", type, getTypeBadge(type).es))
      .join(", ");
    return (filters.typeMode ?? "include") === "include"
      ? ` · ${t("tipos")} ${labels}`
      : ` · ${t("sin tipos")} ${labels}`;
  })();
  const selectedGenerations = filters.generations ?? [];
  const generationFilterText = (() => {
    if (selectedGenerations.length === 0) {
      return meta.generation
        ? ` · ${t("generación")} ${meta.generation}`
        : "";
    }
    const labels = selectedGenerations
      .map(
        (id) =>
          GENERATIONS.find((g) => g.id === id)?.name ?? `${t("Gen")} ${id}`
      )
      .join(", ");
    return (filters.genMode ?? "include") === "include"
      ? ` · ${t("generaciones")} ${labels}`
      : ` · ${t("sin generaciones")} ${labels}`;
  })();

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-red-100 bg-red-50 px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.16em] text-red-700">
            <span className="h-1.5 w-1.5 rounded-full bg-red-500" aria-hidden="true" />
            {t("Estadísticas internas")}
          </span>
          <h2 className="mt-2 flex items-center gap-3 text-display font-extrabold text-ink-900">
            <span
              className="h-8 w-1.5 shrink-0 rounded-full bg-gradient-to-b from-red-600 to-amber-400"
              aria-hidden="true"
            />
            {t("Rankings de Pokémon")}
          </h2>
          <p className="mt-1 max-w-2xl text-body text-ink-500">
            {formatNumber(meta.filtered)} {t("de")} {formatNumber(meta.total)} Pokémon
            {typeFilterText}
            {generationFilterText}
            {meta.includeVariants
              ? ` · ${t("con variantes")}`
              : ` · ${t("solo forma por defecto")}`}
            {" · "}
            {t("actualizado")}{" "}
            {formatDate(status?.generatedAt ?? meta.generatedAt)}
          </p>
          {isPolling && (
            <p className="mt-1 text-[11px] font-bold text-amber-700" role="status">
              {t("Actualizando en segundo plano… los datos actuales siguen disponibles.")}
            </p>
          )}
          {!isPolling && status?.lastError && (
            <p className="mt-1 text-[11px] font-bold text-red-700" role="alert">
              {t("Última actualización fallida:")} {status.lastError}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={handleRefresh}
          disabled={busy}
          className={cn(
            "inline-flex min-h-[40px] items-center gap-2 rounded-control border border-line bg-white px-3 py-2 text-xs font-bold text-ink-700 shadow-sm transition hover:border-red-300 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400",
            busy && "opacity-60"
          )}
        >
          <RefreshCw
            className={cn("h-4 w-4", busy && "motion-safe:animate-spin")}
            aria-hidden="true"
          />
          {busy ? t("Actualizando…") : t("Actualizar datos")}
        </button>
      </header>

      <PokemonFilters filters={filters} onChange={setFilters} />

      {meta.filtered === 0 ? (
        <DataCenterEmpty />
      ) : (
        <>
          <RecordCards records={records} />

          <section aria-label={t("Rankings por estadística base")}>
            <div className="mb-3 flex items-center gap-2">
              <Trophy className="h-4 w-4 text-amber-600" aria-hidden="true" />
              <h2 className="text-sm font-black text-ink-900">
                {t("Top")} {meta.limit} {t("por estadística base")}
              </h2>
            </div>
            <p className="mb-3 text-[11px] text-ink-500">{meta.tiesPolicy}</p>
            <div className="grid gap-4 lg:grid-cols-2">
              {RANKING_KEYS.map((key) => (
                <RankingTable
                  key={key}
                  title={t(RANKING_LABELS[key])}
                  entries={rankings[key]}
                  icon={Trophy}
                  accent={ACCENTS[key]}
                />
              ))}
            </div>
          </section>

          <InsightsPanels
            typeAverages={insights.typeAverages}
            generationDistribution={insights.generationDistribution}
            roleLeaders={insights.roleLeaders}
          />
        </>
      )}
    </div>
  );
}
