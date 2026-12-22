import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, RotateCw, Star } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { PokemonDetail } from "@/components/pokedex/PokemonDetail";
import { PokemonList, type DataStatus } from "@/components/pokedex/PokemonList";
import { POKEMON_TYPES, type PokemonType } from "@/data/pokemon";
import { filterAndSort, getNeighbors, type PokedexFilters, type SortKey } from "@/lib/pokedex";
import {
  POKEMON_PAGE_SIZE,
  fetchPokemonDetails,
  fetchPokemonIndex,
  fetchPokemonListEntry,
  fetchPokemonTypeIds,
} from "@/lib/pokeapi";
import { cn } from "@/lib/utils";

interface PokedexSearch {
  q?: string;
  type?: PokemonType;
  sort?: "name";
  fav?: true;
  id?: number;
  page?: number;
}

function validateSearch(search: Record<string, unknown>): PokedexSearch {
  const out: PokedexSearch = {};
  const rawQuery = search["q"];
  const query =
    typeof rawQuery === "string" ? rawQuery : typeof rawQuery === "number" ? String(rawQuery) : "";
  if (query !== "") out.q = query.slice(0, 40);
  const type = POKEMON_TYPES.find((candidate) => candidate === search["type"]);
  if (type) out.type = type;
  if (search["sort"] === "name") out.sort = "name";
  if (search["fav"] === true) out.fav = true;
  const id = Number(search["id"]);
  if (Number.isInteger(id) && id > 0) out.id = id;
  const page = Number(search["page"]);
  if (Number.isInteger(page) && page > 1) out.page = page;
  return out;
}

