import { lazy, Suspense, type CSSProperties } from "react";
import { useLanguage } from "../i18n";
import { useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AnimatePresence, m } from "framer-motion";
import { Clock, KeyRound, ShieldAlert, ShieldCheck, Star, Users } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import LayoutMotionProvider from "../context/LayoutMotionProvider";
import { useReducedMotionSafe } from "../hooks/useReducedMotionSafe";
import { fadeUp } from "../lib/motion";
import UsersAdmin from "../components/admin/UsersAdmin";
import FavoritesAdmin from "../components/admin/FavoritesAdmin";
import PasswordResetsAdmin from "../components/admin/PasswordResetsAdmin";
import PokemonArtwork from "../components/PokemonArtwork";
import { Skeleton } from "../features/admin/components/Skeleton";
import AdminTabs, {
  getAdminTabMeta,
  isAdminTab,
  type AdminTab,
} from "../features/admin/components/AdminTabs";
import EmptyState from "../features/admin/components/EmptyState";
import PokeballWatermark from "../features/admin/components/PokeballWatermark";
import StatCard from "../features/admin/components/StatCard";
import { useAdminStats } from "../features/admin/hooks/useAdminStats";
import { spriteUrl } from "../features/admin/lib/pokemonArtwork";

const AnalyticsSection = lazy(
  () => import("../features/admin/components/analytics/AnalyticsSection")
);

export default function Admin() {
  const { user, isAdmin } = useAuth();
  const { t } = useLanguage();

  if (!isAdmin) {
    return (
      <div className="mx-auto mt-6 max-w-md px-4 py-2">
        <EmptyState
          icon={ShieldAlert}
          title={t("Acceso restringido")}
          description={
            user
              ? t("Tu cuenta no tiene permisos de admin, po.")
              : t("Conéctate con una cuenta de admin pa' gestionar el sitio.")
          }
          action={
            <Link
              to={user ? "/" : "/login"}
              className="inline-block rounded-control bg-red-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-red-700"
            >
              {user ? t("Volver a la Pokédex") : t("Ir a iniciar sesión")}
            </Link>
          }
        />
      </div>
    );
  }

  return <AdminDashboard />;
}

/** Se monta solo con sesión de admin: así no dispara queries admin a otros usuarios. */
function AdminDashboard() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const { stats, isLoading: statsLoading, isError: statsError } = useAdminStats();
  const [searchParams, setSearchParams] = useSearchParams();
  const reduceMotion = useReducedMotionSafe();

  const rawTab = searchParams.get("tab");
  const tab: AdminTab = isAdminTab(rawTab) ? rawTab : "users";
  const meta = getAdminTabMeta(tab);

  const changeTab = (next: AdminTab) => {
    setSearchParams(
      (previous) => {
        const params = new URLSearchParams(previous);
        // La pestaña por defecto queda en /admin, sin query string.
        if (next === "users") params.delete("tab");
        else params.set("tab", next);
        return params;
      },
      { replace: true }
    );
  };

  const counts: Record<AdminTab, number> = {
    users: stats.total,
    favorites: stats.favorites,
    resets: stats.pendingResets,
  };

  // Los portales (Drawer/Modal/Toaster) viven fuera del contenedor del panel,
  // así que el acento también se publica en :root mientras el admin está montado.
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--accent", meta.accent);
    root.style.setProperty("--accent-ink", meta.ink);
    return () => {
      root.style.removeProperty("--accent");
      root.style.removeProperty("--accent-ink");
    };
  }, [meta.accent, meta.ink]);

  return (
    <div
      data-admin-accent
      className="relative isolate mx-auto max-w-6xl py-2 sm:py-4"
      style={
        {
          "--accent": meta.accent,
          "--accent-ink": meta.ink,
        } as CSSProperties
      }
    >
      <PokeballWatermark />

      <header className="mb-5">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-red-100 bg-red-50 px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.16em] text-red-700">
          <span className="h-1.5 w-1.5 rounded-full bg-red-500" aria-hidden="true" />
          {t("Administración")}
        </span>
        <h1 className="mt-2 flex items-center gap-3 text-display font-extrabold text-ink-900">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-red-600 text-white shadow-soft">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          {t("Panel de admin")}
        </h1>
        <p className="mt-1 max-w-2xl text-body text-ink-500">
          {t("Hola,")} {user?.name}. {t("Administra los entrenadores y sus regalones.")}
        </p>
      </header>

      {statsError && (
        <div
          role="alert"
          className="glass-surface mb-5 rounded-card border border-red-200 bg-red-50/80 p-3 text-xs font-semibold text-red-700"
        >
          {t("No pudimos actualizar el resumen. Espera un momento o recarga la página.")}
        </div>
      )}

      <section
        aria-label={t("Resumen del panel")}
        className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4"
      >
        <StatCard
          label={t("Entrenadores")}
          shortLabel={t("Cuentas")}
          icon={Users}
          tone="trainers"
          value={stats.total}
          loading={statsLoading}
          index={0}
        />
        <StatCard
          label={t("Regalones")}
          icon={Star}
          tone="gifts"
          value={stats.favorites}
          loading={statsLoading}
          index={1}
        />
        <StatCard
          label={t("Regalón reciente")}
          shortLabel={t("Reciente")}
          icon={Clock}
          tone="recent"
          loading={statsLoading}
          index={2}
        >
          {stats.recentFavorite ? (
            <div className="relative mt-1 flex items-center gap-2">
              <PokemonArtwork
                id={stats.recentFavorite.pokemonId}
                name={stats.recentFavorite.name}
                slug={stats.recentFavorite.name}
                src={spriteUrl(stats.recentFavorite.pokemonId)}
                mode="thumbnail"
                className="h-12 w-12 shrink-0 object-contain"
              />
              <p className="min-w-0 truncate text-lg font-extrabold capitalize leading-tight text-ink-900">
                {stats.recentFavorite.name}
              </p>
            </div>
          ) : (
            <p className="mt-1 text-lg font-extrabold text-ink-500">{t("Sin regalones")}</p>
          )}
        </StatCard>
        <StatCard
          label={t("Recuperaciones")}
          shortLabel={t("Recup.")}
          icon={KeyRound}
          tone="recovery"
          value={stats.pendingResets}
          loading={statsLoading}
          index={3}
        />
      </section>

      <Suspense fallback={<Skeleton className="mb-5 h-28 w-full" />}>
        <AnalyticsSection />
      </Suspense>

      <LayoutMotionProvider>
        <AdminTabs
          value={tab}
          onChange={changeTab}
          counts={counts}
          loading={statsLoading}
          panelId="panel-admin-tab"
        />

        <AnimatePresence mode="wait" initial={false}>
          <m.div
            key={tab}
            id="panel-admin-tab"
            role="tabpanel"
            aria-labelledby={`tab-${tab}`}
            tabIndex={0}
            className="relative z-10 pt-4 focus:outline-none"
            variants={fadeUp}
            initial={reduceMotion ? false : "hidden"}
            animate="visible"
            exit={reduceMotion ? undefined : "exit"}
          >
            {tab === "users" ? (
              <UsersAdmin />
            ) : tab === "favorites" ? (
              <FavoritesAdmin />
            ) : (
              <PasswordResetsAdmin />
            )}
          </m.div>
        </AnimatePresence>
      </LayoutMotionProvider>
    </div>
  );
}
