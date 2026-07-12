import type {
  Sentimento,
  SentimentStats,
  ModuloRanking,
  PontoTendencia,
} from "./types";

export function computeSentimentStats(
  comentarios: { sentimento: Sentimento | null }[]
): SentimentStats {
  const classificados = comentarios.filter(
    (c): c is { sentimento: Sentimento } => c.sentimento !== null
  );
  const total = classificados.length;
  const positivo = classificados.filter((c) => c.sentimento === "positivo").length;
  const negativo = classificados.filter((c) => c.sentimento === "negativo").length;
  const neutro = classificados.filter((c) => c.sentimento === "neutro").length;

  return {
    total,
    positivo,
    negativo,
    neutro,
    percentPositivo: total === 0 ? 0 : Math.round((positivo / total) * 100),
    percentNegativo: total === 0 ? 0 : Math.round((negativo / total) * 100),
    percentNeutro: total === 0 ? 0 : Math.round((neutro / total) * 100),
  };
}

export function rankModulos(
  comentarios: {
    sentimento: Sentimento | null;
    moduloId: string;
    moduloNome: string;
    cursoNome: string;
  }[]
): ModuloRanking[] {
  const porModulo = new Map<string, typeof comentarios>();
  for (const c of comentarios) {
    const lista = porModulo.get(c.moduloId) ?? [];
    lista.push(c);
    porModulo.set(c.moduloId, lista);
  }

  const rankings: ModuloRanking[] = [];
  for (const [moduloId, lista] of porModulo) {
    rankings.push({
      moduloId,
      moduloNome: lista[0].moduloNome,
      cursoNome: lista[0].cursoNome,
      stats: computeSentimentStats(lista),
    });
  }

  rankings.sort((a, b) => b.stats.percentNegativo - a.stats.percentNegativo);
  return rankings;
}

export function buildTrendSeries(
  comentarios: { sentimento: Sentimento | null; data: Date }[]
): PontoTendencia[] {
  const porDia = new Map<string, PontoTendencia>();

  for (const c of comentarios) {
    if (!c.sentimento) continue;
    const chave = c.data.toISOString().slice(0, 10);
    const ponto = porDia.get(chave) ?? {
      data: chave,
      positivo: 0,
      negativo: 0,
      neutro: 0,
    };
    ponto[c.sentimento] += 1;
    porDia.set(chave, ponto);
  }

  return Array.from(porDia.values()).sort((a, b) => a.data.localeCompare(b.data));
}
