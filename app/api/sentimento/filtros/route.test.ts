import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/prisma", () => ({
  prisma: { curso: { findMany: vi.fn() } },
}));

import { GET } from "@/app/api/sentimento/filtros/route";
import { prisma } from "@/lib/prisma";

describe("GET /api/sentimento/filtros", () => {
  beforeEach(() => vi.clearAllMocks());

  it("retorna cursos com seus módulos", async () => {
    vi.mocked(prisma.curso.findMany).mockResolvedValue([
      {
        id: "c1",
        nome: "Física",
        modulos: [{ id: "m1", nome: "Cinemática" }],
      },
    ] as never);

    const resposta = await GET();
    const json = await resposta.json();

    expect(json).toEqual({
      cursos: [
        { id: "c1", nome: "Física", modulos: [{ id: "m1", nome: "Cinemática" }] },
      ],
    });
  });
});
