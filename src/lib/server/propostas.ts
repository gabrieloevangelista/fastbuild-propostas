// Propostas salvas: um JSON por proposta e um índice com o resumo de todas, para a listagem abrir rápido.
// Na Vercel usa o mesmo Blob das configurações. Rodando localmente sem Blob, grava em .data/propostas.
import { del, get, put } from "@vercel/blob";
import { promises as fs } from "fs";
import path from "path";
import { temBlob } from "./store";
import type { Proposta, ResumoProposta } from "../propostas";

const acesso = (process.env.BLOB_ACCESS === "public" ? "public" : "private") as "public" | "private";
const PASTA = "propostas";
const INDICE = `${PASTA}/index.json`;
const LOCAL = path.join(process.cwd(), ".data");

export const temArmazenamento = () => temBlob() || !process.env.VERCEL;

async function ler<T>(arq: string): Promise<T | null> {
  if (temBlob()) {
    const r = await get(arq, { access: acesso, useCache: false });
    if (!r) return null;
    return JSON.parse(await new Response(r.stream).text()) as T;
  }
  try { return JSON.parse(await fs.readFile(path.join(LOCAL, arq), "utf8")) as T; }
  catch { return null; }
}

async function gravar(arq: string, dados: unknown) {
  const corpo = JSON.stringify(dados);
  if (temBlob()) {
    await put(arq, corpo, { access: acesso, allowOverwrite: true, addRandomSuffix: false, contentType: "application/json", cacheControlMaxAge: 60 });
    return;
  }
  const f = path.join(LOCAL, arq);
  await fs.mkdir(path.dirname(f), { recursive: true });
  await fs.writeFile(f, corpo);
}

async function apagar(arq: string) {
  if (temBlob()) { await del(arq); return; }
  await fs.rm(path.join(LOCAL, arq), { force: true });
}

const arqDe = (id: string) => `${PASTA}/${id.replace(/[^a-zA-Z0-9_-]/g, "")}.json`;

export async function listar(): Promise<ResumoProposta[]> {
  const idx = (await ler<ResumoProposta[]>(INDICE)) || [];
  return idx.sort((a, b) => b.atualizadaEm.localeCompare(a.atualizadaEm));
}

export const obter = (id: string) => ler<Proposta>(arqDe(id));

export async function salvar(p: Proposta): Promise<void> {
  await gravar(arqDe(p.id), p);
  const idx = (await ler<ResumoProposta[]>(INDICE)) || [];
  const r: ResumoProposta = { id: p.id, criadaEm: p.criadaEm, atualizadaEm: p.atualizadaEm, pdfEm: p.pdfEm, ...p.resumo };
  await gravar(INDICE, [r, ...idx.filter((x) => x.id !== p.id)]);
}

export async function excluir(id: string): Promise<void> {
  await apagar(arqDe(id));
  const idx = (await ler<ResumoProposta[]>(INDICE)) || [];
  await gravar(INDICE, idx.filter((x) => x.id !== id));
}
