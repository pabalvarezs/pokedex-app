import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import PokemonDetail from "../src/pages/PokemonDetail";
import { getPokemon, type Pokemon } from "../src/services/api";
import { LanguageProvider } from "../src/i18n";
import { setRuntimeLanguage } from "../src/i18n/runtime";
import { getTypeBadge } from "../src/utils/pokemon";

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
const SHOWDOWN = "https://example.com/showdown/charizard.png";
const FRONT = "https://example.com/front.png";

/** Con WebP de generación IX: la ficha tiene animación real desde el inicio. */
const CHARIZARD: Pokemon = {
  id: 6,
  name: "charizard",
  types: ["fire", "flying"],
  sprites: {
    front_default: FRONT,
    other: {
      "official-artwork": { front_default: OFFICIAL },
      showdown: { front_default: SHOWDOWN },
    },
    versions: {
      "generation-ix": { "scarlet-violet": { front_default: WEBP } },
    },
  },
  stats: [],
  abilities: [],
  moves: [],
};

/**
 * Sin WebP: Showdown y la generación V son respaldos estáticos y no activan
 * el conmutador ni cambian el arte del hero.
 */
const CHARIZARD_SIN_WEBP: Pokemon = {
  ...CHARIZARD,
  sprites: {
    front_default: FRONT,
    other: {
      "official-artwork": { front_default: OFFICIAL },
      showdown: { front_default: SHOWDOWN },
    },
    versions: {
      "generation-v": {
        "black-white": { animated: { front_default: SHOWDOWN } },
      },
    },
  },
};

function fixtureWithId(id: number): Pokemon {
  return {
    ...CHARIZARD_SIN_WEBP,
    id,
    name: id === 1 ? "bulbasaur" : "mewtwo",
  };
}

function renderDetail(id = 6, withLanguageProvider = false) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const detail = (
    <MemoryRouter initialEntries={[`/pokemon/${id}`]}>
      <Routes>
        <Route path="/pokemon/:id" element={<PokemonDetail />} />
      </Routes>
    </MemoryRouter>
  );

  return render(
    <QueryClientProvider client={queryClient}>
      {withLanguageProvider ? <LanguageProvider>{detail}</LanguageProvider> : detail}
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
    localStorage.clear();
    setRuntimeLanguage("es");
    document.documentElement.lang = "es";
  });

  it("con WebP arranca animado, usa el WebP sin pulsar nada y alterna aria-pressed", async () => {
    renderDetail();

    // Al existir animación real, el botón arranca en «Ver arte estático».
    const staticArt = await screen.findByRole(
      "button",
      { name: "Ver arte estático" },
      { timeout: 3000 }
    );
    expect(staticArt.getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByAltText("charizard").getAttribute("src")).toBe(WEBP);

    fireEvent.click(staticArt);

    const startAnimation = screen.getByRole("button", { name: "Ver animación" });
    expect(startAnimation.getAttribute("aria-pressed")).toBe("false");
    expect(screen.getByAltText("charizard").getAttribute("src")).toBe(OFFICIAL);

    fireEvent.click(startAnimation);

    expect(
      screen.getByRole("button", { name: "Ver arte estático" }).getAttribute("aria-pressed")
    ).toBe("true");
    expect(screen.getByAltText("charizard").getAttribute("src")).toBe(WEBP);
  });

  it("comparte el estado con el lightbox al abrir la vista ampliada", async () => {
    renderDetail();

    await screen.findByRole("button", { name: "Ver arte estático" }, { timeout: 3000 });
    fireEvent.click(screen.getByRole("button", { name: /Ampliar la ilustración de/ }));

    const dialog = await screen.findByRole("dialog");
    const lightboxToggle = within(dialog).getByRole("button", {
      name: "Ver arte estático",
    });
    expect(lightboxToggle.getAttribute("aria-pressed")).toBe("true");

    fireEvent.click(lightboxToggle);

    expect(
      within(dialog).getByRole("button", { name: "Ver animación" }).getAttribute("aria-pressed")
    ).toBe("false");
    expect(screen.getByAltText("charizard").getAttribute("src")).toBe(OFFICIAL);
  });

  it("sin WebP no hay botón de animación y el hero queda en arte oficial", async () => {
    vi.mocked(getPokemon).mockResolvedValue(CHARIZARD_SIN_WEBP);
    renderDetail();

    expect(await screen.findByAltText("charizard")).toBeTruthy();
    expect(screen.getByAltText("charizard").getAttribute("src")).toBe(OFFICIAL);
    expect(screen.queryByRole("button", { name: "Ver animación" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Ver arte estático" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /Ampliar la ilustración de/ }));

    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).queryByRole("button", { name: "Ver animación" })).toBeNull();
    expect(within(dialog).queryByRole("button", { name: "Ver arte estático" })).toBeNull();
  });

  it("el marco del hero usa Grid Scan, el acento del primer tipo y el ancho ampliado", async () => {
    renderDetail();

    await screen.findByAltText("charizard");

    const frame = document.querySelector(".artwork-grid-frame") as HTMLElement;
    expect(frame).toBeTruthy();
    expect(frame.tagName).toBe("BUTTON");
    expect(frame.className).toContain("max-w-[720px]");
    expect(frame.getAttribute("aria-label")).toBe(
      "Ampliar la ilustración de charizard"
    );
    expect(frame.style.getPropertyValue("--type-accent")).toBe(
      getTypeBadge("fire").accent
    );

    // Componente real de React Bits (GridScan.jsx), con su canvas decorativo.
    const gridScan = frame.querySelector(".grid-scan");
    expect(gridScan).toBeTruthy();
    const canvas = frame.querySelector("canvas.grid-scan-canvas");
    expect(canvas?.getAttribute("aria-hidden")).toBe("true");

    // El antiguo anillo en órbita ya no forma parte del diseño.
    expect(document.querySelector(".artwork-orbit-frame")).toBeNull();
    expect(document.querySelector(".artwork-orbit")).toBeNull();
  });
});