export const Route = createFileRoute("/")({
  validateSearch,
  head: () => ({
    meta: [
      { title: "Pokédex interativa — busca, filtros e favoritos" },
      {
        name: "description",
        content:
          "Pokédex interativa com visual clássico: busque por nome ou número, filtre por tipo, ordene, navegue entre Pokémon e marque seus favoritos.",
      },
      { property: "og:title", content: "Pokédex interativa — busca, filtros e favoritos" },
      {
        property: "og:description",
        content:
          "Explore Pokémon em uma Pokédex de visual clássico, com detalhes, estatísticas e favoritos.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const FAVORITES_KEY = "pokedex:favorites";

function useFavorites() {
  const [favorites, setFavorites] = useState<ReadonlySet<number>>(() => new Set());

  useEffect(() => {
    try {
      const stored: unknown = JSON.parse(window.localStorage.getItem(FAVORITES_KEY) ?? "[]");
      if (Array.isArray(stored)) {
        setFavorites(new Set(stored.filter((value): value is number => typeof value === "number")));
      }
    } catch {
      // Armazenamento indisponível: os favoritos valem só para esta visita.
    }
  }, []);

  const toggle = useCallback((id: number) => {
    setFavorites((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      try {
        window.localStorage.setItem(FAVORITES_KEY, JSON.stringify([...next]));
      } catch {
        // Ignora: ver comentário acima.
      }
      return next;
    });
  }, []);

  return { favorites, toggle };
}

type MobileView = "list" | "details";

function Index() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const queryClient = useQueryClient();
  const { favorites, toggle: toggleFavorite } = useFavorites();
  const [queryText, setQueryText] = useState(search.q ?? "");
  const [mobileView, setMobileView] = useState<MobileView>(search.id ? "details" : "list");
  const detailRef = useRef<HTMLElement>(null);
  const focusDetailRef = useRef(false);

  const indexQuery = useQuery({
    queryKey: ["pokemon", "index"],
    queryFn: ({ signal }) => fetchPokemonIndex(signal),
    staleTime: 1000 * 60 * 60,
    refetchOnWindowFocus: false,
  });
  const typeQuery = useQuery({
    queryKey: ["pokemon", "type", search.type],
    queryFn: ({ signal }) => fetchPokemonTypeIds(search.type!, signal),
    enabled: search.type !== undefined,
    staleTime: Infinity,
  });

  const filters: PokedexFilters = useMemo(
    () => ({
      query: queryText,
      type: search.type ?? null,
      sort: search.sort ?? "number",
      favoritesOnly: search.fav === true,
    }),
    [queryText, search.type, search.sort, search.fav],
  );
  const hasActiveFilters = filters.query !== "" || filters.type !== null || filters.favoritesOnly;

  const matchingEntries = useMemo(
    () => filterAndSort(indexQuery.data ?? [], filters, favorites, typeQuery.data),
    [indexQuery.data, filters, favorites, typeQuery.data],
  );
  const pageCount = Math.max(1, Math.ceil(matchingEntries.length / POKEMON_PAGE_SIZE));
  const page = Math.min(search.page ?? 1, pageCount);
  const pageEntries = useMemo(
    () => matchingEntries.slice((page - 1) * POKEMON_PAGE_SIZE, page * POKEMON_PAGE_SIZE),
    [matchingEntries, page],
  );
  const pageQuery = useQuery({
    queryKey: ["pokemon", "page", pageEntries.map(({ id }) => id)],
    queryFn: () =>
      Promise.all(
        pageEntries.map(({ id }) =>
          queryClient.fetchQuery({
            queryKey: ["pokemon", "list-entry", id],
            queryFn: ({ signal }) => fetchPokemonListEntry(id, signal),
            staleTime: 1000 * 60 * 60,
          }),
        ),
      ),
    enabled:
      indexQuery.isSuccess &&
      (filters.type === null || typeQuery.isSuccess) &&
      pageEntries.length > 0,
    staleTime: Infinity,
  });

  const selectedId = search.id ?? null;
  const detailQuery = useQuery({
    queryKey: ["pokemon", "detail", selectedId],
    queryFn: ({ signal }) => fetchPokemonDetails(selectedId!, signal),
    enabled: selectedId !== null,
    staleTime: 1000 * 60 * 60,
  });
  const selected = detailQuery.data ?? null;

  const listStatus: DataStatus =
    indexQuery.isPending ||
    (filters.type !== null && typeQuery.isPending) ||
    (pageEntries.length > 0 && pageQuery.isPending)
      ? "loading"
      : indexQuery.isError ||
          (filters.type !== null && typeQuery.isError) ||
          (pageEntries.length > 0 && pageQuery.isError)
        ? "error"
        : "ready";
  const detailStatus: DataStatus =
    selectedId === null
      ? "ready"
      : detailQuery.isPending
        ? "loading"
        : detailQuery.isError
          ? "error"
          : "ready";

  // Navigation follows active results, falling back to the full index if selection is filtered out.
  const navigationEntries = useMemo(
    () =>
      matchingEntries.some((entry) => entry.id === selectedId)
        ? matchingEntries
        : [...(indexQuery.data ?? [])].sort((a, b) => a.id - b.id),
    [matchingEntries, indexQuery.data, selectedId],
  );
  const { previous, next } = useMemo(() => {
    return getNeighbors(navigationEntries, selectedId);
  }, [navigationEntries, selectedId]);

  const updateSearch = useCallback(
    (change: (draft: PokedexSearch) => void) => {
      void navigate({
        to: ".",
        replace: true,
        resetScroll: false,
        search: (prev) => {
          const draft: PokedexSearch = { ...prev };
          change(draft);
          return draft;
        },
      });
    },
    [navigate],
  );

  const handleQueryChange = (value: string) => {
    setQueryText(value);
    updateSearch((draft) => {
      if (value === "") delete draft.q;
      else draft.q = value;
      delete draft.page;
    });
  };
  const handleTypeChange = (type: PokemonType | null) =>
    updateSearch((draft) => {
      if (type === null) delete draft.type;
      else draft.type = type;
      delete draft.page;
    });
  const handleSortChange = (sort: SortKey) =>
    updateSearch((draft) => {
      if (sort === "name") draft.sort = "name";
      else delete draft.sort;
      delete draft.page;
    });
  const handleFavoritesOnlyChange = (value: boolean) =>
    updateSearch((draft) => {
      if (value) draft.fav = true;
      else delete draft.fav;
      delete draft.page;
    });
  const handleClearFilters = () => {
    setQueryText("");
    updateSearch((draft) => {
      delete draft.q;
      delete draft.type;
      delete draft.fav;
      delete draft.page;
    });
  };
  const handlePageChange = (nextPage: number) =>
    updateSearch((draft) => {
      if (nextPage <= 1) delete draft.page;
      else draft.page = nextPage;
    });
  const selectPokemon = (id: number) =>
    updateSearch((draft) => {
      draft.id = id;
    });
  const selectNavigationPokemon = (id: number) => {
    const index = navigationEntries.findIndex((entry) => entry.id === id);
    const targetPage = Math.floor(index / POKEMON_PAGE_SIZE) + 1;
    updateSearch((draft) => {
      draft.id = id;
      if (targetPage <= 1) delete draft.page;
      else draft.page = targetPage;
    });
  };
  const handleSelectFromList = (id: number) => {
    selectPokemon(id);
    focusDetailRef.current = true;
    setMobileView("details");
  };

  // No celular, ao abrir os detalhes pela lista, leva o foco e a tela para o painel.
  useEffect(() => {
    if (mobileView !== "details" || !focusDetailRef.current) return;
    focusDetailRef.current = false;
    if (window.matchMedia("(min-width: 1024px)").matches) return;
    detailRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [mobileView, selectedId]);

  const handleRetryList = () => {
    if (indexQuery.isError) void indexQuery.refetch();
    if (filters.type !== null && typeQuery.isError) void typeQuery.refetch();
    if (pageQuery.isError) void pageQuery.refetch();
  };
  const handleRetryDetails = () => void detailQuery.refetch();
  const handleRefresh = () => void queryClient.invalidateQueries({ queryKey: ["pokemon"] });

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-6xl flex-col p-2 sm:p-4 lg:h-dvh lg:min-h-[640px]">
      <div className="shell-surface flex min-h-0 flex-1 flex-col rounded-[1.75rem] border-2 border-shell-deep text-shell-foreground shadow-shell sm:rounded-[2.25rem]">
        {/* Topo do aparelho: lente e indicadores */}
        <header className="flex items-center gap-3 border-b-4 border-shell-deep px-4 py-3 sm:gap-5 sm:px-6 sm:py-4">
          <div
            aria-hidden
            className="grid size-14 shrink-0 place-items-center rounded-full border-4 border-shell-foreground bg-bezel shadow-key sm:size-16"
          >
            <div
              className={cn(
                "size-9 rounded-full border-2 border-bezel bg-lens bg-radial-[at_30%_30%] from-shell-foreground/80 via-lens to-lens sm:size-11",
                listStatus === "loading" && "led-blink",
              )}
            />
          </div>
          <div aria-hidden className="flex shrink-0 gap-1.5 self-start pt-1 sm:gap-2">
            <span
              className={cn(
                "size-3 rounded-full border border-shell-deep bg-led-red sm:size-3.5",
                listStatus !== "error" && "opacity-40",
              )}
            />
            <span
              className={cn(
                "size-3 rounded-full border border-shell-deep bg-led-yellow sm:size-3.5",
                listStatus !== "loading" && "opacity-40",
              )}
            />
            <span
              className={cn(
                "size-3 rounded-full border border-shell-deep bg-led-green sm:size-3.5",
                listStatus !== "ready" && "opacity-40",
              )}
            />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="truncate font-display text-2xl leading-tight font-bold tracking-wider uppercase sm:text-3xl">
              Pokédex
            </h1>
            <p className="truncate text-sm text-shell-foreground/90">
              {listStatus === "loading"
                ? "Consultando PokéAPI…"
                : listStatus === "error"
                  ? "Falha ao consultar a PokéAPI"
                  : `${indexQuery.data?.length ?? 0} espécies da PokéAPI`}
            </p>
          </div>
          <p className="flex shrink-0 items-center gap-1.5 rounded-full bg-bezel px-3 py-1.5 font-display text-sm font-semibold text-bezel-foreground tabular-nums">
            <Star aria-hidden className="size-4 fill-favorite text-favorite" />
            <span className="sr-only">Favoritos:</span>
            {favorites.size}
          </p>
        </header>

        {/* Alternância lista/detalhes (telas pequenas) */}
        <div
          role="group"
          aria-label="Painel visível"
          className="grid grid-cols-2 gap-2 px-3 pt-3 sm:px-5 lg:hidden"
        >
          {(
            [
              ["list", "Lista"],
              ["details", "Detalhes"],
            ] as const
          ).map(([view, label]) => (
            <button
              key={view}
              type="button"
              aria-pressed={mobileView === view}
              onClick={() => setMobileView(view)}
              className={cn(
                "focus-hardware min-h-11 cursor-pointer rounded-lg border-2 font-display text-sm font-semibold tracking-wide uppercase transition-colors",
                mobileView === view
                  ? "border-shell-foreground bg-shell-foreground text-bezel"
                  : "border-shell-deep bg-bezel text-bezel-foreground",
              )}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="grid min-h-0 flex-1 gap-3 p-3 sm:gap-5 sm:p-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
          <div
            className={cn(
              "min-h-0 flex-col rounded-2xl bg-bezel p-2 sm:p-3 lg:flex",
              mobileView === "list" ? "flex" : "hidden",
            )}
          >
            <PokemonList
              status={listStatus}
              items={pageQuery.data ?? []}
              totalCount={matchingEntries.length}
              page={page}
              pageCount={pageCount}
              selectedId={selectedId}
              favorites={favorites}
              filters={filters}
              hasActiveFilters={hasActiveFilters}
              onQueryChange={handleQueryChange}
              onTypeChange={handleTypeChange}
              onSortChange={handleSortChange}
              onFavoritesOnlyChange={handleFavoritesOnlyChange}
              onClearFilters={handleClearFilters}
              onSelect={handleSelectFromList}
              onPageChange={handlePageChange}
              onToggleFavorite={toggleFavorite}
              onRetry={handleRetryList}
            />
          </div>

          <div
            className={cn(
              "min-h-0 flex-col gap-3 lg:flex",
              mobileView === "details" ? "flex" : "hidden",
            )}
          >
            <div className="flex min-h-0 flex-1 flex-col rounded-2xl bg-bezel p-2 sm:p-3">
              <PokemonDetail
                ref={detailRef}
                status={detailStatus}
                pokemon={selected}
                unknownId={detailStatus === "ready" && selected === null ? selectedId : null}
                isFavorite={selected !== null && favorites.has(selected.id)}
                onToggleFavorite={toggleFavorite}
                onRetry={handleRetryDetails}
              />
            </div>

            {/* Botões do aparelho: anterior e próximo */}
            <nav
              aria-label="Navegar entre Pokémon"
              className="sticky bottom-0 z-10 grid grid-cols-2 gap-3 bg-shell py-2 lg:static lg:bg-transparent lg:py-0"
            >
              <button
                type="button"
                disabled={previous === null}
                onClick={() => previous && selectNavigationPokemon(previous.id)}
                className="focus-hardware grid min-h-12 cursor-pointer grid-cols-[auto_minmax(0,1fr)] items-center gap-2 rounded-full border-2 border-shell-deep bg-bezel px-4 text-left text-bezel-foreground shadow-key transition-transform active:translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <ChevronLeft aria-hidden className="size-5" />
                <span className="grid min-w-0">
                  <span className="font-display text-sm font-semibold uppercase">Anterior</span>
                  <span className="truncate text-xs text-bezel-foreground/80">
                    {previous ? previous.name : "Início da lista"}
                  </span>
                </span>
              </button>
              <button
                type="button"
                disabled={next === null}
                onClick={() => next && selectNavigationPokemon(next.id)}
                className="focus-hardware grid min-h-12 cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-full border-2 border-shell-deep bg-bezel px-4 text-right text-bezel-foreground shadow-key transition-transform active:translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <span className="grid min-w-0">
                  <span className="font-display text-sm font-semibold uppercase">Próximo</span>
                  <span className="truncate text-xs text-bezel-foreground/80">
                    {next
                      ? next.name
                      : selectedId === null
                        ? "Selecione um Pokémon"
                        : "Fim da lista"}
                  </span>
                </span>
                <ChevronRight aria-hidden className="size-5" />
              </button>
            </nav>
          </div>
        </div>

        {/* Rodapé do aparelho: controles de demonstração */}
        <footer className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t-4 border-shell-deep px-4 py-3 sm:px-6">
          <p className="text-xs text-shell-foreground/90">Dados oficiais via PokéAPI</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleRefresh}
              disabled={listStatus === "loading"}
              className="focus-hardware inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border-2 border-shell-deep bg-bezel px-3 text-xs font-semibold text-bezel-foreground shadow-key disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RotateCw aria-hidden className="size-4" />
              Recarregar dados
            </button>
          </div>
        </footer>
      </div>
    </main>
  );
}
