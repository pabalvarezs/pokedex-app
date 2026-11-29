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

/** Localiza la sección de un grupo por el texto de su cabecera de chip. */
function groupSection(label: string): HTMLElement {
  const heading = screen.getByRole("heading", { name: label });
  const section = heading.closest("section");
  if (!section) throw new Error(`Sección no encontrada: ${label}`);
  return section;
}

/** Las tarjetas son artículos; cada una contiene un único botón con el nombre. */
function cardsIn(section: HTMLElement): HTMLElement[] {
  return Array.from(section.querySelectorAll<HTMLElement>("article"));
}

function namesIn(section: HTMLElement): string[] {
  return cardsIn(section).map(
    (card) => within(card).getByRole("button").textContent?.trim() ?? ""
  );
}

function cardWithName(name: string): HTMLElement {
  const button = screen.getByRole("button", { name });
  const card = button.closest("article") as HTMLElement | null;
  if (!card) throw new Error(`Tarjeta no encontrada: ${name}`);
  return card;
}

/** Cada barra muestra su valor como texto junto a una etiqueta sr-only. */
function statValue(card: HTMLElement, label: string): string {
  const srLabel = within(card).getByText(label, { selector: "span.sr-only" });
  const value = srLabel.nextElementSibling?.nextElementSibling;
  return value?.textContent?.trim() ?? "";
}

/** Rellenos decorativos: contenedor aria-hidden con un hijo que fija style.width. */
function decorativeBars(card: HTMLElement): HTMLElement[] {
  return Array.from(card.querySelectorAll<HTMLElement>('[aria-hidden="true"]')).filter(
    (element) => (element.firstElementChild as HTMLElement | null)?.style.width !== ""
  );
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

    expect(namesIn(best)).toEqual(["Llamarada"]);
    expect(namesIn(spam)).toEqual(["Aire Cortante"]);
    expect(namesIn(status)).toEqual(["Destello"]);

    for (const [section, count] of [
      [best, "(1)"],
      [spam, "(1)"],
      [status, "(1)"],
    ] as const) {
      const heading = within(section).getAllByRole("heading")[0];
      expect(heading.nextElementSibling?.textContent).toBe(count);
    }
  });

  it("ordena por potencia descendente y por PP como desempate en las tarjetas", () => {
    renderPanel({
      moves: ["Incinerar", "Rueda Ígnea", "Llamarada", "Lanzallamas"],
      moveSlugs: ["incinerate", "flame-wheel", "fire-blast", "flamethrower"],
      types: ["fire"],
    });

    // Llamarada (110) y Lanzallamas (90) lideran; los dos de 60 se desempatan
    // por PP (Rueda Ígnea 25 > Incinerar 15).
    expect(namesIn(groupSection("Mejores ataques"))).toEqual([
      "Llamarada",
      "Lanzallamas",
      "Rueda Ígnea",
      "Incinerar",
    ]);
  });

  it("muestra potencia, precisión y PP como texto con — cuando faltan, y barras decorativas", () => {
    renderPanel({
      moves: ["Llamarada", "As Aéreo", "Gigarrayo Fulminante"],
      moveSlugs: ["fire-blast", "aerial-ace", "10-000-000-volt-thunderbolt"],
      types: ["fire", "flying", "electric"],
    });

    const fireBlast = cardWithName("Llamarada");
    expect(statValue(fireBlast, "Potencia")).toBe("110");
    expect(statValue(fireBlast, "Precisión")).toBe("85%");
    expect(statValue(fireBlast, "PP")).toBe("5");

    const aerialAce = cardWithName("As Aéreo");
    expect(statValue(aerialAce, "Potencia")).toBe("60");
    expect(statValue(aerialAce, "Precisión")).toBe("—");
    expect(statValue(aerialAce, "PP")).toBe("20");

    const thunderbolt = cardWithName("Gigarrayo Fulminante");
    expect(statValue(thunderbolt, "Potencia")).toBe("195");
    expect(statValue(thunderbolt, "Precisión")).toBe("—");
    expect(statValue(thunderbolt, "PP")).toBe("—");

    // Tres barras por tarjeta: decorativas (aria-hidden + width inline) y sin tabla.
    for (const card of [fireBlast, aerialAce, thunderbolt]) {
      const bars = decorativeBars(card);
      expect(bars).toHaveLength(3);
      for (const bar of bars) {
        expect(bar.getAttribute("aria-hidden")).toBe("true");
        expect((bar.firstElementChild as HTMLElement).style.width).toMatch(/%$/);
      }
      expect(card.querySelector("table")).toBeNull();
    }
    // Los valores ausentes se representan también con una barra vacía.
    expect(
      (decorativeBars(aerialAce)[1].firstElementChild as HTMLElement).style.width
    ).toBe("0%");
    expect(
      (decorativeBars(thunderbolt)[2].firstElementChild as HTMLElement).style.width
    ).toBe("0%");
  });

  it("abre el popover del nombre solo con nombre, descripción y fuente", () => {
    renderPanel({ moves: ["Megapuño"], moveSlugs: ["mega-punch"], types: ["normal"] });

    const button = screen.getByRole("button", { name: "Megapuño" });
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
