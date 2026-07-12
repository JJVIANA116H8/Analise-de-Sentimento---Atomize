import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const cursos = await prisma.curso.findMany({
    include: { modulos: { select: { id: true, nome: true } } },
    orderBy: { nome: "asc" },
  });

  return NextResponse.json({
    cursos: cursos.map((curso) => ({
      id: curso.id,
      nome: curso.nome,
      modulos: curso.modulos,
    })),
  });
}
