# Vídeos nos modais dos cursos

| Curso          | Asset                               | Configuração                       |
| -------------- | ----------------------------------- | ---------------------------------- |
| Iniciante      | `introducao-iniciante-oti.mp4`      | `siteAssets.courses.beginnerVideo` |
| Personalizados | `introducao-personalizados-oti.mp4` | `siteAssets.courses.modelingVideo` |

As URLs ficam em `src/app/core/config/assets.config.ts`, com base em `courseVideoBaseUrl`; o identificador interno de Personalizados continua sendo `modelagem`. Os arquivos são servidos pelo R2 em `https://pub-66a50c18ac894a41b528ce0e6d9646dc.r2.dev`, fora de `public/` e do pacote do Pages. Cada vídeo tem cerca de 86 MiB, acima do limite de 25 MiB por asset do Cloudflare Pages. Ao substituir um vídeo, usar outro nome ou uma versão na URL para evitar cache antigo.

O endereço `r2.dev` fornecido é uma URL pública de desenvolvimento com limites de tráfego. Para produção, conectar um domínio próprio ao bucket e trocar apenas `courseVideoBaseUrl`. Não há credenciais do R2 no frontend.

## Reprodução

- A imagem mantém a animação de abertura de 750 ms. O vídeo selecionado aproveita a preparação antecipada e segue carregando durante a abertura (`preload="auto"`); o primeiro `play()` com áudio é solicitado diretamente no clique, antes de qualquer espera, para preservar a ativação do usuário. Se o player ficar pronto durante a animação, o evento `playing` pausa e retorna ao início, retomando ao final. Se ainda estiver carregando, a requisição de play original permanece pendente. Movimento reduzido dispensa a animação e inicia o player diretamente.
- O poster permanece visível até o evento `playing`, com transição discreta para o vídeo. O vídeo é absoluto dentro do banner, preservando a geometria da animação e a altura estável com `svh`.
- O pedido inicial com som acontece no clique de abertura; a apresentação do player aguarda o fim da animação. Se receber `NotAllowedError`, tenta novamente sem som. `playsinline` mantém a reprodução dentro do modal no Safari/iPhone. Os controles nativos permitem ativar áudio, pausar, buscar e ampliar. Não há um botão de play adicional necessário para o fluxo normal.
- Navegadores/WebViews ou modos de economia podem bloquear autoplay mesmo assim. Nesse caso, o player mantém poster e controles nativos para interação. Falha de rede mantém o banner e exibe um aviso.
- Fechar por X, Escape, gesto ou histórico, e destruir o componente, pausa o vídeo, remove seu `src` e chama `load()` para liberar o decoder e interromper requisições pendentes. Promessas de reprodução de um modal antigo não afetam outro modal.
- O gesto de fechamento não intercepta os controles nativos do vídeo.

Ao aproximar a seção de cursos da tela (600 px), players sem reprodução antecipam apenas os metadados (`preload="metadata"`). Hover, toque ou foco priorizam o curso escolhido com `preload="auto"`. Ao abrir, o mesmo elemento é transferido para o modal, preservando a requisição e o buffer já preparados. O pedido de reprodução é antecipado no clique, mas o player só é revelado após a animação. O navegador decide quanto pré-carregar e pode limitar isso no modo de economia de dados. Players pendentes são liberados ao destruir a seção; o player aberto é liberado ao fechar o modal.

## Formato e orientação

As cópias web são H.264/AAC, 30 fps, com áudio original copiado e MP4 com `faststart`. Os quadros codificados têm 1080 × 1920; uma matriz de rotação de 90° apresenta o conteúdo horizontalmente, em 1920 × 1080. A correção de orientação modificou apenas os metadados do container: os hashes dos pacotes comprimidos de vídeo e de áudio foram comparados antes/depois e permaneceram idênticos.

`object-fit: contain` mantém o conteúdo e as legendas incorporadas, sem recortar o vídeo. Os banners e cards continuam independentes dos vídeos; a animação de volta usa o banner estático.

## Verificação de carregamento

O servidor R2 deve fornecer `video/mp4` e suportar requisições HTTP Range. O MP4 tem o índice no início, permitindo começar a reproduzir sem baixar o arquivo inteiro. O carregamento real depende de conexão, cache, dispositivo e regras do navegador.

Exemplo de medição dos primeiros 2 MiB:

```bash
curl --range 0-2097151 --output /dev/null --silent \
  --write-out 'HTTP %{http_code}; primeiro byte %{time_starttransfer}s; total %{time_total}s\n' \
  'https://pub-66a50c18ac894a41b528ce0e6d9646dc.r2.dev/introducao-iniciante-oti.mp4'
```

Testes Vitest/JSDOM verificam seleção do curso, início após a animação, estado do poster, bloqueio de autoplay, falha de rede e limpeza. Não medem o primeiro quadro em um navegador real. Conferir em Chrome e Safari/iPhone: áudio pelos controles, primeira abertura em rede móvel, fechamento, retorno e reprodução após trocar de curso.
