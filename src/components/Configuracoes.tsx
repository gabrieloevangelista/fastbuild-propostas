"use client";
import { useEffect, useMemo, useState } from "react";
import { calcular } from "@/lib/calc/calculo.js";
import { renderProposta } from "@/lib/proposta-html";
import { fontCssUrl } from "@/lib/fontes";
import { IMAGENS_PADRAO, SETTINGS_PADRAO, type Imagens, type Settings } from "@/lib/settings";
import { imagensPreview, useSettings } from "@/lib/cliente/settings-client";
import { imagemParaDataUrl } from "@/lib/cliente/arquivos";
import { num } from "@/lib/form";
import Previa from "./Previa";
import { useTema } from "@/lib/cliente/tema";

const EXEMPLO = {
  cliente: "Cliente Exemplo",
  obra: "Lote 12, Quadra B, Condomínio Exemplo, Itu SP",
  cidade: "Itu, SP",
  pavimentos: [{ nome: "Térreo", area: 120 }, { nome: "Superior", area: 95 }],
  lajes: true,
  mo_m2: 1000,
  logistica: { distancia_km: 100, modo: "nenhuma" },
  pagamento: { modo: "medicao" },
};

const IMAGENS: { k: keyof Imagens; nome: string; lado: number; png?: boolean; dica: string }[] = [
  { k: "logo", nome: "Logo", lado: 600, png: true, dica: "Cabeçalho das páginas. PNG com fundo transparente." },
  { k: "capa", nome: "Imagem da capa", lado: 1920, dica: "Faixa larga da capa, proporção 16:9." },
  { k: "casa", nome: "Casa no cinza", lado: 1600, dica: "Página do diagnóstico." },
  { k: "infografico", nome: "Infográfico do sistema", lado: 1800, dica: "Página do sistema construtivo." },
];

const paragrafos = (s: string) => s.split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean);
const linhas = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean);
const pctTxt = (x: number) => String(Math.round(x * 1000) / 10).replace(".", ",");

