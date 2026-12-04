// Sessão simples por senha única (APP_PASSWORD). O cookie guarda um HMAC da senha,
// então trocar a senha na Vercel derruba todas as sessões abertas.
export const COOKIE = "fb_sessao";

export async function tokenEsperado(): Promise<string | null> {
  const senha = process.env.APP_PASSWORD;
  if (!senha) return null;
  const enc = new TextEncoder();
  const chave = await crypto.subtle.importKey("raw", enc.encode(senha), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", chave, enc.encode("fastbuild-propostas"));
  return Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, "0")).join("");
}
