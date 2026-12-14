// Advocacia 2027 — motor de cálculo. Funções determinísticas, sem IA e sem acesso à rede.
// Não guarda nada: recebe a entrada e os parâmetros (parametros-2027.js) e devolve o resultado.
// Componentes cuja regra não está "preliminar" ou "homologado" voltam sem valor (null), com o motivo.
// Testes: node plataforma-direito/ferramentas/testar-advocacia-2027.js
(function (raiz) {
  const centavos = (v) => Math.round((Number(v) || 0) * 100) / 100;
  const num = (v) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? n : 0; };
  const USAVEIS = ["homologado", "preliminar"];
  const regraUsavel = (p, id) => !!(p.regras[id] && USAVEIS.includes(p.regras[id].status));

  // CBS da advocacia em 2027: (alíquota de referência − redução transitória) × (1 − redução da advocacia).
  function aliquotaCbs2027(p) {
    const v = p.regras.cbs2027.valores;
    return Math.round((v.aliquotaReferencia - v.reducaoTransitoria) * (1 - v.reducaoAdvocacia) * 1e6) / 1e6;
  }
  // IBS da advocacia em 2027: alíquota × (1 − redução da advocacia).
  function aliquotaIbs2027(p) {
    const v = p.regras.ibs2027.valores;
    return Math.round(v.aliquota * (1 - v.reducaoAdvocacia) * 1e6) / 1e6;
  }
  // IBS + CBS da pessoa física em 2027, sem créditos, sobre a receita do mês.
  function ibsCbsPessoaFisica2027(receitaMensal, p) {
    const base = num(receitaMensal);
    const cbs = centavos(base * aliquotaCbs2027(p));
    const ibs = centavos(base * aliquotaIbs2027(p));
    return { cbs, ibs, total: centavos(cbs + ibs), aliquotaCbs: aliquotaCbs2027(p), aliquotaIbs: aliquotaIbs2027(p) };
  }
  // DAS do Anexo IV: alíquota efetiva = (RBT12 × alíquota nominal − parcela a deduzir) ÷ RBT12.
  function dasAnexoIV(rbt12, receitaMes, p) {
    const faixas = p.regras.simplesAnexoIV.valores.faixas;
    const r = num(rbt12), mes = num(receitaMes);
    if (r === 0) return { elegivel: true, faixa: 1, aliquotaEfetiva: 0, das: 0 };
    const i = faixas.findIndex((f) => r <= f.ate);
    if (i < 0) return { elegivel: false, faixa: null, aliquotaEfetiva: null, das: null, motivo: "Receita bruta acima do limite do Simples Nacional." };
    const f = faixas[i];
    const efetiva = Math.round(((r * f.aliquota - f.deducao) / r) * 1e6) / 1e6;
    return { elegivel: true, faixa: i + 1, aliquotaEfetiva: efetiva, das: centavos(mes * efetiva) };
  }

  // Orientação preliminar sobre o CNPJ cadastral, conforme a forma de atuação.
  function orientacaoCnpj(forma) {
    if (forma === "autonomo") return { provavel: true, texto: "Quem atua por conta própria como pessoa física tende a precisar da inscrição a partir de 1º/01/2027." };
    if (forma === "sociedade") return { provavel: false, texto: "Quem atua só por meio de sociedade de advocacia não precisaria da inscrição como pessoa física por esse motivo." };
    if (forma === "empregado") return { provavel: false, texto: "Quem atua só como empregado não precisaria da inscrição apenas por ter registro na OAB." };
    return { provavel: null, texto: "Depende de como você exerce a advocacia." };
  }

  function normalizarEntrada(e) {
    e = e || {};
    return {
      faturamentoMensal: num(e.faturamentoMensal),
      despesasMensais: num(e.despesasMensais),
      sucumbenciaMensal: Math.min(num(e.sucumbenciaMensal), num(e.faturamentoMensal)),
      municipio: String(e.municipio || "").trim(),
      uf: String(e.uf || "").trim().toUpperCase(),
      clientes: ["pf", "pj", "ambos"].includes(e.clientes) ? e.clientes : "pf",
      forma: ["autonomo", "sociedade", "empregado", "misto"].includes(e.forma) ? e.forma : "autonomo",
      inssMensal: num(e.inssMensal),
      outrosRendimentosMensais: num(e.outrosRendimentosMensais),
      proLaboreMensal: num(e.proLaboreMensal),
      contabilidadeMensal: num(e.contabilidadeMensal),
      issAliquota: Math.min(num(e.issAliquota), 5) / 100,
      issFixoAnual: num(e.issFixoAnual),
    };
  }

  function componentePendente(p, id, nome) {
    const r = p.regras[id] || {};
    return { id, nome: nome || r.nome || id, status: r.status || "pendente", valorMensal: null, motivo: r.motivo || r.conferir || "" };
  }
  function componenteCalculado(p, id, nome, valor, detalhe) {
    const r = p.regras[id];
    return { id, nome, status: r.status, valorMensal: centavos(valor), detalhe: detalhe || "", fontes: r.fontes || [], conferir: r.conferir || "" };
  }
  function componenteInformado(id, nome, valor) {
    return { id, nome, status: "informado", valorMensal: centavos(valor), detalhe: "Valor informado por você." };
  }

  // ISS: só entra como valor quando você informa a alíquota ou o valor fixo do seu município.
  function componenteIss(p, e, sobreFaturamento) {
    if (sobreFaturamento && e.issAliquota > 0) return componenteInformado("iss", "ISS (alíquota informada)", e.faturamentoMensal * e.issAliquota);
    if (e.issFixoAnual > 0) return componenteInformado("iss", "ISS fixo (valor informado)", e.issFixoAnual / 12);
    return componentePendente(p, "iss");
  }

  function simular(entrada, p) {
    const e = normalizarEntrada(entrada);
    const fat = e.faturamentoMensal;
    const cenarios = [];

    cenarios.push({
      id: "pf2026", nome: "Pessoa física em 2026", resumo: "Como a maioria atua hoje, antes da reforma.",
      componentes: [componentePendente(p, "irpf"), componentePendente(p, "inss", "INSS do autônomo"), componenteIss(p, e, false), componentePendente(p, "pf2026", "CBS e IBS na fase de teste de 2026")],
    });

    const pf27 = [];
    if (regraUsavel(p, "cbs2027") && regraUsavel(p, "ibs2027")) {
      const t = ibsCbsPessoaFisica2027(fat, p);
      pf27.push(componenteCalculado(p, "cbs2027", "CBS", t.cbs, `${(t.aliquotaCbs * 100).toFixed(2).replace(".", ",")}% sobre o faturamento, sem créditos`));
      pf27.push(componenteCalculado(p, "ibs2027", "IBS", t.ibs, `${(t.aliquotaIbs * 100).toFixed(2).replace(".", ",")}% sobre o faturamento, sem créditos`));
    } else {
      pf27.push(componentePendente(p, "cbs2027"), componentePendente(p, "ibs2027"));
    }
    pf27.push(componentePendente(p, "irpf"), componentePendente(p, "inss", "INSS do autônomo"), componenteIss(p, e, false));
    cenarios.push({ id: "pf2027", nome: "Pessoa física em 2027", resumo: "Continuar como autônomo, já com o CNPJ cadastral.", componentes: pf27 });

    const simples = [];
    let elegivel = true;
    if (regraUsavel(p, "simplesAnexoIV")) {
      const d = dasAnexoIV(fat * 12, fat, p);
      elegivel = d.elegivel;
      if (d.elegivel) simples.push(componenteCalculado(p, "simplesAnexoIV", "DAS do Simples Nacional (Anexo IV)", d.das, `Faixa ${d.faixa}, alíquota efetiva de ${(d.aliquotaEfetiva * 100).toFixed(2).replace(".", ",")}%, faturamento constante`));
      else simples.push({ id: "simplesAnexoIV", nome: "DAS do Simples Nacional (Anexo IV)", status: "inelegivel", valorMensal: null, motivo: d.motivo });
    } else simples.push(componentePendente(p, "simplesAnexoIV"));
    simples.push(componentePendente(p, "cppPatronal"), componentePendente(p, "irpf", "IRPF sobre o pró-labore"), componentePendente(p, "dividendos"));
    if (e.contabilidadeMensal) simples.push(componenteInformado("contabilidade", "Contabilidade", e.contabilidadeMensal));
    cenarios.push({ id: "simples", nome: "Sociedade unipessoal no Simples Nacional", resumo: "IBS e CBS recolhidos dentro do DAS.", elegivel, componentes: simples });

    const hibrido = [componentePendente(p, "simplesHibrido"), componentePendente(p, "cppPatronal"), componentePendente(p, "irpf", "IRPF sobre o pró-labore")];
    if (e.contabilidadeMensal) hibrido.push(componenteInformado("contabilidade", "Contabilidade", e.contabilidadeMensal));
    cenarios.push({ id: "hibrido", nome: "Sociedade unipessoal no Simples híbrido", resumo: "IBS e CBS fora do DAS, com aproveitamento de créditos pelos clientes.", elegivel, componentes: hibrido });

    const presumido = [componentePendente(p, "lucroPresumido"), componenteIss(p, e, true), componentePendente(p, "cppPatronal"), componentePendente(p, "dividendos")];
    if (e.contabilidadeMensal) presumido.push(componenteInformado("contabilidade", "Contabilidade", e.contabilidadeMensal));
    cenarios.push({ id: "presumido", nome: "Sociedade unipessoal no lucro presumido", resumo: "Tributação pela presunção de lucro, fora do Simples.", componentes: presumido });

    for (const c of cenarios) {
      const comValor = c.componentes.filter((x) => x.valorMensal !== null);
      c.totalParcialMensal = centavos(comValor.reduce((s, x) => s + x.valorMensal, 0));
      c.totalParcialAnual = centavos(c.totalParcialMensal * 12);
      c.pendentes = c.componentes.filter((x) => x.valorMensal === null).length;
      c.completo = c.pendentes === 0 && c.componentes.every((x) => x.status === "homologado" || x.status === "informado");
      c.rendaLiquidaParcialMensal = centavos(fat - e.despesasMensais - c.totalParcialMensal);
    }

    return {
      versaoParametros: p.versao,
      dataBase: p.dataBase,
      homologado: !!p.homologado,
      entrada: e,
      cnpj: orientacaoCnpj(e.forma),
      sucumbenciaPendente: e.sucumbenciaMensal > 0,
      cenarios,
    };
  }

  const MOTOR = { simular, ibsCbsPessoaFisica2027, dasAnexoIV, aliquotaCbs2027, aliquotaIbs2027, orientacaoCnpj, normalizarEntrada, centavos };
  if (typeof module !== "undefined" && module.exports) module.exports = MOTOR;
  else raiz.ADV2027_MOTOR = MOTOR;
})(typeof window !== "undefined" ? window : this);
