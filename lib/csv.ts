import Papa from "papaparse";
import type { ComentarioParseado } from "./types";

export class CsvVazioError extends Error {
  constructor() {
    super("O arquivo está vazio.");
    this.name = "CsvVazioError";
  }
}

export function parseComentariosCsv(conteudo: string): ComentarioParseado[] {
  if (conteudo.trim().length === 0) {
    throw new CsvVazioError();
  }

  const resultado = Papa.parse<string[]>(conteudo, {
    skipEmptyLines: true,
  });

  const [, ...linhas] = resultado.data;

  return linhas.map(([curso, modulo, video, comentario, data]) => ({
    curso: curso.trim(),
    modulo: modulo.trim(),
    video: video.trim(),
    comentario: comentario.trim(),
    data: data.trim(),
  }));
}
