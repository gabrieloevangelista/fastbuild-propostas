"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { formDaExtracao, formParaCfg, formVazio, num, somaAreas, type Form } from "@/lib/form";
import { calcular } from "@/lib/calc/calculo.js";
import { useSettings } from "@/lib/cliente/settings-client";
import { prepararEntrada } from "@/lib/cliente/arquivos";
import { api } from "@/lib/cliente/propostas-api";
import { baixarPdf, resumoDe, useCalculo } from "@/lib/cliente/proposta-calc";
import { brl, m2, quando } from "@/lib/propostas";
import Icone from "./Icone";
import Previa from "./Previa";

const RASCUNHO = "fb_rascunho";
const ULTIMO_M2 = "fb_ultimo_m2";

type Etapa = "envio" | "lendo" | "form" | "carregando";

export default function Editor({ id: idInicial }: { id?: string }) {
  const { settings: S } = useSettings();
  const [id, setId] = useState(idInicial);
  const [etapa, setEtapa] = useState<Etapa>(idInicial ? "carregando" : "envio");
  const [form, setForm] = useState<Form | null>(null);
  const [arquivos, setArquivos] = useState<string[]>([]);
  const [status, setStatus] = useState("");
  const [erro, setErro] = useState("");
  const [baixando, setBaixando] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [salvo, setSalvo] = useState<{ json: string; em: string } | null>(null);
  const [sobre, setSobre] = useState(false);
  const [ultimoM2, setUltimoM2] = useState("");
  const [verPrevia, setVerPrevia] = useState(false);
  const [rascunho, setRascunho] = useState<{ form: Form; arquivos: string[] } | null>(null);
  const input = useRef<HTMLInputElement>(null);

  // Proposta existente vem do histórico; uma nova retoma o rascunho deste navegador.
  useEffect(() => {
    if (!S) return;
    setUltimoM2(localStorage.getItem(ULTIMO_M2) || "");
    if (idInicial) {
      api.obter(idInicial)
        .then((p) => { const f = { ...formVazio(S), ...p.form }; setForm(f); setArquivos(p.arquivos); setSalvo({ json: JSON.stringify(f), em: p.atualizadaEm }); setEtapa("form"); })
        .catch((e) => { setErro(e.message); setEtapa("form"); });
      return;
    }
    try {
      const r = JSON.parse(localStorage.getItem(RASCUNHO) || "null");
      if (r?.form) setRascunho({ form: { ...formVazio(S), ...r.form }, arquivos: r.arquivos || [] });
    } catch {}
  }, [S, idInicial]);

  useEffect(() => {
    if (!id && form && etapa === "form") {
      try { localStorage.setItem(RASCUNHO, JSON.stringify({ form, arquivos })); } catch {}
    }
  }, [id, form, arquivos, etapa]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => (f ? { ...f, [k]: v } : f));
  const { cfg, V, erro: erroCalc, html } = useCalculo(form, S);
  const calc = { erro: erroCalc };
  const pendente = !!form && JSON.stringify(form) !== salvo?.json;

  useEffect(() => {
    if (!pendente) return;
    const aviso = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener("beforeunload", aviso);
    return () => window.removeEventListener("beforeunload", aviso);
  }, [pendente]);

  async function ler(files: File[]) {
    if (!S || !files.length) return;
    setErro("");
    setArquivos(files.map((f) => f.name));
    setEtapa("lendo");
    try {
      setStatus("Preparando os arquivos");
      const entrada = await prepararEntrada(files, setStatus);
      setStatus("Lendo o projeto. Costuma levar de 30 segundos a 1 minuto");
      const r = await fetch("/api/extrair", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(entrada) });
      if (r.status === 401) { location.href = "/login"; return; }
      const j = await r.json().catch(() => ({ erro: r.status === 413 ? "Arquivo grande demais para enviar." : "Falha na leitura do projeto." }));
      if (!r.ok) throw new Error(j.erro);
      const f = formDaExtracao(S, j);
      // Sem padrão nas configurações, usa o último valor por m² aplicado para a proposta já sair calculada.
      if (!f.moM2) f.moM2 = localStorage.getItem(ULTIMO_M2) || "";
      setForm(f);
      setEtapa("form");
      // Já entra no histórico, calculada, assim que a leitura termina.
      try {
        let V = null;
        try { V = calcular(formParaCfg(f)); } catch {}
        const nomes = files.map((x) => x.name);
        const p = await api.criar({ form: f, arquivos: nomes, resumo: resumoDe(f, V) });
        setId(p.id);
        localStorage.removeItem(RASCUNHO);
        window.history.replaceState(null, "", `/propostas/${p.id}/editar`);
        setSalvo({ json: JSON.stringify(f), em: p.atualizadaEm });
      } catch (e) {
        setErro("A proposta foi lida mas não entrou no histórico: " + (e as Error).message);
      }
    } catch (e) {
      setErro((e as Error).message);
      setEtapa("envio");
    }
  }

  function continuar() {
    if (!rascunho) return;
    setForm(rascunho.form);
    setArquivos(rascunho.arquivos);
    setEtapa("form");
  }

  function manual() {
    if (!S) return;
    setForm(formVazio(S));
    setArquivos([]);
    setEtapa("form");
  }

  function descartar() {
    if (form && (form.cliente || form.moM2 || arquivos.length) && !confirm("Descartar esta proposta? Os dados preenchidos serão apagados.")) return;
    localStorage.removeItem(RASCUNHO);
    setForm(null);
    setArquivos([]);
    setErro("");
    setEtapa("envio");
  }

  async function gravar(extra: { pdfEm?: string } = {}) {
    if (!form) return;
    const dados = { form, arquivos, resumo: resumoDe(form, V), ...extra };
    const p = id ? await api.atualizar(id, dados) : await api.criar(dados);
    if (!id) {
      setId(p.id);
      localStorage.removeItem(RASCUNHO);
      window.history.replaceState(null, "", `/propostas/${p.id}/editar`);
    }
    setSalvo({ json: JSON.stringify(form), em: p.atualizadaEm });
    if (isFinite(num(form.moM2))) { localStorage.setItem(ULTIMO_M2, form.moM2); setUltimoM2(form.moM2); }
  }

  async function salvar() {
    setSalvando(true);
    setErro("");
    try { await gravar(); }
    catch (e) { setErro((e as Error).message); }
    finally { setSalvando(false); }
  }

  async function baixar() {
    if (!cfg || !S) return;
    setBaixando(true);
    setErro("");
    try {
      await baixarPdf(cfg, S);
      if (form?.moM2) { localStorage.setItem(ULTIMO_M2, form.moM2); setUltimoM2(form.moM2); }
      await gravar({ pdfEm: new Date().toISOString() });
    } catch (e) {
      setErro((e as Error).message);
    } finally {
      setBaixando(false);
    }
  }

  if (!S || etapa === "carregando") return <div className="pagina"><div className="esqueleto bloco-esq" /></div>;

  if (idInicial && !form) {
    return <div className="pagina"><Link href="/propostas" className="voltar"><Icone n="voltar" t={16} />Propostas</Link><div className="aviso"><b>Não foi possível abrir</b>{erro || "Proposta não encontrada."}</div></div>;
  }

  if (etapa !== "form" || !form) {
    return (
      <div className="pagina">
        <div className="envio">
          {etapa === "lendo" ? (
            <div className="lendo">
              <strong>{status}</strong>
              <div className="arquivos">{arquivos.join(", ")}</div>
              <div className="barra"><div /></div>
            </div>
          ) : (
            <>
              {rascunho && (
                <div className="retomar">
                  <span>Você tem um rascunho não salvo{rascunho.form.cliente ? <> de <b>{rascunho.form.cliente}</b></> : ""}.</span>
                  <span className="retomar-acoes">
                    <button className="link" onClick={continuar}>Continuar</button>
                    <button className="link apagar" onClick={() => { localStorage.removeItem(RASCUNHO); setRascunho(null); }}>Descartar</button>
                  </span>
                </div>
              )}
              <h1>Nova proposta</h1>
              <p className="sub">Envie o PDF do projeto e a proposta sai calculada: cliente, endereço, áreas por pavimento, lajes e prazo. Ela já fica salva no histórico para você conferir e ajustar.</p>
              <div
                className={"soltar" + (sobre ? " sobre" : "")}
                role="button"
                tabIndex={0}
                onClick={() => input.current?.click()}
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); input.current?.click(); } }}
                onDragOver={(e) => { e.preventDefault(); setSobre(true); }}
                onDragLeave={() => setSobre(false)}
                onDrop={(e) => { e.preventDefault(); setSobre(false); ler(Array.from(e.dataTransfer.files)); }}
              >
                <div className="ico">
                  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 15V4" /><path d="m7 9 5-5 5 5" /><path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" /></svg>
                </div>
                <strong>{sobre ? "Solte para ler o projeto" : "Envie o projeto arquitetônico"}</strong>
                <p>Arraste os arquivos aqui ou clique para escolher. Pranchas separadas podem ir juntas.</p>
                <p className="fmt">PDF, JPG ou PNG</p>
              </div>
              <input ref={input} type="file" accept="application/pdf,image/*" multiple hidden onChange={(e) => ler(Array.from(e.target.files || []))} />
              {erro && <p className="erro">{erro}</p>}
              <p className="alt">Sem o projeto em mãos? <button className="link" onClick={manual}>Preencher os dados manualmente</button></p>
            </>
          )}
        </div>
      </div>
    );
  }

  const km = num(form.distanciaKm);
  const soma = somaAreas(form);
  const faltas = ([
    !isFinite(num(form.moM2)) && { id: "mo", t: "Valor por m² de mão de obra" },
    !form.cliente.trim() && { id: "cli", t: "Nome do cliente" },
    !form.obra.trim() && { id: "obra", t: "Endereço da obra" },
    !form.inicio && { id: "ini", t: "Mês de início", opc: true },
  ].filter(Boolean)) as { id: string; t: string; opc?: boolean }[];
  const nPend = faltas.filter((f) => !f.opc).length;
  const ir = (id: string) => { const el = document.getElementById(id); el?.scrollIntoView({ behavior: "smooth", block: "center" }); setTimeout(() => el?.focus({ preventScroll: true }), 350); };
  const botoes = (mobile = false) => (
    <>
      <button className={"btn prim" + (mobile ? "" : " cheio")} onClick={salvar} disabled={salvando || !pendente}>
        <Icone n="check" t={16} />{salvando ? "Salvando" : pendente ? "Salvar" : "Salva"}
      </button>
      <button className="btn" onClick={baixar} disabled={!V || baixando} title="Baixar PDF" aria-label="Baixar PDF">
        <Icone n="baixar" t={16} />{mobile ? "" : baixando ? "Gerando PDF" : "PDF"}
      </button>
    </>
  );

  return (
    <div className="pagina com-barra">
      <div className="duas">
        <div>
          <Link href={id ? `/propostas/${id}` : "/propostas"} className="voltar"><Icone n="voltar" t={16} />{id ? "Voltar à proposta" : "Propostas"}</Link>
          <div className="cab">
            <h1>{form.cliente || (id ? "Sem nome" : "Nova proposta")}</h1>
            {!id && <button className="link" onClick={descartar}>Descartar</button>}
          </div>
          <p className="sub estado">
            <span className={"ponto " + (pendente ? "aberto" : "salvo")} />
            {salvando ? "Salvando" : pendente ? (id ? "Alterações não salvas" : "Ainda não salva no histórico") : `Salva ${quando(salvo!.em)}`}
            {arquivos.length > 0 && <span className="arq">· lida de {arquivos.join(", ")}</span>}
          </p>

          {form.pontos.length > 0 && (
            <div className="aviso">
              <b>Conferir no projeto</b>
              <ul>{form.pontos.map((p, i) => <li key={i}>{p}</li>)}</ul>
            </div>
          )}

          <section className="bloco">
            <h2>Valores</h2>
            <div className="campo destaque">
              <label htmlFor="mo">Mão de obra até a fase cinza</label>
              <div className="prefixo sufixo">
                <span>R$</span>
                <input id="mo" type="text" inputMode="decimal" value={form.moM2} placeholder={ultimoM2 ? `último usado: ${ultimoM2}` : "por m²"} onChange={(e) => set("moM2", e.target.value)} />
                <span style={{ left: "auto", right: 10 }}>/m²</span>
              </div>
              <div className="dica">Valor cheio por m², já com o BDI. Confirme com o Ronildo antes de enviar ao cliente.</div>
            </div>
            <div className="linha">
              <div className="campo">
                <label htmlFor="bdi">BDI</label>
                <div className="sufixo"><input id="bdi" type="text" inputMode="decimal" value={form.bdiPct} onChange={(e) => set("bdiPct", e.target.value)} /><span>%</span></div>
                <div className="dica">Incluso no valor por m².</div>
              </div>
              <div className="campo">
                <label htmlFor="imp">Impostos (nota fiscal)</label>
                <div className="sufixo"><input id="imp" type="text" inputMode="decimal" value={form.impostosPct} onChange={(e) => set("impostosPct", e.target.value)} /><span>%</span></div>
                <div className="dica">Somados ao total.</div>
              </div>
            </div>
          </section>

          <section className="bloco">
            <h2>Cliente e obra</h2>
            <div className="campo"><label htmlFor="cli">Cliente</label><input id="cli" type="text" value={form.cliente} onChange={(e) => set("cliente", e.target.value)} /></div>
            <div className="campo"><label htmlFor="obra">Endereço da obra</label><input id="obra" type="text" value={form.obra} onChange={(e) => set("obra", e.target.value)} /></div>
            <div className="linha">
              <div className="campo"><label htmlFor="cid">Cidade</label><input id="cid" type="text" value={form.cidade} onChange={(e) => set("cidade", e.target.value)} /></div>
              <div className="campo">
                <label htmlFor="km">Distância de São Paulo</label>
                <div className="sufixo"><input id="km" type="text" inputMode="numeric" value={form.distanciaKm} onChange={(e) => set("distanciaKm", e.target.value)} /><span>km</span></div>
              </div>
            </div>
            <div className="linha">
              <div className="campo"><label htmlFor="tit">Título da proposta</label><input id="tit" type="text" value={form.titulo} placeholder={V?.TITULO} onChange={(e) => set("titulo", e.target.value)} /></div>
              <div className="campo"><label htmlFor="tipo">Tipo</label><input id="tipo" type="text" value={form.tipo} placeholder={V?.TIPO} onChange={(e) => set("tipo", e.target.value)} /></div>
            </div>
          </section>

          <section className="bloco">
            <h2>Áreas e estrutura</h2>
            {form.pavimentos.map((p, i) => (
              <div className="pav" key={i}>
                <input type="text" value={p.nome} aria-label="Pavimento" onChange={(e) => set("pavimentos", form.pavimentos.map((x, j) => (j === i ? { ...x, nome: e.target.value } : x)))} />
                <div className="sufixo"><input type="text" inputMode="decimal" value={p.area} aria-label="Área" onChange={(e) => set("pavimentos", form.pavimentos.map((x, j) => (j === i ? { ...x, area: e.target.value } : x)))} /><span>m²</span></div>
                <button className="x" title="Remover" onClick={() => set("pavimentos", form.pavimentos.filter((_, j) => j !== i))} disabled={form.pavimentos.length === 1}>×</button>
              </div>
            ))}
            <div className="campo"><button className="link" onClick={() => set("pavimentos", [...form.pavimentos, { nome: "Superior", area: "" }])}>Adicionar pavimento</button></div>
            <div className="campo">
              <label htmlFor="ac">Área cobrada</label>
              <div className="sufixo"><input id="ac" type="text" inputMode="decimal" value={form.areaCobrada} placeholder={soma ? soma.toLocaleString("pt-BR", { maximumFractionDigits: 2 }) : ""} onChange={(e) => set("areaCobrada", e.target.value)} /><span>m²</span></div>
              <div className="dica">Em branco usa a soma dos pavimentos.</div>
            </div>
            <label className="check"><input type="checkbox" checked={form.lajes} onChange={(e) => set("lajes", e.target.checked)} /> Laje de piso com EPS entre pavimentos</label>
            <label className="check"><input type="checkbox" checked={form.lajeCobertura} onChange={(e) => set("lajeCobertura", e.target.checked)} /> Laje de cobertura com EPS</label>
            <div className="campo">
              <span className="rotulo">Complexidade do projeto</span>
              <div className="seg">
                {(["simples", "media", "alta"] as const).map((c) => (
                  <button key={c} className={form.complexidade === c ? "on" : ""} onClick={() => set("complexidade", c)}>{c === "media" ? "Média" : c[0].toUpperCase() + c.slice(1)}</button>
                ))}
              </div>
              <div className="dica">Ajusta o prazo: simples 1,00, média 1,15, alta 1,30.</div>
            </div>
          </section>

          <section className="bloco">
            <h2>Prazo e pagamento</h2>
            <div className="linha">
              <div className="campo"><label htmlFor="ini">Mês de início</label><input id="ini" type="month" value={form.inicio} onChange={(e) => set("inicio", e.target.value)} /></div>
              <div className="campo">
                <label htmlFor="val">Validade</label>
                <div className="sufixo"><input id="val" type="text" inputMode="numeric" value={form.validadeDias} onChange={(e) => set("validadeDias", e.target.value)} /><span>dias</span></div>
              </div>
            </div>
            <div className="campo">
              <span className="rotulo">Forma de pagamento</span>
              <div className="seg">
                <button className={form.pagModo === "medicao" ? "on" : ""} onClick={() => set("pagModo", "medicao")}>Medição quinzenal</button>
                <button className={form.pagModo === "parcelas" ? "on" : ""} onClick={() => set("pagModo", "parcelas")}>Parcelas iguais</button>
              </div>
              <div className="dica">{form.pagModo === "medicao" ? "Entrada e o restante pago a cada 15 dias conforme o avanço do cronograma." : "Entrada e parcelas iguais a cada 15 dias."}</div>
            </div>
            <div className={form.pagModo === "parcelas" ? "linha3" : "linha"}>
              <div className="campo"><label htmlFor="ent">Entrada</label><div className="sufixo"><input id="ent" type="text" inputMode="decimal" value={form.entradaPct} onChange={(e) => set("entradaPct", e.target.value)} /><span>%</span></div></div>
              {form.pagModo === "parcelas" && (
                <div className="campo"><label htmlFor="par">Parcelas</label><input id="par" type="text" inputMode="numeric" value={form.parcelas} onChange={(e) => set("parcelas", e.target.value)} /></div>
              )}
              <div className="campo"><label htmlFor="pix">Desconto no Pix</label><div className="sufixo"><input id="pix" type="text" inputMode="decimal" value={form.pixPct} onChange={(e) => set("pixPct", e.target.value)} /><span>%</span></div></div>
            </div>
          </section>

          <section className="bloco">
            <h2>Logística</h2>
            <div className="campo">
              <div className="seg">
                <button className={form.logModo === "nenhuma" ? "on" : ""} onClick={() => set("logModo", "nenhuma")}>Sem logística</button>
                <button className={form.logModo === "a_parte" ? "on" : ""} onClick={() => set("logModo", "a_parte")}>À parte</button>
                <button className={form.logModo === "embutida" ? "on" : ""} onClick={() => set("logModo", "embutida")}>Embutida no total</button>
              </div>
              <div className="dica">
                {form.logModo === "nenhuma" ? "Nenhuma linha de logística na proposta. O custo fica dentro da mão de obra."
                  : form.logModo === "a_parte" ? "Aparece como valor separado, fora do total da mão de obra."
                  : "Somada ao total da proposta."}
                {isFinite(km) && km > 0 && ` Obra a ${km} km de São Paulo.`}
              </div>
            </div>
            {form.logModo !== "nenhuma" && (
              <div className="campo">
                <label htmlFor="logv">Valor da logística</label>
                <div className="prefixo"><span>R$</span><input id="logv" type="text" inputMode="decimal" value={form.logValor} placeholder={V?.LOG_EST?.valor ? V.LOG_EST.valor.toLocaleString("pt-BR", { maximumFractionDigits: 2 }) : "0,00"} onChange={(e) => set("logValor", e.target.value)} /></div>
                {V?.LOG_EST?.linhas?.length > 0 && !form.logValor ? (
                  <div className="dica" style={{ whiteSpace: "pre-line" }}>{"Em branco usa a estimativa automática:\n" + V.LOG_EST.resumo}</div>
                ) : !V?.LOG_EST?.valor && !isFinite(num(form.logValor)) ? (
                  <div className="dica aviso-txt">Informe o valor para a logística entrar na proposta.</div>
                ) : null}
              </div>
            )}
          </section>

          <section className="bloco">
            <h2>Textos do projeto</h2>
            <div className="campo">
              <label htmlFor="diag">Diagnóstico</label>
              <textarea id="diag" rows={8} value={form.diagnostico} onChange={(e) => set("diagnostico", e.target.value)} />
              <div className="dica">Separe os parágrafos com uma linha em branco.</div>
            </div>
            <div className="campo">
              <label htmlFor="ni">Itens não inclusos deste projeto</label>
              <textarea id="ni" rows={3} value={form.naoIncluso} onChange={(e) => set("naoIncluso", e.target.value)} />
              <div className="dica">Um por linha. Fundação, sondagem, projeto estrutural, materiais, piscina e muros já entram sempre.</div>
            </div>
          </section>
        </div>

        <div className="lado">
          <div className="resumo">
            <div className="rot">Total do investimento</div>
            <div className="total">{V ? brl(V.TOT) : "a preencher"}</div>
            {V && V.LOG_MODO === "a_parte" && <div className="dica">+ logística à parte {brl(V.LOGISTICA)}</div>}
            <div className="nums">
              <div><b>{V ? brl(V.AVISTA) : "-"}</b><span>no Pix</span></div>
              <div><b>{V ? `${V.PRAZO} dias úteis` : "-"}</b><span>{V?.ENTREGA_TXT ? `entrega em ${V.ENTREGA_TXT}` : "prazo da fase cinza"}</span></div>
              <div><b>{V ? m2(V.A) : "-"}</b><span>{V ? `${V.MEDICOES ? V.MEDICOES.length + " medições" : V.N_P + " parcelas"}` : ""}</span></div>
            </div>
            {calc.erro && <p className="erro">{calc.erro}</p>}
            {faltas.length > 0 ? (
              <ul className="pend">
                <li className="tit">Antes de enviar</li>
                {faltas.map((f) => (
                  <li key={f.id} className={f.opc ? "opc" : ""}><button onClick={() => ir(f.id)}>{f.t}{f.opc ? " (opcional)" : ""}</button></li>
                ))}
              </ul>
            ) : (
              V && <div className="pronta"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg>Tudo preenchido</div>
            )}
            {erro && <p className="erro">{erro}</p>}
            <div className="acoes">{botoes()}</div>
          </div>
          {html && (
            <>
              <button className="btn cheio btn-mobile-previa" onClick={() => setVerPrevia(!verPrevia)}>{verPrevia ? "Ocultar prévia" : "Ver prévia da proposta"}</button>
              <div className={"rolar previa-area" + (verPrevia ? " aberta" : "")}>
                <Previa html={html} />
              </div>
            </>
          )}
        </div>
      </div>
      <div className="barra-mobile">
        <div><b>{V ? brl(V.TOT) : "a preencher"}</b><span>{nPend ? (nPend === 1 ? "1 pendência" : `${nPend} pendências`) : "total do investimento"}</span></div>
        <div className="acoes-m">{botoes(true)}</div>
      </div>
    </div>
  );
}
