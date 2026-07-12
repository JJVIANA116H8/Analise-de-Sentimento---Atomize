// components/sentimento/RetryBanner.tsx
"use client";

import { useState } from "react";

interface UploadComErro {
  uploadId: string;
  arquivoNome: string;
  totalErros: number;
}

export function RetryBanner({
  uploadsComErro,
}: {
  uploadsComErro: UploadComErro[];
}) {
  const [reprocessando, setReprocessando] = useState<string | null>(null);

  async function tentarNovamente(uploadId: string) {
    setReprocessando(uploadId);
    await fetch("/api/sentimento/reprocessar", {
      method: "POST",
      body: JSON.stringify({ uploadId }),
    });
    setReprocessando(null);
    window.location.reload();
  }

  return (
    <div className="flex flex-col gap-2 rounded-lg border-l-4 border-negativo bg-surface p-4">
      {uploadsComErro.map((upload) => (
        <div key={upload.uploadId} className="flex items-center justify-between">
          <span className="text-foreground/80">
            {upload.totalErros} comentário(s) de &quot;{upload.arquivoNome}&quot;
            falharam ao processar.
          </span>
          <button
            onClick={() => tentarNovamente(upload.uploadId)}
            disabled={reprocessando === upload.uploadId}
            className="rounded-md border border-negativo px-3 py-1 text-sm text-negativo hover:bg-negativo/10 disabled:opacity-50"
          >
            {reprocessando === upload.uploadId ? "Tentando..." : "Tentar novamente"}
          </button>
        </div>
      ))}
    </div>
  );
}
