// components/sentimento/ModuleSummaryCard.tsx
export function ModuleSummaryCard({
  moduloNome,
  resumo,
}: {
  moduloNome: string;
  resumo: { resumoTexto: string; temas: string[] } | null;
}) {
  return (
    <details className="rounded-lg bg-surface p-4">
      <summary className="cursor-pointer font-medium">{moduloNome}</summary>
      {resumo ? (
        <div className="mt-3 flex flex-col gap-2">
          <p className="text-foreground/80">{resumo.resumoTexto}</p>
          <div className="flex flex-wrap gap-2">
            {resumo.temas.map((tema) => (
              <span
                key={tema}
                className="rounded-full bg-accent/10 px-2 py-1 text-xs text-accent"
              >
                {tema}
              </span>
            ))}
          </div>
        </div>
      ) : (
        <p className="mt-3 text-foreground/60">Resumo ainda não gerado.</p>
      )}
    </details>
  );
}
