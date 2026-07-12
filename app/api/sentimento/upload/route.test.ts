import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("next/server", async (importOriginal) => {
  const actual = await importOriginal<typeof import("next/server")>();
  return { ...actual, after: vi.fn((cb: () => unknown) => cb()) };
});

vi.mock("@/lib/prisma", () => ({
  prisma: {
    upload: { create: vi.fn() },
    curso: { upsert: vi.fn() },
    modulo: { upsert: vi.fn() },
    video: { upsert: vi.fn() },
    comentario: { create: vi.fn() },
  },
}));

vi.mock("@/lib/processamento", () => ({
  processarUpload: vi.fn(),
}));

import { POST } from "@/app/api/sentimento/upload/route";
import { prisma } from "@/lib/prisma";
import { processarUpload } from "@/lib/processamento";
import { NextRequest } from "next/server";

describe("POST /api/sentimento/upload", () => {
  beforeEach(() => vi.clearAllMocks());

  it("salva upload, comentários e dispara o processamento em background", async () => {
    vi.mocked(prisma.upload.create).mockResolvedValue({ id: "u1" } as never);
    vi.mocked(prisma.curso.upsert).mockResolvedValue({ id: "curso1" } as never);
    vi.mocked(prisma.modulo.upsert).mockResolvedValue({ id: "modulo1" } as never);
    vi.mocked(prisma.video.upsert).mockResolvedValue({ id: "video1" } as never);

    const csv =
      "Curso,Módulo,Vídeo,Comentário,Data\n" +
      "Física,Cinemática,Aula 1,Muito boa!,2026-07-01";
    const arquivo = new File([csv], "comentarios.csv", { type: "text/csv" });
    const formData = new FormData();
    formData.set("arquivo", arquivo);

    const request = new NextRequest("http://localhost/api/sentimento/upload", {
      method: "POST",
      body: formData,
    });

    const resposta = await POST(request);
    const json = await resposta.json();

    expect(json).toEqual({ uploadId: "u1" });
    expect(prisma.comentario.create).toHaveBeenCalledOnce();
    expect(processarUpload).toHaveBeenCalledWith("u1");
  });

  it("retorna 400 quando o arquivo está vazio", async () => {
    const arquivo = new File([""], "vazio.csv", { type: "text/csv" });
    const formData = new FormData();
    formData.set("arquivo", arquivo);

    const request = new NextRequest("http://localhost/api/sentimento/upload", {
      method: "POST",
      body: formData,
    });

    const resposta = await POST(request);
    expect(resposta.status).toBe(400);
  });

  it("retorna 400 quando nenhum arquivo é enviado", async () => {
    const request = new NextRequest("http://localhost/api/sentimento/upload", {
      method: "POST",
      body: new FormData(),
    });

    const resposta = await POST(request);
    expect(resposta.status).toBe(400);
  });
});
