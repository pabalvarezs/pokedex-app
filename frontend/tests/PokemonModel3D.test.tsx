import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import PokemonModel3D from "../src/components/PokemonModel3D";
import { getModelEntry, modelUrl } from "../src/data/models";

/** jsdom no tiene WebGL: la importación diferida se sustituye por un módulo vacío. */
vi.mock("@google/model-viewer", () => ({}));

async function findViewer(): Promise<HTMLElement> {
  await waitFor(() => expect(document.querySelector("model-viewer")).toBeTruthy());
  return document.querySelector("model-viewer") as HTMLElement;
}

afterEach(() => {
  cleanup();
});

describe("PokemonModel3D: selección del archivo", () => {
  it("carga el GLB versionado de Pikachu y cambia al shiny cuando existe", async () => {
    const { rerender } = render(<PokemonModel3D id={25} name="Pikachu" />);

    const viewer = await findViewer();
    const entry = getModelEntry(25);
    const expected = modelUrl(entry!.file);
    expect(viewer.getAttribute("src")).toBe(expected);
    expect(viewer.getAttribute("alt")).toBe("Modelo 3D: Pikachu");
    // El custom element se registra en tiempo de ejecución: sin AR.
    expect(viewer.hasAttribute("ar")).toBe(false);
    expect(viewer.querySelector("ar-button")).toBeNull();

    rerender(<PokemonModel3D id={25} name="Pikachu" shiny />);

    expect(document.querySelector("model-viewer")?.getAttribute("src")).toBe(
      modelUrl(entry!.shinyFile!)
    );
  });

  it("usa el GLB normal si el ID no tiene variante shiny", async () => {
    render(<PokemonModel3D id={6} name="Charizard" shiny />);

    const viewer = await findViewer();
    const entry = getModelEntry(6);
    expect(viewer.getAttribute("src")).toBe(modelUrl(entry!.file));
  });

  it("configura controles, encuadre y carga diferida sin robar el scroll táctil", async () => {
    render(<PokemonModel3D id={133} name="Eevee" poster="/pokemon/133.png" />);

    const viewer = await findViewer();
    expect(viewer.getAttribute("camera-controls")).toBe("");
    expect(viewer.getAttribute("touch-action")).toBe("pan-y");
    expect(viewer.getAttribute("shadow-intensity")).toBe("1");
    expect(viewer.getAttribute("environment-image")).toBe("neutral");
    expect(viewer.getAttribute("loading")).toBe("lazy");
    expect(viewer.hasAttribute("reveal")).toBe(false);
    expect(viewer.getAttribute("poster")).toBe("/pokemon/133.png");
    expect(viewer.getAttribute("min-camera-orbit")).toBe("auto auto 60%");
    expect(viewer.getAttribute("max-camera-orbit")).toBe("auto auto 140%");
  });
});

describe("PokemonModel3D: estados y respaldos", () => {
  it("muestra el arte 2D y avisa cuando el ID no está en el manifiesto", () => {
    const onUnavailable = vi.fn();
    render(
      <PokemonModel3D id={1} name="Bulbasaur" onUnavailable={onUnavailable} />
    );

    expect(onUnavailable).toHaveBeenCalledTimes(1);
    expect(screen.getByAltText("Bulbasaur")).toBeTruthy();
    expect(document.querySelector("model-viewer")).toBeNull();
  });

  it("muestra el mensaje de error y notifica al fallar el modelo", async () => {
    const onError = vi.fn();
    render(<PokemonModel3D id={25} name="Pikachu" onError={onError} />);

    const viewer = await findViewer();
    fireEvent.error(viewer);

    expect(screen.getByRole("alert").textContent).toContain(
      "No se pudo cargar el modelo 3D"
    );
    expect(screen.queryByRole("status")).toBeNull();
    expect(onError).toHaveBeenCalledTimes(1);
  });

  it("quita el skeleton al cargar y avisa al llamador", async () => {
    const onLoad = vi.fn();
    render(<PokemonModel3D id={25} name="Pikachu" onLoad={onLoad} />);

    expect(screen.getByRole("status").textContent).toContain("Cargando modelo 3D…");
    fireEvent.load(await findViewer());

    expect(screen.queryByRole("status")).toBeNull();
    expect(onLoad).toHaveBeenCalledTimes(1);
  });

  it("solo auto-rota cuando reduceMotion es false", async () => {
    const { rerender } = render(<PokemonModel3D id={25} reduceMotion />);

    expect((await findViewer()).hasAttribute("auto-rotate")).toBe(false);

    rerender(<PokemonModel3D id={25} reduceMotion={false} />);
    expect(document.querySelector("model-viewer")?.hasAttribute("auto-rotate")).toBe(
      true
    );

    rerender(<PokemonModel3D id={25} reduceMotion />);
    expect(document.querySelector("model-viewer")?.hasAttribute("auto-rotate")).toBe(
      false
    );
  });
});
