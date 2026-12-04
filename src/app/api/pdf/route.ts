import { calcular } from "@/lib/calc/calculo.js";
import { renderProposta } from "@/lib/proposta-html";
import { mesclarSettings } from "@/lib/settings";
import { fontesEmbutidas, htmlParaPdf, imagensEmbutidas } from "@/lib/server/pdf";

export const maxDuration = 60;

export async function POST(req: Request) {
  try {
    const { cfg, settings } = await req.json();
    const S = mesclarSettings(settings);
    const V = calcular(cfg);
    const html = renderProposta(V, cfg, S, imagensEmbutidas(S), fontesEmbutidas());
    const pdf = await htmlParaPdf(html);
    const nome = `Proposta_${S.empresa.nome}_${V.ARQ}.pdf`.replace(/[^\w.-]+/g, "_");
    return new Response(Buffer.from(pdf), {
      headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${nome}"` },
    });
  } catch (e) {
    return Response.json({ erro: (e as Error).message }, { status: 400 });
  }
}
