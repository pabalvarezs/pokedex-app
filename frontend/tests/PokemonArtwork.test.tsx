import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import PokemonArtwork from "../src/components/PokemonArtwork";
import {
  artworkCandidates,
  artworkFit,
  hasAnimation,
  resolveArtwork,
  type ArtworkPokemon,
} from "../src/utils/artwork";

const LOCAL_10270 = "/pokemon/10270.webp";
const WEBP = "https://example.com/gen9/6.webp";
const OFFICIAL = "https://example.com/official/6.png";
const BASE = "https://example.com/official/25.png";
const SHOWDOWN_GIF = "https://play.pokemonshowdown.com/sprites/ani/charizard.gif";
const SHOWDOWN_SPRITE = "https://example.com/showdown/charizard.png";

/** Id 6 no tiene asset local: permite comprobar el orden del resolvedor. */
function form(overrides: Partial<ArtworkPokemon> = {}): ArtworkPokemon {
  return { id: 6, name: "forma-rara", sprites: {}, ...overrides };
}

function heroWithWebp(): ArtworkPokemon {
  return form({
    sprites: {
      other: { "official-artwork": { front_default: OFFICIAL } },
      versions: {
        "generation-ix": { "scarlet-violet": { front_default: WEBP } },
      },
    },
  });
}

describe("resolución centralizada de imágenes", () => {
  afterEach(() => {
    cleanup();
  });

  it("prioriza el WebP de generación IX como último recurso en la ficha", () => {
    const pokemon = form({
      sprites: {
        front_default: null,
        other: { "official-artwork": { front_default: null } },
        versions: {
          "generation-ix": { "scarlet-violet": { front_default: WEBP } },
        },
      },
    });

    expect(resolveArtwork(pokemon)).toBe(WEBP);
    expect(artworkCandidates(pokemon)).toEqual([
      { url: WEBP, source: "gen-ix", isBaseForm: false },
    ]);

    render(
      <PokemonArtwork id={pokemon.id} name="forma-rara" pokemon={pokemon} />
    );

    expect(screen.getByAltText("forma-rara").getAttribute("src")).toBe(WEBP);
  });

  it("deduplica URLs y no inventa un artwork por ID cuando la ficha no lo trae", () => {
    const sinImagenes = form({
      sprites: {
        front_default: null,
        other: { "official-artwork": { front_default: null } },
      },
    });
    expect(artworkCandidates(sinImagenes)).toEqual([]);
    expect(resolveArtwork(sinImagenes)).toBeNull();

    const repetido = form({
      sprites: {
        front_default: OFFICIAL,
        other: { "official-artwork": { front_default: OFFICIAL } },
      },
    });
    expect(artworkCandidates(repetido).map((candidate) => candidate.url)).toEqual([
      OFFICIAL,
    ]);
  });

  it("muestra el placeholder compartido cuando no hay ninguna imagen", () => {
    const pokemon = form();

    render(
      <PokemonArtwork id={pokemon.id} name="forma-rara" pokemon={pokemon} />
    );

    expect(
      screen.getByRole("img", {
        name: "Ilustración no disponible de forma-rara",
      })
    ).toBeTruthy();
    expect(screen.queryByAltText("forma-rara")).toBeNull();
  });

  it("muestra la leyenda al usar arte de la especie base", () => {
    const pokemon = form({ speciesId: 25, sprites: {}, baseArtwork: BASE });

    expect(artworkCandidates(pokemon)[0]).toMatchObject({
      url: BASE,
      source: "base-form",
      isBaseForm: true,
    });

    render(
      <PokemonArtwork id={pokemon.id} name="forma-rara" pokemon={pokemon} />
    );

    expect(screen.getByAltText("forma-rara").getAttribute("src")).toBe(BASE);
    expect(screen.getByText("Arte de la forma base")).toBeTruthy();
  });

  it("avanza al WebP cuando falla el primer candidato", () => {
    const pokemon = form({
      sprites: {
        front_default: OFFICIAL,
        versions: {
          "generation-ix": { "scarlet-violet": { front_default: WEBP } },
        },
      },
    });

    render(
      <PokemonArtwork id={pokemon.id} name="forma-rara" pokemon={pokemon} />
    );

    expect(screen.getByAltText("forma-rara").getAttribute("src")).toBe(OFFICIAL);
    fireEvent.error(screen.getByAltText("forma-rara"));

    expect(screen.getByAltText("forma-rara").getAttribute("src")).toBe(WEBP);
  });

  it("resolver prioriza el asset local para el id 10270", () => {
    const pokemon = form({
      id: 10270,
      slug: "miraidon-aquatic-mode",
      sprites: {
        other: { "official-artwork": { front_default: OFFICIAL } },
        versions: {
          "generation-ix": { "scarlet-violet": { front_default: WEBP } },
        },
      },
    });

    // Ni la animación ni el artwork oficial desplazan al asset servido desde public/.
    expect(
      artworkCandidates(pokemon, { mode: "thumbnail", animate: true })[0]
    ).toEqual({ url: LOCAL_10270, source: "local", isBaseForm: false });
    expect(resolveArtwork(pokemon, { mode: "hero", animate: true })).toBe(
      LOCAL_10270
    );

    render(
      <PokemonArtwork
        id={pokemon.id}
        name="forma-rara"
        pokemon={pokemon}
        slug="miraidon-aquatic-mode"
        mode="thumbnail"
        animate
      />
    );

    expect(screen.getByAltText("forma-rara").getAttribute("src")).toBe(
      LOCAL_10270
    );
  });

  it("mode=thumbnail con animate usa el GIF de Showdown cuando hay slug", () => {
    const pokemon = form({
      slug: "charizard",
      sprites: {
        other: { showdown: { front_default: SHOWDOWN_SPRITE } },
      },
    });
    const options = { mode: "thumbnail" as const, animate: true };

    expect(artworkCandidates(pokemon, options)[0]).toEqual({
      url: SHOWDOWN_GIF,
      source: "animated",
      isBaseForm: false,
    });
    // La miniatura nunca arrastra el WebP pesado de 512 px.
    expect(artworkCandidates(pokemon, options).some((c) => c.url === WEBP)).toBe(
      false
    );

    render(
      <PokemonArtwork
        id={pokemon.id}
        name="forma-rara"
        pokemon={pokemon}
        slug="charizard"
        mode="thumbnail"
        animate
      />
    );
    expect(screen.getByAltText("forma-rara").getAttribute("src")).toBe(
      SHOWDOWN_GIF
    );
    cleanup();

    // Sin slug no se inventa la URL del GIF.
    const sinSlug = form({ sprites: {} });
    expect(
      artworkCandidates(sinSlug, options).some(
        (candidate) => candidate.source === "animated"
      )
    ).toBe(false);
  });

  it("mode=hero no carga el WebP pesado por defecto y sí con animate", () => {
    const pokemon = heroWithWebp();
    const estaticos = artworkCandidates(pokemon);

    expect(resolveArtwork(pokemon)).toBe(OFFICIAL);
    expect(estaticos[estaticos.length - 1]).toEqual({
      url: WEBP,
      source: "gen-ix",
      isBaseForm: false,
    });

    render(
      <PokemonArtwork id={pokemon.id} name="forma-rara" pokemon={pokemon} />
    );
    expect(screen.getByAltText("forma-rara").getAttribute("src")).toBe(OFFICIAL);
    cleanup();

    const animados = artworkCandidates(pokemon, { mode: "hero", animate: true });
    expect(animados[0]).toEqual({
      url: WEBP,
      source: "gen-ix",
      isBaseForm: false,
    });

    render(
      <PokemonArtwork
        id={pokemon.id}
        name="forma-rara"
        pokemon={pokemon}
        mode="hero"
        animate
      />
    );
    expect(screen.getByAltText("forma-rara").getAttribute("src")).toBe(WEBP);
  });
});

