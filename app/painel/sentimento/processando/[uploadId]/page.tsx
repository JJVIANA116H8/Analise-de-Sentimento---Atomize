// app/painel/sentimento/processando/[uploadId]/page.tsx
import { ProcessingStatus } from "@/components/sentimento/ProcessingStatus";

export default async function ProcessandoPage({
  params,
}: {
  params: Promise<{ uploadId: string }>;
}) {
  const { uploadId } = await params;
  return <ProcessingStatus uploadId={uploadId} />;
}
