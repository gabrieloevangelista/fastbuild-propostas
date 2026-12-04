"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/cliente/propostas-api";
import { brl, m2, quando, type ResumoProposta } from "@/lib/propostas";
import Confirmar from "./Confirmar";
import Icone from "./Icone";

const sem = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export default function Lista() {
  const router = useRouter();
  const [itens, setItens] = useState<ResumoProposta[] | null>(null);
  const [erro, setErro] = useState("");
  const [busca, setBusca] = useState("");
  const [alvo, setAlvo] = useState<ResumoProposta | null>(null);
  const [excluindo, setExcluindo] = useState(false);

  useEffect(() => {
    api.listar().then(setItens).catch((e) => { setErro(e.message); setItens([]); });
  }, []);

  const filtrados = useMemo(() => {
    if (!itens) return [];
    const q = sem(busca.trim());
    return q ? itens.filter((i) => sem(`${i.cliente} ${i.cidade} ${i.obra}`).includes(q)) : itens;
  }, [itens, busca]);

  const soma = (itens || []).reduce((s, i) => s + (i.total || 0), 0);

  async function excluir() {
    if (!alvo) return;
    setExcluindo(true);
    try {
      await api.excluir(alvo.id);
      setItens((l) => (l || []).filter((x) => x.id !== alvo.id));
      setAlvo(null);
    } catch (e) {
      setErro((e as Error).message);
    } finally {
      setExcluindo(false);
    }
  }

  return (
    <div className="pagina">
      <header className="cab-pagina">
        <div>
          <h1>Propostas</h1>
          <p className="sub">
            {itens === null ? "Carregando" : itens.length === 0 ? "Nenhuma proposta salva ainda." : `${itens.length} ${itens.length === 1 ? "proposta" : "propostas"}${soma > 0 ? ` · ${brl(soma)} no total` : ""}`}
          </p>
        </div>
        <Link href="/propostas/nova" className="btn prim"><Icone n="mais" t={16} />Nova proposta</Link>
      </header>

      {erro && <div className="aviso"><b>Não foi possível carregar</b>{erro}</div>}

      {itens && itens.length > 0 && (
        <div className="busca">
          <Icone n="busca" t={16} />
          <input type="text" placeholder="Buscar por cliente, cidade ou endereço" value={busca} onChange={(e) => setBusca(e.target.value)} aria-label="Buscar propostas" />
        </div>
      )}

      {itens === null ? (
        <div className="tabela">{[0, 1, 2].map((i) => <div key={i} className="linha-t esqueleto" />)}</div>
      ) : itens.length === 0 ? (
        <div className="vazio">
          <div className="ico"><Icone n="arquivo" t={22} /></div>
          <strong>Seu histórico aparece aqui</strong>
          <p>Envie o PDF de um projeto e a proposta fica salva para editar, baixar ou consultar depois.</p>
          <Link href="/propostas/nova" className="btn prim"><Icone n="mais" t={16} />Criar a primeira proposta</Link>
        </div>
      ) : (
        <div className="tabela" role="table" aria-label="Propostas">
          <div className="linha-t cab-t" role="row">
            <span role="columnheader">Cliente</span>
            <span role="columnheader">Área</span>
            <span role="columnheader">Total</span>
            <span role="columnheader">Atualizada</span>
            <span role="columnheader" className="sr">Ações</span>
          </div>
          {filtrados.map((i) => (
            <div key={i.id} className="linha-t" role="row" onClick={() => router.push(`/propostas/${i.id}`)}>
              <span role="cell" className="cel-cliente">
                <b>{i.cliente || "Sem nome"}</b>
                <small>{[i.cidade, i.obra].filter(Boolean).join(" · ") || "Endereço a preencher"}</small>
              </span>
              <span role="cell" className="tab">{m2(i.area)}</span>
              <span role="cell" className="tab cel-total">{i.total ? brl(i.total) : <em>a preencher</em>}</span>
              <span role="cell" className="cel-data">
                {quando(i.atualizadaEm)}
                {i.pdfEm && <i className="selo-pdf">PDF</i>}
              </span>
              <span role="cell" className="cel-acoes" onClick={(e) => e.stopPropagation()}>
                <Link href={`/propostas/${i.id}`} className="ico-btn" title="Visualizar" aria-label={`Visualizar proposta de ${i.cliente}`}><Icone n="olho" t={16} /></Link>
                <Link href={`/propostas/${i.id}/editar`} className="ico-btn" title="Editar" aria-label={`Editar proposta de ${i.cliente}`}><Icone n="lapis" t={16} /></Link>
                <button className="ico-btn perigo" title="Excluir" aria-label={`Excluir proposta de ${i.cliente}`} onClick={() => setAlvo(i)}><Icone n="lixo" t={16} /></button>
              </span>
            </div>
          ))}
          {filtrados.length === 0 && <p className="nada">Nenhuma proposta encontrada para “{busca}”.</p>}
        </div>
      )}

      <Confirmar
        aberto={!!alvo}
        titulo="Excluir proposta?"
        texto={<>A proposta de <b>{alvo?.cliente || "sem nome"}</b> sai do histórico. Esta ação não pode ser desfeita.</>}
        acao="Excluir"
        ocupado={excluindo}
        onConfirmar={excluir}
        onFechar={() => !excluindo && setAlvo(null)}
      />
    </div>
  );
}
