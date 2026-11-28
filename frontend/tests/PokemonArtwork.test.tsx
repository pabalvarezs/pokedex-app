import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import PokemonArtwork from "../src/components/PokemonArtwork";
import {
  artworkCandidates,
  resolveArtwork,
  type ArtworkPokemon,
} from "../src/utils/artwork";

const WEBP = "https://example.com/gen9/10270.webp";
const OFFICIAL = "https://example.com/official/10270.png";
const BASE = "https://example.com/official/25.png";

function form(overrides: Partial<ArtworkPokemon> = {}): ArtworkPokemon {
  return { id: 10270, name: "forma-rara", sprites: {}, ...overrides };
}

describe("resolución centralizada de imágenes", () => {
  afterEach(() => {
    cleanup();
  });

  it("prioriza el WebP de generación IX cuando no hay artwork oficial", () => {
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

    fireEvent.error(screen.getByAltText("forma-rara"));

    expect(screen.getByAltText("forma-rara").getAttribute("src")).toBe(WEBP);
  });
});
