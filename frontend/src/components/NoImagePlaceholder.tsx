import { useLanguage } from "../i18n";
import { PokeballIcon } from "./layout/icons";

interface NoImagePlaceholderProps {
  /** Nombre del Pokémon, usado en el aria-label por defecto. */
  name: string;
  /** Etiqueta alternativa; si se omita se construye con `name`. */
  label?: string;
  className?: string;
  /** Muestra además el texto «Sin foto» debajo de la Poké Ball. */
  showCaption?: boolean;
}

/**
 * Placeholder compartido cuando no hay ninguna imagen disponible.
 * Reutiliza la Poké Ball del sistema de iconos y expone un `role="img"` con
 * una etiqueta traducida (el español es el idioma por defecto).
 */
export default function NoImagePlaceholder({
  name,
  label,
  className = "",
  showCaption = false,
}: NoImagePlaceholderProps) {
  const { t } = useLanguage();
  const ariaLabel = label ?? `${t("Ilustración no disponible de")} ${name}`;

  return (
    <span
      role="img"
      aria-label={ariaLabel}
      className={`inline-flex flex-col items-center justify-center gap-2 text-slate-300 ${className}`}
    >
      <PokeballIcon className="h-1/2 w-1/2 min-h-[2rem] min-w-[2rem]" />
      {showCaption && (
        <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">
          {t("Sin foto")}
        </span>
      )}
    </span>
  );
}
