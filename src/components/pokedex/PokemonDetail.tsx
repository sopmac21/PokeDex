import { MousePointerClick, Ruler, Star, TriangleAlert, Weight } from "lucide-react";
import { forwardRef } from "react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { Pokemon } from "@/data/pokemon";
import {
  STAT_KEYS,
  STAT_LABELS,
  STAT_MAX,
  formatDecimal,
  formatNumber,
  statTotal,
} from "@/lib/pokedex";
import { cn } from "@/lib/utils";

import type { DataStatus } from "./PokemonList";
import { PokemonSprite } from "./PokemonSprite";
import { TypeBadge } from "./TypeBadge";

interface PokemonDetailProps {
  status: DataStatus;
  pokemon: Pokemon | null;
  /** Um número foi pedido, mas não existe nos dados. */
  unknownId: number | null;
  isFavorite: boolean;
  onToggleFavorite: (id: number) => void;
  onRetry: () => void;
}

function statColor(value: number): string {
  if (value >= 120) return "bg-stat-top";
  if (value >= 90) return "bg-stat-high";
  if (value >= 60) return "bg-stat-mid";
  return "bg-stat-low";
}

export const PokemonDetail = forwardRef<HTMLElement, PokemonDetailProps>(function PokemonDetail(
  { status, pokemon, unknownId, isFavorite, onToggleFavorite, onRetry },
  ref,
) {
  return (
    <section
      ref={ref}
      tabIndex={-1}
      aria-label="Detalhes do Pokémon"
      className="min-h-0 flex-1 rounded-xl bg-background text-foreground shadow-screen outline-hidden lg:overflow-y-auto"
    >
      {status === "loading" && (
        <div role="status" className="grid gap-4 p-4 sm:p-6">
          <span className="sr-only">Carregando detalhes…</span>
          <Skeleton className="h-48 w-full rounded-lg bg-muted" />
          <Skeleton className="h-8 w-2/3 bg-muted" />
          <Skeleton className="h-4 w-full bg-muted" />
          <Skeleton className="h-4 w-5/6 bg-muted" />
          <Skeleton className="h-32 w-full bg-muted" />
        </div>
      )}

      {status === "error" && (
        <div
          role="alert"
          className="grid h-full place-content-center justify-items-center gap-3 px-6 py-16 text-center"
        >
          <TriangleAlert aria-hidden className="size-12 text-destructive" />
          <h2 className="font-display text-xl font-semibold">Falha na leitura</h2>
          <p className="max-w-sm text-sm text-muted-foreground">
            Os detalhes ficam disponíveis assim que os registros forem carregados.
          </p>
          <Button type="button" onClick={onRetry}>
            Tentar novamente
          </Button>
        </div>
      )}

      {status === "ready" && pokemon === null && (
        <div className="grid h-full place-content-center justify-items-center gap-3 px-6 py-16 text-center">
          <MousePointerClick aria-hidden className="size-12 text-muted-foreground" />
          <h2 className="font-display text-xl font-semibold">
            {unknownId === null ? "Nenhum Pokémon selecionado" : "Registro não encontrado"}
          </h2>
          <p className="max-w-sm text-sm text-muted-foreground">
            {unknownId === null
              ? "Escolha um Pokémon na lista para ver imagem, tipos, medidas, habilidades e estatísticas."
              : `Não há registro com o número ${formatNumber(unknownId)}. Escolha outro Pokémon na lista.`}
          </p>
        </div>
      )}

      {status === "ready" && pokemon !== null && (
        <article className="grid gap-5 p-4 sm:p-6">
          <header className="grid gap-4 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center">
            <div className="lcd-grid grid place-items-center rounded-lg border border-border bg-card p-3">
              <PokemonSprite
                pokemon={pokemon}
                title={`Imagem de ${pokemon.name}`}
                className="size-36 sm:size-40"
              />
            </div>
            <div className="grid min-w-0 gap-2">
              <p className="font-display text-sm font-semibold text-muted-foreground tabular-nums">
                {formatNumber(pokemon.id)}
              </p>
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
                <h2 className="font-display text-3xl leading-none font-bold wrap-anywhere sm:text-4xl">
                  {pokemon.name}
                </h2>
                <button
                  type="button"
                  aria-pressed={isFavorite}
                  aria-label={`Favoritar ${pokemon.name}`}
                  onClick={() => onToggleFavorite(pokemon.id)}
                  className="focus-lcd grid size-11 shrink-0 cursor-pointer place-items-center rounded-lg border border-input bg-card hover:bg-accent"
                >
                  <Star
                    aria-hidden
                    className={cn("size-5", isFavorite ? "fill-favorite" : "text-muted-foreground")}
                  />
                </button>
              </div>
              <ul aria-label="Tipos" className="flex flex-wrap gap-2">
                {pokemon.types.map((type) => (
                  <li key={type}>
                    <TypeBadge type={type} />
                  </li>
                ))}
              </ul>
            </div>
          </header>

          <p className="text-base leading-relaxed text-pretty">{pokemon.description}</p>

          <dl className="grid grid-cols-2 gap-3">
            <div className="flex min-w-0 items-center gap-3 rounded-lg border border-border bg-card p-3">
              <Ruler aria-hidden className="size-5 shrink-0 text-muted-foreground" />
              <div className="min-w-0">
                <dt className="text-xs font-medium text-muted-foreground uppercase">Altura</dt>
                <dd className="font-display text-lg font-semibold tabular-nums">
                  {formatDecimal(pokemon.heightM)} m
                </dd>
              </div>
            </div>
            <div className="flex min-w-0 items-center gap-3 rounded-lg border border-border bg-card p-3">
              <Weight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
              <div className="min-w-0">
                <dt className="text-xs font-medium text-muted-foreground uppercase">Peso</dt>
                <dd className="font-display text-lg font-semibold tabular-nums">
                  {formatDecimal(pokemon.weightKg)} kg
                </dd>
              </div>
            </div>
          </dl>

          <section aria-labelledby="abilities-heading" className="grid gap-2">
            <h3
              id="abilities-heading"
              className="font-display text-sm font-semibold tracking-wide uppercase"
            >
              Habilidades
            </h3>
            <ul className="flex flex-wrap gap-2">
              {pokemon.abilities.map((ability) => (
                <li
                  key={ability}
                  className="rounded-md border border-border bg-card px-3 py-1.5 text-sm font-medium"
                >
                  {ability}
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="stats-heading" className="grid gap-3">
            <div className="flex items-baseline justify-between gap-3">
              <h3
                id="stats-heading"
                className="font-display text-sm font-semibold tracking-wide uppercase"
              >
                Estatísticas base
              </h3>
              <p className="text-sm text-muted-foreground">
                Total{" "}
                <span className="font-display font-semibold text-foreground tabular-nums">
                  {statTotal(pokemon.stats)}
                </span>
              </p>
            </div>
            <ul className="grid gap-2.5">
              {STAT_KEYS.map((key) => {
                const value = pokemon.stats[key];
                return (
                  <li
                    key={key}
                    className="grid grid-cols-[5.5rem_2.25rem_minmax(0,1fr)] items-center gap-2 text-sm"
                  >
                    <span className="font-medium">{STAT_LABELS[key]}</span>
                    <span className="text-right font-display font-semibold tabular-nums">
                      {value}
                    </span>
                    <div
                      role="meter"
                      aria-label={STAT_LABELS[key]}
                      aria-valuemin={0}
                      aria-valuemax={STAT_MAX}
                      aria-valuenow={value}
                      className="h-3 overflow-hidden rounded-full border border-input bg-muted"
                    >
                      <div
                        className={cn(
                          "h-full rounded-full transition-[width] duration-300",
                          statColor(value),
                        )}
                        style={{ width: `${Math.min(100, (value / STAT_MAX) * 100)}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        </article>
      )}
    </section>
  );
});
