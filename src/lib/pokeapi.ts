import type { Pokemon, PokemonType } from "@/data/pokemon";

export const POKEAPI_BASE_URL = "https://pokeapi.co/api/v2";
export const POKEMON_PAGE_SIZE = 20;

export interface PokemonIndexEntry {
  id: number;
  name: string;
}

export interface PokemonListEntry extends PokemonIndexEntry {
  types: readonly PokemonType[];
  imageUrl: string | null;
}

interface NamedResource {
  name: string;
  url: string;
}

interface PaginatedResponse {
  results: NamedResource[];
}

interface PokemonTypeResponse {
  pokemon: { pokemon: NamedResource }[];
}

interface PokemonResponse {
  id: number;
  name: string;
  height: number;
  weight: number;
  types: { type: { name: string } }[];
  abilities: { ability: { name: string } }[];
  stats: { base_stat: number; stat: { name: string } }[];
  sprites: {
    front_default: string | null;
    other?: { "official-artwork"?: { front_default: string | null } };
  };
}

interface SpeciesResponse {
  flavor_text_entries: {
    flavor_text: string;
    language: { name: string };
  }[];
}

const pokemonTypes = new Set<string>([
  "normal",
  "fire",
  "water",
  "electric",
  "grass",
  "ice",
  "fighting",
  "poison",
  "ground",
  "flying",
  "psychic",
  "bug",
  "rock",
  "ghost",
  "dragon",
  "dark",
  "steel",
  "fairy",
]);

async function request<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(`${POKEAPI_BASE_URL}${path}`, signal ? { signal } : undefined);
  if (!response.ok) {
    throw new Error(`PokeAPI respondeu ${response.status} ${response.statusText}`);
  }
  return (await response.json()) as T;
}

function resourceId(url: string): number | null {
  const match = url.match(/\/(?:pokemon|pokemon-species)\/(\d+)\/?$/);
  return match ? Number(match[1]) : null;
}

function displayName(name: string): string {
  return name
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function asPokemonType(name: string): PokemonType | null {
  return pokemonTypes.has(name) ? (name as PokemonType) : null;
}

function getImageUrl(pokemon: PokemonResponse): string | null {
  return (
    pokemon.sprites.other?.["official-artwork"]?.front_default ?? pokemon.sprites.front_default
  );
}

function mapListEntry(pokemon: PokemonResponse): PokemonListEntry {
  return {
    id: pokemon.id,
    name: displayName(pokemon.name),
    types: pokemon.types
      .map(({ type }) => asPokemonType(type.name))
      .filter((type): type is PokemonType => type !== null),
    imageUrl: getImageUrl(pokemon),
  };
}

function mapStats(stats: PokemonResponse["stats"]): Pokemon["stats"] {
  const values = new Map(stats.map(({ stat, base_stat }) => [stat.name, base_stat]));
  return {
    hp: values.get("hp") ?? 0,
    attack: values.get("attack") ?? 0,
    defense: values.get("defense") ?? 0,
    spAttack: values.get("special-attack") ?? 0,
    spDefense: values.get("special-defense") ?? 0,
    speed: values.get("speed") ?? 0,
  };
}

function mapDescription(species: SpeciesResponse): string {
  const entry =
    species.flavor_text_entries.find(({ language }) => language.name === "pt") ??
    species.flavor_text_entries.find(({ language }) => language.name === "en");
  return (
    entry?.flavor_text
      .replace(/[\n\f\r]+/g, " ")
      .replace(/\s+/g, " ")
      .trim() ?? ""
  );
}

export async function fetchPokemonIndex(signal?: AbortSignal): Promise<PokemonIndexEntry[]> {
  const response = await request<PaginatedResponse>("/pokemon-species?limit=2000", signal);
  return response.results
    .map(({ name, url }) => ({ id: resourceId(url), name: displayName(name) }))
    .filter((entry): entry is PokemonIndexEntry => entry.id !== null)
    .sort((a, b) => a.id - b.id);
}

export async function fetchPokemonTypeIds(
  type: PokemonType,
  signal?: AbortSignal,
): Promise<ReadonlySet<number>> {
  const response = await request<PokemonTypeResponse>(`/type/${type}`, signal);
  return new Set(
    response.pokemon
      .map(({ pokemon }) => resourceId(pokemon.url))
      .filter((id): id is number => id !== null),
  );
}

export async function fetchPokemonListEntry(
  id: number,
  signal?: AbortSignal,
): Promise<PokemonListEntry> {
  const pokemon = await request<PokemonResponse>(`/pokemon/${id}`, signal);
  return mapListEntry(pokemon);
}

export async function fetchPokemonDetails(id: number, signal?: AbortSignal): Promise<Pokemon> {
  const [pokemon, species] = await Promise.all([
    request<PokemonResponse>(`/pokemon/${id}`, signal),
    request<SpeciesResponse>(`/pokemon-species/${id}`, signal),
  ]);
  const listEntry = mapListEntry(pokemon);

  return {
    ...listEntry,
    heightM: pokemon.height / 10,
    weightKg: pokemon.weight / 10,
    abilities: pokemon.abilities.map(({ ability }) => displayName(ability.name)),
    description: mapDescription(species),
    stats: mapStats(pokemon.stats),
  };
}
