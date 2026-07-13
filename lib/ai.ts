import Anthropic from "@anthropic-ai/sdk";
import type { ClassificacaoIA, ResumoIA } from "./types";

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

function textoDaResposta(content: { type: string; text?: string }[]): string {
  const bloco = content[0];
  if (bloco.type !== "text" || !bloco.text) {
    throw new Error("Resposta inesperada da IA.");
  }
  return bloco.text;
}

export async function classificarSentimento(
  texto: string
): Promise<ClassificacaoIA> {
  const resposta = await anthropic.messages.create({
    model: "claude-sonnet-5",
    max_tokens: 100,
    thinking: { type: "disabled" },
    messages: [
      {
        role: "user",
        content:
          "Classifique o sentimento do comentário de um aluno sobre uma videoaula. " +
          'Responda APENAS em JSON no formato {"sentimento": "positivo"|"negativo"|"neutro", "score": 0 a 1}.\n\n' +
          `Comentário: "${texto}"`,
      },
    ],
  });

  return JSON.parse(textoDaResposta(resposta.content)) as ClassificacaoIA;
}

export async function resumirModulo(comentarios: string[]): Promise<ResumoIA> {
  const listaTexto = comentarios.map((c, i) => `${i + 1}. ${c}`).join("\n");

  const resposta = await anthropic.messages.create({
    model: "claude-sonnet-5",
    max_tokens: 500,
    thinking: { type: "disabled" },
    messages: [
      {
        role: "user",
        content:
          "Aqui estão comentários de alunos sobre um módulo de uma videoaula:\n\n" +
          `${listaTexto}\n\n` +
          'Responda APENAS em JSON no formato {"resumoTexto": "resumo curto de 2-3 frases sobre o que os alunos acharam", "temas": ["tema1", "tema2"]}. ' +
          "Se houver menos de 5 comentários, inclua no resumoTexto um aviso de que há poucos dados para conclusões confiáveis.",
      },
    ],
  });

  return JSON.parse(textoDaResposta(resposta.content)) as ResumoIA;
}
