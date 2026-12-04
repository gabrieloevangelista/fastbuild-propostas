import { NextResponse } from "next/server";
import { COOKIE, tokenEsperado } from "@/lib/server/sessao";

export async function POST(req: Request) {
  const { senha } = await req.json().catch(() => ({ senha: "" }));
  const esperado = await tokenEsperado();
  if (!esperado) return NextResponse.json({ ok: true });
  if (!senha || senha !== process.env.APP_PASSWORD) {
    return NextResponse.json({ erro: "Senha incorreta." }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, esperado, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30 });
  return res;
}
