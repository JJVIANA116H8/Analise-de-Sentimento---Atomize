import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    comentario: { findMany: vi.fn() },
  },
}));

import { GET } from "@/app/api/sentimento/resultados/route";
import { prisma } from "@/lib/prisma";

describe("GET /api/sentimento/resultados", () => {
  beforeEach(() => vi.clearAllMocks());

  it("agrega stats, ranking, série de tendência, resumos e uploads com erro", async () => {
    vi.mocked(prisma.comentario.findMany)
      .mockResolvedValueOnce([
        {
          uploadId: "u1",
          sentimento: "positivo",
          data: new Date("2026-07-01T00:00:00Z"),
          video: {
            modulo: {
              id: "m1",
              nome: "Cinemática",
              curso: { nome: "Física" },
              resumo: { resumoTexto: "Foi bem.", temas: ["clareza"] },
            },
          },
        },
      ] as never)
      .mockResolvedValueOnce([
        { uploadId: "u2", upload: { arquivoNome: "comentarios-jun.csv" } },
        { uploadId: "u2", upload: { arquivoNome: "comentarios-jun.csv" } },
      ] as never);

    const request = new Request(
      "http://localhost/api/sentimento/resultados?periodo=todo"
    );
    const resposta = await GET(request);
    const json = await resposta.json();

    expect(json.stats.total).toBe(1);
    expect(json.ranking[0].moduloId).toBe("m1");
    expect(json.serie).toEqual([
      { data: "2026-07-01", positivo: 1, negativo: 0, neutro: 0 },
    ]);
    expect(json.resumosPorModulo.m1).toEqual({
      resumoTexto: "Foi bem.",
      temas: ["clareza"],
    });
    expect(json.uploadsComErro).toEqual([
      { uploadId: "u2", arquivoNome: "comentarios-jun.csv", totalErros: 2 },
    ]);
  });
});
