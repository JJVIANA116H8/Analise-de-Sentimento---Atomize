import { NextRequest, NextResponse, after } from "next/server";
import { prisma } from "@/lib/prisma";
import { parseComentariosCsv, CsvVazioError } from "@/lib/csv";
import { processarUpload } from "@/lib/processamento";

export async function POST(request: NextRequest) {
  const formData = await request.formData();
  const arquivo = formData.get("arquivo");

  if (!(arquivo instanceof File)) {
    return NextResponse.json({ erro: "Nenhum arquivo enviado." }, { status: 400 });
  }

  const conteudo = await arquivo.text();

  let linhas;
  try {
    linhas = parseComentariosCsv(conteudo);
  } catch (erro) {
    if (erro instanceof CsvVazioError) {
      return NextResponse.json({ erro: erro.message }, { status: 400 });
    }
    throw erro;
  }

  const upload = await prisma.upload.create({
    data: {
      arquivoNome: arquivo.name,
      totalLinhas: linhas.length,
      status: "processando",
    },
  });

  for (const linha of linhas) {
    const curso = await prisma.curso.upsert({
      where: { nome: linha.curso },
      create: { nome: linha.curso },
      update: {},
    });

    const modulo = await prisma.modulo.upsert({
      where: { cursoId_nome: { cursoId: curso.id, nome: linha.modulo } },
      create: { nome: linha.modulo, cursoId: curso.id },
      update: {},
    });

    const video = await prisma.video.upsert({
      where: { moduloId_titulo: { moduloId: modulo.id, titulo: linha.video } },
      create: { titulo: linha.video, moduloId: modulo.id },
      update: {},
    });

    await prisma.comentario.create({
      data: {
        texto: linha.comentario,
        data: new Date(linha.data),
        videoId: video.id,
        uploadId: upload.id,
      },
    });
  }

  after(() => processarUpload(upload.id));

  return NextResponse.json({ uploadId: upload.id });
}
