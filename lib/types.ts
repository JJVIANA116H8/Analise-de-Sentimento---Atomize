export type Sentimento = "positivo" | "negativo" | "neutro";
export type StatusIA = "pendente" | "concluido" | "erro";

export interface ComentarioParseado {
  curso: string;
  modulo: string;
  video: string;
  comentario: string;
  data: string;
}

export interface SentimentStats {
  total: number;
  positivo: number;
  negativo: number;
  neutro: number;
  percentPositivo: number;
  percentNegativo: number;
  percentNeutro: number;
}

export interface PontoTendencia {
  data: string;
  positivo: number;
  negativo: number;
  neutro: number;
}

export interface ModuloRanking {
  moduloId: string;
  moduloNome: string;
  cursoNome: string;
  stats: SentimentStats;
}

export interface ClassificacaoIA {
  sentimento: Sentimento;
  score: number;
}

export interface ResumoIA {
  resumoTexto: string;
  temas: string[];
}
