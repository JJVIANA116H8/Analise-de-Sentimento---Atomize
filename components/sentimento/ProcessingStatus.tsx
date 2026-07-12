// components/sentimento/ProcessingStatus.tsx
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

interface StatusResposta {
  status: string;
  totalLinhas: number;
  totalProcessado: number;
}

export function ProcessingStatus({ uploadId }: { uploadId: string }) {
  const router = useRouter();
  const [status, setStatus] = useState<StatusResposta | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let cancelado = false;
    let intervalo: ReturnType<typeof setInterval> | undefined;

    async function consultar() {
      try {
        const resposta = await fetch(`/api/sentimento/status/${uploadId}`);
        if (cancelado) return;

        if (!resposta.ok) {
          setErro("Não foi possível verificar o status do processamento.");
          if (intervalo) clearInterval(intervalo);
          return;
        }

        const json = (await resposta.json()) as StatusResposta;
        if (cancelado) return;

        setStatus(json);
        if (json.status === "concluido") {
          router.push("/painel/sentimento/resultados");
        }
      } catch {
        if (cancelado) return;
        setErro("Não foi possível verificar o status do processamento.");
        if (intervalo) clearInterval(intervalo);
      }
    }

    consultar();
    intervalo = setInterval(consultar, 2000);
    return () => {
      cancelado = true;
      if (intervalo) clearInterval(intervalo);
    };
  }, [uploadId, router]);

  if (erro) {
    return (
      <div className="flex max-w-xl flex-col gap-3">
        <p className="text-foreground/70">{erro}</p>
      </div>
    );
  }

  const progresso = status ? status.totalProcessado / status.totalLinhas : 0;

  return (
    <div className="flex max-w-xl flex-col gap-3">
      <p className="text-foreground/70">Analisando comentários com IA...</p>
      <div className="h-2 w-full overflow-hidden rounded-full bg-surface">
        <div
          className="h-full bg-accent transition-all"
          style={{ width: `${Math.round(progresso * 100)}%` }}
        />
      </div>
      {status && (
        <p className="text-sm text-foreground/60">
          {status.totalProcessado} de {status.totalLinhas} comentários processados
        </p>
      )}
    </div>
  );
}
