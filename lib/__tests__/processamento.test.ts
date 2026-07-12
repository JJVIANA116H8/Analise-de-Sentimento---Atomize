import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    comentario: { findMany: vi.fn(), update: vi.fn() },
    resumoModulo: { upsert: vi.fn() },
    upload: { update: vi.fn() },
  },
}));

vi.mock("@/lib/ai", () => ({
  classificarSentimento: vi.fn(),
  resumirModulo: vi.fn(),
}));

import { processarUpload } from "@/lib/processamento";
import { prisma } from "@/lib/prisma";
import { classificarSentimento, resumirModulo } from "@/lib/ai";

describe("processarUpload", () => {
  beforeEach(() => vi.clearAllMocks());

  it("classifica comentários pendentes, gera resumo do módulo e marca o upload como concluído", async () => {
    vi.mocked(prisma.comentario.findMany)
      .mockResolvedValueOnce([
        { id: "c1", texto: "Aula ótima!", video: { moduloId: "m1" } },
      ] as never)
      .mockResolvedValueOnce([{ texto: "Aula ótima!" }] as never);

    vi.mocked(classificarSentimento).mockResolvedValue({
      sentimento: "positivo",
      score: 0.9,
    });
    vi.mocked(resumirModulo).mockResolvedValue({
      resumoTexto: "Alunos gostaram.",
      temas: ["clareza"],
    });

    await processarUpload("u1");

    expect(prisma.comentario.update).toHaveBeenCalledWith({
      where: { id: "c1" },
      data: { sentimento: "positivo", score: 0.9, statusIA: "concluido" },
    });
    expect(prisma.resumoModulo.upsert).toHaveBeenCalledWith({
      where: { moduloId: "m1" },
      create: { moduloId: "m1", resumoTexto: "Alunos gostaram.", temas: ["clareza"] },
      update: expect.objectContaining({
        resumoTexto: "Alunos gostaram.",
        temas: ["clareza"],
      }),
    });
    expect(prisma.upload.update).toHaveBeenCalledWith({
      where: { id: "u1" },
      data: { status: "concluido" },
    });
  });

  it("marca o comentário como erro quando a classificação falha, sem interromper o resto", async () => {
    vi.mocked(prisma.comentario.findMany)
      .mockResolvedValueOnce([
        { id: "c1", texto: "texto", video: { moduloId: "m1" } },
      ] as never)
      .mockResolvedValueOnce([] as never);

    vi.mocked(classificarSentimento).mockRejectedValue(new Error("rate limit"));

    await processarUpload("u1");

    expect(prisma.comentario.update).toHaveBeenCalledWith({
      where: { id: "c1" },
      data: { statusIA: "erro" },
    });
    expect(prisma.upload.update).toHaveBeenCalledWith({
      where: { id: "u1" },
      data: { status: "concluido" },
    });
  });

  it("captura erro ao gerar o resumo do módulo, sem interromper o processamento nem o encerramento do upload", async () => {
    vi.mocked(prisma.comentario.findMany)
      .mockResolvedValueOnce([
        { id: "c1", texto: "Aula ótima!", video: { moduloId: "m1" } },
      ] as never)
      .mockResolvedValueOnce([{ texto: "Aula ótima!" }] as never);

    vi.mocked(classificarSentimento).mockResolvedValue({
      sentimento: "positivo",
      score: 0.9,
    });
    vi.mocked(resumirModulo).mockRejectedValue(new Error("rate limit"));

    await processarUpload("u1");

    expect(prisma.comentario.update).toHaveBeenCalledWith({
      where: { id: "c1" },
      data: { sentimento: "positivo", score: 0.9, statusIA: "concluido" },
    });
    expect(prisma.resumoModulo.upsert).not.toHaveBeenCalled();
    expect(prisma.upload.update).toHaveBeenCalledWith({
      where: { id: "u1" },
      data: { status: "concluido" },
    });
  });
});
