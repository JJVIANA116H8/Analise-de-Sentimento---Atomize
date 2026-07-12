// app/painel/historico/page.tsx
import { prisma } from "@/lib/prisma";

export default async function HistoricoPage() {
  const uploads = await prisma.upload.findMany({
    orderBy: { criadoEm: "desc" },
  });

  if (uploads.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-border p-6 text-foreground/60">
        Sem eventos registados para os filtros atuais no período carregado.
      </div>
    );
  }

  return (
    <ul className="flex flex-col gap-3">
      {uploads.map((upload) => (
        <li
          key={upload.id}
          className="rounded-lg border-l-4 border-accent bg-surface p-4"
        >
          <p className="font-medium">Upload processado — {upload.arquivoNome}</p>
          <p className="text-sm text-foreground/60">
            {upload.totalLinhas} comentários · status: {upload.status} ·{" "}
            {upload.criadoEm.toLocaleString("pt-BR")}
          </p>
        </li>
      ))}
    </ul>
  );
}
