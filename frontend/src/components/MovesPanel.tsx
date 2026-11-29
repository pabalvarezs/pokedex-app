import { useMemo, useState } from "react";
import { BarChart3, ChevronDown, ChevronsUpDown, Info, PieChart } from "lucide-react";
import { useLanguage } from "../i18n";
import {
  MOVE_CLASSES_ES,
  getMoveInfo,
  type MoveCategory,
  type MoveRow,
} from "../utils/moves";
import { POKEMON_TYPES } from "../utils/pokemon";
import MoveCard, { MOVE_CATEGORY_ICONS, noDirectDamageLabel } from "./MoveCard";
import Popover from "./Popover";

interface Props {
  moves: string[];
  moveSlugs?: string[];
  types?: string[];
}

type GroupKey = "best" | "spam" | "status";
type MoveClass = (typeof MOVE_CLASSES_ES)[MoveCategory];
type Translate = (text: string) => string;
type ChartVariant = "bar" | "ring";

interface ResolvedMove {
  key: string;
  name: string;
  slug?: string;
  info?: MoveRow;
  typeKey?: string;
  category?: MoveClass;
}

interface GroupConfig {
  key: GroupKey;
  label: string;
  subtitle: (t: Translate) => string;
  color: string;
}

const GROUPS: GroupConfig[] = [
  {
    key: "best",
    label: "Mejores ataques",
    subtitle: (t) => t("Ordenados por potencia"),
    color: "#DC0A2D",
  },
  {
    key: "spam",
    label: "Ataques de spam",
    subtitle: (t) => t("Poco daño, mucha consistencia"),
    color: "#F59E0B",
  },
  {
    key: "status",
    label: "Cambios de estado",
    subtitle: noDirectDamageLabel,
    color: "#8B5CF6",
  },
];

const CATEGORY_HINT =
  "Clase del movimiento: física, especial o estado. No es el tipo Pokémon del ataque.";
const CATEGORY_INFO_LABEL = "Información sobre la categoría de ataque";
const CHART_TOGGLE_LABEL = "Alternar entre barras y anillos de progreso";
const RINGS_LABEL = "Ver como anillos de progreso";
const BARS_LABEL = "Ver como barras de progreso";
const COLLAPSE_ALL_LABEL = "Colapsar todo";
const EXPAND_ALL_LABEL = "Desplegar todo";

/**
 * Misma comparación de MovesPopover (potencia desc, nulos al final) con el PP
 * y el nombre como desempates.
 */
function compareMoves(a: ResolvedMove, b: ResolvedMove): number {
  const powerA = a.info?.[3];
  const powerB = b.info?.[3];
  if (powerA == null || powerB == null) {
    if (powerA !== powerB) return powerA == null ? 1 : -1;
  } else if (powerA !== powerB) {
    return powerB - powerA;
  }

  const ppA = a.info?.[5];
  const ppB = b.info?.[5];
  if (ppA == null || ppB == null) {
    if (ppA !== ppB) return ppA == null ? 1 : -1;
  } else if (ppA !== ppB) {
    return ppB - ppA;
  }

  return a.name.localeCompare(b.name, "es");
}

