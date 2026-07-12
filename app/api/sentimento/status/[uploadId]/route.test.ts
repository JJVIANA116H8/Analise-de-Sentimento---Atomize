import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    upload: { findUnique: vi.fn() },
    comentario: { count: vi.fn() },
  },
}));

import { GET } from "@/app/api/sentimento/status/[uploadId]/route";
import { prisma } from "@/lib/prisma";

describe("GET /api/sentimento/status/:uploadId", () => {
  beforeEach(() => vi.clearAllMocks());

  it("retorna status, total de linhas e total processado", async () => {
    vi.mocked(prisma.upload.findUnique).mockResolvedValue({
      id: "u1",
      status: "processando",
      totalLinhas: 10,
    } as never);
    vi.mocked(prisma.comentario.count).mockResolvedValue(4);

    const resposta = await GET(new Request("http://localhost"), {
      params: Promise.resolve({ uploadId: "u1" }),
    });
    const json = await resposta.json();

    expect(json).toEqual({
      status: "processando",
      totalLinhas: 10,
      totalProcessado: 4,
    });
  });

  it("retorna 404 quando o upload não existe", async () => {
    vi.mocked(prisma.upload.findUnique).mockResolvedValue(null);

    const resposta = await GET(new Request("http://localhost"), {
      params: Promise.resolve({ uploadId: "inexistente" }),
    });

    expect(resposta.status).toBe(404);
  });
});
