import { describe, it, expect } from "vitest";
import {
  computeSentimentStats,
  rankModulos,
  buildTrendSeries,
} from "@/lib/aggregations";

describe("computeSentimentStats", () => {
  it("calcula totais e percentuais, ignorando comentários não classificados", () => {
    const stats = computeSentimentStats([
      { sentimento: "positivo" },
      { sentimento: "positivo" },
      { sentimento: "negativo" },
      { sentimento: "neutro" },
      { sentimento: null },
    ]);

    expect(stats).toEqual({
      total: 4,
      positivo: 2,
      negativo: 1,
      neutro: 1,
      percentPositivo: 50,
      percentNegativo: 25,
      percentNeutro: 25,
    });
  });

  it("retorna zeros quando não há comentários classificados", () => {
    expect(computeSentimentStats([])).toEqual({
      total: 0,
      positivo: 0,
      negativo: 0,
      neutro: 0,
      percentPositivo: 0,
      percentNegativo: 0,
      percentNeutro: 0,
    });
  });
});

describe("rankModulos", () => {
  it("ordena módulos do pior (mais % negativo) para o melhor", () => {
    const ranking = rankModulos([
      { sentimento: "negativo", moduloId: "m1", moduloNome: "Cinemática", cursoNome: "Física" },
      { sentimento: "negativo", moduloId: "m1", moduloNome: "Cinemática", cursoNome: "Física" },
      { sentimento: "positivo", moduloId: "m2", moduloNome: "Termologia", cursoNome: "Física" },
      { sentimento: "positivo", moduloId: "m2", moduloNome: "Termologia", cursoNome: "Física" },
    ]);

    expect(ranking.map((r) => r.moduloId)).toEqual(["m1", "m2"]);
    expect(ranking[0].stats.percentNegativo).toBe(100);
    expect(ranking[1].stats.percentPositivo).toBe(100);
  });
});

describe("buildTrendSeries", () => {
  it("agrupa por dia e soma cada sentimento", () => {
    const serie = buildTrendSeries([
      { sentimento: "positivo", data: new Date("2026-07-01T10:00:00Z") },
      { sentimento: "negativo", data: new Date("2026-07-01T15:00:00Z") },
      { sentimento: "positivo", data: new Date("2026-07-02T09:00:00Z") },
      { sentimento: null, data: new Date("2026-07-02T09:00:00Z") },
    ]);

    expect(serie).toEqual([
      { data: "2026-07-01", positivo: 1, negativo: 1, neutro: 0 },
      { data: "2026-07-02", positivo: 1, negativo: 0, neutro: 0 },
    ]);
  });
});
