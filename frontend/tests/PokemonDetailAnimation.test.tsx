import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import PokemonDetail from "../src/pages/PokemonDetail";
import { getPokemon, type Pokemon } from "../src/services/api";

vi.mock("../src/services/api", () => ({
  getPokemon: vi.fn(),
  searchPokemon: vi.fn(),
  setApiLanguage: vi.fn(),
  isFavorite: vi.fn(async () => false),
  addFavorite: vi.fn(),
  removeFavorite: vi.fn(),
  getApiErrorMessage: vi.fn((_error: unknown, fallback?: string) => fallback ?? "error"),
}));

const OFFICIAL =
  "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/6.png";
const WEBP =
  "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-ix/scarlet-violet/6.webp";

const CHARIZARD: Pokemon = {
  id: 6,
  name: "charizard",
  types: ["fire", "flying"],
  sprites: {
    front_default: "https://example.com/front.png",
    other: { "official-artwork": { front_default: OFFICIAL } },
    versions: {
      "generation-ix": { "scarlet-violet": { front_default: WEBP } },
    },
  },
  stats: [],
  abilities: [],
  moves: [],
};

function renderDetail() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={["/pokemon/6"]}>
        <Routes>
          <Route path="/pokemon/:id" element={<PokemonDetail />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe("PokemonDetail: conmutador de animación", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.mocked(getPokemon).mockResolvedValue(CHARIZARD);
  });

  afterEach(() => {
    cleanup();
  });

  it("cambia animate y expone aria-pressed en un botón accesible", async () => {
    renderDetail();

    // El skeleton se retira cuando llegan los datos (con retardo mínimo).
    const startAnimation = await screen.findByRole(
      "button",
      { name: "Ver animación" },
      { timeout: 3000 }
    );
    expect(startAnimation.getAttribute("aria-pressed")).toBe("false");
    expect(screen.getByAltText("charizard").getAttribute("src")).toBe(OFFICIAL);

    fireEvent.click(startAnimation);

    const staticArt = await screen.findByRole("button", {
      name: "Ver arte estático",
    });
    expect(staticArt.getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByAltText("charizard").getAttribute("src")).toBe(WEBP);

    fireEvent.click(staticArt);

    expect(
      screen.getByRole("button", { name: "Ver animación" }).getAttribute("aria-pressed")
    ).toBe("false");
    expect(screen.getByAltText("charizard").getAttribute("src")).toBe(OFFICIAL);
  });

  it("comparte el estado con el lightbox al abrir la vista ampliada", async () => {
    renderDetail();

    fireEvent.click(
      await screen.findByRole("button", { name: "Ver animación" }, { timeout: 3000 })
    );
    fireEvent.click(screen.getByRole("button", { name: /Ampliar la ilustración de/ }));

    const dialog = await screen.findByRole("dialog");
    const lightboxToggle = within(dialog).getByRole("button", {
      name: "Ver arte estático",
    });
    expect(lightboxToggle.getAttribute("aria-pressed")).toBe("true");
  });
});
