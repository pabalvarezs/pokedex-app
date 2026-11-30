import { describe, it, expect, afterEach, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import SpriteLightbox from "../src/components/SpriteLightbox";
import type { SpriteItem } from "../src/components/SpriteLightbox";

const SPRITES: SpriteItem[] = [
  {
    key: "official",
    label: "Arte oficial",
    url: "https://example.com/arte-oficial.png",
  },
  {
    key: "front_default",
    label: "Frente",
    url: "https://example.com/frente.png",
  },
  {
    key: "front_shiny",
    label: "Frente shiny ✨",
    url: "https://example.com/frente-shiny.png",
  },
];

// El lightbox deriva respaldos por ID (pokemonId="006" → 6) cuando la vista
// elegida falla; el orden lo fija artworkCandidates en modo lightbox.
const OFFICIAL_BY_ID =
  "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/6.png";
const SPRITE_BY_ID =
  "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/6.png";
const WEBP_BY_ID =
  "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-ix/scarlet-violet/6.webp";

function setup(
  selected: SpriteItem = SPRITES[0],
  animate = false,
  hasAnimation?: boolean
) {
  const onSelect = vi.fn();
  const onClose = vi.fn();
  const onAnimateChange = vi.fn();

  const utils = render(
    <SpriteLightbox
      open
      pokemonName="charizard"
      pokemonId="006"
      sprites={SPRITES}
      selected={selected}
      onSelect={onSelect}
      onClose={onClose}
      animate={animate}
      hasAnimation={hasAnimation}
      onAnimateChange={onAnimateChange}
    />
  );

  return { onSelect, onClose, onAnimateChange, ...utils };
}

/** La imagen principal va antes que las miniaturas con el mismo alt. */
function mainImage(label = SPRITES[0].label): HTMLImageElement {
  return screen.getAllByAltText(`charizard — ${label}`)[0] as HTMLImageElement;
}

describe("SpriteLightbox", () => {
  afterEach(() => {
    cleanup();
  });

  it("muestra la vista seleccionada como imagen principal", () => {
    setup();

    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(
      screen.getByRole("heading", { name: /charizard/i })
    ).toBeTruthy();

    expect(mainImage().getAttribute("src")).toBe(SPRITES[0].url);
    // La misma vista aparece también como miniatura.
    expect(screen.getAllByAltText("charizard — Arte oficial")).toHaveLength(2);

    const activeThumb = screen.getByRole("button", { pressed: true });
    expect(activeThumb.getAttribute("aria-pressed")).toBe("true");
  });

  it("muestra el indicador de carga hasta que la imagen termina de cargar", () => {
    setup();

    expect(screen.getByText(/Cargando ilustración/i)).toBeTruthy();

    fireEvent.load(mainImage());

    expect(screen.queryByText(/Cargando ilustración/i)).toBeNull();
  });

  it("encadena candidatos en onError antes de mostrar el aviso", () => {
    // Sin animación disponible el resolvedor no inventa un WebP por ID: solo
    // prueba el arte oficial y el sprite deducidos del ID antes del aviso.
    setup(SPRITES[0], false, false);

    expect(mainImage().getAttribute("src")).toBe(SPRITES[0].url);

    fireEvent.error(mainImage());
    expect(mainImage().getAttribute("src")).toBe(OFFICIAL_BY_ID);

    fireEvent.error(mainImage());
    expect(mainImage().getAttribute("src")).toBe(SPRITE_BY_ID);

    // Solo cuando se agotan todos los respaldos aparece el aviso.
    expect(screen.queryByText(/No pudimos cargar esta vista/i)).toBeNull();
    fireEvent.error(mainImage());
    expect(screen.getByText(/No pudimos cargar esta vista/i)).toBeTruthy();
  });

  it("con animate el primer respaldo es el WebP de generación IX", () => {
    setup(SPRITES[0], true, true);

    fireEvent.error(mainImage());

    expect(mainImage().getAttribute("src")).toBe(WEBP_BY_ID);
  });

  it("oculta el conmutador cuando la especie no tiene animación", () => {
    setup(SPRITES[0], false, false);

    expect(
      screen.queryByRole("button", { name: "Ver animación" })
    ).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Ver arte estático" })
    ).toBeNull();
  });

  it("cambia de vista al hacer clic en una miniatura", () => {
    const { onSelect } = setup();

    fireEvent.click(screen.getByTitle("Frente"));

    expect(onSelect).toHaveBeenCalledWith(SPRITES[1]);
  });

  it("permite navegar entre vistas con las flechas del teclado", () => {
    const { onSelect } = setup();

    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(onSelect).toHaveBeenLastCalledWith(SPRITES[1]);

    fireEvent.keyDown(window, { key: "ArrowLeft" });
    expect(onSelect).toHaveBeenLastCalledWith(SPRITES[2]);
  });

  it("se cierra con Escape", () => {
    const { onClose } = setup();

    fireEvent.keyDown(window, { key: "Escape" });

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("mantiene el foco dentro del modal al tabular", () => {
    setup();

    const closeButton = screen.getByRole("button", {
      name: /cerrar vista ampliada/i,
    });
    const lastThumb = screen.getByRole("button", { name: /Frente shiny/i });

    lastThumb.focus();
    fireEvent.keyDown(window, { key: "Tab" });
    expect(document.activeElement).toBe(closeButton);

    closeButton.focus();
    fireEvent.keyDown(window, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(lastThumb);
  });

  it("se cierra con el botón X y con un clic fuera del panel", () => {
    const { onClose } = setup();

    fireEvent.click(screen.getByRole("button", { name: /cerrar vista ampliada/i }));
    expect(onClose).toHaveBeenCalledTimes(1);

    const backdrop = document.querySelector('[role="presentation"]') as HTMLElement;
    fireEvent.mouseDown(backdrop);
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("no se cierra al hacer clic dentro del panel", () => {
    const { onClose } = setup();

    fireEvent.mouseDown(screen.getByRole("dialog"));

    expect(onClose).not.toHaveBeenCalled();
  });

  it("bloquea el scroll del fondo mientras está abierto y lo restaura al desmontarse", () => {
    const { unmount } = setup();

    expect(document.body.style.overflow).toBe("hidden");

    unmount();

    expect(document.body.style.overflow).toBe("");
  });

  it("expone un conmutador de animación accesible que notifica el cambio", () => {
    const { onAnimateChange } = setup();

    const startAnimation = screen.getByRole("button", { name: "Ver animación" });
    expect(startAnimation.getAttribute("aria-pressed")).toBe("false");

    fireEvent.click(startAnimation);
    expect(onAnimateChange).toHaveBeenCalledWith(true);
    cleanup();

    const animated = setup(SPRITES[0], true);
    const staticArt = screen.getByRole("button", { name: "Ver arte estático" });
    expect(staticArt.getAttribute("aria-pressed")).toBe("true");

    fireEvent.click(staticArt);
    expect(animated.onAnimateChange).toHaveBeenCalledWith(false);
  });
});
