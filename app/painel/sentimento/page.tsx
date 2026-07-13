import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { EmptyState } from "@/components/sentimento/EmptyState";

export default async function SentimentoPage() {
  const totalUploads = await prisma.upload.count();

  if (totalUploads === 0) {
    return <EmptyState />;
  }

  redirect("/painel/sentimento/resultados");
}
