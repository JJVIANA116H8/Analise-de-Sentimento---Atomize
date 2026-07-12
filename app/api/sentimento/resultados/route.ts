import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  computeSentimentStats,
  rankModulos,
  buildTrendSeries,
} from "@/lib/aggregations";
import type { Sentimento } from "@/lib/types";

function dataInicioParaPeriodo(periodo: string): Date | null {
  const agora = new Date();
  if (periodo === "7dias") {
    return new Date(agora.getTime() - 7 * 24 * 60 * 60 * 1000);
  }
  if (periodo === "mes") {
    return new Date(agora.getFullYear(), agora.getMonth(), 1);
  }
  return null;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const cursoNome = searchParams.get("curso");
  const moduloNome = searchParams.get("modulo");
  const periodo = searchParams.get("periodo") ?? "todo";
  const dataInicio = dataInicioParaPeriodo(periodo);

  const comentarios = await prisma.comentario.findMany({
    where: {
      statusIA: "concluido",
      ...(dataInicio ? { data: { gte: dataInicio } } : {}),
      video: {
        modulo: {
          ...(moduloNome ? { nome: moduloNome } : {}),
          ...(cursoNome ? { curso: { nome: cursoNome } } : {}),
        },
      },
    },
    include: {
      video: { include: { modulo: { include: { curso: true, resumo: true } } } },
    },
  });

  const paraStats = comentarios.map((c) => ({
    sentimento: c.sentimento as Sentimento | null,
  }));

  const paraRanking = comentarios.map((c) => ({
    sentimento: c.sentimento as Sentimento | null,
    moduloId: c.video.modulo.id,
    moduloNome: c.video.modulo.nome,
    cursoNome: c.video.modulo.curso.nome,
  }));

  const paraSerie = comentarios.map((c) => ({
    sentimento: c.sentimento as Sentimento | null,
    data: c.data,
  }));

  const resumosPorModulo: Record<
    string,
    { resumoTexto: string; temas: string[] } | null
  > = {};
  for (const c of comentarios) {
    const modulo = c.video.modulo;
    if (!(modulo.id in resumosPorModulo)) {
      resumosPorModulo[modulo.id] = modulo.resumo
        ? { resumoTexto: modulo.resumo.resumoTexto, temas: modulo.resumo.temas }
        : null;
    }
  }

  const comentariosComErro = await prisma.comentario.findMany({
    where: { statusIA: "erro" },
    include: { upload: true },
  });

  const uploadsComErroMap = new Map<
    string,
    { uploadId: string; arquivoNome: string; totalErros: number }
  >();
  for (const c of comentariosComErro) {
    const atual = uploadsComErroMap.get(c.uploadId) ?? {
      uploadId: c.uploadId,
      arquivoNome: c.upload.arquivoNome,
      totalErros: 0,
    };
    atual.totalErros += 1;
    uploadsComErroMap.set(c.uploadId, atual);
  }

  return NextResponse.json({
    stats: computeSentimentStats(paraStats),
    ranking: rankModulos(paraRanking),
    serie: buildTrendSeries(paraSerie),
    resumosPorModulo,
    uploadsComErro: Array.from(uploadsComErroMap.values()),
  });
}
