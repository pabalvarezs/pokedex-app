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

/** Las tarjetas son artículos; su primer botón es el nombre del movimiento. */
function cardsIn(section: HTMLElement): HTMLElement[] {
  return Array.from(section.querySelectorAll<HTMLElement>("article"));
}

function namesIn(section: HTMLElement): string[] {
  return cardsIn(section).map(
    (card) => card.querySelector<HTMLElement>("button")?.textContent?.trim() ?? ""
  );
}

function cardWithName(name: string): HTMLElement {
  const button = screen.getByRole("button", { name });
  const card = button.closest("article") as HTMLElement | null;
  if (!card) throw new Error(`Tarjeta no encontrada: ${name}`);
  return card;
}

/** El contenido de un grupo cerrado sigue en el DOM, aunque no sea visible. */
function cardByText(name: string): HTMLElement {
  const button = Array.from(document.querySelectorAll<HTMLElement>("article button")).find(
    (element) => element.textContent?.trim() === name
  );
  const card = button?.closest("article") as HTMLElement | null;
  if (!card) throw new Error(`Tarjeta no encontrada: ${name}`);
  return card;
}

/** El <details> controlado de cada sección, con o sin el atributo open. */
function detailsIn(section: HTMLElement): HTMLDetailsElement {
  const details = section.querySelector("details");
  if (!details) throw new Error("<details> no encontrado en la sección");
  return details;
}

/** Fondos de los anillos de progreso (conic-gradient) de una tarjeta. */
function ringBackgrounds(card: HTMLElement): string[] {
  return Array.from(card.querySelectorAll<HTMLElement>("div.relative.h-10.w-10")).map(
    (ring) => (ring.firstElementChild as HTMLElement).style.background
  );
}

/**
 * La etiqueta sr-only vive dentro del botón del popover de cada estadística;
 * su fila es el tercer ascendiente y contiene el valor legible.
 */
function statRow(card: HTMLElement, label: string): HTMLElement {
  const srLabel = within(card).getByText(label, { selector: "span.sr-only" });
  const row = srLabel.parentElement?.parentElement?.parentElement;
  if (!row) throw new Error(`Fila de estadística no encontrada: ${label}`);
  return row;
}

function statValue(card: HTMLElement, label: string): string {
  const value = statRow(card, label).querySelector<HTMLElement>("span.tabular-nums");
  return value?.textContent?.trim() ?? "";
}

