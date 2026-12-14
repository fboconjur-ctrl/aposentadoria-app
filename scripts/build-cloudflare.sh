#!/usr/bin/env bash
# Monta a pasta "dist" publicada pela Cloudflare Pages: só o que é público.
# Na Cloudflare: Build command = bash scripts/build-cloudflare.sh · Build output directory = dist
set -euo pipefail
cd "$(dirname "$0")/.."
DIST=dist
mkdir -p "$DIST"
cp -R plataforma-direito aposentadoria-app links 404.html favicon.svg compartilhar.png robots.txt sitemap.xml "$DIST"/

# Arquivos internos não vão para o site (anotações, banco, revisão, testes).
for interno in \
  "$DIST/plataforma-direito/CONTINUAR.md" \
  "$DIST/plataforma-direito/README.md" \
  "$DIST/plataforma-direito/supabase.sql" \
  "$DIST/plataforma-direito/conteudo" \
  "$DIST/plataforma-direito/ferramentas" \
  "$DIST/plataforma-direito/skills" \
  "$DIST/plataforma-direito/escritorio/dac/testes" \
  "$DIST/aposentadoria-app/fotolivro"; do
  if [ -e "$interno" ]; then rm -r -- "$interno"; fi
done

cat > "$DIST/_redirects" <<'EOF'
/                /plataforma-direito/          301
/simulador       /aposentadoria-app/           200
/treinamentos    /plataforma-direito/treinamentos/   301
/cursos          /plataforma-direito/cursos/   301
/escritorio      /plataforma-direito/escritorio/   301
/painel          /plataforma-direito/escritorio/   301
/cliente         /plataforma-direito/minha-area/   301
/simulador/*     /aposentadoria-app/:splat     200
/ferramentas     /plataforma-direito/ferramentas-juridicas/   301
/ferramentas/*   /plataforma-direito/ferramentas-juridicas/:splat   301
EOF

cat > "$DIST/_headers" <<'EOF'
/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: SAMEORIGIN
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  Strict-Transport-Security: max-age=31536000

/plataforma-direito/escritorio/*
  X-Robots-Tag: noindex, nofollow
  Referrer-Policy: no-referrer

/plataforma-direito/minha-area/*
  X-Robots-Tag: noindex, nofollow
  Referrer-Policy: no-referrer
EOF
# Versão nos links de .js e .css das páginas: cada deploy força o navegador a baixar os arquivos novos.
V="$(date +%Y%m%d%H%M%S)"
find "$DIST" -name "*.html" -print0 | xargs -0 sed -i -E "s#(src|href)=\"([^\":]+\.(js|css))(\?[^\"]*)?\"#\1=\"\2?v=$V\"#g"

# Página de links: nome, marca e OAB vêm das variáveis da Cloudflare (ADV_MARCA, ADV_NOME, ADV_OAB),
# para não ficarem gravados no repositório. Sem as variáveis, mostra só "Plataforma do Direito".
MARCA="${ADV_MARCA:-Plataforma do Direito}"; NOME="${ADV_NOME:-Plataforma do Direito}"; OAB="${ADV_OAB:-}"
PRIMEIRO="$(printf '%s' "${ADV_MARCA:-}" | awk '{print $1}')"; PRIMEIRO_URL="$(printf '%s' "${PRIMEIRO:-tudo bem}" | sed 's/ /%20/g')"
sed -i -e "s#__ADV_MARCA__#${MARCA}#g" -e "s#__ADV_NOME__#${NOME}#g" -e "s#__ADV_OAB__#${OAB}#g" -e "s#__ADV_PRIMEIRO_URL__#${PRIMEIRO_URL}#g" "$DIST/links/index.html"
[ -n "$OAB" ] || sed -i 's# · </footer>#</footer>#; s#Plataforma do Direito · <br>#Plataforma do Direito<br>#' "$DIST/links/index.html"

# Uma página de texto por situação (Google) e o sitemap com todas elas.
node scripts/gerar-paginas.js "$DIST"
echo "dist pronto"
