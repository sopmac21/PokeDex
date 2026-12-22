import { ChevronLeft, ChevronRight, Search, SearchX, Star, TriangleAlert } from "lucide-react";
import { useId, useRef, type KeyboardEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { POKEMON_TYPES, type PokemonType } from "@/data/pokemon";
import { POKEMON_PAGE_SIZE, type PokemonListEntry } from "@/lib/pokeapi";
import { TYPE_LABELS, formatNumber, type PokedexFilters, type SortKey } from "@/lib/pokedex";
import { cn } from "@/lib/utils";

import { PokemonSprite } from "./PokemonSprite";
import { TypeBadge } from "./TypeBadge";

export type DataStatus = "loading" | "error" | "ready";

interface PokemonListProps {
  status: DataStatus;
  items: readonly PokemonListEntry[];
  totalCount: number;
  page: number;
  pageCount: number;
  selectedId: number | null;
  favorites: ReadonlySet<number>;
  filters: PokedexFilters;
  hasActiveFilters: boolean;
  onQueryChange: (query: string) => void;
  onTypeChange: (type: PokemonType | null) => void;
  onSortChange: (sort: SortKey) => void;
  onFavoritesOnlyChange: (value: boolean) => void;
  onClearFilters: () => void;
  onSelect: (id: number) => void;
  onPageChange: (page: number) => void;
  onToggleFavorite: (id: number) => void;
  onRetry: () => void;
}

const ALL_TYPES = "all";

export function PokemonList({
  status,
  items,
  totalCount,
  page,
  pageCount,
  selectedId,
  favorites,
  filters,
  hasActiveFilters,
  onQueryChange,
  onTypeChange,
  onSortChange,
  onFavoritesOnlyChange,
  onClearFilters,
  onSelect,
  onPageChange,
  onToggleFavorite,
  onRetry,
}: PokemonListProps) {
  const searchId = useId();
  const typeId = useId();
  const sortId = useId();
  const listRef = useRef<HTMLUListElement>(null);
  const disabled = status !== "ready";

  function handleListKeyDown(event: KeyboardEvent<HTMLUListElement>) {
    const keys = ["ArrowDown", "ArrowUp", "Home", "End"];
    if (!keys.includes(event.key)) return;
    const rows = Array.from(
      listRef.current?.querySelectorAll<HTMLButtonElement>("button[data-row]") ?? [],
    );
    if (rows.length === 0) return;
    const active = document.activeElement?.closest("li")?.querySelector("button[data-row]");
    const current = rows.findIndex((row) => row === active);
    let next = current;
    if (event.key === "ArrowDown") next = Math.min(rows.length - 1, current + 1);
    if (event.key === "ArrowUp") next = Math.max(0, current - 1);
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = rows.length - 1;
    event.preventDefault();
    rows[next]?.focus();
  }

  return (
    <section
      aria-label="Lista de Pokémon"
      className="flex min-h-0 flex-1 flex-col rounded-xl bg-background text-foreground shadow-screen"
    >
      <div className="grid gap-3 border-b border-border p-3 sm:p-4">
        <div className="grid gap-1.5">
          <Label htmlFor={searchId}>Buscar por nome ou número</Label>
          <div className="relative">
            <Search
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              id={searchId}
              type="search"
              inputMode="search"
              autoComplete="off"
              placeholder="Ex.: Pikachu ou 25"
              value={filters.query}
              disabled={disabled}
              onChange={(event) => onQueryChange(event.target.value)}
              className="h-10 bg-card pl-9"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="grid min-w-0 gap-1.5">
            <Label htmlFor={typeId}>Tipo</Label>
            <Select
              value={filters.type ?? ALL_TYPES}
              disabled={disabled}
              onValueChange={(value) =>
                onTypeChange(value === ALL_TYPES ? null : (value as PokemonType))
              }
            >
              <SelectTrigger id={typeId} className="h-10 bg-card">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_TYPES}>Todos os tipos</SelectItem>
                {POKEMON_TYPES.map((type) => (
                  <SelectItem key={type} value={type}>
                    {TYPE_LABELS[type]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid min-w-0 gap-1.5">
            <Label htmlFor={sortId}>Ordenar por</Label>
            <Select
              value={filters.sort}
              disabled={disabled}
              onValueChange={(value) => onSortChange(value === "name" ? "name" : "number")}
            >
              <SelectTrigger id={sortId} className="h-10 bg-card">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="number">Número</SelectItem>
                <SelectItem value="name">Nome (A–Z)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button
            type="button"
            variant={filters.favoritesOnly ? "default" : "outline"}
            size="sm"
            aria-pressed={filters.favoritesOnly}
            disabled={disabled}
            onClick={() => onFavoritesOnlyChange(!filters.favoritesOnly)}
            className="h-9"
          >
            <Star className={cn(filters.favoritesOnly && "fill-favorite text-favorite")} />
            Só favoritos
          </Button>
          <p role="status" className="text-sm text-muted-foreground">
            {status === "ready"
              ? `${totalCount === 0 ? 0 : (page - 1) * POKEMON_PAGE_SIZE + 1}–${Math.min(page * POKEMON_PAGE_SIZE, totalCount)} de ${totalCount} registros`
              : status === "loading"
                ? "Lendo registros…"
                : "Registros indisponíveis"}
          </p>
        </div>
      </div>

      <div className="min-h-0 flex-1 lg:overflow-y-auto">
        {status === "loading" && (
          <ul aria-hidden className="grid gap-2 p-3 sm:p-4">
            {Array.from({ length: 8 }, (_, index) => (
              <li
                key={index}
                className="flex items-center gap-3 rounded-lg border border-border p-2"
              >
                <Skeleton className="size-11 shrink-0 rounded-md bg-muted" />
                <div className="grid flex-1 gap-2">
                  <Skeleton className="h-3 w-16 bg-muted" />
                  <Skeleton className="h-4 w-32 bg-muted" />
                </div>
              </li>
            ))}
          </ul>
        )}

        {status === "error" && (
          <div role="alert" className="grid justify-items-center gap-3 px-6 py-12 text-center">
            <TriangleAlert aria-hidden className="size-10 text-destructive" />
            <h3 className="font-display text-lg font-semibold">Não foi possível ler os dados</h3>
            <p className="max-w-xs text-sm text-muted-foreground">
              A Pokédex não conseguiu carregar os registros. Tente novamente.
            </p>
            <Button type="button" onClick={onRetry}>
              Tentar novamente
            </Button>
          </div>
        )}

        {status === "ready" && items.length === 0 && (
          <div className="grid justify-items-center gap-3 px-6 py-12 text-center">
            <SearchX aria-hidden className="size-10 text-muted-foreground" />
            <h3 className="font-display text-lg font-semibold">Nenhum Pokémon encontrado</h3>
            <p className="max-w-xs text-sm text-muted-foreground">
              {filters.favoritesOnly && !filters.query && filters.type === null
                ? "Você ainda não marcou favoritos. Use a estrela ao lado de um Pokémon."
                : "Nenhum registro corresponde à busca e aos filtros atuais."}
            </p>
            {hasActiveFilters && (
              <Button type="button" variant="outline" onClick={onClearFilters}>
                Limpar busca e filtros
              </Button>
            )}
          </div>
        )}

        {status === "ready" && items.length > 0 && (
          <ul
            ref={listRef}
            aria-label="Resultados"
            onKeyDown={handleListKeyDown}
            className="grid gap-2 p-3 sm:p-4"
          >
            {items.map((pokemon) => {
              const selected = pokemon.id === selectedId;
              const favorite = favorites.has(pokemon.id);
              return (
                <li
                  key={pokemon.id}
                  className={cn(
                    "grid grid-cols-[minmax(0,1fr)_auto] items-center rounded-lg border transition-colors",
                    selected
                      ? "border-foreground bg-accent"
                      : "border-border bg-card hover:border-foreground/50",
                  )}
                >
                  <button
                    type="button"
                    data-row
                    aria-current={selected ? "true" : undefined}
                    onClick={() => onSelect(pokemon.id)}
                    className="focus-lcd flex min-w-0 cursor-pointer items-center gap-3 rounded-lg p-2 text-left"
                  >
                    <span className="grid size-11 shrink-0 place-items-center rounded-md bg-muted">
                      <PokemonSprite pokemon={pokemon} className="size-9" />
                    </span>
                    <span className="grid min-w-0 flex-1 gap-0.5">
                      <span className="font-display text-xs font-semibold text-muted-foreground tabular-nums">
                        {formatNumber(pokemon.id)}
                      </span>
                      <span className="truncate font-display text-base leading-tight font-semibold">
                        {pokemon.name}
                      </span>
                      <span className="mt-1 flex flex-wrap gap-1 min-[420px]:hidden">
                        {pokemon.types.map((type) => (
                          <TypeBadge key={type} type={type} size="sm" />
                        ))}
                      </span>
                    </span>
                    <span className="hidden shrink-0 flex-wrap justify-end gap-1 min-[420px]:flex">
                      {pokemon.types.map((type) => (
                        <TypeBadge key={type} type={type} size="sm" />
                      ))}
                    </span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={favorite}
                    aria-label={`Favoritar ${pokemon.name}`}
                    onClick={() => onToggleFavorite(pokemon.id)}
                    className="focus-lcd mr-1 grid size-11 shrink-0 cursor-pointer place-items-center rounded-lg hover:bg-foreground/10"
                  >
                    <Star
                      aria-hidden
                      className={cn(
                        "size-5",
                        favorite ? "fill-favorite text-foreground" : "text-muted-foreground",
                      )}
                    />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {status === "ready" && pageCount > 1 && (
        <nav
          aria-label="Paginação dos Pokémon"
          className="flex items-center justify-between gap-2 border-t border-border px-3 py-2 sm:px-4"
        >
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Página anterior"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
          >
            <ChevronLeft aria-hidden />
          </Button>
          <span className="text-sm tabular-nums" aria-live="polite">
            Página {page} de {pageCount}
          </span>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Próxima página"
            disabled={page >= pageCount}
            onClick={() => onPageChange(page + 1)}
          >
            <ChevronRight aria-hidden />
          </Button>
        </nav>
      )}
    </section>
  );
}