/** Panel de movimientos destacados agrupados por papel en combate. */
export default function MovesPanel({ moves, moveSlugs, types }: Props) {
  const { t } = useLanguage();
  const [chartVariant, setChartVariant] = useState<ChartVariant>("bar");
  const [openGroups, setOpenGroups] = useState<Record<GroupKey, boolean>>({
    best: true,
    spam: false,
    status: false,
  });

  // El botón actúa sobre el estado, nunca sobre el orden ni los contadores.
  const anyGroupOpen = GROUPS.some((group) => openGroups[group.key]);
  const allGroupsLabel = t(anyGroupOpen ? COLLAPSE_ALL_LABEL : EXPAND_ALL_LABEL);

  const grouped = useMemo(() => {
    const result: Record<GroupKey, ResolvedMove[]> = {
      best: [],
      spam: [],
      status: [],
    };
    const knownTypes = (types ?? []).map((type) => type.toLowerCase());

    moves.forEach((name, index) => {
      const slug = moveSlugs?.[index];
      const info = getMoveInfo(slug ?? name);
      const typeKey = info
        ? Object.entries(POKEMON_TYPES).find(([, type]) => type.es === info[1])?.[0]
        : undefined;
      const category = info ? MOVE_CLASSES_ES[info[2]] : undefined;
      const isStatus = info?.[2] === "estado";
      const typeName = info?.[1]?.toLowerCase();
      const isStab = !!(
        typeName &&
        (knownTypes.includes(typeName) ||
          (typeKey && knownTypes.includes(typeKey.toLowerCase())))
      );
      const pp = info?.[5];
      const isSpam = !isStab && !isStatus && pp != null && pp >= 10;

      // Los movimientos sin datos (y el resto de ataques) caen en "Mejores ataques".
      const group: GroupKey = isStatus ? "status" : isSpam ? "spam" : "best";
      result[group].push({
        key: `${name}-${index}`,
        name,
        slug,
        info,
        typeKey,
        category,
      });
    });

    (Object.keys(result) as GroupKey[]).forEach((key) => result[key].sort(compareMoves));
    return result;
  }, [moves, moveSlugs, types]);

  // Escalas compartidas por todos los movimientos del Pokémon, no por grupo.
  const { maxPower, maxPp } = useMemo(() => {
    const all = [...grouped.best, ...grouped.spam, ...grouped.status];
    return {
      // El 100% es siempre el valor real más alto del Pokémon; el 1 evita
      // dividir por cero si no hay datos (todos los movimientos son nulos).
      maxPower: Math.max(1, ...all.map((item) => item.info?.[3] ?? 0)),
      maxPp: Math.max(1, ...all.map((item) => item.info?.[5] ?? 0)),
    };
  }, [grouped]);

  const toggleLabel = chartVariant === "bar" ? t(RINGS_LABEL) : t(BARS_LABEL);
  // Los anillos son más compactos: caben más tarjetas por fila.
  const gridColumns =
    chartVariant === "ring"
      ? "grid-cols-1 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
      : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3";

  return (
    <div className="space-y-3">
      {/* La leyenda es decorativa: solo el botón de información es interactivo. */}
      <div className="flex flex-wrap items-center justify-end gap-1.5">
        <span className="mr-auto text-[9px] font-black uppercase tracking-wider text-ink-500">
          {t("Categoría de ataque")}
        </span>
        <Popover
          width={260}
          chipClassName="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-line-soft bg-white text-ink-500 hover:bg-slate-100 hover:text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 focus-visible:ring-offset-1 motion-safe:transition-colors motion-safe:duration-150"
          popover={
            <p className="px-2.5 py-2 text-[10px] font-semibold leading-snug text-ink-700">
              {t(CATEGORY_HINT)}
            </p>
          }
        >
          <span className="sr-only">{t(CATEGORY_INFO_LABEL)}</span>
          <Info aria-hidden="true" className="h-3 w-3" />
        </Popover>
        <span aria-hidden="true" className="mx-0.5 h-3 w-px bg-line" />
        <span aria-hidden="true" className="inline-flex flex-wrap items-center gap-1.5">
          {(Object.keys(MOVE_CLASSES_ES) as MoveCategory[]).map((category) => {
            const info = MOVE_CLASSES_ES[category];
            const Icon = MOVE_CATEGORY_ICONS[category];
            return (
              <span
                key={category}
                className={`inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[9px] font-extrabold ${info.chip}`}
              >
                <Icon aria-hidden="true" className="h-2.5 w-2.5" strokeWidth={2.5} />
                {t(info.label)}
              </span>
            );
          })}
        </span>
        <button
          type="button"
          aria-pressed={!anyGroupOpen}
          aria-label={allGroupsLabel}
          title={allGroupsLabel}
          onClick={() =>
            setOpenGroups(
              anyGroupOpen
                ? { best: false, spam: false, status: false }
                : { best: true, spam: true, status: true }
            )
          }
          className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-control border border-line bg-white text-ink-700 shadow-sm hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 focus-visible:ring-offset-1 motion-safe:transition-colors motion-safe:duration-150"
        >
          <ChevronsUpDown aria-hidden="true" className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          aria-pressed={chartVariant === "ring"}
          aria-label={t(CHART_TOGGLE_LABEL)}
          title={toggleLabel}
          onClick={() =>
            setChartVariant((current) => (current === "bar" ? "ring" : "bar"))
          }
          className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-control border border-line bg-white text-ink-700 shadow-sm hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 focus-visible:ring-offset-1 motion-safe:transition-colors motion-safe:duration-150"
        >
          {chartVariant === "bar" ? (
            <PieChart aria-hidden="true" className="h-3.5 w-3.5" />
          ) : (
            <BarChart3 aria-hidden="true" className="h-3.5 w-3.5" />
          )}
        </button>
      </div>

      {GROUPS.map((group) => {
        const items = grouped[group.key];
        return (
          <section
            key={group.key}
            className="glass-surface rounded-card border border-line shadow-soft"
          >
            <details
              open={openGroups[group.key]}
              onToggle={(event) => {
                const isOpen = (event.currentTarget as HTMLDetailsElement).open;
                setOpenGroups((current) => ({ ...current, [group.key]: isOpen }));
              }}
              className="group"
            >
              <summary className="list-none cursor-pointer rounded-t-card border-b border-line-soft bg-slate-50/70 px-3 py-2.5 [&::-webkit-details-marker]:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-red-400">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-line bg-white px-2.5 py-1 shadow-sm">
                      <span
                        aria-hidden="true"
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: group.color }}
                      />
                      <h4 className="min-w-0 truncate text-section font-black leading-none text-ink-900">
                        {t(group.label)}
                      </h4>
                      <span className="shrink-0 text-[10px] font-black uppercase tracking-wider tabular-nums text-ink-500">
                        ({items.length})
                      </span>
                    </div>
                    <p className="mt-1.5 text-[10px] font-semibold text-ink-500">
                      {group.subtitle(t)}
                    </p>
                  </div>
                  <ChevronDown
                    aria-hidden="true"
                    className="mt-1 h-4 w-4 shrink-0 text-ink-500 transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none"
                  />
                </div>
              </summary>

              <div
                data-variant={chartVariant}
                className={`moves-grid grid gap-2 p-3 sm:p-4 ${gridColumns}`}
              >
                {items.length === 0 ? (
                  <p className="col-span-full py-3 text-center text-[11px] text-ink-500">—</p>
                ) : (
                  items.map((item) => (
                    <MoveCard
                      key={item.key}
                      name={item.name}
                      slug={item.slug}
                      info={item.info}
                      typeKey={item.typeKey}
                      maxPower={maxPower}
                      maxPp={maxPp}
                      variant={chartVariant}
                    />
                  ))
                )}
              </div>
            </details>
          </section>
        );
      })}
    </div>
  );
}
