interface Props {
  /** Nombre accesible de la estadística (se oculta visualmente). */
  label: string;
  /** Valor a mostrar; `null` se representa con «—». */
  value: number | null;
  /** Techo de la escala compartida por todos los movimientos del Pokémon. */
  max: number;
  /** Color de relleno de la barra. */
  color: string;
  /** Unidad que acompaña al valor, p. ej. «%». */
  suffix?: string;
}

/** Barra de estadística decorativa con su valor legible como texto. */
export default function MoveStatBar({ label, value, max, color, suffix = "" }: Props) {
  const percentage =
    value == null || max <= 0 ? 0 : Math.min(100, Math.max(0, (value / max) * 100));

  return (
    <div className="flex min-w-0 items-center gap-2">
      <span className="sr-only">{label}</span>
      <div
        aria-hidden="true"
        className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-slate-200/80"
      >
        <div
          className="h-full rounded-full motion-safe:transition-[width] motion-safe:duration-300"
          style={{ width: `${percentage}%`, backgroundColor: color }}
        />
      </div>
      <span className="w-9 shrink-0 text-right text-[10px] font-black tabular-nums text-ink-700">
        {value == null ? "—" : `${value}${suffix}`}
      </span>
    </div>
  );
}
