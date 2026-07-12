// components/sentimento/UploadForm.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function UploadForm() {
  const router = useRouter();
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [preview, setPreview] = useState<string[]>([]);
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function handleArquivoSelecionado(evento: React.ChangeEvent<HTMLInputElement>) {
    const selecionado = evento.target.files?.[0] ?? null;
    setArquivo(selecionado);
    setErro(null);
    if (selecionado) {
      const texto = await selecionado.text();
      setPreview(texto.split("\n").slice(0, 4));
    } else {
      setPreview([]);
    }
  }

  async function handleSubmit(evento: React.FormEvent) {
    evento.preventDefault();
    if (!arquivo) return;

    setEnviando(true);
    setErro(null);

    const formData = new FormData();
    formData.set("arquivo", arquivo);

    const resposta = await fetch("/api/sentimento/upload", {
      method: "POST",
      body: formData,
    });
    const json = await resposta.json();

    setEnviando(false);

    if (!resposta.ok) {
      setErro(json.erro ?? "Erro ao enviar o arquivo.");
      return;
    }

    router.push(`/painel/sentimento/processando/${json.uploadId}`);
  }

  return (
    <form onSubmit={handleSubmit} className="flex max-w-xl flex-col gap-4">
      <label className="flex cursor-pointer flex-col items-center gap-2 rounded-lg border-2 border-dashed border-border p-8 text-center hover:border-accent">
        <span className="text-foreground/70">
          Selecione a planilha (Curso, Módulo, Vídeo, Comentário, Data)
        </span>
        <input
          type="file"
          accept=".csv"
          className="hidden"
          onChange={handleArquivoSelecionado}
        />
        {arquivo && <span className="text-sm text-accent">{arquivo.name}</span>}
      </label>

      {preview.length > 0 && (
        <div className="rounded-lg bg-surface p-4 text-sm text-foreground/70">
          <p className="mb-2 font-medium text-foreground">Pré-visualização:</p>
          {preview.map((linha, i) => (
            <p key={i} className="truncate">
              {linha}
            </p>
          ))}
        </div>
      )}

      {erro && <p className="text-negativo">{erro}</p>}

      <button
        type="submit"
        disabled={!arquivo || enviando}
        className="rounded-md bg-accent px-4 py-2 font-medium text-background disabled:opacity-50"
      >
        {enviando ? "Enviando..." : "Processar com IA"}
      </button>
    </form>
  );
}
