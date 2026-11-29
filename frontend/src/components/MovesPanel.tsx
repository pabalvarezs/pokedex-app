import { useMemo } from "react";
import { useLanguage } from "../i18n";
import {
  MOVE_CLASSES_ES,
  getMoveInfo,
  type MoveCategory,
  type MoveRow,
} from "../utils/moves";
import { POKEMON_TYPES } from "../utils/pokemon";
import MoveCard, { noDirectDamageLabel } from "./MoveCard";

interface Props {
  moves: string[];
  moveSlugs?: string[];
  types?: string[];
}

type GroupKey = "best" | "spam" | "status";
type MoveClass = (typeof MOVE_CLASSES_ES)[MoveCategory];
type Translate = (text: string) => string;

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
      const isSpam = !isStab && !isStatus && pp != null && pp >= 20;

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
      maxPower: Math.max(120, ...all.map((item) => item.info?.[3] ?? 0)),
      maxPp: Math.max(40, ...all.map((item) => item.info?.[5] ?? 0)),
    };
  }, [grouped]);

  return (
    <div className="space-y-3">
      {/* Leyenda decorativa: los chips de clase no son interactivos. */}
      <div aria-hidden="true" className="flex flex-wrap items-center justify-end gap-1.5">
        {(Object.keys(MOVE_CLASSES_ES) as MoveCategory[]).map((category) => {
          const info = MOVE_CLASSES_ES[category];
          return (
            <span
              key={category}
              className={`inline-flex items-center rounded-full border px-1.5 py-0.5 text-[9px] font-extrabold ${info.chip}`}
            >
              {t(info.label)}
            </span>
          );
        })}
      </div>

      {GROUPS.map((group) => {
        const items = grouped[group.key];
        return (
          <section
            key={group.key}
            className="glass-surface rounded-card border border-line shadow-soft"
          >
            <header className="border-b border-line-soft bg-slate-50/70 px-3 py-2.5">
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
            </header>

            <div className="grid grid-cols-1 gap-2 p-3 sm:grid-cols-2 sm:p-4 lg:grid-cols-3">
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
                  />
                ))
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
