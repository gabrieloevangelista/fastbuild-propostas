import { NextResponse } from "next/server";
import { excluir, obter, salvar, temArmazenamento } from "@/lib/server/propostas";
import type { Proposta } from "@/lib/propostas";

type Ctx = { params: Promise<{ id: string }> };
const SEM = () => NextResponse.json({ erro: "Armazenamento não configurado." }, { status: 503 });
const NAO = () => NextResponse.json({ erro: "Proposta não encontrada." }, { status: 404 });

export async function GET(_: Request, { params }: Ctx) {
  if (!temArmazenamento()) return SEM();
  const p = await obter((await params).id);
  return p ? NextResponse.json({ proposta: p }) : NAO();
}

export async function PUT(req: Request, { params }: Ctx) {
  if (!temArmazenamento()) return SEM();
  const atual = await obter((await params).id);
  if (!atual) return NAO();
  const b = (await req.json()) as Partial<Proposta>;
  const p: Proposta = {
    ...atual,
    form: b.form ?? atual.form,
    resumo: b.resumo ?? atual.resumo,
    arquivos: b.arquivos ?? atual.arquivos,
    pdfEm: b.pdfEm ?? atual.pdfEm ?? null,
    atualizadaEm: new Date().toISOString(),
  };
  await salvar(p);
  return NextResponse.json({ proposta: p });
}

export async function DELETE(_: Request, { params }: Ctx) {
  if (!temArmazenamento()) return SEM();
  await excluir((await params).id);
  return NextResponse.json({ ok: true });
}