/** Rellenos decorativos: contenedor aria-hidden con un hijo que fija style.width. */
function decorativeBars(card: HTMLElement): HTMLElement[] {
  return Array.from(card.querySelectorAll<HTMLElement>('[aria-hidden="true"]')).filter(
    (element) => {
      const fill = element.firstElementChild as HTMLElement | null;
      return !!fill && fill.style.width !== "";
    }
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

  it("agrupa el STAB en mejores ataques, el estado aparte y el spam con PP >= 10", () => {
    renderPanel({
      // Ventisca (PP 5) no entra en spam; Doble Golpe (PP 10) sí, en el límite.
      moves: ["Llamarada", "Aire Cortante", "Doble Golpe", "Ventisca", "Destello"],
      moveSlugs: ["fire-blast", "air-cutter", "double-hit", "blizzard", "flash"],
      types: ["fire"],
    });

    const best = groupSection("Mejores ataques");
    const spam = groupSection("Ataques de spam");
    const status = groupSection("Cambios de estado");

    expect(namesIn(best)).toEqual(["Llamarada", "Ventisca"]);
    expect(namesIn(spam)).toEqual(["Aire Cortante", "Doble Golpe"]);
    expect(namesIn(status)).toEqual(["Destello"]);

    // Estado inicial: solo «Mejores ataques» abierto; las tarjetas de los otros
    // dos grupos permanecen en el DOM aunque sus <details> estén cerrados.
    const groups = [
      [best, "(2)", "Ordenados por potencia", true],
      [spam, "(2)", "Poco daño, mucha consistencia", false],
      [status, "(1)", "Sin daño directo", false],
    ] as const;
    for (const [section, count, subtitle, isOpen] of groups) {
      const heading = within(section).getAllByRole("heading")[0];
      const summary = heading.closest("summary") as HTMLElement | null;
      expect(summary).toBeTruthy();
      expect(summary?.parentElement?.tagName).toBe("DETAILS");
      expect(detailsIn(section).hasAttribute("open")).toBe(isOpen);
      expect(heading.nextElementSibling?.textContent).toBe(count);
      expect(within(summary!).getByText(subtitle)).toBeTruthy();
    }
  });

  it("colapsa y despliega los tres grupos con el botón global de la leyenda", () => {
    renderPanel({
      moves: ["Llamarada", "Aire Cortante", "Destello"],
      moveSlugs: ["fire-blast", "air-cutter", "flash"],
      types: ["fire"],
    });

    const details = [
      detailsIn(groupSection("Mejores ataques")),
      detailsIn(groupSection("Ataques de spam")),
      detailsIn(groupSection("Cambios de estado")),
    ];
    const openStates = () => details.map((group) => group.hasAttribute("open"));
    const toggle = screen.getByRole("button", { name: "Colapsar todo" });

    expect(openStates()).toEqual([true, false, false]);
    expect(toggle.getAttribute("aria-label")).toBe("Colapsar todo");
    expect(toggle.getAttribute("title")).toBe("Colapsar todo");
    expect(toggle.getAttribute("aria-pressed")).toBe("false");

    fireEvent.click(toggle);

    expect(openStates()).toEqual([false, false, false]);
    expect(toggle.getAttribute("aria-label")).toBe("Desplegar todo");
    expect(toggle.getAttribute("title")).toBe("Desplegar todo");
    expect(toggle.getAttribute("aria-pressed")).toBe("true");

    fireEvent.click(toggle);

    expect(openStates()).toEqual([true, true, true]);
    expect(toggle.getAttribute("aria-label")).toBe("Colapsar todo");
    expect(toggle.getAttribute("title")).toBe("Colapsar todo");
    expect(toggle.getAttribute("aria-pressed")).toBe("false");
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

  it("escala potencia y PP con el máximo real del Pokémon, sin suelos fijos", () => {
    renderPanel({
      // Aerochorro: potencia 100 y PP 5. Ácido: potencia 40 y PP 30 (spam).
      // Ningún movimiento supera 100 de potencia ni 30 PP.
      moves: ["Aerochorro", "Ácido"],
      types: [],
    });

    const aerochorro = cardByText("Aerochorro");
    const acido = cardByText("Ácido");
    expect(statValue(aerochorro, "Potencia")).toBe("100");
    expect(statValue(acido, "PP")).toBe("30");

    // Barras en orden: potencia, precisión y PP.
    const aeroBars = decorativeBars(aerochorro).map(
      (bar) => (bar.firstElementChild as HTMLElement).style.width
    );
    const acidoBars = decorativeBars(acido).map(
      (bar) => (bar.firstElementChild as HTMLElement).style.width
    );
    expect(aeroBars[0]).toBe("100%");
    expect(acidoBars[2]).toBe("100%");
    // Con los antiguos suelos (120 y 40) darían 83.333…% y 75%.
    expect(aeroBars[0]).not.toBe("83.33333333333334%");
    expect(acidoBars[2]).not.toBe("75%");

    const toggle = screen.getByRole("button", {
      name: "Alternar entre barras y anillos de progreso",
    });
    fireEvent.click(toggle);

    const aeroRings = ringBackgrounds(aerochorro);
    const acidoRings = ringBackgrounds(acido);
    expect(aeroRings[0]).toContain("0% 100%");
    expect(acidoRings[2]).toContain("0% 100%");
    expect(aeroRings[0]).not.toContain("83.3333");
    expect(acidoRings[2]).not.toContain("75%");
  });

  it("explica potencia, precisión y PP en popovers al enfocar o pasar el ratón", () => {
    renderPanel({ moves: ["Llamarada"], moveSlugs: ["fire-blast"], types: ["fire"] });

    const card = cardWithName("Llamarada");
    const hints = [
      ["Potencia", "Daño base del movimiento, antes de aplicar estadísticas.", "hover"],
      ["Precisión", "Probabilidad de acertar al objetivo.", "focus"],
      ["PP", "Veces que puede usarse el movimiento antes de agotarse.", "hover"],
    ] as const;

    for (const [label, hint, action] of hints) {
      const trigger = within(card).getByRole("button", { name: label });
      if (action === "focus") fireEvent.focus(trigger);
      else fireEvent.mouseOver(trigger);

      const tooltip = screen.getAllByRole("tooltip").at(-1);
      expect(tooltip).toBeTruthy();
      expect(tooltip?.textContent).toContain(label);
      expect(tooltip?.textContent).toContain(hint);
      expect(trigger.getAttribute("aria-describedby")).toBe(tooltip?.id);

      if (action === "focus") fireEvent.blur(trigger);
      else fireEvent.mouseOut(trigger);
    }
  });

  it("alterna entre barras y anillos de progreso con aria-pressed", () => {
    renderPanel({ moves: ["Llamarada"], moveSlugs: ["fire-blast"], types: ["fire"] });

    const toggle = screen.getByRole("button", {
      name: "Alternar entre barras y anillos de progreso",
    });
    expect(toggle.getAttribute("aria-pressed")).toBe("false");
    expect(toggle.getAttribute("title")).toBe("Ver como anillos de progreso");
    const barIcon = toggle.querySelector("svg");
    expect(barIcon).toBeTruthy();

    const card = cardWithName("Llamarada");
    const grid = card.closest(".moves-grid") as HTMLElement;
    expect(grid.getAttribute("data-variant")).toBe("bar");
    expect(grid.className).toContain("flex-wrap");
    expect(grid.className).toContain("justify-center");
    expect(decorativeBars(card)).toHaveLength(3);
    expect(card.querySelectorAll("div.relative.h-10.w-10")).toHaveLength(0);

    fireEvent.click(toggle);
    expect(grid.getAttribute("data-variant")).toBe("ring");
    expect(grid.className).toContain("flex-wrap");
    expect(grid.className).toContain("justify-center");

    expect(toggle.getAttribute("aria-pressed")).toBe("true");
    expect(toggle.getAttribute("title")).toBe("Ver como barras de progreso");
    expect(toggle.querySelector("svg")).toBeTruthy();
    expect(toggle.querySelector("svg")).not.toBe(barIcon);
    expect(decorativeBars(card)).toHaveLength(0);
    const rings = card.querySelectorAll<HTMLElement>("div.relative.h-10.w-10");
    expect(rings).toHaveLength(3);
    expect(Array.from(rings).map((ring) => ring.textContent?.trim())).toEqual([
      "110",
      "85%",
      "5",
    ]);

    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-pressed")).toBe("false");
    expect(grid.getAttribute("data-variant")).toBe("bar");
    expect(grid.className).toContain("flex-wrap");
    expect(grid.className).toContain("justify-center");
    expect(decorativeBars(card)).toHaveLength(3);
    expect(card.querySelectorAll("div.relative.h-10.w-10")).toHaveLength(0);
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
    expect(tooltip.querySelector("table")).toBeNull();
    expect(button.getAttribute("aria-describedby")).toBe(tooltip.id);
  });
});
