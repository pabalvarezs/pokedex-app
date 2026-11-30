import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import FavoriteButton from "../src/components/FavoriteButton";
import { LanguageProvider } from "../src/i18n";

const { useAuthMock, isFavoriteMock } = vi.hoisted(() => ({
  useAuthMock: vi.fn(),
  isFavoriteMock: vi.fn(async () => false),
}));

vi.mock("../src/context/AuthContext", () => ({
  useAuth: () => useAuthMock(),
}));

vi.mock("../src/services/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../src/services/api")>();
  return {
    ...actual,
    isFavorite: (...args: Parameters<typeof actual.isFavorite>) => isFavoriteMock(...args),
    addFavorite: vi.fn(async () => ({})),
    removeFavorite: vi.fn(async () => ({})),
  };
});

const user = {
  id: 1,
  username: "entrenador",
  name: "Entrenador",
  role: "trainer",
  avatar: "",
};

function renderButton(language: "es" | "en") {
  localStorage.setItem("pokedex_lang", language);
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <MemoryRouter>{children}</MemoryRouter>
      </LanguageProvider>
    </QueryClientProvider>
  );
  return render(<FavoriteButton pokemonId={10265} name="ejemplar" />, { wrapper });
}

describe("FavoriteButton", () => {
  beforeEach(() => {
    isFavoriteMock.mockReset();
    isFavoriteMock.mockResolvedValue(false);
    useAuthMock.mockReset();
    useAuthMock.mockReturnValue({
      user,
      isAuthenticated: true,
      isAdmin: false,
      login: vi.fn(),
      logout: vi.fn(),
    });
  });

  afterEach(() => {
    cleanup();
    localStorage.clear();
  });

  it("mantiene el texto en español cuando el idioma es español", async () => {
    renderButton("es");
    expect(
      await screen.findByRole("button", { name: "☆ ¡Guardar en mis regalones!" })
    ).toBeTruthy();
  });

  it("muestra «Save to my favorites» cuando el idioma es inglés", async () => {
    renderButton("en");
    expect(await screen.findByRole("button", { name: "☆ Save to my favorites!" })).toBeTruthy();
  });

  it("traduce el estado de ya guardado al inglés", async () => {
    isFavoriteMock.mockResolvedValue(true);
    renderButton("en");
    expect(await screen.findByRole("button", { name: "⭐ Remove from favorites" })).toBeTruthy();
  });

  it("traduce el enlace de acceso cuando no hay sesión iniciada", async () => {
    useAuthMock.mockReturnValue({
      user: null,
      isAuthenticated: false,
      isAdmin: false,
      login: vi.fn(),
      logout: vi.fn(),
    });
    renderButton("en");
    expect(await screen.findByRole("link", { name: /Log in to save/ })).toBeTruthy();
  });
});
