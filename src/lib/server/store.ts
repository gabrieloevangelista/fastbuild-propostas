// Configurações salvas no Vercel Blob (um único settings.json, com as imagens já embutidas).
// Sem BLOB_READ_WRITE_TOKEN, o servidor responde que não há armazenamento e o navegador guarda localmente.
import { get, put } from "@vercel/blob";
import { mesclarSettings, type Settings } from "../settings";

const ARQ = "config/settings.json";
const acesso = (process.env.BLOB_ACCESS === "public" ? "public" : "private") as "public" | "private";

export const temBlob = () => !!process.env.BLOB_READ_WRITE_TOKEN;

export async function lerSettings(): Promise<Settings | null> {
  if (!temBlob()) return null;
  const r = await get(ARQ, { access: acesso, useCache: false });
  if (!r) return null;
  const txt = await new Response(r.stream).text();
  return mesclarSettings(JSON.parse(txt));
}

export async function salvarSettings(s: Settings): Promise<void> {
  await put(ARQ, JSON.stringify(s), {
    access: acesso,
    allowOverwrite: true,
    addRandomSuffix: false,
    contentType: "application/json",
    cacheControlMaxAge: 60,
  });
}
