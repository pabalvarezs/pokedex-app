import type { CSSProperties } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import PokemonDetail from "../src/pages/PokemonDetail";
import { getPokemon, type Pokemon } from "../src/services/api";
import { LanguageProvider } from "../src/i18n";
import { setRuntimeLanguage } from "../src/i18n/runtime";
import { getBadgeBgColor, getTypeBadge } from "../src/utils/pokemon";

vi.mock("../src/services/api", () => ({
  getPokemon: vi.fn(),
  searchPokemon: vi.fn(),
  setApiLanguage: vi.fn(),
  isFavorite: vi.fn(async () => false),
  addFavorite: vi.fn(),
  removeFavorite: vi.fn(),
  getApiErrorMessage: vi.fn((_error: unknown, fallback?: string) => fallback ?? "error"),
}));

/** Props del hero que nos interesa observar en cada render de MagicRings. */
type MagicRingsProps = {
  className?: string;
  style?: CSSProperties;
  color?: string;
  colorTwo?: string;
  motion?: string;
  ringCount?: number;
  speed?: number;
  lineThickness?: number;
  glow?: number;
  hoverScale?: number;
  clickBurst?: boolean;
  baseRadius?: number;
  radiusStep?: number;
  expansion?: number;
  taper?: number;
  rotation?: number;
  spin?: number;
  tilt?: number;
  dispersion?: number;
  grain?: number;
  opacity?: number;
  followMouse?: boolean;
  mouseInfluence?: number;
  hoverIntensity?: number;
  parallax?: number;
  intro?: boolean;
  theme?: string;
};

/**
 * MagicRings pinta los anillos en un canvas WebGL2 y usa ResizeObserver e
 * IntersectionObserver: jsdom no ofrece ninguno de ellos, así que montar el
 * componente real ensucia la consola con errores "Not implemented". El mock
 * conserva el marcado real (.magic-rings y su canvas decorativo aria-hidden)
 * sin ejecutar los efectos y captura las props que recibe del hero.
 */
const { magicRingsProps } = vi.hoisted(() => ({
  magicRingsProps: [] as MagicRingsProps[],
}));

vi.mock("../src/components/MagicRings", () => ({
  default: (props: MagicRingsProps) => {
    magicRingsProps.push({ ...props });
    return (
      <div className={`magic-rings${props.className ? ` ${props.className}` : ""}`} style={props.style}>
        <canvas className="magic-rings__canvas" aria-hidden="true" />
      </div>
    );
  },
}));

/**
 * El retardo del lightbox depende de `useReducedMotionSafe`; lo controlamos por
 * prueba para poder comparar el caso normal con el de movimiento reducido.
 */
const { reducedMotionState } = vi.hoisted(() => ({
  reducedMotionState: { value: false },
}));

vi.mock("../src/hooks/useReducedMotionSafe", () => ({
  useReducedMotionSafe: () => reducedMotionState.value,
}));

/** Configuración del hero: el color sigue al tipo principal del fixture (fuego). */
const MAGIC_RINGS_DEL_HERO: MagicRingsProps = {
  color: getTypeBadge("fire").accent,
  colorTwo: getBadgeBgColor("fire"),
  motion: "breathe",
  ringCount: 5,
  speed: 1,
  lineThickness: 1.5,
  glow: 0.6,
  hoverScale: 1.2,
  clickBurst: true,
  baseRadius: 0.35,
  radiusStep: 0.1,
  expansion: 0.1,
  taper: 1.25,
  rotation: 0,
  spin: 0,
  tilt: 0,
  dispersion: 0,
  grain: 0,
  opacity: 1,
  followMouse: true,
  mouseInfluence: 0.1,
  hoverIntensity: 1,
  parallax: 0.05,
  intro: false,
  theme: "light",
};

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

/** Ficha con metadatos y movimientos para comprobar la jerarquía del header. */
const CHARIZARD_CON_DATOS: Pokemon = {
  ...CHARIZARD,
  generation: 1,
  moves: ["Llamarada", "Ataque Aéreo"],
};

/** Busca elementos por token de clase (los prefijos responsive contienen ":"). */
function byClassToken(token: string): HTMLElement[] {
  return Array.from(document.querySelectorAll<HTMLElement>("div")).filter((element) =>
    element.classList.contains(token)
  );
}

