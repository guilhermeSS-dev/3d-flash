# Publicação e manutenção

## Hospedagem atual

O site está publicado em https://guilhermess-dev.github.io/3d-flash/ pelo GitHub Pages, via Actions. A publicação acompanha a branch `develop`. A `master` só deve ser alterada com autorização específica do usuário.

A aplicação usa hash routing. Exemplos: `/#/`, `/#/curso/iniciante` e `/#/curso/modelagem`, relativos à base `/3d-flash/`. Não é necessário fallback de servidor para caminhos Angular: a parte após `#` é tratada no navegador.

## Validar uma versão

```bash
npm ci
npm run release:check
```

`release:check` verifica formatação, testes, build com `--base-href /3d-flash/` e integridade do resultado. O build termina em `dist/`. Para verificar uma compilação existente, use `npm run verify:build`.

O verificador examina HTML, JS/CSS, referências dos chunks, hashes de assets registrados em `docs/assets-manifest.json`, arquivos do runner e licenças. Rejeita referências ausentes, assets alterados, source maps e pastas de desenvolvimento no resultado. Não valida pagamentos, disponibilidade de grupos ou experiência visual no navegador.

Para registrar um inventário depois de uma compilação aprovada:

```bash
node scripts/verify-build.mjs > docs/release-manifest.json
```

O arquivo versionado pode ser histórico. Os nomes e hashes de bundles mudam entre compilações; publique sempre o conjunto completo da mesma compilação.

## Workflows da develop

- `.github/workflows/ci.yml`: instala dependências, executa os testes, compila para Pages e verifica os arquivos. Executado em pushes e pull requests para `develop`.
- `.github/workflows/deploy-pages.yml`: executado em push para `develop` ou despacho manual nessa branch. O job `build` compila/verifica e envia o artefato; `deploy` depende desse job e publica exatamente o nome de artefato informado por ele.
- O nome do artefato inclui o ID da execução e o número da tentativa, evitando nomes duplicados entre reexecuções. A concorrência cancela publicações antigas.
- Os workflows são independentes: um deploy verde não comprova que o CI esteja verde. Confira ambos. A formatação também deve passar em `release:check` localmente.

## Conferir após publicar

1. Confirmar sucesso da validação e da publicação no GitHub Actions.
2. Abrir a landing, os dois modais e as páginas separadas dos cursos.
3. Conferir os dois botões de cada curso: iniciante usa `links.hotmart`; Personalizados usa `links.personalizedEnrollment`. Não efetuar compras durante a verificação.
4. Testar menu, Instagram, WhatsApp Contato, Shopee e MakerWorld. Convites e catálogos são externos e podem mudar independentemente do site.
5. Verificar primeira abertura, X/Escape, gesto de voltar, histórico e posição de scroll da landing.
6. Conferir teclado, movimento reduzido, diferentes larguras e a experiência no Safari/iPhone.
7. Inspecionar console e rede. Recursos ausentes devem retornar 404, não HTML de fallback. Não reutilizar bundles de versões diferentes.

## Configurações de conteúdo

| Informação                                   | Arquivo/chave                                                    |
| -------------------------------------------- | ---------------------------------------------------------------- |
| Redes, WhatsApp Contato, Shopee e MakerWorld | `src/app/core/config/site.config.ts`                             |
| Inscrição iniciante                          | `links.hotmart` no mesmo arquivo                                 |
| Inscrição Personalizados                     | `links.personalizedEnrollment` no mesmo arquivo                  |
| Nome e módulos                               | `src/app/features/course/data/iniciante.json` e `modelagem.json` |
| Cards, Hero e assets ativos                  | `src/app/core/config/assets.config.ts`                           |
| Imagens horizontais dos modais               | `course-preview-section.ts`, campo `panorama` de cada curso      |
| Trajetória e efeitos                         | `src/app/core/config/animation.config.ts`                        |
| Tokens visuais                               | `src/styles/_tokens.scss`                                        |

O identificador `modelagem` é mantido por compatibilidade; a apresentação pública é Personalizados. Os cursos possuem sete e oito módulos, respectivamente. Duração e introdução vazias são omitidas. Módulos sem descrição aparecem como lista; com descrição, o componente permite expansão. Não inventar informações comerciais, URLs ou descrições.

## Lançamento e VIP

`src/app/core/config/launch-schedule.json` permanece com `enabled: false`. A data é `2026-12-06T19:07:00-03:00`, em `America/Sao_Paulo`. Publicar não deve ativar a experiência nem alterar essa data sem solicitação.

Parâmetros do jogo, recompensa e link VIP ficam em `launch.config.ts`. O grupo VIP do jogo é independente do grupo da seção Contato. O frontend não contém segredos nem autenticação para validar esse benefício.

Não existe servidor próprio de horário: a API externa fornece UTC, com fallback para o relógio do visitante em caso de falha. Veja [LANCAMENTO.md](LANCAMENTO.md).

## Manutenção e limites

As cópias WebP e variantes responsivas são geradas por `scripts/optimize-site-images.py`. Preservar os originais, regenerar as cópias e os manifestos após substituições e verificar a qualidade e os hashes. O build confere também `docs/optimized-images-manifest.json`. O aviso de orçamento de SCSS dos modais não impede o build, mas deve continuar visível até uma redução real de tamanho.

Os testes automatizados não substituem inspeção visual, tecnologias assistivas, medições de desempenho e validação das URLs externas. Os relatórios `ETAPA-*.md` são históricos. Para o funcionamento atual, use este guia e o [README](../README.md).
