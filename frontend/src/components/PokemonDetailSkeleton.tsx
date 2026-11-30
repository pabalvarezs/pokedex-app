import { useLanguage } from "../i18n";
import { PokeballIcon } from "./favorites/icons";

/**
 * Estado de carga de la ficha: replica la estructura real (banner,retrato y
 * columna de datos) con shimmer, para que el salto al contenido no mueva nada.
 */
export default function PokemonDetailSkeleton() {
  const { t } = useLanguage();

  return (
    <div
      className="mx-auto w-full max-w-ficha animate-fade-up pb-12"
      role="status"
      aria-live="polite"
      aria-label={t("Buscando la ficha del Pokémon")}
    >
      <div className="mb-6 flex items-center justify-between gap-3">
        <div className="skeleton h-10 w-32 rounded-control" />
        <div className="skeleton h-10 w-40 rounded-control" />
      </div>

      <div className="glass-surface glass-blur overflow-hidden rounded-card border border-line bg-surface shadow-card">
        {/* Banner con la identidad del sitio */}
        <div className="relative overflow-hidden bg-gradient-to-r from-red-600 via-rose-500 to-amber-500 px-20 py-8 text-white sm:px-28 sm:py-10 lg:px-32">
          <div className="skeleton absolute left-3 top-1/2 h-11 w-11 -translate-y-1/2 rounded-full bg-white/25 sm:left-4 sm:h-12 sm:w-12" />
          <div className="skeleton absolute right-3 top-1/2 h-11 w-11 -translate-y-1/2 rounded-full bg-white/25 sm:right-4 sm:h-12 sm:w-12" />
          <PokeballIcon
            aria-hidden="true"
            className="pointer-events-none absolute -right-20 -top-28 h-72 w-72 text-white/15 motion-safe:animate-pokemon-idle"
          />
          <div className="relative flex flex-col items-center gap-3 text-center sm:gap-4">
            <div className="flex min-w-0 flex-col items-center text-center">
              <div className="skeleton h-6 w-28 rounded-full bg-white/25" />
              <div className="skeleton mt-2 h-12 w-64 max-w-full rounded-control bg-white/25 sm:h-14" />
              <div className="skeleton mt-3 h-4 w-44 max-w-full rounded-full bg-white/25" />
              <div className="mt-3 flex max-w-full flex-wrap justify-center gap-2 sm:mt-4">
                <div className="skeleton h-6 w-20 rounded-full bg-white/25" />
                <div className="skeleton h-6 w-16 rounded-full bg-white/25" />
              </div>
            </div>
          </div>
          <p className="relative mt-5 text-center text-sm font-bold text-white/95">
            {t("Buscando la ficha completa…")}
          </p>
          <p className="relative mt-1 text-center text-xs font-medium text-white/80">
            {t("Ya caemos con los datos, espérate un cachito.")}
          </p>
        </div>

        {/* Cuerpo: retrato a la izquierda, datos a la derecha */}
        <div className="grid grid-cols-1 gap-8 p-6 sm:p-8 md:grid-cols-12 lg:gap-10 lg:p-10">
          <div className="flex flex-col md:col-span-6">
            <div className="skeleton mx-auto aspect-square w-full max-w-[432px] rounded-card" />
            <div className="mt-6 flex gap-2">
              <div className="skeleton h-11 flex-1 rounded-control" />
              <div className="skeleton h-11 w-28 rounded-control" />
            </div>
            <div className="mt-6 flex justify-center gap-2 border-t border-line-soft pt-6">
              {[0, 1, 2, 3].map((item) => (
                <div key={item} className="skeleton h-20 w-16 rounded-control" />
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-6 md:col-span-6">
            <div className="skeleton h-32 rounded-card" />
            <div className="skeleton h-24 rounded-card" />
            <div>
              <div className="skeleton mb-3 h-5 w-40 rounded-control" />
              <div className="space-y-2.5">
                {[0, 1, 2, 3, 4, 5].map((item) => (
                  <div key={item} className="flex items-center gap-3">
                    <div className="skeleton h-4 w-28 rounded-full" />
                    <div className="skeleton h-4 w-8 rounded-full" />
                    <div className="skeleton h-2.5 flex-1 rounded-full" />
                  </div>
                ))}
              </div>
            </div>
            <div className="skeleton h-16 rounded-card" />
          </div>
        </div>

        {/* Fila completa de movimientos, fuera de la cuadrícula */}
        <div className="border-t border-line-soft bg-slate-50/70 p-6 sm:p-8">
          <div className="skeleton mb-3 h-5 w-48 rounded-control" />
          <div className="flex gap-1.5 overflow-hidden">
            {[0, 1, 2, 3, 4, 5, 6, 7].map((item) => (
              <div key={item} className="skeleton h-6 w-20 shrink-0 rounded-lg" />
            ))}
          </div>
        </div>
      </div>

      <span className="sr-only">{t("Cargando la ficha del Pokémon…")}</span>
    </div>
  );
}
