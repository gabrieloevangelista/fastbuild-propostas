"use client";
import { useEffect, useRef, useState } from "react";

const LARGURA = 840; // 210 mm + margem da tela

// Mostra o HTML da proposta numa moldura reduzida para caber na coluna.
export default function Previa({ html }: { html: string }) {
  const caixa = useRef<HTMLDivElement>(null);
  const [k, setK] = useState(0.6);
  const [doc, setDoc] = useState(html);
  const [altura, setAltura] = useState(1200);

  useEffect(() => {
    const t = setTimeout(() => setDoc(html), 350);
    return () => clearTimeout(t);
  }, [html]);

  useEffect(() => {
    const el = caixa.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setK(Math.min(1, el.clientWidth / LARGURA)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div className="previa" ref={caixa} style={{ height: altura * k }}>
      <iframe
        title="Pré-visualização da proposta"
        srcDoc={doc}
        style={{ width: LARGURA, height: altura, transform: `scale(${k})`, colorScheme: "light" }}
        onLoad={(e) => {
          const d = e.currentTarget.contentDocument;
          if (!d) return;
          d.documentElement.style.background = "transparent";
          d.body.style.background = "transparent";
          setAltura(d.documentElement.scrollHeight + 8);
        }}
      />
    </div>
  );
}
