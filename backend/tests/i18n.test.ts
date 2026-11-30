import { describe, expect, it } from "vitest";
import {
  currentLanguage,
  localizedName,
  msg,
  normalizeLanguage,
  pickLocalized,
  withLanguage,
} from "../src/services/i18n";

const entries = [
  { language: { name: "fr" }, name: "Feu" },
  { language: { name: "en" }, name: "Fire" },
  { language: { name: "es" }, name: "Fuego" },
];

describe("normalizeLanguage", () => {
  it("acepta códigos y etiquetas del navegador", () => {
    expect(normalizeLanguage("es")).toBe("es");
    expect(normalizeLanguage("en-US")).toBe("en");
    expect(normalizeLanguage("es-CL")).toBe("es");
    expect(normalizeLanguage("fr")).toBe("es");
    expect(normalizeLanguage(undefined)).toBe("es");
  });
});

describe("pickLocalized", () => {
  it("elige el idioma pedido", () => {
    expect(pickLocalized(entries, "name", "es")).toBe("Fuego");
    expect(pickLocalized(entries, "name", "en")).toBe("Fire");
  });

  it("cae al inglés y luego al español cuando falta el idioma", () => {
    expect(pickLocalized(entries.slice(0, 1), "name", "es")).toBe("Feu");
    expect(pickLocalized(entries.slice(2), "name", "en")).toBe("Fuego");
  });

  it("devuelve undefined si no hay texto en ningún idioma", () => {
    expect(pickLocalized([], "name", "es")).toBeUndefined();
    expect(pickLocalized(undefined, "name", "es")).toBeUndefined();
  });
});

describe("contexto de idioma", () => {
  it("usa español fuera de una petición", () => {
    expect(currentLanguage()).toBe("es");
    expect(msg("Física")).toBe("Física");
  });

  it("aplica el idioma a nombres y textos propios dentro del contexto", () => {
    withLanguage("en", () => {
      expect(currentLanguage()).toBe("en");
      expect(msg("Física")).toBe("Physical");
      expect(localizedName("item", "fire-stone")).toBe("Fire Stone");
      expect(localizedName("type", "fire")).toBe("Fire");
    });
    expect(currentLanguage()).toBe("es");
  });

  it("conserva el texto original si no hay traducción", () => {
    withLanguage("en", () => {
      expect(msg("Texto sin traducir")).toBe("Texto sin traducir");
    });
  });
});
