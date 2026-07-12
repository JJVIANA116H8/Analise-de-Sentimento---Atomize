// components/sentimento/StatCards.tsx
import type { SentimentStats } from "@/lib/types";

export function StatCards({ stats }: { stats: SentimentStats }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <div className="rounded-lg border-l-4 border-accent bg-surface p-4">
        <p className="text-sm text-foreground/60">Total de comentários</p>
        <p className="text-2xl font-semibold">{stats.total}</p>
      </div>
      <div className="rounded-lg border-l-4 border-positivo bg-surface p-4">
        <p className="text-sm text-foreground/60">Positivo</p>
        <p className="text-2xl font-semibold text-positivo">
          {stats.percentPositivo}%
        </p>
      </div>
      <div className="rounded-lg border-l-4 border-negativo bg-surface p-4">
        <p className="text-sm text-foreground/60">Negativo</p>
        <p className="text-2xl font-semibold text-negativo">
          {stats.percentNegativo}%
        </p>
      </div>
      <div className="rounded-lg border-l-4 border-neutro bg-surface p-4">
        <p className="text-sm text-foreground/60">Neutro</p>
        <p className="text-2xl font-semibold text-neutro">
          {stats.percentNeutro}%
        </p>
      </div>
    </div>
  );
}
