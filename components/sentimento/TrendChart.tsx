// components/sentimento/TrendChart.tsx
"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import type { PontoTendencia } from "@/lib/types";

export function TrendChart({ serie }: { serie: PontoTendencia[] }) {
  if (serie.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-border p-6 text-foreground/60">
        Sem dados para os filtros atuais...
      </div>
    );
  }

  return (
    <div className="h-72 rounded-lg bg-surface p-4">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={serie}>
          <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
          <XAxis dataKey="data" stroke="var(--foreground)" fontSize={12} />
          <YAxis stroke="var(--foreground)" fontSize={12} />
          <Tooltip
            contentStyle={{
              background: "var(--surface)",
              border: "1px solid var(--border)",
            }}
          />
          <Line type="monotone" dataKey="positivo" stroke="var(--positivo)" />
          <Line type="monotone" dataKey="negativo" stroke="var(--negativo)" />
          <Line type="monotone" dataKey="neutro" stroke="var(--neutro)" />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
