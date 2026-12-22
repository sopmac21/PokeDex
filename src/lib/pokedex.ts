import type { Pokemon, PokemonStats, PokemonType } from "@/data/pokemon";

export const TYPE_LABELS: Record<PokemonType, string> = {
  normal: "Normal",
  fire: "Fogo",
  water: "Água",
  electric: "Elétrico",
  grass: "Planta",
  ice: "Gelo",
  fighting: "Lutador",
  poison: "Venenoso",
  ground: "Terra",
  flying: "Voador",
  psychic: "Psíquico",
  bug: "Inseto",
  rock: "Pedra",
  ghost: "Fantasma",
  dragon: "Dragão",
  dark: "Sombrio",
  steel: "Aço",
  fairy: "Fada",
};

export const STAT_LABELS: Record<keyof PokemonStats, string> = {
  hp: "PS",
  attack: "Ataque",
  defense: "Defesa",
  spAttack: "At. Esp.",
  spDefense: "Def. Esp.",
  speed: "Velocidade",
};

export const STAT_KEYS = Object.keys(STAT_LABELS) as (keyof PokemonStats)[];
export const STAT_MAX = 255;

export type SortKey = "number" | "name";

export interface PokedexFilters {
  query: string;
  type: PokemonType | null;
  sort: SortKey;
  favoritesOnly: boolean;
}

export interface PokedexEntry {
  id: number;
  name: string;
  types?: readonly PokemonType[];
}

export function formatNumber(id: number): string {
  return `#${String(id).padStart(4, "0")}`;
}

/** 0.7 -> "0,7" */
export function formatDecimal(value: number): string {
  return value.toFixed(1).replace(".", ",");
}

function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

/** Busca por nome (parcial, sem acentos) ou por número ("25", "#025", "0025"). */
export function matchesQuery(pokemon: Pick<Pokemon, "id" | "name">, query: string): boolean {
  const q = normalize(query);
  if (q === "") return true;
  if (normalize(pokemon.name).includes(q)) return true;
  const digits = q.replace(/^#/, "");
  if (/^\d+$/.test(digits)) {
    const number = digits.replace(/^0+/, "");
    return number === "" || String(pokemon.id).startsWith(number);
  }
  return false;
}

export function filterAndSort<T extends PokedexEntry>(
  list: readonly T[],
  filters: PokedexFilters,
  favorites: ReadonlySet<number>,
  typeIds?: ReadonlySet<number>,
): T[] {
  const result = list.filter(
    (p) =>
      matchesQuery(p, filters.query) &&
      (filters.type === null ||
        (typeIds ? typeIds.has(p.id) : p.types?.includes(filters.type) === true)) &&
      (!filters.favoritesOnly || favorites.has(p.id)),
  );
  return result.sort((a, b) =>
    filters.sort === "name" ? a.name.localeCompare(b.name, "pt-BR") : a.id - b.id,
  );
}

/** Anterior e próximo dentro da lista informada (sem dar a volta). */
export function getNeighbors<T extends Pick<Pokemon, "id">>(
  list: readonly T[],
  id: number | null,
): { previous: T | null; next: T | null } {
  const index = id === null ? -1 : list.findIndex((p) => p.id === id);
  if (index === -1) return { previous: null, next: null };
  return { previous: list[index - 1] ?? null, next: list[index + 1] ?? null };
}

export function statTotal(stats: PokemonStats): number {
  return STAT_KEYS.reduce((sum, key) => sum + stats[key], 0);
}
