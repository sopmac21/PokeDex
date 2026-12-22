import { afterEach, describe, expect, it, vi } from "vitest";

import {
  POKEAPI_BASE_URL,
  fetchPokemonDetails,
  fetchPokemonIndex,
  fetchPokemonTypeIds,
} from "@/lib/pokeapi";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("PokeAPI client", () => {
  it("loads and numbers the species index", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      Response.json({
        results: [
          { name: "pikachu", url: `${POKEAPI_BASE_URL}/pokemon-species/25/` },
          { name: "bulbasaur", url: `${POKEAPI_BASE_URL}/pokemon-species/1/` },
        ],
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(fetchPokemonIndex()).resolves.toEqual([
      { id: 1, name: "Bulbasaur" },
      { id: 25, name: "Pikachu" },
    ]);
    expect(fetchMock).toHaveBeenCalledWith(
      `${POKEAPI_BASE_URL}/pokemon-species?limit=2000`,
      undefined,
    );
  });

  it("loads all IDs associated with a type", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        Response.json({
          pokemon: [
            { pokemon: { name: "charmander", url: `${POKEAPI_BASE_URL}/pokemon/4/` } },
            { pokemon: { name: "charizard", url: `${POKEAPI_BASE_URL}/pokemon/6/` } },
          ],
        }),
      ),
    );

    await expect(fetchPokemonTypeIds("fire")).resolves.toEqual(new Set([4, 6]));
  });

  it("maps API measurements, abilities, stats, image, and Portuguese description", async () => {
    const pokemon = {
      id: 4,
      name: "charmander",
      height: 6,
      weight: 85,
      types: [{ type: { name: "fire" } }],
      abilities: [{ ability: { name: "solar-power" } }],
      stats: [
        { base_stat: 39, stat: { name: "hp" } },
        { base_stat: 52, stat: { name: "attack" } },
        { base_stat: 43, stat: { name: "defense" } },
        { base_stat: 60, stat: { name: "special-attack" } },
        { base_stat: 50, stat: { name: "special-defense" } },
        { base_stat: 65, stat: { name: "speed" } },
      ],
      sprites: {
        front_default: "https://example.test/charmander.png",
        other: { "official-artwork": { front_default: "https://example.test/art.png" } },
      },
    };
    const species = {
      flavor_text_entries: [
        { flavor_text: "A lizard.", language: { name: "en" } },
        { flavor_text: "Um lagarto.\n", language: { name: "pt" } },
      ],
    };
    vi.stubGlobal(
      "fetch",
      vi.fn((input: string | URL | Request) =>
        Promise.resolve(Response.json(String(input).endsWith("/pokemon/4") ? pokemon : species)),
      ),
    );

    await expect(fetchPokemonDetails(4)).resolves.toMatchObject({
      id: 4,
      name: "Charmander",
      types: ["fire"],
      imageUrl: "https://example.test/art.png",
      heightM: 0.6,
      weightKg: 8.5,
      abilities: ["Solar Power"],
      description: "Um lagarto.",
      stats: { hp: 39, attack: 52, defense: 43, spAttack: 60, spDefense: 50, speed: 65 },
    });
  });

  it("surfaces HTTP errors so the UI can show a retry state", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 503 })));

    await expect(fetchPokemonIndex()).rejects.toThrow("PokeAPI respondeu 503");
  });
});
