import { describe, it, expect, vi, beforeEach } from "vitest";

const { mockCreate } = vi.hoisted(() => ({
  mockCreate: vi.fn(),
}));

vi.mock("@anthropic-ai/sdk", () => ({
  default: class {
    messages = { create: mockCreate };
  },
}));

import { classificarSentimento, resumirModulo } from "@/lib/ai";

describe("classificarSentimento", () => {
  beforeEach(() => vi.clearAllMocks());

  it("faz parse do JSON retornado pela IA", async () => {
    mockCreate.mockResolvedValue({
      content: [{ type: "text", text: '{"sentimento":"positivo","score":0.92}' }],
    });

    const resultado = await classificarSentimento("Adorei a aula!");

    expect(resultado).toEqual({ sentimento: "positivo", score: 0.92 });
  });

  it("rejeita quando a resposta da IA não é do tipo texto", async () => {
    mockCreate.mockResolvedValue({
      content: [{ type: "tool_use" }],
    });

    await expect(classificarSentimento("x")).rejects.toThrow(
      "Resposta inesperada da IA."
    );
  });
});

describe("resumirModulo", () => {
  beforeEach(() => vi.clearAllMocks());

  it("faz parse do resumo e temas retornados pela IA", async () => {
    mockCreate.mockResolvedValue({
      content: [
        {
          type: "text",
          text: '{"resumoTexto":"Alunos gostaram da clareza.","temas":["clareza","ritmo"]}',
        },
      ],
    });

    const resultado = await resumirModulo(["Muito claro", "Rápido demais"]);

    expect(resultado).toEqual({
      resumoTexto: "Alunos gostaram da clareza.",
      temas: ["clareza", "ritmo"],
    });
  });
});
