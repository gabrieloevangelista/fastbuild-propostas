"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/cliente/propostas-api";
import { baixarPdf, useCalculo } from "@/lib/cliente/proposta-calc";
import { useSettings } from "@/lib/cliente/settings-client";
import { brl, dataCurta, m2, quando, type Proposta } from "@/lib/propostas";
import { num } from "@/lib/form";
import Confirmar from "./Confirmar";
import Icone from "./Icone";
import Previa from "./Previa";

export default function Visualizar({ id }: { id: string }) {
  const router = useRouter();
  const { settings: S } = useSettings();
  const [p, setP] = useState<Proposta | null>(null);
  const [erro, setErro] = useState("");
  const [baixando, setBaixando] = useState(false);
  const [excluir, setExcluir] = useState(false);
  const [excluindo, setExcluindo] = useState(false);
  const { cfg, V, html } = useCalculo(p?.form ?? null, S);

  useEffect(() => { api.obter(id).then(setP).catch((e) => setErro(e.message)); }, [id]);

  async function pdf() {
    if (!cfg || !S || !p) return;
    setBaixando(true);
    setErro("");
    try {
      await baixarPdf(cfg, S);
      setP(await api.atualizar(p.id, { pdfEm: new Date().toISOString() }));
    } catch (e) { setErro((e as Error).message); }
    finally { setBaixando(false); }
  }

  async function confirmarExclusao() {
    setExcluindo(true);
    try { await api.excluir(id); router.push("/propostas"); }
    catch (e) { setErro((e as Error).message); setExcluindo(false); setExcluir(false); }
  }

  if (!p) {
    return (
      <div className="pagina">
        <Link href="/propostas" className="voltar"><Icone n="voltar" t={16} />Propostas</Link>
        {erro ? <div className="aviso"><b>Não foi possível abrir</b>{erro}</div> : <div className="esqueleto bloco-esq" />}
      </div>
    );
  }

  const f = p.form;
  const pag = f.pagModo === "medicao" ? `Entrada de ${f.entradaPct}% e medições quinzenais` : `Entrada de ${f.entradaPct}% e ${f.parcelas} parcelas quinzenais`;
  const detalhes: [string, React.ReactNode][] = [
    ["Obra", f.obra || "a preencher"],
    ["Cidade", f.cidade ? `${f.cidade}${f.distanciaKm ? ` · ${f.distanciaKm} km de São Paulo` : ""}` : "a preencher"],
    ["Pavimentos", f.pavimentos.map((x) => `${x.nome} ${x.area ? m2(num(x.area)) : ""}`).join(" · ")],
    ["Mão de obra", isFinite(num(f.moM2)) ? `${brl(num(f.moM2))} por m²` : "a preencher"],
    ["Pagamento", `${pag}. ${f.pixPct}% de desconto no Pix`],
    ["Validade", `${f.validadeDias} dias`],
  ];

  return (
    <div className="pagina">
      <div className="duas">
        <div>
          <Link href="/propostas" className="voltar"><Icone n="voltar" t={16} />Propostas</Link>
          <header className="cab-pagina">
            <div>
              <h1>{f.cliente || "Sem nome"}</h1>
              <p className="sub">
                Criada em {dataCurta(p.criadaEm)} · atualizada {quando(p.atualizadaEm)}
                {p.pdfEm && <> · PDF gerado {quando(p.pdfEm)}</>}
              </p>
            </div>
          </header>

          <div className="barra-acoes">
            <button className="btn prim" onClick={pdf} disabled={!V || baixando}><Icone n="baixar" t={16} />{baixando ? "Gerando PDF" : "Baixar PDF"}</button>
            <Link href={`/propostas/${p.id}/editar`} className="btn"><Icone n="lapis" t={16} />Editar</Link>
            <button className="btn perigo-suave" onClick={() => setExcluir(true)}><Icone n="lixo" t={16} />Excluir</button>
          </div>
          {erro && <p className="erro">{erro}</p>}

          <section className="resumo">
            <div className="rot">Total do investimento</div>
            <div className="total">{V ? brl(V.TOT) : "a preencher"}</div>
            {V && V.LOG_MODO === "a_parte" && <div className="dica">+ logística à parte {brl(V.LOGISTICA)}</div>}
            <div className="nums">
              <div><b>{V ? brl(V.AVISTA) : "-"}</b><span>no Pix</span></div>
              <div><b>{V ? `${V.PRAZO} dias úteis` : "-"}</b><span>{V?.ENTREGA_TXT ? `entrega em ${V.ENTREGA_TXT}` : "prazo da fase cinza"}</span></div>
              <div><b>{V ? m2(V.A) : "-"}</b><span>{V ? (V.MEDICOES ? `${V.MEDICOES.length} medições` : `${V.N_P} parcelas`) : ""}</span></div>
            </div>
          </section>

          <section className="bloco">
            <h2>Detalhes</h2>
            <dl className="detalhes">
              {detalhes.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
            </dl>
          </section>

          {p.arquivos.length > 0 && <p className="dica">Lida de {p.arquivos.join(", ")}.</p>}
        </div>

        <div className="lado">
          <p className="legenda">Prévia da proposta</p>
          {html ? <div className="rolar"><Previa html={html} /></div> : <div className="rolar esqueleto" />}
        </div>
      </div>

      <Confirmar
        aberto={excluir}
        titulo="Excluir proposta?"
        texto={<>A proposta de <b>{f.cliente || "sem nome"}</b> sai do histórico. Esta ação não pode ser desfeita.</>}
        acao="Excluir"
        ocupado={excluindo}
        onConfirmar={confirmarExclusao}
        onFechar={() => !excluindo && setExcluir(false)}
      />
    </div>
  );
}