function lastMagicRingsProps() {
  return magicRingsProps[magicRingsProps.length - 1];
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
    magicRingsProps.length = 0;
    reducedMotionState.value = false;
    vi.mocked(getPokemon).mockResolvedValue(CHARIZARD);
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    reducedMotionState.value = false;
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

  it("el marco del hero usa MagicRings, el acento del primer tipo y el ancho reducido", async () => {
    renderDetail();

    await screen.findByAltText("charizard");

    const frame = document.querySelector(".artwork-frame") as HTMLElement;
    expect(frame).toBeTruthy();
    expect(frame.tagName).toBe("BUTTON");
    expect(frame.className).toContain("max-w-[432px]");
    // El padding se redujo para dar más sitio al dibujo: ya no es p-6 sm:p-10.
    expect(frame.className).toContain("p-3");
    expect(frame.className).toContain("sm:p-4");
    expect(frame.className).not.toContain("p-6");
    expect(frame.className).not.toContain("sm:p-10");
    expect(frame.getAttribute("aria-label")).toBe(
      "Ampliar la ilustración de charizard"
    );
    expect(frame.style.getPropertyValue("--type-accent")).toBe(
      getTypeBadge("fire").accent
    );

    // El hero (#6) recibe el encuadre medido como transform inline.
    const heroImage = frame.querySelector("img") as HTMLImageElement;
    expect(heroImage).toBeTruthy();
    expect(heroImage.style.transform).toContain("translate(");
    expect(heroImage.style.transform).toContain("scale(");

    // Imagen y datos comparten 6 columnas cada una en escritorio.
    expect(frame.parentElement?.classList.contains("md:col-span-6")).toBe(true);
    expect(byClassToken("md:col-span-6")).toHaveLength(2);

    // MagicRings (React Bits) se monta dentro del marco, con su canvas decorativo.
    const rings = frame.querySelector(".magic-rings");
    expect(rings).toBeTruthy();
    expect(rings?.classList.contains("pointer-events-none")).toBe(true);
    const canvas = rings?.querySelector("canvas.magic-rings__canvas");
    expect(canvas).toBeTruthy();
    expect(canvas?.getAttribute("aria-hidden")).toBe("true");
    expect(lastMagicRingsProps()).toEqual(expect.objectContaining(MAGIC_RINGS_DEL_HERO));

    // El antiguo anillo en órbita ya no forma parte del diseño.
    expect(document.querySelector(".artwork-orbit-frame")).toBeNull();
    expect(document.querySelector(".artwork-orbit")).toBeNull();
  });

  it("los ajustes de MagicRings siguen el tipo principal del Pokémon", async () => {
    renderDetail();

    await screen.findByAltText("charizard");

    const fireProps = lastMagicRingsProps();
    expect(fireProps).toEqual(expect.objectContaining(MAGIC_RINGS_DEL_HERO));
    expect(fireProps.color).toBe(getTypeBadge("fire").accent);
    expect(fireProps.colorTwo).toBe(getBadgeBgColor("fire"));
    const fireFrame = document.querySelector(".artwork-frame") as HTMLElement;
    const fireAccent = fireFrame.style.getPropertyValue("--type-accent");
    expect(fireAccent).toBe(getTypeBadge("fire").accent);

    cleanup();

    vi.mocked(getPokemon).mockResolvedValue({ ...CHARIZARD, types: ["steel"] });
    renderDetail();

    await screen.findByAltText("charizard");

    const steelProps = lastMagicRingsProps();
    // Solo cambian la paleta; motion, ringCount, theme, etc. se mantienen.
    expect(steelProps).toEqual({
      ...fireProps,
      color: getTypeBadge("steel").accent,
      colorTwo: getBadgeBgColor("steel"),
    });
    expect(steelProps.color).not.toBe(fireProps.color);
    expect(steelProps.colorTwo).not.toBe(fireProps.colorTwo);
    const steelFrame = document.querySelector(".artwork-frame") as HTMLElement;
    expect(steelFrame.style.getPropertyValue("--type-accent")).toBe(
      getTypeBadge("steel").accent
    );
    expect(steelFrame.style.getPropertyValue("--type-accent")).not.toBe(fireAccent);
  });

  it("retrasla 450 ms el lightbox sin movimiento reducido y lo abre al instante con él", async () => {
    renderDetail();

    await screen.findByAltText("charizard");
    vi.useFakeTimers();

    fireEvent.click(
      screen.getByRole("button", { name: "Ampliar la ilustración de charizard" })
    );

    // El clic no abre el modal de forma síncrona: primero se ve el clickBurst.
    expect(screen.queryByRole("dialog")).toBeNull();
    act(() => vi.advanceTimersByTime(449));
    expect(screen.queryByRole("dialog")).toBeNull();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByRole("dialog")).toBeTruthy();

    vi.useRealTimers();
    cleanup();

    reducedMotionState.value = true;
    renderDetail();

    await screen.findByAltText("charizard");
    fireEvent.click(
      screen.getByRole("button", { name: "Ampliar la ilustración de charizard" })
    );
    expect(screen.queryByRole("dialog")).toBeTruthy();
  });
});

