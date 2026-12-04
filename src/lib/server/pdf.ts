// HTML -> PDF com Chromium. Na Vercel usa o @sparticuz/chromium; localmente, o Chrome indicado em CHROME_PATH.
import fs from "node:fs";
import path from "node:path";
import puppeteer, { type Browser } from "puppeteer-core";
import { IMAGENS_PADRAO, type Imagens, type Settings } from "../settings";
import { fontCssData } from "../fontes";
import type { ImagensResolvidas } from "../proposta-html";

const PUB = path.join(process.cwd(), "public");
const MIME: Record<string, string> = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp" };

function arquivoComoDataUrl(rel: string) {
  const f = path.join(PUB, rel);
  return `data:${MIME[path.extname(f).toLowerCase()] || "application/octet-stream"};base64,${fs.readFileSync(f).toString("base64")}`;
}

export function imagensEmbutidas(S: Settings): ImagensResolvidas {
  const out = {} as ImagensResolvidas;
  for (const k of Object.keys(IMAGENS_PADRAO) as (keyof Imagens)[]) {
    const v = S.imagens[k];
    out[k] = v && v.startsWith("data:") ? v : arquivoComoDataUrl(IMAGENS_PADRAO[k]);
  }
  return out;
}

export const fontesEmbutidas = () => fontCssData((f) => fs.readFileSync(path.join(PUB, "fonts", f)));

async function abrir(): Promise<Browser> {
  if (process.env.CHROME_PATH) {
    return puppeteer.launch({ executablePath: process.env.CHROME_PATH, headless: true, args: ["--no-sandbox"] });
  }
  const chromium = (await import("@sparticuz/chromium")).default;
  return puppeteer.launch({
    args: await puppeteer.defaultArgs({ args: chromium.args, headless: "shell" }),
    executablePath: await chromium.executablePath(),
    headless: "shell",
  });
}

export async function htmlParaPdf(html: string): Promise<Uint8Array> {
  const browser = await abrir();
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 794, height: 1123 });
    await page.setContent(html, { waitUntil: "load" });
    await page.waitForFunction("window.__pronto === true", { timeout: 20000 });
    return await page.pdf({ format: "A4", printBackground: true, preferCSSPageSize: true });
  } finally {
    await browser.close();
  }
}
