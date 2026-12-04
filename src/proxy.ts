import { NextResponse, type NextRequest } from "next/server";
import { COOKIE, tokenEsperado } from "./lib/server/sessao";

export async function proxy(req: NextRequest) {
  const esperado = await tokenEsperado();
  if (!esperado) {
    // Sem APP_PASSWORD o app só abre localmente. Publicado, fica bloqueado até a senha ser configurada.
    if (!process.env.VERCEL) return NextResponse.next();
    return new NextResponse("Configure a variavel APP_PASSWORD no projeto da Vercel e faca um novo deploy.", { status: 503 });
  }
  if (req.cookies.get(COOKIE)?.value === esperado) return NextResponse.next();
  if (req.nextUrl.pathname.startsWith("/api/")) {
    return NextResponse.json({ erro: "Sessão expirada. Entre de novo." }, { status: 401 });
  }
  const url = new URL("/login", req.url);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!login|api/login|_next/static|_next/image|favicon.ico|icon.png|apple-icon.png|brand/|fonts/|pdf.worker.min.mjs).*)"],
};
