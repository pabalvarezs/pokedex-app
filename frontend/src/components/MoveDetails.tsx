import { MOVE_CLASSES_ES, getMoveInfo } from "../utils/moves";
import { POKEMON_TYPES, getBadgeBgColor } from "../utils/pokemon";
import { useLanguage } from "../i18n";

interface Props {
  /** Nombre en español que envía el backend. */
  name: string;
  /** Slug inglés de PokéAPI (campo aditivo). Tiene prioridad en la búsqueda. */
  slug?: string;
  /** true: solo cabecera, descripción y fuente (datos ya visibles en la tabla). */
  compact?: boolean;
}

/** Ficha técnica de un movimiento: contenido del popover de MoveChip y de la tabla. */
export default function MoveDetails({ name, slug, compact = false }: Props) {
  const { t, localizedName } = useLanguage();
  const move = getMoveInfo(slug ?? name);
  const typeEntry = move
    ? Object.entries(POKEMON_TYPES).find(([, info]) => info.es === move[1])
    : undefined;
  const typeKey = typeEntry?.[0];
  const typeColor = typeKey ? getBadgeBgColor(typeKey) : undefined;
  const category = move ? MOVE_CLASSES_ES[move[2]] : undefined;

  const valueClass = "py-1.5 text-[13px] font-black tabular-nums text-ink-900";
  const labelClass =
    "w-[76px] py-1.5 pr-2 text-center text-[9px] font-black uppercase tracking-wide text-ink-500";

  return (
    <>
      <div
        className="px-3 py-2"
        style={{ backgroundColor: typeColor ?? "#DC2626" }}
      >
        <p className="text-xs font-extrabold capitalize text-white drop-shadow-sm">{name}</p>
      </div>
      <div className="px-3 py-2.5">
        {!compact && (
          <table className="w-full border-collapse text-center">
            <tbody>
              <tr className="border-b border-line-soft">
                <th scope="row" className={labelClass}>{t("Clase")}</th>
                <td className="py-1.5">
                  {category ? (
                    <>
                      <span className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-extrabold ${category.chip}`}>
                        {t(category.label)}
                      </span>
                      <span className="mt-0.5 block text-[9px] leading-snug text-ink-500">
                        {t(category.detail)}
                      </span>
                    </>
                  ) : (
                    <span className="text-xs text-ink-500">—</span>
                  )}
                </td>
              </tr>
              <tr className="border-b border-line-soft">
                <th scope="row" className={labelClass}>{t("Tipo")}</th>
                <td className="py-1.5">
                  {move ? (
                    <span
                      className="inline-flex rounded-full px-2 py-0.5 text-[10px] font-extrabold text-white"
                      style={{ backgroundColor: typeColor ?? "#64748b" }}
                    >
                      {typeKey ? localizedName("type", typeKey, move[1]) : move[1]}
                    </span>
                  ) : (
                    <span className="text-xs text-ink-500">—</span>
                  )}
                </td>
              </tr>
              <tr className="border-b border-line-soft odd:bg-slate-50/60">
                <th scope="row" className={labelClass}>{t("Potencia")}</th>
                <td className={valueClass}>{move?.[3] ?? "—"}</td>
              </tr>
              <tr className="border-b border-line-soft odd:bg-slate-50/60">
                <th scope="row" className={labelClass}>{t("Precisión")}</th>
                <td className={valueClass}>{move?.[4] != null ? `${move[4]}%` : "—"}</td>
              </tr>
              <tr className="odd:bg-slate-50/60">
                <th scope="row" className={labelClass}>{t("PP")}</th>
                <td className={valueClass}>{move?.[5] ?? "—"}</td>
              </tr>
            </tbody>
          </table>
        )}
        {move?.[6] && (
          <p className="mt-2 rounded-lg border border-line-soft bg-slate-50 p-2 text-[10px] font-medium leading-snug text-ink-900">
            {t(move[6])}
          </p>
        )}
        <p className="mt-2 text-[9px] font-semibold uppercase tracking-wide text-ink-500">
          {t("Fuente: WikiDex")}
        </p>
      </div>
    </>
  );
}
