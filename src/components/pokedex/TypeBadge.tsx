import type { PokemonType } from "@/data/pokemon";
import { TYPE_LABELS } from "@/lib/pokedex";
import { cn } from "@/lib/utils";

interface TypeBadgeProps {
  type: PokemonType;
  size?: "sm" | "md";
}

export function TypeBadge({ type, size = "md" }: TypeBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border border-foreground/25 font-display font-semibold tracking-wide text-foreground uppercase",
        size === "sm" ? "px-2 py-0.5 text-[0.6875rem]" : "px-3 py-1 text-xs",
      )}
      style={{ backgroundColor: `var(--type-${type})` }}
    >
      {TYPE_LABELS[type]}
    </span>
  );
}
