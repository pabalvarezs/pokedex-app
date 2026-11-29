import type { LucideIcon } from "lucide-react";
import Popover from "./Popover";

interface Props {
  /** Nombre accesible de la estadística (se oculta visualmente). */
  label: string;
  /** Explicación breve de la estadística, ya traducida. */
  hint: string;
  /** Icono pequeño que hace de etiqueta interactiva. */
  icon: LucideIcon;
  /** Valor a mostrar; `null` se representa con «—». */
  value: number | null;
  /** Techo de la escala compartida por todos los movimientos del Pokémon. */
  max: number;
  /** Color de relleno de la barra o del anillo. */
  color: string;
  /** Unidad que acompaña al valor, p. ej. «%». */
  suffix?: string;
  /** Barras clásicas o anillos de progreso radial. */
  variant?: "bar" | "ring";
}

const TRIGGER_CLASS =
  "inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-line-soft bg-white/80 text-ink-500 hover:bg-slate-100 hover:text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 focus-visible:ring-offset-1 motion-safe:transition-colors motion-safe:duration-150";

/** Disparador reducido para la cuadrícula densa de anillos. */
const RING_TRIGGER_CLASS =
  "inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-line-soft bg-white/80 text-ink-500 hover:bg-slate-100 hover:text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 focus-visible:ring-offset-1 motion-safe:transition-colors motion-safe:duration-150";

/** Estadística decorativa con su valor legible y su etiqueta explicativa. */
export default function MoveStatBar({
  label,
  hint,
  icon: Icon,
  value,
  max,
  color,
  suffix = "",
  variant = "bar",
}: Props) {
  const percentage =
    value == null || max <= 0 ? 0 : Math.min(100, Math.max(0, (value / max) * 100));
  const display = value == null ? "—" : `${value}${suffix}`;

  const isRing = variant === "ring";

  return (
    <div
      className={
        isRing
          ? "flex min-w-0 flex-col items-center gap-0.5"
          : "flex min-w-0 items-center gap-1.5"
      }
    >
      <Popover
        width={240}
        chipClassName={isRing ? RING_TRIGGER_CLASS : TRIGGER_CLASS}
        popover={
          <p className="px-2.5 py-2 text-[10px] font-semibold leading-snug text-ink-700">
            <span className="font-black text-ink-900">{label}</span> · {hint}
          </p>
        }
      >
        <span className="sr-only">{label}</span>
        <Icon
          aria-hidden="true"
          className={isRing ? "h-2.5 w-2.5" : "h-3.5 w-3.5"}
          strokeWidth={2.4}
        />
      </Popover>

      {isRing ? (
        <div className="relative h-10 w-10 shrink-0">
          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-full"
            style={{
              background: `conic-gradient(${color} 0% ${percentage}%, rgba(148, 163, 184, 0.25) ${percentage}% 100%)`,
            }}
          />
          <div aria-hidden="true" className="absolute inset-[3px] rounded-full bg-white" />
          <span className="absolute inset-0 flex items-center justify-center text-[10px] font-black tabular-nums text-ink-900">
            {display}
          </span>
        </div>
      ) : (
        <>
          <div
            aria-hidden="true"
            className="h-2.5 min-w-0 flex-1 overflow-hidden rounded-full bg-slate-200/80"
          >
            <div
              className="h-full rounded-full motion-safe:transition-[width] motion-safe:duration-300"
              style={{ width: `${percentage}%`, backgroundColor: color }}
            />
          </div>
          <span className="w-12 shrink-0 text-right text-xs font-black tabular-nums text-ink-700">
            {display}
          </span>
        </>
      )}
    </div>
  );
}
