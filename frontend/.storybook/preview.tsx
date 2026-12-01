import { useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import type { AxiosAdapter } from "axios";
import type { Decorator, Preview } from "@storybook/react-vite";
import MotionProvider from "../src/context/MotionProvider";
import { AuthProvider, type User } from "../src/context/AuthContext";
import { LanguageProvider } from "../src/i18n";
import { api } from "../src/services/api";
import "../src/index.css";

interface ProvidersProps {
  children: ReactNode;
  authUser?: User;
  /** IDs precargados como favoritos para no depender de la API en las stories. */
  favoriteIds: number[];
}

let storyFavoriteIds: number[] = [];

/**
 * Mock mínimo de las rutas de favoritos: las stories pueden invalidar queries
 * al cambiar de idioma sin lanzar peticiones al backend local.
 */
const mockAdapter: AxiosAdapter = async (config) => {
  const url = config.url ?? "";
  const check = url.match(/\/api\/favorites\/(\d+)\/check$/);
  const data = check
    ? { favorite: storyFavoriteIds.includes(Number(check[1])) }
    : {};
  return { data, status: 200, statusText: "OK", headers: {}, config };
};
api.defaults.adapter = mockAdapter;

/**
 * Espejo del árbol de main.tsx: Query → Router → Idioma → Movimiento → Auth.
 * El cliente de queries no reintenta para que una story nunca se quede cargando
 * si el backend local no está levantado.
 */
function Providers({ children, authUser, favoriteIds }: ProvidersProps) {
  const [queryClient] = useState(() => {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false, staleTime: Infinity } },
    });
    if (authUser) {
      favoriteIds.forEach((id) =>
        client.setQueryData(["favorite", id, authUser.username], true)
      );
    }
    return client;
  });

  // Se siembra antes de montar AuthProvider, que lee la sesión de localStorage.
  storyFavoriteIds = favoriteIds;
  if (authUser) localStorage.setItem("pokedex_user", JSON.stringify(authUser));
  else localStorage.removeItem("pokedex_user");

  return (
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <LanguageProvider>
          <MotionProvider>
            <AuthProvider>{children}</AuthProvider>
          </MotionProvider>
        </LanguageProvider>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

const withProviders: Decorator = (Story, context) => (
  <Providers
    authUser={context.parameters.authUser as User | undefined}
    favoriteIds={(context.parameters.favoriteIds as number[] | undefined) ?? []}
  >
    <Story />
  </Providers>
);

const preview: Preview = {
  decorators: [withProviders],
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    backgrounds: {
      default: "pokedex",
      values: [
        { name: "pokedex", value: "#FCEFE3" },
        { name: "blanco", value: "#FFFFFF" },
        { name: "oscuro", value: "#0F172A" },
      ],
    },
    viewport: {
      defaultViewport: "desktop1440",
      viewports: {
        mobile320: {
          name: "Móvil 320",
          styles: { width: "320px", height: "640px" },
        },
        mobile375: {
          name: "Móvil 375",
          styles: { width: "375px", height: "812px" },
        },
        tablet768: {
          name: "Tablet 768",
          styles: { width: "768px", height: "1024px" },
        },
        desktop1440: {
          name: "Escritorio 1440",
          styles: { width: "1440px", height: "900px" },
        },
      },
    },
  },
};

export default preview;
