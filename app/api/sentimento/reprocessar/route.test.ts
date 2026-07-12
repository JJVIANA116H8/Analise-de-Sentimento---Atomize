import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/processamento", () => ({
  processarUpload: vi.fn(),
}));

import { POST } from "@/app/api/sentimento/reprocessar/route";
import { processarUpload } from "@/lib/processamento";

describe("POST /api/sentimento/reprocessar", () => {
  beforeEach(() => vi.clearAllMocks());

  it("reprocessa os comentários com erro do upload informado", async () => {
    vi.mocked(processarUpload).mockResolvedValue(undefined);

    const request = new Request("http://localhost/api/sentimento/reprocessar", {
      method: "POST",
      body: JSON.stringify({ uploadId: "u1" }),
    });

    const resposta = await POST(request);
    const json = await resposta.json();

    expect(processarUpload).toHaveBeenCalledWith("u1");
    expect(json).toEqual({ status: "concluido" });
  });
});
