// Testes do motor do simulador Advocacia 2027. Uso: node plataforma-direito/ferramentas/testar-advocacia-2027.js
// Os valores esperados reproduzem o exemplo da pesquisa de 13/12/2026 (R$ 10.000/mês) e a tabela do Anexo IV de 2027 e 2028 (Resolução CGSN n.º 196/2026).
// Eles conferem a matemática do motor, não a validade jurídica dos parâmetros.
const P = require("../ferramentas-juridicas/advocacia-2027/parametros-2027.js");
const M = require("../ferramentas-juridicas/advocacia-2027/motor.js");

let falhas = 0;
const igual = (desc, obtido, esperado) => {
  const ok = JSON.stringify(obtido) === JSON.stringify(esperado);
  if (!ok) falhas++;
  console.log(`${ok ? "ok    " : "FALHOU"} ${desc}: ${JSON.stringify(obtido)}${ok ? "" : ` (esperado ${JSON.stringify(esperado)})`}`);
};

igual("Alíquota CBS da advocacia em 2027", M.aliquotaCbs2027(P), 0.0728);
igual("Alíquota IBS da advocacia em 2027", M.aliquotaIbs2027(P), 0.0007);
igual("IBS + CBS sobre R$ 10.000", M.ibsCbsPessoaFisica2027(10000, P).total, 735);
igual("IBS + CBS sobre R$ 3.000", M.ibsCbsPessoaFisica2027(3000, P).total, 220.5);
igual("IBS + CBS sobre zero", M.ibsCbsPessoaFisica2027(0, P).total, 0);
igual("DAS Anexo IV, R$ 10.000/mês (1ª faixa)", M.dasAnexoIV(120000, 10000, P).das, 450);
igual("DAS Anexo IV, R$ 20.000/mês (2ª faixa)", M.dasAnexoIV(240000, 20000, P), { elegivel: true, faixa: 2, aliquotaEfetiva: 0.05625, das: 1125 });
igual("DAS Anexo IV, R$ 50.000/mês (3ª faixa)", M.dasAnexoIV(600000, 50000, P).faixa, 3);
igual("DAS Anexo IV, R$ 4.000.000 em 12 meses (6ª faixa, 32,90% em 2027)", M.dasAnexoIV(4000000, 333333.33, P).aliquotaEfetiva, 0.122);
igual("Acima do limite do Simples", M.dasAnexoIV(5000000, 400000, P).elegivel, false);

const r = M.simular({ faturamentoMensal: 10000, despesasMensais: 1500, forma: "autonomo" }, P);
igual("Cinco cenários", r.cenarios.map((c) => c.id), ["pf2026", "pf2027", "simples", "hibrido", "presumido"]);
igual("PF 2027: total parcial", r.cenarios[1].totalParcialMensal, 735);
igual("Simples: total parcial", r.cenarios[2].totalParcialMensal, 450);
igual("Nenhum cenário completo com parâmetros preliminares", r.cenarios.some((c) => c.completo), false);
igual("Parâmetros liberados para o site", r.homologado, true);
igual("CBS e IBS seguem em validação", [P.regras.cbs2027.status, P.regras.ibs2027.status], ["preliminar", "preliminar"]);
igual("PF 2026 sem valores calculados", r.cenarios[0].componentes.every((c) => c.valorMensal === null), true);
igual("ISS informado entra como valor informado", M.simular({ faturamentoMensal: 10000, issFixoAnual: 600 }, P).cenarios[1].componentes.find((c) => c.id === "iss").valorMensal, 50);
igual("Entrada inválida vira zero", M.normalizarEntrada({ faturamentoMensal: "abc", despesasMensais: -5 }).faturamentoMensal, 0);
igual("Mesma entrada, mesmo resultado", JSON.stringify(M.simular({ faturamentoMensal: 7777.77 }, P)) === JSON.stringify(M.simular({ faturamentoMensal: 7777.77 }, P)), true);

const semRegra = JSON.parse(JSON.stringify(P)); semRegra.regras.cbs2027.status = "pendente";
igual("Regra pendente não é calculada", M.simular({ faturamentoMensal: 10000 }, semRegra).cenarios[1].componentes[0].valorMensal, null);

console.log(falhas ? `\n${falhas} teste(s) falharam.` : "\nTodos os testes passaram.");
process.exit(falhas ? 1 : 0);
