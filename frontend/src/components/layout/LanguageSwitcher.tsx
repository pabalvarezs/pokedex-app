import { useLanguage, type Language } from "../../i18n";

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 focus-visible:ring-offset-2 focus-visible:ring-offset-red-800";

/** Selector global de idioma: vive en el header, así está en todas las secciones. */
export default function LanguageSwitcher({ className = "" }: { className?: string }) {
  const { language, setLanguage } = useLanguage();

  return (
    <label className={`relative inline-flex items-center ${className}`}>
      <span className="sr-only">Idioma / Language</span>
      <select
        value={language}
        onChange={(event) => setLanguage(event.target.value as Language)}
        aria-label="Idioma / Language"
        className={`h-10 cursor-pointer appearance-none rounded-control border border-white/25 bg-red-950/40 pl-2.5 pr-7 text-xs font-bold uppercase text-white transition hover:bg-red-950/60 ${FOCUS_RING}`}
      >
        <option value="es">ES</option>
        <option value="en">EN</option>
      </select>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-2 text-[10px] text-amber-200"
      >
        ▾
      </span>
    </label>
  );
}
