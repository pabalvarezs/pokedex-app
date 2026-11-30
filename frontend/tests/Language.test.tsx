import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LanguageProvider, normalizeLanguage, useLanguage } from "../src/i18n";
import { getRuntimeLanguage, setRuntimeLanguage, translate } from "../src/i18n/runtime";
import { setApiLanguage } from "../src/services/api";

function wrapper({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={new QueryClient()}>
      <LanguageProvider>{children}</LanguageProvider>
    </QueryClientProvider>
  );
}

describe("normalizeLanguage", () => {
  it("reconoce inglés y agrupa el resto en español", () => {
    expect(normalizeLanguage("en-US")).toBe("en");
    expect(normalizeLanguage("en")).toBe("en");
    expect(normalizeLanguage("es-CL")).toBe("es");
    expect(normalizeLanguage("fr-FR")).toBe("es");
    expect(normalizeLanguage(undefined)).toBe("es");
  });
});

describe("LanguageProvider", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
    setRuntimeLanguage("es");
    setApiLanguage("es");
    document.documentElement.lang = "es";
  });

  it("usa español por defecto y traduce nombres de PokéAPI", async () => {
    const spy = vi.spyOn(window.navigator, "language", "get").mockReturnValue("es-CL");
    const { result } = renderHook(() => useLanguage(), { wrapper });
    spy.mockRestore();
    expect(result.current.language).toBe("es");
    expect(result.current.locale).toBe("es-CL");
    expect(result.current.t("Texto sin traducir")).toBe("Texto sin traducir");
    await waitFor(() => {
      expect(result.current.localizedName("item", "fire-stone")).toBe("Piedra Fuego");
    });
  });

  it("traduce nombres de forma que la API solo publica en inglés", async () => {
    const spy = vi.spyOn(window.navigator, "language", "get").mockReturnValue("es-CL");
    const { result } = renderHook(() => useLanguage(), { wrapper });
    spy.mockRestore();

    await waitFor(() => {
      expect(result.current.localizedName("pokemon", "miraidon-low-power-mode")).toBe(
        "Miraidon modo limitado"
      );
    });
    act(() => result.current.setLanguage("en"));
    await waitFor(() => {
      expect(result.current.localizedName("pokemon", "miraidon-low-power-mode")).toBe(
        "Miraidon Low-Power Mode"
      );
    });
  });

  it("guarda la preferencia y la aplica al documento", () => {
    const { result } = renderHook(() => useLanguage(), { wrapper });
    act(() => result.current.setLanguage("en"));
    expect(result.current.language).toBe("en");
    expect(localStorage.getItem("pokedex_lang")).toBe("en");
    expect(document.documentElement.lang).toBe("en");
    expect(getRuntimeLanguage()).toBe("en");
    expect(translate("Texto sin traducir")).toBe("Texto sin traducir");
  });

  it("recupera la preferencia guardada", () => {
    localStorage.setItem("pokedex_lang", "en");
    const { result } = renderHook(() => useLanguage(), { wrapper });
    expect(result.current.language).toBe("en");
  });

  it("detecta el idioma del navegador cuando no hay preferencia", () => {
    const spy = vi.spyOn(window.navigator, "language", "get").mockReturnValue("en-US");
    const { result } = renderHook(() => useLanguage(), { wrapper });
    expect(result.current.language).toBe("en");
    spy.mockRestore();
  });
});