export default function Configuracoes() {
  const { settings, persistencia, salvar } = useSettings();
  const [d, setD] = useState<Settings | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [versao, setVersao] = useState(0);
  const { tema, setTema } = useTema();

  useEffect(() => { if (settings && !d) setD(structuredClone(settings)); }, [settings, d]);

  const html = useMemo(() => {
    if (!d) return "";
    const cfg = { ...EXEMPLO, bdi_pct: d.padroes.bdiPct, impostos_pct: d.padroes.impostosPct };
    return renderProposta(calcular(cfg), cfg, d, imagensPreview(d), fontCssUrl(location.origin + "/fonts/"));
  }, [d]);

  if (!d) return <div className="pagina" />;

  const up = (fn: (s: Settings) => void) => setD((s) => { if (!s) return s; const n = structuredClone(s); fn(n); return n; });
  const alterado = JSON.stringify(d) !== JSON.stringify(settings);

  async function trocarImagem(k: keyof Imagens, f: File | undefined, lado: number, png?: boolean) {
    if (!f) return;
    const url = await imagemParaDataUrl(f, lado, png);
    up((s) => { s.imagens[k] = url; });
  }

  async function gravar() {
    if (!d) return;
    setSalvando(true);
    setMsg(null);
    try {
      await salvar(d);
      setMsg({ ok: true, t: persistencia === "blob" ? "Salvo. Vale para todas as próximas propostas." : "Salvo neste navegador." });
    } catch (e) {
      setMsg({ ok: false, t: (e as Error).message });
    } finally {
      setSalvando(false);
    }
  }

  const pctCampo = (rot: string, v: number, fn: (x: number) => void) => (
    <div className="campo">
      <label>{rot}</label>
      <div className="sufixo">
        <input type="text" inputMode="decimal" defaultValue={pctTxt(v)} onBlur={(e) => { const n = num(e.target.value); if (isFinite(n)) fn(n / 100); }} />
        <span>%</span>
      </div>
    </div>
  );

  return (
    <div className="pagina">
      <div className="duas">
        <div key={versao}>
          <h1>Configurações</h1>
          <p className="sub">Marca, textos fixos e valores padrão usados em todas as propostas.</p>
          {persistencia === "local" && (
            <div className="aviso">
              <b>Salvando só neste navegador</b>
              Para as configurações valerem em qualquer computador, crie um Blob Store no projeto da Vercel (Storage, Blob) e faça um novo deploy.
            </div>
          )}

          <section className="bloco">
            <h2>Aparência</h2>
            <div className="temas" role="radiogroup" aria-label="Tema">
              {(["claro", "escuro"] as const).map((t) => (
                <button key={t} role="radio" aria-checked={tema === t} className={`tema tema-${t}` + (tema === t ? " on" : "")} onClick={() => setTema(t)}>
                  <div className="mini"><i /><b /></div>
                  <span>{t === "claro" ? "Claro" : "Escuro"}</span>
                </button>
              ))}
            </div>
            <div className="dica" style={{ marginTop: -6, marginBottom: 16 }}>Muda na hora e fica salvo neste navegador.</div>
          </section>

          <section className="bloco">
            <h2>Imagens</h2>
            <div className="imgs">
              {IMAGENS.map(({ k, nome, lado, png, dica }) => (
                <div className="img" key={k} title={dica}>
                  <div className="vis" style={{ backgroundImage: `url('${d.imagens[k] || IMAGENS_PADRAO[k]}')` }} />
                  <div className="rod">
                    <span>{nome}</span>
                    <div>
                      <label className="link">
                        Trocar
                        <input type="file" accept="image/*" hidden onChange={(e) => trocarImagem(k, e.target.files?.[0], lado, png)} />
                      </label>
                      {d.imagens[k] && <button className="link" onClick={() => up((s) => { s.imagens[k] = null; })}>Padrão</button>}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="bloco">
            <h2>Cores</h2>
            <div className="cores campo">
              {([["primaria", "Principal"], ["escura", "Escura"], ["clara", "Fundo claro"]] as const).map(([k, rot]) => (
                <div className="cor" key={k}>
                  <input type="color" value={d.cores[k]} onChange={(e) => up((s) => { s.cores[k] = e.target.value.toUpperCase(); })} aria-label={rot} />
                  <div>
                    <div className="rotulo" style={{ marginBottom: 2 }}>{rot}</div>
                    <input type="text" value={d.cores[k]} onChange={(e) => up((s) => { s.cores[k] = e.target.value; })} />
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="bloco">
            <h2>Empresa e contato</h2>
            <div className="linha">
              <div className="campo"><label>Nome da empresa</label><input type="text" value={d.empresa.nome} onChange={(e) => up((s) => { s.empresa.nome = e.target.value; })} /></div>
              <div className="campo"><label>Site</label><input type="text" value={d.empresa.site} onChange={(e) => up((s) => { s.empresa.site = e.target.value; })} /></div>
            </div>
            <div className="linha">
              <div className="campo"><label>Responsável comercial</label><input type="text" value={d.empresa.responsavel} onChange={(e) => up((s) => { s.empresa.responsavel = e.target.value; })} /></div>
              <div className="campo"><label>Instagram</label><input type="text" value={d.empresa.instagram} onChange={(e) => up((s) => { s.empresa.instagram = e.target.value; })} /></div>
            </div>
          </section>

          <section className="bloco">
            <h2>Textos fixos</h2>
            <div className="campo">
              <label>Quem somos</label>
              <textarea rows={9} defaultValue={d.textos.quemSomos.join("\n\n")} onBlur={(e) => up((s) => { s.textos.quemSomos = paragrafos(e.target.value); })} />
              <div className="dica">Um parágrafo por bloco, separados por linha em branco.</div>
            </div>
            <div className="campo">
              <span className="rotulo">Números da empresa</span>
              {d.textos.kpis.map(([v, l], i) => (
                <div className="par" key={i}>
                  <input type="text" value={v} onChange={(e) => up((s) => { s.textos.kpis[i][0] = e.target.value; })} />
                  <input type="text" value={l} onChange={(e) => up((s) => { s.textos.kpis[i][1] = e.target.value; })} />
                </div>
              ))}
            </div>
            <div className="campo">
              <span className="rotulo">Diferenciais</span>
              {d.textos.diferenciais.map(([a, b], i) => (
                <div key={i} style={{ marginBottom: 10 }}>
                  <input type="text" value={a} style={{ marginBottom: 4, fontWeight: 600 }} onChange={(e) => up((s) => { s.textos.diferenciais[i][0] = e.target.value; })} />
                  <textarea rows={3} value={b} onChange={(e) => up((s) => { s.textos.diferenciais[i][1] = e.target.value; })} />
                </div>
              ))}
              <div className="dica">{"{prazo}"} vira o prazo em dias úteis de cada proposta.</div>
            </div>
            <div className="campo">
              <label>Financiamento</label>
              <textarea rows={3} defaultValue={d.textos.financiamento.join("\n")} onBlur={(e) => up((s) => { s.textos.financiamento = linhas(e.target.value); })} />
              <div className="dica">Uma opção por linha. Texto entre **asteriscos duplos** sai em negrito.</div>
            </div>
            <div className="campo"><label>Equipamentos por conta do proprietário</label><textarea rows={3} value={d.textos.equipamentos} onChange={(e) => up((s) => { s.textos.equipamentos = e.target.value; })} /></div>
            <div className="campo"><label>Aceite</label><textarea rows={2} value={d.textos.aceite} onChange={(e) => up((s) => { s.textos.aceite = e.target.value; })} /></div>
          </section>

          <section className="bloco">
            <h2>Valores padrão de uma proposta nova</h2>
            <div className="linha">
              <div className="campo">
                <label>Mão de obra por m²</label>
                <div className="prefixo"><span>R$</span><input type="text" inputMode="decimal" defaultValue={d.padroes.moM2 ?? ""} placeholder="sem padrão" onBlur={(e) => { const n = num(e.target.value); up((s) => { s.padroes.moM2 = isFinite(n) ? n : null; }); }} /></div>
              </div>
              <div className="campo">
                <label>Validade</label>
                <div className="sufixo"><input type="text" inputMode="numeric" defaultValue={d.padroes.validadeDias} onBlur={(e) => { const n = Math.round(num(e.target.value)); if (n > 0) up((s) => { s.padroes.validadeDias = n; }); }} /><span>dias</span></div>
              </div>
            </div>
            <div className="linha">
              {pctCampo("BDI", d.padroes.bdiPct, (x) => up((s) => { s.padroes.bdiPct = x; }))}
              {pctCampo("Impostos", d.padroes.impostosPct, (x) => up((s) => { s.padroes.impostosPct = x; }))}
            </div>
            <div className="linha">
              {pctCampo("Entrada", d.padroes.entradaPct, (x) => up((s) => { s.padroes.entradaPct = x; }))}
              {pctCampo("Desconto no Pix", d.padroes.descontoPix, (x) => up((s) => { s.padroes.descontoPix = x; }))}
            </div>
            <div className="linha">
              <div className="campo">
                <label>Forma de pagamento</label>
                <select value={d.padroes.modoPagamento} onChange={(e) => up((s) => { s.padroes.modoPagamento = e.target.value as "medicao" | "parcelas"; })}>
                  <option value="medicao">Medição quinzenal</option>
                  <option value="parcelas">Parcelas iguais</option>
                </select>
              </div>
              <div className="campo">
                <label>Parcelas (quando parcelas iguais)</label>
                <input type="text" inputMode="numeric" defaultValue={d.padroes.parcelas} onBlur={(e) => { const n = Math.round(num(e.target.value)); if (n > 0) up((s) => { s.padroes.parcelas = n; }); }} />
              </div>
            </div>
          </section>

          <div className="barra-salvar">
            {msg && <span className={msg.ok ? "ok" : "erro"}>{msg.t}</span>}
            <button className="btn" onClick={() => { if (confirm("Voltar todas as configurações ao padrão original?")) { setD(structuredClone(SETTINGS_PADRAO)); setVersao((v) => v + 1); } }}>Restaurar padrão</button>
            <button className="btn prim" onClick={gravar} disabled={salvando || !alterado}>{salvando ? "Salvando" : "Salvar"}</button>
          </div>
        </div>

        <div className="lado">
          <p className="legenda">Prévia com um cliente de exemplo{alterado ? ", com as alterações ainda não salvas" : ""}.</p>
          {html && <div className="rolar"><Previa html={html} /></div>}
        </div>
      </div>
    </div>
  );
}
