import { describe, expect, it } from "vitest";

import { POKEMON, POKEMON_TYPES } from "@/data/pokemon";
import { filterAndSort, getNeighbors, type PokedexFilters } from "@/lib/pokedex";

const base: PokedexFilters = { query: "", type: null, sort: "number", favoritesOnly: false };
const names = (filters: Partial<PokedexFilters>, favorites: number[] = []) =>
  filterAndSort(POKEMON, { ...base, ...filters }, new Set(favorites)).map((p) => p.name);

describe("Pokédex", () => {
  it("busca por nome, ignorando maiúsculas", () => {
    expect(names({ query: "PIKA" })).toEqual(["Pikachu"]);
  });

  it("busca por número, com ou sem # e zeros à esquerda", () => {
    expect(names({ query: "25" })).toEqual(["Pikachu"]);
    expect(names({ query: "#0025" })).toEqual(["Pikachu"]);
  });

  it("filtra por tipo, incluindo o tipo secundário", () => {
    expect(names({ type: "ice" })).toEqual(["Lapras", "Glaceon"]);
  });

  it("ordena por número ou por nome", () => {
    expect(names({ type: "fire" })).toEqual(["Charmander", "Charizard", "Arcanine", "Chandelure"]);
    expect(names({ type: "fire", sort: "name" })).toEqual([
      "Arcanine",
      "Chandelure",
      "Charizard",
      "Charmander",
    ]);
  });

  it("mostra só os favoritos quando pedido", () => {
    expect(names({ favoritesOnly: true }, [150, 1])).toEqual(["Bulbasaur", "Mewtwo"]);
    expect(names({ favoritesOnly: true })).toEqual([]);
  });

  it("navega para o anterior e o próximo sem passar das pontas", () => {
    const fire = filterAndSort(POKEMON, { ...base, type: "fire" }, new Set());
    expect(getNeighbors(fire, 6)).toMatchObject({
      previous: { name: "Charmander" },
      next: { name: "Arcanine" },
    });
    expect(getNeighbors(fire, 4).previous).toBeNull();
    expect(getNeighbors(fire, 609).next).toBeNull();
  });

  it("tem dados simulados para todos os tipos", () => {
    for (const type of POKEMON_TYPES) {
      expect(names({ type }).length).toBeGreaterThan(0);
    }
  });
});