describe("PokemonDetail: jerarquía del hero y fila de movimientos", () => {
  beforeEach(() => {
    localStorage.clear();
    magicRingsProps.length = 0;
    vi.mocked(getPokemon).mockResolvedValue(CHARIZARD_CON_DATOS);
  });

  afterEach(() => {
    cleanup();
    localStorage.clear();
    setRuntimeLanguage("es");
    document.documentElement.lang = "es";
  });

  it("muestra la píldora del número sobre el nombre, la generación/región debajo y los tipos centrados", async () => {
    renderDetail();

    await screen.findByAltText("charizard");

    // El nombre dominante es el h1 y conserva la clase de tipografía del hero.
    const title = document.querySelector<HTMLElement>(".detail-hero-title");
    expect(title).toBeTruthy();
    expect(title?.tagName).toBe("H1");
    expect(title?.textContent).toBe("charizard");
    expect(title?.classList.contains("font-extrabold")).toBe(true);

    // La píldora compacta del Pokédex precede al nombre en el DOM.
    const pill = title?.previousElementSibling as HTMLElement | null;
    expect(pill?.tagName).toBe("SPAN");
    expect(pill?.classList.contains("rounded-full")).toBe(true);
    expect(pill?.textContent).toContain("#006");
    expect(pill?.compareDocumentPosition(title!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    // La generación y la región van después del nombre, con un separador discreto.
    const meta = title?.nextElementSibling as HTMLElement | null;
    expect(meta?.tagName).toBe("P");
    expect(meta?.textContent).toContain("Gen 1");
    expect(meta?.textContent).toContain("Kanto");
    expect(meta?.querySelector('[aria-hidden="true"]')).toBeTruthy();
    expect(title?.compareDocumentPosition(meta!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    // Los badges van centrados, debajo de la generación, dentro de la columna de identidad.
    const typesRow = byClassToken("justify-center").find(
      (element) =>
        element.classList.contains("flex-wrap") &&
        element.querySelector('a[href="/type/fire"]')
    );
    expect(typesRow).toBeTruthy();
    expect(typesRow?.previousElementSibling).toBe(meta);
    expect(typesRow?.querySelector('a[href="/type/fire"]')).toBeTruthy();
    expect(typesRow?.querySelector('a[href="/type/flying"]')).toBeTruthy();
    for (const badge of typesRow!.querySelectorAll("span.rounded-full")) {
      expect(badge.classList.contains("text-[11px]")).toBe(true);
    }
  });

  it("los movimientos destacados ocupan una fila propia fuera de la columna de datos", async () => {
    renderDetail();

    await screen.findByAltText("charizard");

    const heading = screen.getByRole("heading", { name: "Movimientos destacados" });
    const section = heading.parentElement as HTMLElement;
    expect(section.classList.contains("border-t")).toBe(true);
    expect(section.classList.contains("bg-slate-50/70")).toBe(true);

    // La fila es hermana de la cuadrícula, no hija de la columna md:col-span-6.
    const dataColumn = byClassToken("md:col-span-6")[0];
    expect(dataColumn).toBeTruthy();
    expect(dataColumn.contains(section)).toBe(false);

    // Tres grupos <details> controlados: solo «Mejores ataques» arranca abierto.
    // Las tarjetas de los grupos cerrados siguen presentes en el DOM.
    const groups = [
      ["Mejores ataques", "(2)", "Ordenados por potencia", true],
      ["Ataques de spam", "(0)", "Poco daño, mucha consistencia", false],
      ["Cambios de estado", "(0)", "Sin daño directo", false],
    ] as const;
    for (const [label, count, subtitle, isOpen] of groups) {
      const groupHeading = within(section).getByRole("heading", { name: label });
      const summary = groupHeading.closest("summary") as HTMLElement | null;
      expect(summary).toBeTruthy();
      expect(summary?.parentElement?.tagName).toBe("DETAILS");
      expect(summary?.parentElement?.hasAttribute("open")).toBe(isOpen);
      expect(within(summary!).getByText(label)).toBe(groupHeading);
      expect(within(summary!).getByText(count)).toBeTruthy();
      expect(within(summary!).getByText(subtitle)).toBeTruthy();
    }

    // La leyenda muestra «Categoría de ataque», el botón Info y chips con icono.
    const panel = section.lastElementChild as HTMLElement;
    expect(panel.classList.contains("space-y-3")).toBe(true);
    const legend = panel.firstElementChild as HTMLElement;
    expect(within(legend).getByText("Categoría de ataque")).toBeTruthy();

    const info = within(legend).getByRole("button", {
      name: "Información sobre la categoría de ataque",
    });
    expect(info.querySelector("svg")).toBeTruthy();
    fireEvent.mouseOver(info);
    const categoryTooltip = screen.getAllByRole("tooltip").at(-1);
    expect(categoryTooltip?.textContent).toContain(
      "Clase del movimiento: física, especial o estado. No es el tipo Pokémon del ataque."
    );
    expect(info.getAttribute("aria-describedby")).toBe(categoryTooltip?.id);
    fireEvent.mouseOut(info);

    for (const label of ["Físico", "Especial", "Estado"]) {
      const chip = within(legend).getByText(label).parentElement as HTMLElement;
      expect(chip.querySelector("svg")).toBeTruthy();
      expect(chip.closest('[aria-hidden="true"]')).toBeTruthy();
    }

    const chartToggle = within(legend).getByRole("button", {
      name: "Alternar entre barras y anillos de progreso",
    });
    expect(chartToggle.getAttribute("aria-pressed")).toBe("false");

    const collapseAll = within(legend).getByRole("button", { name: "Colapsar todo" });
    expect(collapseAll.getAttribute("aria-label")).toBe("Colapsar todo");
    expect(collapseAll.getAttribute("title")).toBe("Colapsar todo");
    expect(collapseAll.getAttribute("aria-pressed")).toBe("false");

    // El grid sustituye a la antigua tabla: una tarjeta por movimiento del fixture.
    expect(section.querySelector("table")).toBeNull();
    expect(section.querySelectorAll("th")).toHaveLength(0);
    const cards = section.querySelectorAll("article");
    expect(cards).toHaveLength(2);

    const llamarada = within(section).getByRole("button", { name: "Llamarada" });
    const aereo = within(section).getByRole("button", { name: "Ataque Aéreo" });
    expect(llamarada.tagName).toBe("BUTTON");
    expect(aereo.tagName).toBe("BUTTON");
    const llamaradaCard = llamarada.closest("article");
    const aereoCard = aereo.closest("article");
    expect(llamaradaCard).not.toBeNull();
    expect(aereoCard).not.toBeNull();
    expect(llamaradaCard).not.toBe(aereoCard);
    expect(Array.from(cards)).toEqual(expect.arrayContaining([llamaradaCard, aereoCard]));

    fireEvent.mouseOver(llamarada);
    const tooltip = screen.getAllByRole("tooltip").at(-1);
    expect(tooltip?.textContent).toContain("Llamarada");
    expect(llamarada.getAttribute("aria-describedby")).toBe(tooltip?.id);

    fireEvent.keyDown(llamarada, { key: "Escape" });
    fireEvent.mouseOver(aereo);
    await waitFor(() =>
      expect(screen.getAllByRole("tooltip").at(-1)?.textContent).toContain("Ataque Aéreo")
    );

    // Ya no queda el antiguo contenedor de chips en una sola línea.
    expect(section.querySelector("div.flex-nowrap")).toBeNull();
  });
});

describe("PokemonDetail: navegación entre Pokémon", () => {
  beforeEach(() => {
    localStorage.clear();
    magicRingsProps.length = 0;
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
