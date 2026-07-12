import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ uploadId: string }> }
) {
  const { uploadId } = await params;

  const upload = await prisma.upload.findUnique({ where: { id: uploadId } });
  if (!upload) {
    return NextResponse.json({ erro: "Upload não encontrado." }, { status: 404 });
  }

  const totalProcessado = await prisma.comentario.count({
    where: { uploadId, statusIA: { in: ["concluido", "erro"] } },
  });

  return NextResponse.json({
    status: upload.status,
    totalLinhas: upload.totalLinhas,
    totalProcessado,
  });
}
