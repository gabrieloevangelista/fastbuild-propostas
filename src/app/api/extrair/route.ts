import Anthropic from "@anthropic-ai/sdk";
import { extrairProjeto } from "@/lib/server/extrair";

export const maxDuration = 300;

export async function POST(req: Request) {
  try {
    const body = await req.json();
    return Response.json(await extrairProjeto(body));
  } catch (e) {
    let msg = (e as Error).message;
    if (e instanceof Anthropic.AuthenticationError) msg = "Chave da API do Claude inválida. Confira ANTHROPIC_API_KEY na Vercel.";
    else if (e instanceof Anthropic.RateLimitError) msg = "Limite da API do Claude atingido. Tente de novo em um minuto.";
    else if (e instanceof Anthropic.APIError && e.status === 400 && /credit/i.test(msg)) msg = "Sem créditos na conta da API do Claude. Adicione créditos em console.anthropic.com.";
    return Response.json({ erro: msg }, { status: 400 });
  }
}
