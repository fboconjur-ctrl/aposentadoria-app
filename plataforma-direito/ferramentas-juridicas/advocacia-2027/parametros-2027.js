// Advocacia 2027 — parâmetros legais do simulador, separados do cálculo e da página.
// Cada regra traz status, fonte e o que falta conferir. Para atualizar uma alíquota ou tabela,
// mude só este arquivo e a "versao". O motor (motor.js) nunca usa uma regra que não esteja aqui.
//
// Status possíveis:
//   "homologado"          conferido na fonte original; pode aparecer no site público
//   "preliminar"          valor levantado na pesquisa de 13/12/2026, ainda não conferido na fonte
//   "pendente"            regra ainda não modelada; o motor não calcula
//   "depende-municipio"   depende de dado do município de atuação
//
// Enquanto "homologado" for false, a página pública não mostra valores de tributos.
(function (raiz) {
  const PARAMETROS = {
    versao: "2027.0-preliminar",
    dataBase: "2026-12-13",
    homologado: false,
    observacao: "Valores levantados na pesquisa de 13/12/2026. Nenhuma norma foi conferida na fonte original para esta versão.",
    regras: {
      cbs2027: {
        nome: "CBS da advocacia em 2027 (regime regular, sem créditos)",
        status: "preliminar",
        valores: { aliquotaReferencia: 0.105, reducaoTransitoria: 0.001, reducaoAdvocacia: 0.3 },
        fontes: [
          "Resolução do Senado Federal n.º 61/2026 (alíquota de referência da CBS para 2027), citada na pesquisa",
          "LC n.º 214/2025, art. 127, II (redução de 30% para a advocacia)",
          "LC n.º 214/2025, art. 347 (redução transitória de 0,1 ponto percentual da CBS), citado na pesquisa",
        ],
        conferir: "Número e texto da resolução do Senado, a alíquota de 10,5% e o artigo da redução transitória.",
      },
      ibs2027: {
        nome: "IBS da advocacia em 2027 (regime regular, sem créditos)",
        status: "preliminar",
        valores: { aliquota: 0.001, reducaoAdvocacia: 0.3 },
        fontes: ["LC n.º 214/2025 (IBS de 0,1% no período de teste) e art. 127, II", "Resolução CGIBS n.º 6/2026, citada na pesquisa"],
        conferir: "Alíquota do IBS em 2027 e se a redução de 30% se aplica a ela.",
      },
      simplesAnexoIV: {
        nome: "Simples Nacional — Anexo IV (serviços advocatícios)",
        status: "preliminar",
        valores: {
          faixas: [
            { ate: 180000, aliquota: 0.045, deducao: 0 },
            { ate: 360000, aliquota: 0.09, deducao: 8100 },
            { ate: 720000, aliquota: 0.102, deducao: 12420 },
            { ate: 1800000, aliquota: 0.14, deducao: 39780 },
            { ate: 3600000, aliquota: 0.22, deducao: 183780 },
            { ate: 4800000, aliquota: 0.33, deducao: 828000 },
          ],
        },
        fontes: ["LC n.º 123/2006, art. 18, § 5º-C, e Anexo IV"],
        conferir: "Tabela vigente em 2027 e a partilha do DAS após a entrada da CBS e do IBS.",
      },
      cnpjCadastral: {
        nome: "Inscrição no CNPJ da pessoa física (advogado que atua por conta própria)",
        status: "preliminar",
        valores: { inicio: "2027-01-01" },
        fontes: ["LC n.º 214/2025", "Decreto n.º 12.955/2026, art. 105, § 4º, citado na pesquisa", "Decreto n.º 13.075/2026, citado na pesquisa"],
        conferir: "Números e textos dos decretos e quem fica obrigado.",
      },
      nanoempreendedor: {
        nome: "Nanoempreendedor (receita anual abaixo do limite)",
        status: "preliminar",
        valores: { limiteAnual: 55000, alcancaAdvocacia: false },
        fontes: ["LC n.º 214/2025, art. 26, IV", "Guia de Perguntas e Respostas da Receita Federal, versão 1.2, citado na pesquisa"],
        conferir: "Limite de 2027 e a página do guia que exclui a advocacia.",
      },
      pf2026: { nome: "Tributos da pessoa física em 2026 (base de comparação)", status: "pendente", motivo: "Falta modelar IRPF, INSS e ISS de 2026 e conferir se houve recolhimento efetivo de CBS e IBS na fase de teste." },
      irpf: { nome: "Imposto de Renda da pessoa física", status: "pendente", motivo: "Tabelas de 2026 e 2027, livro-caixa e regras da Lei n.º 15.270/2025 a conferir." },
      inss: { nome: "Contribuição previdenciária do titular", status: "pendente", motivo: "Teto e alíquotas de 2027 a conferir." },
      cppPatronal: { nome: "Contribuição patronal sobre o pró-labore", status: "pendente", motivo: "O Anexo IV não inclui a contribuição patronal; parâmetros de 2027 a conferir." },
      iss: { nome: "ISS", status: "depende-municipio", motivo: "Alíquota e forma de cobrança (fixa por profissional ou sobre o faturamento) variam por município." },
      simplesHibrido: { nome: "Simples Nacional com IBS e CBS fora do DAS", status: "pendente", motivo: "Regras de opção e de redução do DAS ainda não modeladas." },
      lucroPresumido: { nome: "Lucro presumido", status: "pendente", motivo: "Presunção, IRPJ, CSLL, IBS e CBS após a reforma ainda não modelados." },
      dividendos: { nome: "Tributação de lucros e dividendos", status: "pendente", motivo: "Retenção mensal e tributação mínima da Lei n.º 15.270/2025 a modelar." },
      sucumbencia: { nome: "Honorários de sucumbência", status: "pendente", motivo: "Incidência de IBS e CBS sobre a sucumbência é controvertida." },
    },
  };
  if (typeof module !== "undefined" && module.exports) module.exports = PARAMETROS;
  else raiz.ADV2027_PARAMETROS = PARAMETROS;
})(typeof window !== "undefined" ? window : this);
