import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import PokemonSearch from "../src/components/PokemonSearch";
import { suggestPokemon } from "../src/services/api";

vi.mock("../src/services/api", () => ({
  suggestPokemon: vi.fn(async () => []),
  setApiLanguage: vi.fn(),
}));

const OFFICIAL =
  "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/10270.png";
const SPRITE =
  "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/10270.png";

/** Asset local servido desde `public/` (no depende de la red). */
const LOCAL_10270 = "/pokemon/10270.webp";

function renderSearch() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <PokemonSearch />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

function searchFor(value: string) {
  fireEvent.change(screen.getByRole("combobox"), { target: { value } });
}

/** Simula los 404 del navegador hasta que no quede ningún candidato. */
function exhaustImages(name: string) {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const image = screen.queryByAltText(name);
    if (!image) return;
    fireEvent.error(image);
  }
  throw new Error(`La imagen de ${name} nunca agotó sus candidatos`);
}

describe("PokemonSearch: miniaturas del predictivo", () => {
  beforeEach(() => {
    cleanup();
    vi.mocked(suggestPokemon).mockReset();
  });

  afterEach(() => {
    cleanup();
  });

  it("usa el asset local para 10270 y respalda por ID sin cargar el WebP en miniaturas", async () => {
    vi.mocked(suggestPokemon).mockResolvedValue([
      { id: 10270, name: "miraidon-aquatic-mode" },
    ]);
    renderSearch();
    searchFor("10270");

    expect(await screen.findByAltText("Miraidon Aquatic Mode")).toBeTruthy();
    expect(screen.getByAltText("Miraidon Aquatic Mode").getAttribute("src")).toBe(
      LOCAL_10270
    );

    fireEvent.error(screen.getByAltText("Miraidon Aquatic Mode"));
    expect(screen.getByAltText("Miraidon Aquatic Mode").getAttribute("src")).toBe(
      OFFICIAL
    );

    fireEvent.error(screen.getByAltText("Miraidon Aquatic Mode"));
    expect(screen.getByAltText("Miraidon Aquatic Mode").getAttribute("src")).toBe(
      SPRITE
    );

    // En modo thumbnail el WebP pesado no entra en la cadena de respaldos.
    fireEvent.error(screen.getByAltText("Miraidon Aquatic Mode"));
    expect(screen.queryByAltText("Miraidon Aquatic Mode")).toBeNull();
    expect(document.querySelector('img[src*="scarlet-violet"]')).toBeNull();
    expect(
      screen.getByRole("img", {
        name: "Ilustración no disponible de Miraidon Aquatic Mode",
      })
    ).toBeTruthy();
    // El texto de la sugerencia se conserva tras agotar los candidatos.
    expect(screen.getByText("Miraidon Aquatic Mode")).toBeTruthy();
    expect(screen.getByText("#10270")).toBeTruthy();
  });

  it("muestra el placeholder compartido y ningún <img> roto si no hay imagen", async () => {
    vi.mocked(suggestPokemon).mockResolvedValue([
      { id: 999999, name: "sin-imagen" },
    ]);
    renderSearch();
    searchFor("sin-imagen");

    expect(await screen.findByAltText("Sin Imagen")).toBeTruthy();
    expect(screen.getByAltText("Sin Imagen").getAttribute("src")).toBe(
      "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/999999.png"
    );
    fireEvent.error(screen.getByAltText("Sin Imagen"));
    expect(screen.getByAltText("Sin Imagen").getAttribute("src")).toBe(
      "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/999999.png"
    );
    exhaustImages("Sin Imagen");

    expect(screen.queryByAltText("Sin Imagen")).toBeNull();
    expect(
      screen.getByRole("img", {
        name: "Ilustración no disponible de Sin Imagen",
      })
    ).toBeTruthy();
    // El nombre y el número de la sugerencia siguen visibles.
    expect(screen.getByText("Sin Imagen")).toBeTruthy();
    expect(screen.getByText("#999999")).toBeTruthy();
  });

  it("mantiene el nombre localizado y el ID al mostrar la sugerencia", async () => {
    vi.mocked(suggestPokemon).mockResolvedValue([{ id: 25, name: "pikachu" }]);
    renderSearch();
    searchFor("pika");

    expect(await screen.findByText("Pikachu")).toBeTruthy();
    expect(screen.getByText("#025")).toBeTruthy();
    expect(screen.getByRole("option", { name: /Pikachu/ })).toBeTruthy();
    await waitFor(() => {
      expect(suggestPokemon).toHaveBeenCalledWith("pika");
    });
  });
});
