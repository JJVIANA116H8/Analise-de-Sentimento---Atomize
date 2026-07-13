// app/painel/sentimento/resultados/page.tsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FilterBar } from "@/components/sentimento/FilterBar";
import { StatCards } from "@/components/sentimento/StatCards";
import { TrendChart } from "@/components/sentimento/TrendChart";
import { ModuleRanking } from "@/components/sentimento/ModuleRanking";
import { ModuleSummaryCard } from "@/components/sentimento/ModuleSummaryCard";
import { RetryBanner } from "@/components/sentimento/RetryBanner";
import type {
  SentimentStats,
  ModuloRanking as ModuloRankingType,
  PontoTendencia,
} from "@/lib/types";

interface Curso {
  id: string;
  nome: string;
  modulos: { id: string; nome: string }[];
}

interface UploadComErro {
  uploadId: string;
  arquivoNome: string;
  totalErros: number;
}

interface ResultadosResposta {
  stats: SentimentStats;
  ranking: ModuloRankingType[];
  serie: PontoTendencia[];
  resumosPorModulo: Record<string, { resumoTexto: string; temas: string[] } | null>;
  uploadsComErro: UploadComErro[];
}

export default function ResultadosPage() {
  const [cursos, setCursos] = useState<Curso[]>([]);
  const [cursoSelecionado, setCursoSelecionado] = useState<string | null>(null);
  const [moduloSelecionado, setModuloSelecionado] = useState<string | null>(null);
  const [periodo, setPeriodo] = useState("todo");
  const [dados, setDados] = useState<ResultadosResposta | null>(null);

  useEffect(() => {
    fetch("/api/sentimento/filtros")
      .then((r) => r.json())
      .then((json: { cursos: Curso[] }) => setCursos(json.cursos));
  }, []);

  useEffect(() => {
    let cancelado = false;

    const params = new URLSearchParams({ periodo });
    if (cursoSelecionado) params.set("curso", cursoSelecionado);
    if (moduloSelecionado) params.set("modulo", moduloSelecionado);

    fetch(`/api/sentimento/resultados?${params.toString()}`)
      .then((r) => r.json())
      .then((json: ResultadosResposta) => {
        if (!cancelado) setDados(json);
      });

    return () => {
      cancelado = true;
    };
  }, [periodo, cursoSelecionado, moduloSelecionado]);

  if (!dados) {
    return <p className="text-foreground/60">Carregando...</p>;
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <FilterBar
          cursos={cursos}
          cursoSelecionado={cursoSelecionado}
          moduloSelecionado={moduloSelecionado}
          periodo={periodo}
          onCursoChange={setCursoSelecionado}
          onModuloChange={setModuloSelecionado}
          onPeriodoChange={setPeriodo}
        />
        <Link
          href="/painel/sentimento/upload"
          className="shrink-0 rounded-md bg-accent px-4 py-2 text-sm font-medium text-background"
        >
          Enviar nova planilha
        </Link>
      </div>
      {dados.uploadsComErro.length > 0 && (
        <RetryBanner uploadsComErro={dados.uploadsComErro} />
      )}
      <StatCards stats={dados.stats} />
      <TrendChart serie={dados.serie} />
      <div>
        <h2 className="mb-3 text-lg font-semibold">Ranking de módulos</h2>
        <ModuleRanking ranking={dados.ranking} />
      </div>
      <div>
        <h2 className="mb-3 text-lg font-semibold">Resumo por módulo</h2>
        <div className="flex flex-col gap-2">
          {dados.ranking.map((item) => (
            <ModuleSummaryCard
              key={item.moduloId}
              moduloNome={`${item.cursoNome} — ${item.moduloNome}`}
              resumo={dados.resumosPorModulo[item.moduloId] ?? null}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
