import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { listar, salvar, temArmazenamento } from "@/lib/server/propostas";
import type { Proposta } from "@/lib/propostas";

const SEM = "Armazenamento não configurado. Ligue um Blob Store ao projeto na Vercel.";

export async function GET() {
  if (!temArmazenamento()) return NextResponse.json({ erro: SEM }, { status: 503 });
  try { return NextResponse.json({ propostas: await listar() }); }
  catch (e) { return NextResponse.json({ erro: (e as Error).message }, { status: 500 }); }
}

export async function POST(req: Request) {
  if (!temArmazenamento()) return NextResponse.json({ erro: SEM }, { status: 503 });
  const b = (await req.json()) as Partial<Proposta>;
  if (!b.form || !b.resumo) return NextResponse.json({ erro: "Dados da proposta ausentes." }, { status: 400 });
  const agora = new Date().toISOString();
  const p: Proposta = { id: randomUUID().slice(0, 12), criadaEm: agora, atualizadaEm: agora, pdfEm: b.pdfEm ?? null, arquivos: b.arquivos || [], form: b.form, resumo: b.resumo };
  await salvar(p);
  return NextResponse.json({ proposta: p });
}