describe("PokemonDetail: navegación entre Pokémon", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.mocked(getPokemon).mockResolvedValue(CHARIZARD);
  });

  afterEach(() => {
    cleanup();
    localStorage.clear();
    setRuntimeLanguage("es");
    document.documentElement.lang = "es";
  });

  it("desde #6 enlaza con #5 y #7 con etiquetas accesibles", async () => {
    renderDetail(6);

    const nav = await screen.findByRole("navigation", {
      name: "Navegación entre Pokémon",
    });

    // La navegación está en el banner del header, no en la fila de «Volver».
    const banner = document.querySelector(".bg-gradient-to-r") as HTMLElement;
    expect(banner).toBeTruthy();
    expect(nav.parentElement).toBe(banner);
    const topRow = document.querySelector(
      ".max-w-ficha > div:first-child"
    ) as HTMLElement;
    expect(topRow).toBeTruthy();
    expect(topRow.querySelector("nav")).toBeNull();

    const previous = within(nav).getByRole("link", { name: "Pokémon anterior" });
    const next = within(nav).getByRole("link", { name: "Pokémon siguiente" });

    expect(previous.getAttribute("href")).toBe("/pokemon/5");
    expect(next.getAttribute("href")).toBe("/pokemon/7");
    expect(previous.getAttribute("aria-label")).toBe("Pokémon anterior");
    expect(next.getAttribute("aria-label")).toBe("Pokémon siguiente");
    expect(previous.getAttribute("aria-disabled")).toBe("false");
    expect(next.getAttribute("aria-disabled")).toBe("false");
    expect(previous.getAttribute("tabindex")).toBeNull();
    expect(next.getAttribute("tabindex")).toBeNull();

    // Solo el SVG decorativo: sin textos visibles «Anterior»/«Siguiente».
    for (const link of [previous, next]) {
      expect(link.classList.contains("dex-btn")).toBe(true);
      expect(link.children).toHaveLength(1);
      expect(link.querySelector("svg.dex-icon")).toBeTruthy();
      expect(link.textContent).not.toContain("Anterior");
      expect(link.textContent).not.toContain("Siguiente");
    }
  });

  it("deshabilita el enlace anterior en #1 y el siguiente en #1025", async () => {
    vi.mocked(getPokemon).mockResolvedValue(fixtureWithId(1));
    renderDetail(1);

    let nav = await screen.findByRole("navigation", {
      name: "Navegación entre Pokémon",
    });
    let previous = within(nav).getByRole("link", { name: "Pokémon anterior" });
    let next = within(nav).getByRole("link", { name: "Pokémon siguiente" });

    expect(previous.getAttribute("href")).toBe("/pokemon/0");
    expect(next.getAttribute("href")).toBe("/pokemon/2");
    expect(previous.getAttribute("aria-label")).toBe("Pokémon anterior");
    expect(next.getAttribute("aria-label")).toBe("Pokémon siguiente");
    expect(previous.getAttribute("aria-disabled")).toBe("true");
    expect(previous.getAttribute("tabindex")).toBe("-1");
    expect(next.getAttribute("aria-disabled")).toBe("false");
    expect(next.getAttribute("tabindex")).toBeNull();

    cleanup();

    vi.mocked(getPokemon).mockResolvedValue(fixtureWithId(1025));
    renderDetail(1025);

    nav = await screen.findByRole("navigation", {
      name: "Navegación entre Pokémon",
    });
    previous = within(nav).getByRole("link", { name: "Pokémon anterior" });
    next = within(nav).getByRole("link", { name: "Pokémon siguiente" });

    expect(previous.getAttribute("href")).toBe("/pokemon/1024");
    expect(next.getAttribute("href")).toBe("/pokemon/1026");
    expect(previous.getAttribute("aria-label")).toBe("Pokémon anterior");
    expect(next.getAttribute("aria-label")).toBe("Pokémon siguiente");
    expect(previous.getAttribute("aria-disabled")).toBe("false");
    expect(previous.getAttribute("tabindex")).toBeNull();
    expect(next.getAttribute("aria-disabled")).toBe("true");
    expect(next.getAttribute("tabindex")).toBe("-1");
  });

  it("los iconos son decorativos y las etiquetas se traducen al inglés", async () => {
    localStorage.setItem("pokedex_lang", "en");
    renderDetail(6, true);

    const nav = await screen.findByRole("navigation", {
      name: "Pokémon navigation",
    });
    const previous = within(nav).getByRole("link", { name: "Previous Pokémon" });
    const next = within(nav).getByRole("link", { name: "Next Pokémon" });

    for (const link of [previous, next]) {
      // El SVG es decorativo: el nombre accesible lo da solo el aria-label.
      expect(link.children).toHaveLength(1);
      expect(link.querySelector("svg.dex-icon")).toBeTruthy();
      expect(within(link).queryByRole("img")).toBeNull();
      expect(link.getAttribute("aria-label")).toBeTruthy();
      expect(link.textContent).not.toContain("Previous");
      expect(link.textContent).not.toContain("Next");
    }
    expect(previous.getAttribute("aria-label")).toBe("Previous Pokémon");
    expect(next.getAttribute("aria-label")).toBe("Next Pokémon");
  });
});
