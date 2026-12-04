import { NextResponse } from "next/server";
import { lerSettings, salvarSettings, temBlob } from "@/lib/server/store";
import { mesclarSettings } from "@/lib/settings";

export async function GET() {
  if (!temBlob()) return NextResponse.json({ persistencia: "local", settings: null });
  try {
    return NextResponse.json({ persistencia: "blob", settings: await lerSettings() });
  } catch (e) {
    return NextResponse.json({ persistencia: "blob", settings: null, erro: String((e as Error).message) });
  }
}

export async function PUT(req: Request) {
  if (!temBlob()) return NextResponse.json({ persistencia: "local" });
  const s = mesclarSettings(await req.json());
  await salvarSettings(s);
  return NextResponse.json({ persistencia: "blob", ok: true });
}
