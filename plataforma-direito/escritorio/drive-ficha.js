// Documentos do cliente no Google Drive: link da pasta (c.drive) e índice dos arquivos (c.arquivos) na ficha.
// O índice é uma foto do dia (c.arquivosEm); a pasta do Drive é sempre a fonte da verdade.
(() => {
  const PASTA_RE = /^https:\/\/drive\.google\.com\/(?:drive\/(?:u\/\d+\/)?folders\/|open\?id=)([\w-]{15,})/;
  const abrirArq = (id) => `https://drive.google.com/open?id=${encodeURIComponent(id)}`;
  const box = $("fi-dv"); if (!box) return;
  let trocando = false;
  function render() {
    const c = cliPorId(fichaAtual); if (!c) return;
    const url = PASTA_RE.test(c.drive || "") ? c.drive : "", arqs = c.arquivos || [];
    $("fi-dv-qtd").textContent = arqs.length ? `${arqs.length} arquivo(s)${c.arquivosEm ? ` · lista de ${brData(c.arquivosEm)}` : ""}` : "";
    $("fi-dv-abrir").hidden = !url; if (url) $("fi-dv-abrir").href = url; else $("fi-dv-abrir").removeAttribute("href");
    $("fi-dv-trocar").hidden = !url || trocando; $("fi-dv-form").hidden = !!url && !trocando;
    const grupos = new Map(); arqs.forEach((a) => { const k = a.p || ""; grupos.has(k) || grupos.set(k, []); grupos.get(k).push(a); });
    const lis = (l) => `<ul class="list">${l.map((a) => `<li><span class="ico">📄</span><div class="t-txt"><a href="${esc(abrirArq(a.id))}" target="_blank" rel="noopener">${esc(a.n)}</a></div></li>`).join("")}</ul>`;
    const unico = grupos.size === 1;
    $("fi-dv-lista").innerHTML = [...grupos].map(([p, l]) => `<details${unico && l.length <= 5 ? " open" : ""}><summary class="small"><b>${esc(p || "Ver documentos")}</b> (${l.length})</summary>${lis(l)}</details>`).join("")
      || (url ? `<p class="small muted">Abra a pasta para ver os documentos.</p>` : `<p class="small muted">Nenhuma pasta ligada. Cole abaixo o link da pasta do cliente no Drive.</p>`);
    $("fi-dv-msg").textContent = "";
  }
  $("fi-dv-trocar").onclick = () => { trocando = true; render(); $("fi-dv-url").value = cliPorId(fichaAtual)?.drive || ""; $("fi-dv-url").focus(); };
  $("fi-dv-form").onsubmit = (e) => {
    e.preventDefault(); const c = cliPorId(fichaAtual), v = $("fi-dv-url").value.trim(), m = v.match(PASTA_RE);
    if (!c) return;
    if (!m) { $("fi-dv-msg").textContent = "Cole o link de uma pasta do Google Drive (drive.google.com/drive/folders/…)."; return; }
    const nova = `https://drive.google.com/drive/folders/${m[1]}`;
    if (nova !== c.drive) { c.drive = nova; delete c.arquivos; delete c.arquivosEm; (c.hist ||= []).unshift({ em: new Date().toISOString(), o: "Pasta do Drive ligada à ficha" }); salvarCrm(); }
    trocando = false; $("fi-dv-url").value = ""; render();
  };
  let ultima = null;
  const orig = window.renderOnb;
  window.renderOnb = (...a) => { orig?.(...a); if (ultima !== fichaAtual) { ultima = fichaAtual; trocando = false; $("fi-dv-url").value = ""; } render(); };
})();
