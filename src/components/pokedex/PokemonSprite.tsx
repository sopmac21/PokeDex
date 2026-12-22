import { useMemo } from "react";

import type { Pokemon } from "@/data/pokemon";
import { cn } from "@/lib/utils";

const HALF = 6;
const ROWS = 12;

/** Gerador pseudoaleatório determinístico: o mesmo número gera sempre a mesma figura. */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Cell {
  x: number;
  y: number;
  fill: string;
}

type SpritePokemon = Pick<Pokemon, "id" | "types"> & { imageUrl?: string | null };

function buildCells(pokemon: SpritePokemon): Cell[] {
  const random = mulberry32(pokemon.id * 7919 + 13);
  const main = `var(--type-${pokemon.types[0] ?? "normal"})`;
  const second = pokemon.types[1]
    ? `var(--type-${pokemon.types[1]})`
    : `color-mix(in oklab, ${main} 65%, white)`;
  const shade = `color-mix(in oklab, ${main} 55%, black)`;
  const ink = "var(--foreground)";
  const cells: Cell[] = [];

  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < HALF; x++) {
      const dx = (x + 0.5) / HALF;
      const dy = (y - (ROWS - 1) / 2) / (ROWS / 2);
      const distance = Math.sqrt(dx * dx + dy * dy);
      const chance = distance < 0.5 ? 1 : distance < 1.05 ? 1 - (distance - 0.5) * 1.6 : 0;
      const roll = random();
      const colorRoll = random();
      if (roll > chance) continue;
      const isEye = y === 4 && x === 1;
      const fill = isEye ? ink : colorRoll < 0.58 ? main : colorRoll < 0.82 ? second : shade;
      cells.push({ x: HALF + x, y, fill }, { x: HALF - 1 - x, y, fill });
    }
  }
  return cells;
}

interface PokemonSpriteProps {
  pokemon: SpritePokemon;
  className?: string;
  /** Texto alternativo; omita quando o nome já aparece ao lado. */
  title?: string;
}

/** Usa a arte oficial da API e mantém uma figura local como fallback. */
export function PokemonSprite({ pokemon, className, title }: PokemonSpriteProps) {
  const cells = useMemo(() => buildCells(pokemon), [pokemon]);
  if (pokemon.imageUrl) {
    return (
      <img
        src={pokemon.imageUrl}
        alt={title ?? ""}
        loading={title ? "eager" : "lazy"}
        className={cn("block object-contain", className)}
      />
    );
  }

  return (
    <svg
      viewBox={`-1 -1 ${HALF * 2 + 2} ${ROWS + 2}`}
      shapeRendering="crispEdges"
      className={cn("block", className)}
      {...(title ? { role: "img", "aria-label": title } : { "aria-hidden": true })}
    >
      {cells.map((cell) => (
        <rect
          key={`${cell.x}-${cell.y}`}
          x={cell.x}
          y={cell.y}
          width={1.02}
          height={1.02}
          fill={cell.fill}
        />
      ))}
    </svg>
  );
}
