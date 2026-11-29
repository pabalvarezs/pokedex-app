import { useMemo } from "react";
import { useLanguage } from "../i18n";
import {
  MOVE_CLASSES_ES,
  getMoveInfo,
  type MoveCategory,
  type MoveRow,
} from "../utils/moves";
import { POKEMON_TYPES } from "../utils/pokemon";
import MoveDetails from "./MoveDetails";
import Popover from "./Popover";
import TypeBadge from "./TypeBadge";

interface Props {
  moves: string[];
  moveSlugs?: string[];
  types?: string[];
}

type GroupKey = "best" | "spam" | "status";
type MoveClass = (typeof MOVE_CLASSES_ES)[MoveCategory];

interface ResolvedMove {
  key: string;
  name: string;
  slug?: string;
  info?: MoveRow;
  typeKey?: string;
  category?: MoveClass;
}

const GROUPS: { key: GroupKey; label: string; color: string }[] = [
  { key: "best", label: "Mejores ataques", color: "#DC0A2D" },
  { key: "spam", label: "Ataques de spam", color: "#F59E0B" },
  { key: "status", label: "Cambios de estado", color: "#8B5CF6" },
];

const COLUMNS = ["Movimiento", "Clase", "Tipo", "Potencia", "Precisión", "PP"];
const COLUMN_WIDTHS = [
  "w-[30%]",
  "w-[16%]",
  "w-[18%]",
  "w-[12%]",
  "w-[14%]",
  "w-[10%]",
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

  const moveButton = (item: ResolvedMove) => (
    <Popover
      width={320}
      chipClassName="focus-accent block max-w-full truncate rounded-control px-1 py-1 text-left text-[11px] font-extrabold text-ink-900 transition hover:bg-slate-100 motion-reduce:transition-none"
      popover={<MoveDetails name={item.name} slug={item.slug} compact />}
    >
      <span className="block min-w-0 max-w-[190px] truncate">{item.name}</span>
    </Popover>
  );

  const categoryChip = (item: ResolvedMove) =>
    item.category ? (
      <span
        className={`inline-flex shrink-0 items-center rounded-full border px-1.5 py-0.5 text-[9px] font-extrabold ${item.category.chip}`}
      >
        {t(item.category.label)}
      </span>
    ) : (
      <span className="text-[11px] text-ink-500">—</span>
    );

  return (
    <div className="space-y-3">
      {GROUPS.map((group) => {
        const items = grouped[group.key];
        return (
          <section
            key={group.key}
            className="glass-surface overflow-hidden rounded-card border border-line shadow-soft"
          >
            <header className="border-b border-line-soft bg-slate-50/70 px-3 py-2">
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
            </header>

            {/* sm+: tabla alineada con los encabezados de la ficha. */}
            <div className="hidden overflow-x-auto sm:block">
              <table className="w-full table-fixed border-collapse text-left">
                <thead>
                  <tr className="border-b border-line-soft bg-white/60">
                    {COLUMNS.map((column, index) => (
                      <th
                        key={column}
                        scope="col"
                        className={`${COLUMN_WIDTHS[index]} px-2 py-1.5 text-[10px] font-black uppercase tracking-wider text-ink-500`}
                      >
                        {t(column)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line-soft">
                  {items.length === 0 ? (
                    <tr>
                      <td colSpan={COLUMNS.length} className="px-3 py-3 text-center text-[11px] text-ink-500">
                        —
                      </td>
                    </tr>
                  ) : (
                    items.map((item) => (
                      <tr key={item.key} className="odd:bg-white/40">
                        <td className="min-w-0 px-2 py-1.5">{moveButton(item)}</td>
                        <td className="px-2 py-1.5">{categoryChip(item)}</td>
                        <td className="px-2 py-1.5">
                          {item.typeKey ? (
                            <TypeBadge type={item.typeKey} size="xs" />
                          ) : (
                            <span className="text-[11px] text-ink-500">—</span>
                          )}
                        </td>
                        <td className="px-2 py-1.5 text-right text-[11px] font-black tabular-nums text-ink-900">
                          {item.info?.[3] ?? "—"}
                        </td>
                        <td className="px-2 py-1.5 text-right text-[11px] font-black tabular-nums text-ink-900">
                          {item.info?.[4] != null ? `${item.info[4]}%` : "—"}
                        </td>
                        <td className="px-2 py-1.5 text-right text-[11px] font-black tabular-nums text-ink-900">
                          {item.info?.[5] ?? "—"}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Móvil: tarjetas compactas sin desbordamiento. */}
            <ul className="divide-y divide-line-soft sm:hidden">
              {items.length === 0 ? (
                <li className="px-3 py-3 text-center text-[11px] text-ink-500">—</li>
              ) : (
                items.map((item) => (
                  <li key={item.key} className="flex min-w-0 items-start gap-2 px-3 py-2.5">
                    <div className="min-w-0 flex-1">
                      {moveButton(item)}
                      <div className="mt-1 flex min-w-0 flex-wrap items-center gap-1.5">
                        {categoryChip(item)}
                        {item.typeKey && <TypeBadge type={item.typeKey} size="xs" />}
                      </div>
                    </div>
                    <p className="shrink-0 whitespace-nowrap text-right text-[10px] font-black tabular-nums text-ink-700">
                      <span>
                        <span className="sr-only">{t("Potencia")} </span>
                        {item.info?.[3] ?? "—"}
                      </span>
                      <span aria-hidden="true" className="px-1 text-ink-500">·</span>
                      <span>
                        <span className="sr-only">{t("Precisión")} </span>
                        {item.info?.[4] != null ? `${item.info[4]}%` : "—"}
                      </span>
                      <span aria-hidden="true" className="px-1 text-ink-500">·</span>
                      <span>
                        <span className="sr-only">{t("PP")} </span>
                        {item.info?.[5] ?? "—"}
                      </span>
                    </p>
                  </li>
                ))
              )}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
