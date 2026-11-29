import { useLanguage } from "../i18n";
import { MOVE_CLASSES_ES, type MoveRow } from "../utils/moves";
import MoveDetails from "./MoveDetails";
import MoveStatBar from "./MoveStatBar";
import Popover from "./Popover";
import TypeBadge from "./TypeBadge";

interface Props {
  /** Nombre en español que envía el backend. */
  name: string;
  /** Slug inglés de PokéAPI; tiene prioridad al resolver la ficha. */
  slug?: string;
  /** Fila ya resuelta por MovesPanel: no se vuelve a llamar a getMoveInfo. */
  info?: MoveRow;
  /** Clave canónica del tipo para la insignia. */
  typeKey?: string;
  /** Escala global de potencia del Pokémon. */
  maxPower: number;
  /** Escala global de PP del Pokémon. */
  maxPp: number;
}

/** Etiqueta corta reutilizando la clave i18n existente de la clase estado. */
export function noDirectDamageLabel(t: (text: string) => string): string {
  return t(MOVE_CLASSES_ES.estado.detail).split(":")[0];
}

const POWER_COLORS = {
  fisico: "#F97316",
  especial: "#0EA5E9",
  desconocido: "#94A3B8",
} as const;

/** Tarjeta compacta de un movimiento destacado, con sus tres barras. */
export default function MoveCard({ name, slug, info, typeKey, maxPower, maxPp }: Props) {
  const { t, localizedName } = useLanguage();
  const category = info ? MOVE_CLASSES_ES[info[2]] : undefined;
  const isStatus = info?.[2] === "estado";
  const typeLabel = typeKey ? localizedName("type", typeKey, info?.[1]) : undefined;

  return (
    <article className="flex min-w-0 flex-col gap-2 rounded-control border border-line bg-white/70 p-3 shadow-soft">
      <div className="flex min-w-0 items-start justify-between gap-2">
        <Popover
          width={320}
          chipClassName="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 focus-visible:ring-offset-1 block min-w-0 max-w-full truncate rounded-control px-1 py-0.5 text-left text-xs font-black text-ink-900 hover:bg-slate-100 motion-safe:transition-colors motion-safe:duration-150"
          popover={<MoveDetails name={name} slug={slug} compact />}
        >
          <span className="block min-w-0 truncate">{name}</span>
        </Popover>
        {typeKey ? (
          <span className="shrink-0" title={typeLabel}>
            <TypeBadge type={typeKey} size="xs" />
          </span>
        ) : (
          <span className="shrink-0 text-[10px] text-ink-500">—</span>
        )}
      </div>

      <div className="flex min-w-0 items-center">
        {category ? (
          <span
            className={`inline-flex shrink-0 items-center rounded-full border px-1.5 py-0.5 text-[9px] font-extrabold ${category.chip}`}
          >
            {t(category.label)}
          </span>
        ) : (
          <span className="text-[10px] text-ink-500">—</span>
        )}
      </div>

      <div className="mt-auto min-w-0 space-y-1.5">
        {isStatus ? (
          <div className="flex min-w-0 items-center gap-2">
            <span className="sr-only">{t("Potencia")}</span>
            <span className="min-w-0 truncate text-[10px] font-bold text-violet-700">
              {noDirectDamageLabel(t)}
            </span>
          </div>
        ) : (
          <MoveStatBar
            label={t("Potencia")}
            value={info?.[3] ?? null}
            max={maxPower}
            color={
              info?.[2] === "fisico"
                ? POWER_COLORS.fisico
                : info?.[2] === "especial"
                  ? POWER_COLORS.especial
                  : POWER_COLORS.desconocido
            }
          />
        )}
        <MoveStatBar
          label={t("Precisión")}
          value={info?.[4] ?? null}
          max={100}
          color="#14B8A6"
          suffix="%"
        />
        <MoveStatBar label={t("PP")} value={info?.[5] ?? null} max={maxPp} color="#94A3B8" />
      </div>
    </article>
  );
}
