import { prisma } from "./prisma";
import { classificarSentimento, resumirModulo } from "./ai";

export async function processarUpload(uploadId: string): Promise<void> {
  const comentariosPendentes = await prisma.comentario.findMany({
    where: { uploadId, statusIA: { in: ["pendente", "erro"] } },
    include: { video: { select: { moduloId: true } } },
  });

  for (const comentario of comentariosPendentes) {
    try {
      const classificacao = await classificarSentimento(comentario.texto);
      await prisma.comentario.update({
        where: { id: comentario.id },
        data: {
          sentimento: classificacao.sentimento,
          score: classificacao.score,
          statusIA: "concluido",
        },
      });
    } catch {
      await prisma.comentario.update({
        where: { id: comentario.id },
        data: { statusIA: "erro" },
      });
    }
  }

  const modulosAfetados = Array.from(
    new Set(comentariosPendentes.map((c) => c.video.moduloId))
  );

  for (const moduloId of modulosAfetados) {
    try {
      const comentariosDoModulo = await prisma.comentario.findMany({
        where: { video: { moduloId }, statusIA: "concluido" },
        select: { texto: true },
      });

      if (comentariosDoModulo.length === 0) continue;

      const resumo = await resumirModulo(comentariosDoModulo.map((c) => c.texto));

      await prisma.resumoModulo.upsert({
        where: { moduloId },
        create: { moduloId, resumoTexto: resumo.resumoTexto, temas: resumo.temas },
        update: {
          resumoTexto: resumo.resumoTexto,
          temas: resumo.temas,
          geradoEm: new Date(),
        },
      });
    } catch {
      // Falha ao gerar o resumo de um módulo não deve impedir o processamento
      // dos demais módulos nem o encerramento do upload.
      continue;
    }
  }

  await prisma.upload.update({
    where: { id: uploadId },
    data: { status: "concluido" },
  });
}
