import { UploadForm } from "@/components/sentimento/UploadForm";

export default function UploadPage() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-semibold">Enviar planilha de comentários</h1>
      <UploadForm />
    </div>
  );
}