describe("hasAnimation", () => {
  it("cuenta el WebP de Escarlata/Púrpura presente en los sprites", () => {
    expect(hasAnimation(heroWithWebp())).toBe(true);
    expect(
      hasAnimation(
        form({
          sprites: {
            versions: {
              "generation-ix": { "scarlet-violet": { front_shiny: WEBP } },
            },
          },
        })
      )
    ).toBe(true);
  });

  it("no cuenta Showdown ni la generación V cuando no hay WebP", () => {
    const pokemon = form({
      slug: "charizard",
      sprites: {
        other: { showdown: { front_default: SHOWDOWN_SPRITE } },
        versions: {
          "generation-v": {
            "black-white": { animated: { front_default: SHOWDOWN_SPRITE } },
          },
        },
      },
    });

    expect(hasAnimation(pokemon)).toBe(false);
  });

  it("cuenta el asset local animado del manifest para el id 10270", () => {
    expect(hasAnimation(form({ id: 10270, slug: "miraidon-aquatic-mode" }))).toBe(
      true
    );
  });
});

describe("artworkFit", () => {
  afterEach(() => {
    cleanup();
  });

  it("amplía el #6 hasta el fill máximo medido", () => {
    const fit = artworkFit(6);

    expect(fit).not.toBeNull();
    expect(fit!.scale).toBeGreaterThan(1);
    expect(fit!.unionFill).toBeLessThanOrEqual(0.92);
  });

  it("deja el #25 casi a escala 1: ya ocupa cerca del 80% del frame", () => {
    const fit = artworkFit(25);

    expect(fit).not.toBeNull();
    expect(fit!.scale).toBeGreaterThanOrEqual(0.9);
    expect(fit!.scale).toBeLessThanOrEqual(1.1);
  });

  it("devuelve null para un id sin medida", () => {
    expect(artworkFit(999999)).toBeNull();
  });

  it("aplica translate y scale al <img> cuando se pasa fit", () => {
    const fit = artworkFit(6)!;

    render(
      <PokemonArtwork
        id={6}
        name="forma-rara"
        pokemon={form({ sprites: { front_default: OFFICIAL } })}
        fit={fit}
      />
    );

    const img = screen.getByAltText("forma-rara");
    expect(img.style.transform).toContain("translate(");
    expect(img.style.transform).toContain("scale(");
    expect(img.style.transform).toContain(`scale(${fit.scale})`);
    expect(img.style.transformOrigin).toBe("center");
  });

  it("no aplica ningún transform sin fit", () => {
    render(
      <PokemonArtwork
        id={6}
        name="forma-rara"
        pokemon={form({ sprites: { front_default: OFFICIAL } })}
      />
    );

    const img = screen.getByAltText("forma-rara");
    expect(img.style.transform).toBe("");
    expect(img.getAttribute("style") ?? "").not.toContain("transform");
  });
});
