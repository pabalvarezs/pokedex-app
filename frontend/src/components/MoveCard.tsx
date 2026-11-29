import {
  Repeat2,
  Sparkles,
  Swords,
  Target,
  WandSparkles,
  type LucideIcon,
} from "lucide-react";
import { useLanguage } from "../i18n";
import { MOVE_CLASSES_ES, type MoveCategory, type MoveRow } from "../utils/moves";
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
  /** Estilo de las estadísticas: barras o anillos de progreso. */
  variant?: "bar" | "ring";
}

/** Iconos compartidos con la leyenda del panel para las clases de ataque. */
export const MOVE_CATEGORY_ICONS: Record<MoveCategory, LucideIcon> = {
  fisico: Swords,
  especial: Sparkles,
  estado: WandSparkles,
};

const POWER_HINT = "Daño base del movimiento, antes de aplicar estadísticas.";
const ACCURACY_HINT = "Probabilidad de acertar al objetivo.";
const PP_HINT = "Veces que puede usarse el movimiento antes de agotarse.";

const HINT_CLASS =
  "px-2.5 py-2 text-[10px] font-semibold leading-snug text-ink-700";

/** Etiqueta corta reutilizando la clave i18n existente de la clase estado. */
export function noDirectDamageLabel(t: (text: string) => string): string {
  return t(MOVE_CLASSES_ES.estado.detail).split(":")[0];
}

const POWER_COLORS = {
  fisico: "#F97316",
  especial: "#0EA5E9",
  desconocido: "#94A3B8",
} as const;

/** Tarjeta compacta de un movimiento destacado, con sus tres estadísticas. */
export default function MoveCard({
  name,
  slug,
  info,
  typeKey,
  maxPower,
  maxPp,
  variant = "bar",
}: Props) {
  const { t, localizedName } = useLanguage();
  const isRing = variant === "ring";
  const category = info ? MOVE_CLASSES_ES[info[2]] : undefined;
  const CategoryIcon = info ? MOVE_CATEGORY_ICONS[info[2]] : undefined;
  const isStatus = info?.[2] === "estado";
  const typeLabel = typeKey ? localizedName("type", typeKey, info?.[1]) : undefined;
  const powerColor =
    info?.[2] === "fisico"
      ? POWER_COLORS.fisico
      : info?.[2] === "especial"
        ? POWER_COLORS.especial
        : POWER_COLORS.desconocido;

  return (
    <article
      data-move-card="true"
      className={`flex min-w-0 flex-col rounded-control border border-line bg-white/70 shadow-soft ${
        isRing ? "gap-1.5 p-2.5 text-center sm:p-3" : "gap-2.5 p-3.5 sm:p-4"
      }`}
    >
      <div
        className={
          isRing
            ? "flex min-w-0 w-full flex-col items-center gap-1"
            : "flex min-w-0 items-start justify-between gap-2"
        }
      >
        <div className={isRing ? "flex min-w-0 w-full justify-center" : "min-w-0 flex-1 truncate"}>
          <Popover
            width={320}
            chipClassName={`focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 focus-visible:ring-offset-1 block min-w-0 max-w-full truncate rounded-control px-1 py-0.5 text-xs font-black text-ink-900 hover:bg-slate-100 motion-safe:transition-colors motion-safe:duration-150 ${
              isRing ? "text-center" : "text-left"
            }`}
            popover={<MoveDetails name={name} slug={slug} compact />}
          >
            <span className="block min-w-0 truncate">{name}</span>
          </Popover>
        </div>
        {typeKey ? (
          <span className="shrink-0" title={typeLabel}>
            <TypeBadge type={typeKey} size="sm" />
          </span>
        ) : (
          <span className="shrink-0 text-[10px] text-ink-500">—</span>
        )}
      </div>

      <div className={isRing ? "flex min-w-0 justify-center" : "flex min-w-0 items-center"}>
        {category && CategoryIcon ? (
          <span
            className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-1.5 py-0.5 text-[9px] font-extrabold ${category.chip}`}
          >
            <CategoryIcon aria-hidden="true" className="h-2.5 w-2.5" strokeWidth={2.5} />
            {t(category.label)}
          </span>
        ) : (
          <span className="text-[10px] text-ink-500">—</span>
        )}
      </div>

      <div
        className={
          isRing
            ? "mt-auto flex min-w-0 flex-row items-center justify-center gap-1.5 sm:gap-2"
            : "mt-auto min-w-0 space-y-2"
        }
      >
        {isStatus ? (
          <div className="flex min-w-0 items-center gap-1.5">
            <Popover
              width={240}
              chipClassName="inline-flex min-w-0 max-w-full items-center rounded-full text-left text-[10px] font-bold text-violet-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 focus-visible:ring-offset-1 motion-safe:transition-colors motion-safe:duration-150"
              popover={
                <p className={HINT_CLASS}>
                  <span className="font-black text-ink-900">{t("Potencia")}</span> ·{" "}
                  {t(POWER_HINT)}
                </p>
              }
            >
              <span className="sr-only">{t("Potencia")}</span>
              <span className="min-w-0 truncate">{noDirectDamageLabel(t)}</span>
            </Popover>
          </div>
        ) : (
          <MoveStatBar
            label={t("Potencia")}
            hint={t(POWER_HINT)}
            icon={Swords}
            value={info?.[3] ?? null}
            max={maxPower}
            color={powerColor}
            variant={variant}
          />
        )}
        <MoveStatBar
          label={t("Precisión")}
          hint={t(ACCURACY_HINT)}
          icon={Target}
          value={info?.[4] ?? null}
          max={100}
          color="#14B8A6"
          suffix="%"
          variant={variant}
        />
        <MoveStatBar
          label={t("PP")}
          hint={t(PP_HINT)}
          icon={Repeat2}
          value={info?.[5] ?? null}
          max={maxPp}
          color="#94A3B8"
          variant={variant}
        />
      </div>
    </article>
  );
}
