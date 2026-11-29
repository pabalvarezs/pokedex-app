import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import MotionProvider from "../src/context/MotionProvider";
import MovesPanel from "../src/components/MovesPanel";
import { setRuntimeLanguage } from "../src/i18n/runtime";

interface PanelProps {
  moves: string[];
  moveSlugs?: string[];
  types?: string[];
}

function renderPanel(props: PanelProps) {
  return render(
    <MotionProvider>
      <MovesPanel {...props} />
    </MotionProvider>
  );
}

/** Localiza la sección (tabla + tarjetas) por el título de su cabecera. */
function groupSection(label: string): HTMLElement {
  const heading = screen.getByRole("heading", { name: label });
  const section = heading.closest("section");
  if (!section) throw new Error(`Sección no encontrada: ${label}`);
  return section;
}

function namesIn(section: HTMLElement, name: string): HTMLElement[] {
  // El nombre se repite en la tabla de sm+ y en la tarjeta móvil.
  return within(section).queryAllByRole("button", { name });
}

function rowNames(section: HTMLElement): string[] {
  const table = section.querySelector("table") as HTMLTableElement;
  return Array.from(table.querySelectorAll("tbody tr")).map(
    (row) => row.querySelector("td")?.textContent?.trim() ?? ""
  );
}

function statsIn(name: string): string[] {
  const row = screen.getAllByRole("row").find((candidate) =>
    within(candidate).queryByRole("button", { name }) !== null
  ) as HTMLTableRowElement | undefined;
  if (!row) throw new Error(`Fila no encontrada: ${name}`);
  return Array.from(row.querySelectorAll("td"))
    .slice(3)
    .map((cell) => cell.textContent?.trim() ?? "");
}

describe("MovesPanel", () => {
  beforeEach(() => {
    setRuntimeLanguage("es");
  });

  afterEach(() => {
    cleanup();
    setRuntimeLanguage("es");
  });

  it("agrupa el STAB en mejores ataques, el estado aparte y el spam por PP", () => {
    renderPanel({
      moves: ["Llamarada", "Aire Cortante", "Destello"],
      moveSlugs: ["fire-blast", "air-cutter", "flash"],
      types: ["fire"],
    });

    const best = groupSection("Mejores ataques");
    const spam = groupSection("Ataques de spam");
    const status = groupSection("Cambios de estado");

    expect(namesIn(best, "Llamarada")).toHaveLength(2);
    expect(namesIn(spam, "Aire Cortante")).toHaveLength(2);
    expect(namesIn(status, "Destello")).toHaveLength(2);

    expect(namesIn(spam, "Llamarada")).toHaveLength(0);
    expect(namesIn(status, "Aire Cortante")).toHaveLength(0);
    expect(namesIn(best, "Destello")).toHaveLength(0);

    for (const [section, count] of [
      [best, "(1)"],
      [spam, "(1)"],
      [status, "(1)"],
    ] as const) {
      const heading = within(section).getAllByRole("heading")[0];
      expect(heading.nextElementSibling?.textContent).toBe(count);
    }
  });

  it("ordena por potencia descendente y por PP como desempate", () => {
    renderPanel({
      moves: ["Incinerar", "Rueda Ígnea", "Llamarada", "Lanzallamas"],
      moveSlugs: ["incinerate", "flame-wheel", "fire-blast", "flamethrower"],
      types: ["fire"],
    });

    expect(rowNames(groupSection("Mejores ataques"))).toEqual([
      "Llamarada",
      "Lanzallamas",
      "Rueda Ígnea",
      "Incinerar",
    ]);
  });

  it("muestra potencia, precisión y PP, con — cuando faltan datos", () => {
    renderPanel({
      moves: ["Llamarada", "As Aéreo", "Gigarrayo Fulminante"],
      moveSlugs: ["fire-blast", "aerial-ace", "10-000-000-volt-thunderbolt"],
      types: ["fire", "flying", "electric"],
    });

    expect(statsIn("Llamarada")).toEqual(["110", "85%", "5"]);
    expect(statsIn("As Aéreo")).toEqual(["60", "—", "20"]);
    expect(statsIn("Gigarrayo Fulminante")).toEqual(["195", "—", "—"]);
  });

  it("abre el popover del nombre solo con nombre, descripción y fuente", () => {
    renderPanel({ moves: ["Megapuño"], moveSlugs: ["mega-punch"], types: ["normal"] });

    const button = screen.getAllByRole("button", { name: "Megapuño" })[0];
    fireEvent.mouseOver(button);

    const tooltip = screen.getByRole("tooltip");
    // La ficha técnica completa de MoveChip ya se comprueba en Popovers.test.tsx.
    expect(tooltip.textContent).toContain("Megapuño");
    expect(tooltip.textContent).toContain("Puñetazo de gran potencia.");
    expect(tooltip.textContent).toContain("Fuente: WikiDex");
    expect(tooltip.querySelectorAll('th[scope="row"]')).toHaveLength(0);
    expect(button.getAttribute("aria-describedby")).toBe(tooltip.id);
  });
});
