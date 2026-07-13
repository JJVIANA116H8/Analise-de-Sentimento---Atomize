import Link from "next/link";

export function EmptyState() {
  return (
    <div className="flex flex-col items-center gap-4 rounded-lg border border-dashed border-border p-12 text-center">
      <p className="text-foreground/60">Nenhum comentário analisado ainda.</p>
      <Link
        href="/painel/sentimento/upload"
        className="rounded-md bg-accent px-4 py-2 font-medium text-background"
      >
        Enviar planilha de comentários
      </Link>
    </div>
  );
}
