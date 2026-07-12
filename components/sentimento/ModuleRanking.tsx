// components/sentimento/ModuleRanking.tsx
import type { ModuloRanking } from "@/lib/types";

function corDoBadge(percentNegativo: number): string {
  if (percentNegativo >= 50) return "bg-negativo/20 text-negativo";
  if (percentNegativo >= 20) return "bg-neutro/20 text-neutro";
  return "bg-positivo/20 text-positivo";
}

export function ModuleRanking({ ranking }: { ranking: ModuloRanking[] }) {
  if (ranking.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-border p-6 text-foreground/60">
        Sem dados para os filtros atuais...
      </div>
    );
  }

  return (
    <ul className="flex flex-col gap-2">
      {ranking.map((item) => (
        <li
          key={item.moduloId}
          className="flex items-center justify-between rounded-lg bg-surface p-3"
        >
          <span>
            {item.cursoNome} — {item.moduloNome}
          </span>
          <span
            className={`rounded-full px-2 py-1 text-sm ${corDoBadge(item.stats.percentNegativo)}`}
          >
            {item.stats.percentNegativo}% negativo
          </span>
        </li>
      ))}
    </ul>
  );
}
