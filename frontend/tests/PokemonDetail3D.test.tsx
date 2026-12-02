import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import PokemonDetail from "../src/pages/PokemonDetail";
import { getPokemon, searchPokemon, type Pokemon } from "../src/services/api";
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

type ViewerProps = {
  id: number;
  name?: string;
  shiny?: boolean;
  reduceMotion?: boolean;
  onUnavailable?: () => void;
};

/** Capturamos las props del visor sin montar WebGL en jsdom. */
const { viewerProps, reducedMotionState } = vi.hoisted(() => ({
  viewerProps: [] as ViewerProps[],
  reducedMotionState: { value: false },
}));

vi.mock("../src/components/PokemonModel3D", () => ({
  default: (props: ViewerProps) => {
    viewerProps.push({ ...props });
    return (
      <div
        data-testid="visor-3d"
        data-id={props.id}
        data-shiny={String(props.shiny ?? false)}
      />
    );
  },
}));

/** MagicRings necesita WebGL2, ResizeObserver e IntersectionObserver. */
vi.mock("../src/components/MagicRings", () => ({
  default: () => (
    <div className="magic-rings">
      <canvas className="magic-rings__canvas" aria-hidden="true" />
    </div>
  ),
}));

vi.mock("../src/hooks/useReducedMotionSafe", () => ({
  useReducedMotionSafe: () => reducedMotionState.value,
}));

const FRONT = "https://example.com/front.png";
const OFFICIAL = "https://example.com/official/25.png";
const WEBP = "https://example.com/gen9/25.webp";

/** Con WebP de generación IX el botón de animación sí existe en modo arte. */
const PIKACHU: Pokemon = {
  id: 25,
  name: "pikachu",
  types: ["electric"],
  sprites: {
    front_default: FRONT,
    other: { "official-artwork": { front_default: OFFICIAL } },
    versions: { "generation-ix": { "scarlet-violet": { front_default: WEBP } } },
  },
  stats: [],
  abilities: [],
  moves: [],
};

const BULBASAUR: Pokemon = {
  ...PIKACHU,
  id: 1,
  name: "bulbasaur",
  types: ["grass"],
};

function renderDetail(id: number) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[`/pokemon/${id}`]}>
        <Routes>
          <Route path="/pokemon/:id" element={<PokemonDetail />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe("PokemonDetail: conmutador Arte | 3D", () => {
  beforeEach(() => {
    localStorage.clear();
    viewerProps.length = 0;
    reducedMotionState.value = false;
  });

  afterEach(() => {
    cleanup();
    localStorage.clear();
    reducedMotionState.value = false;
    vi.useRealTimers();
  });

  it("con ID 25 aparece el toggle, monta el visor y desmonta MagicRings", async () => {
    vi.mocked(getPokemon).mockResolvedValue(PIKACHU);
    renderDetail(25);

    await screen.findByAltText("pikachu");

    const toggle = screen.getByRole("button", { name: "Ver modelo 3D" });
    expect(toggle.getAttribute("aria-pressed")).toBe("false");
    expect(toggle.getAttribute("title")).toBe("Modelo 3D");
    expect(document.querySelector(".magic-rings")).toBeTruthy();

    fireEvent.click(toggle);

    expect(screen.getByTestId("visor-3d")).toBeTruthy();
    expect(viewerProps).toHaveLength(1);
    expect(viewerProps[0]).toMatchObject({
      id: 25,
      name: "pikachu",
      shiny: false,
      reduceMotion: false,
    });
    expect(document.querySelector(".magic-rings")).toBeNull();

    // El marco mantiene el círculo y el acento, pero deja de ser botón:
    // en 3D no se abre el lightbox ni se monta un segundo WebGL2.
    const frame = document.querySelector(".artwork-frame") as HTMLElement;
    expect(frame.tagName).toBe("DIV");
    expect(frame.className).toContain("max-w-[432px]");
    expect(frame.className).toContain("rounded-full");
    expect(frame.style.getPropertyValue("--type-accent")).toBe(
      getTypeBadge("electric").accent
    );
    expect(screen.queryByRole("button", { name: /Ampliar la ilustración de/ })).toBeNull();
    // La animación no aplica al GLB, pero el shiny sí llega al visor.
    expect(screen.queryByRole("button", { name: "Ver arte estático" })).toBeNull();
    expect(screen.getByRole("button", { name: /Ver variocolor \(shiny\)/ })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Ver variocolor \(shiny\)/ }));
    expect(viewerProps.at(-1)?.shiny).toBe(true);
  });

  it("volver al arte remonta MagicRings y el botón que abre el lightbox", async () => {
    vi.mocked(getPokemon).mockResolvedValue(PIKACHU);
    renderDetail(25);
    await screen.findByAltText("pikachu");

    fireEvent.click(screen.getByRole("button", { name: "Ver modelo 3D" }));
    expect(screen.getByTestId("visor-3d")).toBeTruthy();

    const back = screen.getByRole("button", { name: "Volver al arte" });
    expect(back.getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(back);

    expect(screen.queryByTestId("visor-3d")).toBeNull();
    expect(document.querySelector(".magic-rings")).toBeTruthy();
    expect(screen.getByRole("button", { name: /Ampliar la ilustración de/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Ver arte estático" })).toBeTruthy();
  });

  it("con ID 1 no aparece el toggle ni el visor", async () => {
    vi.mocked(getPokemon).mockResolvedValue(BULBASAUR);
    renderDetail(1);

    await screen.findByAltText("bulbasaur");

    expect(screen.queryByRole("button", { name: "Ver modelo 3D" })).toBeNull();
    expect(screen.queryByTestId("visor-3d")).toBeNull();
    expect(document.querySelector(".magic-rings")).toBeTruthy();
  });

  it("si el visor avisa de que no hay modelo, la ficha vuelve al arte", async () => {
    vi.mocked(getPokemon).mockResolvedValue(PIKACHU);
    renderDetail(25);
    await screen.findByAltText("pikachu");

    fireEvent.click(screen.getByRole("button", { name: "Ver modelo 3D" }));
    expect(screen.getByTestId("visor-3d")).toBeTruthy();

    act(() => viewerProps.at(-1)?.onUnavailable?.());

    expect(screen.queryByTestId("visor-3d")).toBeNull();
    expect(document.querySelector(".magic-rings")).toBeTruthy();
  });

  it("al cambiar de Pokémon se reinicia la vista a arte", async () => {
    vi.mocked(getPokemon).mockImplementation(async (id) =>
      id === 26 ? BULBASAUR : PIKACHU
    );
    renderDetail(25);
    await screen.findByAltText("pikachu");

    fireEvent.click(screen.getByRole("button", { name: "Ver modelo 3D" }));
    expect(screen.getByTestId("visor-3d")).toBeTruthy();

    fireEvent.click(screen.getByRole("link", { name: "Pokémon siguiente" }));

    await screen.findByAltText("bulbasaur");
    await waitFor(() => expect(screen.queryByTestId("visor-3d")).toBeNull());
    expect(document.querySelector(".magic-rings")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Ver modelo 3D" })).toBeNull();
  });
});
