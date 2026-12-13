# 3D Flash — Impressão 3D

Aplicação Angular standalone com TypeScript, SCSS, Angular Router, GSAP e ScrollTrigger. Publicada pelo GitHub Pages em [guilhermess-dev.github.io/3d-flash](https://guilhermess-dev.github.io/3d-flash/). A publicação acompanha a branch `develop`.

## Executar

Requisitos: Node.js `^22.22.3 || ^24.15.0 || >=26.0.0` e npm 11 ou superior.

```bash
npm ci
npm start
```

Para testar pelo celular na mesma rede, execute `npm run dev` e abra `http://IP-DO-COMPUTADOR:4200`. O script expõe o Angular em `0.0.0.0`; firewall e rede precisam permitir a conexão. Não há servidor adicional de horário.

## Páginas e navegação

A aplicação usa navegação por hash, compatível com hospedagem estática:

| URL no site          | Conteúdo                                                                    |
| -------------------- | --------------------------------------------------------------------------- |
| `/#/`                | Landing com Hero, Sobre, Cursos, Indicações, Arquivos STL, Contato e rodapé |
| `/#/curso`           | Redireciona para o iniciante                                                |
| `/#/curso/iniciante` | Curso iniciante com sete módulos                                            |
| `/#/curso/modelagem` | Curso Personalizados com oito módulos                                       |

O identificador técnico `modelagem` permanece na rota e no JSON para preservar links existentes. O nome exibido é **Personalizados**. Um identificador de curso desconhecido utiliza o iniciante; uma rota desconhecida retorna à landing.

Os dois cards da landing abrem modais com banners horizontais próprios. X, Escape, clique no fundo do modal e arraste da borda esquerda fecham o modal. A navegação pelo histórico é integrada ao modal e preserva a posição da landing. O fundo e as entradas de scroll ficam bloqueados durante as transições. O menu tem seis âncoras; as páginas separadas dos cursos não exibem esse menu.

O clique de abertura solicita imediatamente a reprodução com som, preservando a ativação do usuário; se o vídeo ficar pronto durante a animação, ele pausa no início e retoma ao final. O player é revelado após a abertura; se o navegador bloquear, tenta novamente sem som, com controles nativos para áudio/pausa. A imagem permanece durante a preparação do primeiro quadro; fechar o modal interrompe o vídeo e a requisição. Os arquivos têm orientação horizontal corrigida por metadados, sem recompressão. Os vídeos são servidos pelo R2, fora do pacote do Pages; as URLs ficam em `assets.config.ts`. Detalhes em [docs/VIDEOS-CURSOS.md](docs/VIDEOS-CURSOS.md).

Os módulos são apresentados em lista, sem descrições fictícias nem acordeões vazios. O componente ainda aceita módulos com descrição e, nesse caso, oferece expansão acessível. Duração e introdução vazias não aparecem.

## Configurações e conteúdo

| O que editar                                     | Local                                                     |
| ------------------------------------------------ | --------------------------------------------------------- |
| Instagram, WhatsApp Contato, Shopee e MakerWorld | `src/app/core/config/site.config.ts`                      |
| Checkout iniciante                               | `site.config.ts`, `links.hotmart`                         |
| Checkout Personalizados                          | `site.config.ts`, `links.personalizedEnrollment`          |
| Nome e sete módulos do iniciante                 | `src/app/features/course/data/iniciante.json`             |
| Nome e oito módulos de Personalizados            | `src/app/features/course/data/modelagem.json`             |
| Catálogo tipado dos cursos                       | `src/app/features/course/data/course.data.ts`             |
| Itens e IDs das âncoras do menu                  | `src/app/core/config/navigation.config.ts`                |
| Imagens usadas pelo site                         | `src/app/core/config/assets.config.ts` e `public/assets/` |
| Animações, trajetória e eletricidade             | `src/app/core/config/animation.config.ts`                 |
| Cores e estilos globais                          | `src/styles/`                                             |

A chave histórica `links.hotmart` contém o checkout Kiwify do iniciante. Os dois botões de cada curso usam seu respectivo destino tanto no modal quanto na página separada. Os links de inscrição exigem HTTPS e abrem em nova aba com `noopener noreferrer`. Preserve IDs únicos nos módulos.

O Hero usa `pessoa-hero-transparente.webp`. Os cards usam `iniciante-retrato.webp` e `personalizados.webp`; os modais usam `iniciante-paisagem.webp` e `banner-modelagem-horizontal.webp`. A imagem do card e a do modal são independentes. Os cinco chaveiros ativos incluem e4KC Motorsport, conforme `assets.config.ts`. Os arquivos originais e seus hashes ficam registrados em `docs/assets-manifest.json`.

## Animações e lançamento

A landing tem entradas discretas, transformação da capinha em dois segundos e chaveiros com flutuação independente da trajetória reversível por scroll. O percurso é medido pelas seções e conteúdos protegidos, com reservas de espaço responsivas. Os raios usam um pool SVG limitado. A formação final fica abaixo dos contatos. Movimento reduzido, visibilidade da aba e destruição de componentes controlam os recursos.

O estado das entradas e da transformação fica no serviço `AnimationSessionService`, em memória durante a navegação. Recarregar o documento permite nova execução.

A experiência opcional de countdown, runner, VIP e revelação pixelizada está **desativada** em `src/app/core/config/launch-schedule.json` (`enabled: false`). O horário configurado é `2026-12-06T19:07:00-03:00`, fuso `America/Sao_Paulo`. Nenhuma ativação é feita automaticamente pela publicação.

Configurações de física, dificuldade, áudio, sprites, meta VIP, convite e transição ficam em `launch.config.ts`. O convite VIP do jogo é independente do WhatsApp da seção Contato. Recorde e recompensa persistem em `localStorage`. O horário é consultado na TimeAPI.io, com fallback para o dispositivo. Depois do instante configurado, o acesso é direto à landing mesmo se a experiência estiver habilitada. Veja [docs/LANCAMENTO.md](docs/LANCAMENTO.md).

## Verificar e publicar

```bash
npm run release:check
```

Esse comando confere formatação, executa toda a suíte, compila com base `/3d-flash/` e verifica a integridade dos arquivos. Para executar etapas isoladas:

```bash
npm run format:check
npm run test:ci
npm run build -- --base-href /3d-flash/
npm run verify:build
```

O resultado fica em `dist/`. `.github/workflows/ci.yml` valida testes, build e assets em pushes/PRs para `develop`. `.github/workflows/deploy-pages.yml` publica essa branch, separando build/upload de deploy, com artefato único por execução/tentativa. Os workflows são independentes. Não publicar na `master` sem autorização específica.

Veja [docs/PRODUCAO.md](docs/PRODUCAO.md) para publicação e manutenção e [docs/ETAPAS.md](docs/ETAPAS.md) para o histórico. Os relatórios `ETAPA-*.md` descrevem o estado de cada entrega passada; não substituem este README. `docs/release-manifest.json` é um inventário histórico, não uma garantia de corresponder ao último deploy.

## Limites de validação

Os testes usam Vitest/JSDOM e cenários geométricos, incluindo larguras de 320 a 2560 px. Eles não substituem uma revisão visual em Chrome/Safari ou em iPhone físico. Conferir gestos, primeira abertura dos banners, áudio, legibilidade, tecnologias assistivas e desempenho em rede móvel antes de uma nova campanha.

As imagens de entrega usam WebP e variantes responsivas; os originais permanecem preservados. Permanece o aviso de tamanho do SCSS dos modais. Os módulos, os links fornecidos e a pessoa do Hero já estão configurados; duração e descrição ausentes são intencionais.

## Gerar imagens otimizadas

Os assets originais em PNG/JPEG continuam em `public/assets/`. A aplicação usa cópias WebP e `srcset` para Hero, logo, capinhas e banners da landing. Os panoramas dos modais mantêm a resolução e a geometria originais; os chaveiros usam WebP sem perdas, com os mesmos pixels, transparência e dimensões. GIFs, sprites do jogo e ícone de menu não foram alterados.

Para regenerar depois de atualizar os originais, execute `python scripts/optimize-site-images.py` com Pillow e suporte a WebP instalados. Python/Pillow são necessários apenas nessa geração, não para `npm ci`, build ou deploy. O script verifica dimensões, transparência e preservação dos originais; nos chaveiros, compara todos os pixels.

O script gera `docs/optimized-images-manifest.json` (origem, parâmetros, dimensões e SHA-256) e `src/app/core/config/image-variants.generated.json` (`srcset`). Não editar esses arquivos manualmente. As referências principais ficam em `assets.config.ts`. Ao substituir um original inventariado, atualizar também seu registro em `docs/assets-manifest.json`. Executar `npm run release:check` antes de publicar; `verify:build` confere tanto originais quanto cópias WebP.
