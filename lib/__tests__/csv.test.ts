import { describe, it, expect } from "vitest";
import { parseComentariosCsv, CsvVazioError } from "@/lib/csv";

describe("parseComentariosCsv", () => {
  it("faz parse das linhas pulando o cabeçalho por posição", () => {
    const csv =
      "Curso,Módulo,Vídeo,Comentário,Data\n" +
      "Física ONC,Cinemática,Aula 1,Muito boa explicação!,2026-07-01\n" +
      "Física ONC,Cinemática,Aula 2,Faltou exemplo,2026-07-02";

    const resultado = parseComentariosCsv(csv);

    expect(resultado).toEqual([
      {
        curso: "Física ONC",
        modulo: "Cinemática",
        video: "Aula 1",
        comentario: "Muito boa explicação!",
        data: "2026-07-01",
      },
      {
        curso: "Física ONC",
        modulo: "Cinemática",
        video: "Aula 2",
        comentario: "Faltou exemplo",
        data: "2026-07-02",
      },
    ]);
  });

  it("preserva comentários multi-linha entre aspas, vírgulas e emojis", () => {
    const csv =
      'Curso,Módulo,Vídeo,Comentário,Data\n' +
      'Física ONC,Cinemática,Aula 1,"Adorei, muito bom!\nCurtiria mais exemplos 🚀",2026-07-01';

    const resultado = parseComentariosCsv(csv);

    expect(resultado[0].comentario).toBe(
      "Adorei, muito bom!\nCurtiria mais exemplos 🚀"
    );
  });

  it("lança CsvVazioError para arquivo vazio", () => {
    expect(() => parseComentariosCsv("")).toThrow(CsvVazioError);
    expect(() => parseComentariosCsv("   ")).toThrow(CsvVazioError);
  });
});
