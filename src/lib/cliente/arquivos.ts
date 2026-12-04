"use client";
// Prepara os arquivos do projeto para a leitura. PDFs pequenos vão inteiros; os grandes viram imagens das pranchas
// (o limite de envio da Vercel é 4,5 MB por requisição).

const LIMITE_PDF = 3_000_000;
const ORCAMENTO_IMAGENS = 3_300_000; // em caracteres de base64
const MAX_PAGINAS = 16;
const LADO = 1568;

export type EntradaExtracao =
  | { tipo: "pdf"; arquivos: { nome: string; base64: string }[] }
  | { tipo: "imagens"; paginas: string[]; texto: string };

function paraBase64(buf: ArrayBuffer) {
  let s = "";
  const b = new Uint8Array(buf);
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s);
}

async function recortes(desenhar: (lado: number) => Promise<HTMLCanvasElement>) {
  const g = await desenhar(LADO * 2);
  const out: HTMLCanvasElement[] = [];
  const w = Math.ceil(g.width / 2), h = Math.ceil(g.height / 2);
  for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    c.getContext("2d")!.drawImage(g, x * w, y * h, w, h, 0, 0, w, h);
    out.push(c);
  }
  return out;
}

function canvasJpeg(c: HTMLCanvasElement, q: number) {
  return c.toDataURL("image/jpeg", q).split(",")[1];
}

function reduzir(src: CanvasImageSource, w: number, h: number, lado: number) {
  const k = Math.min(1, lado / Math.max(w, h));
  const c = document.createElement("canvas");
  c.width = Math.round(w * k); c.height = Math.round(h * k);
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(src, 0, 0, c.width, c.height);
  return c;
}

export async function prepararEntrada(files: File[], aviso: (s: string) => void): Promise<EntradaExtracao> {
  const pdfs = files.filter((f) => f.type === "application/pdf" || /\.pdf$/i.test(f.name));
  const total = files.reduce((s, f) => s + f.size, 0);
  if (pdfs.length === files.length && total <= LIMITE_PDF) {
    return { tipo: "pdf", arquivos: await Promise.all(files.map(async (f) => ({ nome: f.name, base64: paraBase64(await f.arrayBuffer()) }))) };
  }

  aviso("Convertendo as pranchas em imagens");
  const canvases: HTMLCanvasElement[] = [];
  const fontes: ((lado: number) => Promise<HTMLCanvasElement>)[] = [];
  let texto = "";
  for (const f of files) {
    if (canvases.length >= MAX_PAGINAS) break;
    if (/^image\//.test(f.type)) {
      const bmp = await createImageBitmap(f);
      canvases.push(reduzir(bmp, bmp.width, bmp.height, LADO));
      fontes.push(async (lado) => reduzir(bmp, bmp.width, bmp.height, lado));
      continue;
    }
    const pdfjs = await import("pdfjs-dist");
    pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
    const doc = await pdfjs.getDocument({ data: await f.arrayBuffer() }).promise;
    for (let n = 1; n <= doc.numPages && canvases.length < MAX_PAGINAS; n++) {
      const page = await doc.getPage(n);
      const base = page.getViewport({ scale: 1 });
      const desenhar = async (lado: number) => {
        const vp = page.getViewport({ scale: lado / Math.max(base.width, base.height) });
        const c = document.createElement("canvas");
        c.width = Math.round(vp.width); c.height = Math.round(vp.height);
        await page.render({ canvas: c, viewport: vp, background: "#ffffff" }).promise;
        return c;
      };
      canvases.push(await desenhar(LADO));
      fontes.push(desenhar);
      const tc = await page.getTextContent();
      const linha = tc.items.map((i) => ("str" in i ? i.str : "")).filter(Boolean).join(" ");
      if (linha.trim()) texto += `\n[${f.name}, página ${n}]\n${linha}`;
    }
  }
  if (!canvases.length) throw new Error("Nenhuma página encontrada nos arquivos.");

  // Poucas pranchas grandes: além da visão geral, manda cada prancha em 4 recortes com mais resolução,
  // para cotas e quadro de áreas ficarem legíveis.
  if (canvases.length <= 3 && fontes.length === canvases.length) {
    for (const g of fontes.slice()) canvases.push(...(await recortes(g)));
  }

  // Ajusta a qualidade até caber no limite de envio.
  for (const [q, lado] of [[0.8, LADO], [0.65, LADO], [0.55, 1300], [0.5, 1100], [0.45, 900]] as const) {
    const paginas = canvases.map((c) => canvasJpeg(lado === LADO ? c : reduzir(c, c.width, c.height, lado), q));
    const tam = paginas.reduce((s, p) => s + p.length, 0) + Math.min(texto.length, 60000);
    if (tam <= ORCAMENTO_IMAGENS) return { tipo: "imagens", paginas, texto: texto.slice(0, 60000) };
  }
  throw new Error("O projeto tem pranchas demais para enviar de uma vez. Envie só as plantas e o quadro de áreas.");
}

// Imagem de configuração (logo, capa) comprimida para guardar junto das configurações.
export async function imagemParaDataUrl(f: File, lado: number, png = false): Promise<string> {
  const bmp = await createImageBitmap(f);
  const k = Math.min(1, lado / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  const ctx = c.getContext("2d")!;
  if (!png) { ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height); }
  ctx.drawImage(bmp, 0, 0, c.width, c.height);
  return png ? c.toDataURL("image/png") : c.toDataURL("image/jpeg", 0.85);
}
