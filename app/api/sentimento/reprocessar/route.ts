import { NextResponse } from "next/server";
import { processarUpload } from "@/lib/processamento";

export async function POST(request: Request) {
  const { uploadId } = (await request.json()) as { uploadId: string };
  await processarUpload(uploadId);
  return NextResponse.json({ status: "concluido" });
}
