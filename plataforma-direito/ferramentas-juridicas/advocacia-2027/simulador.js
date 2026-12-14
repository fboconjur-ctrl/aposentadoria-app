// Advocacia 2027 — interface do simulador. Só cuida das etapas e da exibição;
// os cálculos ficam em motor.js e os parâmetros em parametros-2027.js. Nada é salvo nem enviado.
(function () {
  const P = window.ADV2027_PARAMETROS, M = window.ADV2027_MOTOR;
  const WA_NUMERO = "5561999733111";
  const SITE_OFICIAL = ["plataformadodireito.com.br", "www.plataformadodireito.com.br"];
  // No site oficial, valores só aparecem depois que os parâmetros forem homologados.
  // Nas prévias (endereço de teste da Cloudflare ou computador local), aparecem para revisão interna.
  const MODO_REVISAO = !SITE_OFICIAL.includes(location.hostname);
  const MOSTRAR_VALORES = P.homologado || MODO_REVISAO;

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const brl = (v) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const numero = (s) => {
    s = String(s || "").replace(/[^\d.,-]/g, "");
    if (!s) return 0;
    if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
    else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
    const n = parseFloat(s);
    return Number.isFinite(n) ? n : 0;
  };

  document.getElementById("ano").textContent = new Date().getFullYear();
  const UFS = "AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO".split(" ");
  $("select[name=uf]").insertAdjacentHTML("beforeend", UFS.map((u) => `<option>${u}</option>`).join(""));

  const form = $("#form-sim");
  let passoAtual = 1, maiorPasso = 1;

  function irPara(n) {
    if (n > 1 && numero(form.faturamentoMensal.value) <= 0) { $("#erro-1").hidden = false; n = 1; form.faturamentoMensal.focus(); }
    else $("#erro-1").hidden = true;
    passoAtual = n; maiorPasso = Math.max(maiorPasso, n);
    $$("[data-passo]", form).forEach((f) => (f.hidden = Number(f.dataset.passo) !== n));
    $$(".etapas li").forEach((li) => {
      const e = Number(li.dataset.etapa);
      li.classList.toggle("atual", e === n);
      li.classList.toggle("feita", e < n);
      li.classList.toggle("clicavel", e <= maiorPasso && e !== n);
    });
    if (n === 3) renderizar();
    $("#sim").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  $$("[data-ir]").forEach((b) => b.addEventListener("click", () => {
    if (b.hasAttribute("data-limpar")) { form.reset(); maiorPasso = 1; }
    irPara(Number(b.dataset.ir));
  }));
  $$(".etapas li").forEach((li) => li.addEventListener("click", () => { const e = Number(li.dataset.etapa); if (e <= maiorPasso) irPara(e); }));
  form.addEventListener("submit", (ev) => { ev.preventDefault(); irPara(3); });

  function entrada() {
    const d = new FormData(form);
    const nums = ["faturamentoMensal", "despesasMensais", "sucumbenciaMensal", "inssMensal", "outrosRendimentosMensais", "proLaboreMensal", "contabilidadeMensal", "issAliquota", "issFixoAnual"];
    const e = { municipio: d.get("municipio"), uf: d.get("uf"), clientes: d.get("clientes"), forma: d.get("forma") };
    nums.forEach((k) => (e[k] = numero(d.get(k))));
    return e;
  }

  const ROTULO = {
    homologado: ["Conferido", "ok"],
    preliminar: ["Em validação", "aviso"],
    informado: ["Informado por você", "neutro"],
    pendente: ["Em construção", "pendente"],
    "depende-municipio": ["Depende do município", "pendente"],
    inelegivel: ["Fora do limite", "pendente"],
  };
  const chip = (st) => { const [t, c] = ROTULO[st] || ["Em construção", "pendente"]; return `<span class="chip chip-${c}">${t}</span>`; };

  function cartao(c) {
    const linhas = c.componentes.map((x) => `
      <li>
        <div><b>${esc(x.nome)}</b>${MOSTRAR_VALORES && x.detalhe ? `<small>${esc(x.detalhe)}</small>` : ""}${x.valorMensal === null && x.motivo && MODO_REVISAO ? `<small>${esc(x.motivo)}</small>` : ""}</div>
        <div class="dir">${MOSTRAR_VALORES && x.valorMensal !== null ? `<span class="valor">${brl(x.valorMensal)}</span>` : ""}${chip(x.status)}</div>
      </li>`).join("");
    const total = MOSTRAR_VALORES ? `
      <div class="total"><span>Total parcial por mês</span><b>${brl(c.totalParcialMensal)}</b></div>
      <div class="total sec"><span>Total parcial por ano</span><b>${brl(c.totalParcialAnual)}</b></div>
      ${c.totalParcialMensal > 0 ? `<div class="total sec"><span>Renda líquida parcial por mês</span><b>${brl(c.rendaLiquidaParcialMensal)}</b></div>` : ""}
      ${c.pendentes ? `<p class="falta">Faltam ${c.pendentes} ${c.pendentes === 1 ? "item" : "itens"} neste cenário. O total ainda não é a carga tributária completa.</p>` : ""}` : "";
    return `<article class="cenario${c.elegivel === false ? " fora" : ""}"><h4>${esc(c.nome)}</h4><p class="resumo">${esc(c.resumo)}</p><ul>${linhas}</ul>${total}</article>`;
  }

  function grafico(cs) {
    const max = Math.max(...cs.map((c) => c.totalParcialMensal), 1);
    return `<div class="grafico" role="img" aria-label="Comparação dos totais parciais por mês">${cs.map((c) => `
      <div class="barra"><span class="rot">${esc(c.nome)}</span><span class="trilho"><span style="width:${Math.round((c.totalParcialMensal / max) * 100)}%"></span></span><span class="v">${brl(c.totalParcialMensal)}</span></div>`).join("")}
      <p class="falta">Só os itens já calculados entram nas barras. Cenários com mais itens em construção aparecem menores do que serão.</p></div>`;
  }

  function fundamentos() {
    const usadas = ["cbs2027", "ibs2027", "simplesAnexoIV", "cnpjCadastral", "nanoempreendedor"];
    return `<details class="fund"><summary>Fundamentos e o que falta conferir (versão ${esc(P.versao)})</summary><ul>${usadas.map((id) => {
      const r = P.regras[id];
      return `<li><b>${esc(r.nome)}</b> ${chip(r.status)}<br><small>${r.fontes.map(esc).join("; ")}</small><br><small class="conferir">Conferir: ${esc(r.conferir)}</small></li>`;
    }).join("")}</ul></details>`;
  }

  function renderizar() {
    const r = M.simular(entrada(), P);
    const e = r.entrada;
    const local = [e.municipio, e.uf].filter(Boolean).join(" / ");
    let h = "";
    if (MODO_REVISAO && !P.homologado) {
      h += `<div class="aviso-revisao"><b>Prévia interna para revisão.</b> Estes números são preliminares, vêm da pesquisa de 13/12/2026 e ainda não foram conferidos nas normas originais. Os totais são parciais. No site oficial, os valores ficam ocultos até a homologação dos parâmetros.</div>`;
    } else if (!P.homologado) {
      h += `<div class="aviso-validacao"><b>Simulação em validação.</b> Os cálculos ainda estão sendo conferidos nas normas originais. Por enquanto, mostramos o que cada cenário vai considerar, sem valores, para que nenhum número provisório oriente a sua decisão.
        <a href="#" class="btn btn-ouro" data-wa>Quero saber quando os cálculos forem liberados</a></div>`;
    } else if (["cbs2027", "ibs2027"].some((id) => P.regras[id].status !== "homologado")) {
      h += `<div class="aviso-validacao"><b>Alguns valores ainda estão em validação.</b> Os itens marcados "Em validação" têm um ponto a conferir no texto oficial. A CBS da advocacia aparece com 7,28%; se a lei mandar aplicar a redução de 0,1 ponto depois dos 30%, ela será de 7,25%. A CBS e o IBS são calculados sobre o faturamento, como tributo cobrado à parte e repassado ao cliente.</div>`;
    }
    h += `<p class="perfil-res">Faturamento de <b>${brl(e.faturamentoMensal)}</b> por mês${e.despesasMensais ? `, despesas de <b>${brl(e.despesasMensais)}</b>` : ""}${local ? `, em <b>${esc(local)}</b>` : ""}.</p>`;
    if (MOSTRAR_VALORES) h += `<div class="cnpj"><span class="eyebrow">CNPJ cadastral em 2027</span><p>${esc(r.cnpj.texto)}</p>${chip(P.regras.cnpjCadastral.status)}</div>`;
    if (r.sucumbenciaPendente) h += `<p class="nota-suc">Você informou honorários de sucumbência. A incidência de IBS e CBS sobre eles ainda é controvertida e será tratada separadamente.</p>`;
    h += `<div class="cenarios">${r.cenarios.map(cartao).join("")}</div>`;
    if (MOSTRAR_VALORES) h += grafico(r.cenarios) + fundamentos();
    h += `<p class="nota-legal">Simulação informativa. Não substitui a análise do seu caso nem o planejamento feito com contador e advogado tributarista.</p>`;
    $("#resultado").innerHTML = h;
    $$("#resultado [data-wa]").forEach(ligarWa);
  }

  function ligarWa(a) {
    a.addEventListener("click", (ev) => { ev.preventDefault(); window.open("https://wa.me/" + WA_NUMERO + "?text=" + encodeURIComponent("Olá! Vim pelo simulador Advocacia 2027 e quero saber quando os cálculos forem liberados."), "_blank", "noopener"); });
  }
})();
