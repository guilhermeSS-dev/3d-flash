# Entregas e validações

O histórico técnico das etapas 1 a 8 está documentado nos arquivos desta pasta. As atualizações posteriores solicitadas para a landing estão em ETAPA-9.md.

## Etapa 9 — Atualizações da landing e dos cursos

Cards Iniciante/Modelagem, navegação para dados JSON independentes, seção Produtos com banner Shopee, substituição da imagem do Hero, menu sem âncora de Rodapé, manutenção das duas capinhas na seção Sobre e ajustes de testes/integridade. Consulte ETAPA-9.md.

## Estado atual — 06/12/2026

O site está publicado no GitHub Pages pela branch `develop`. O Hero usa a imagem transparente fornecida; os cinco chaveiros ativos incluem e4KC Motorsport. O menu tem seis âncoras, com Indicações e Arquivos STL.

Os cursos Iniciante e Personalizados possuem sete e oito módulos reais, sem descrições ou duração inventadas. Os cards abrem modais com banners horizontais independentes. As páginas separadas continuam disponíveis e cada curso utiliza seu próprio checkout. Os modais integram histórico, gesto de borda e restauração de scroll.

A experiência de lançamento está implementada e desativada em `launch-schedule.json`. A data continua em 06/12/2026 às 19h07, `America/Sao_Paulo`.

URLs, banners e textos fornecidos já estão configurados. Os relatórios `ETAPA-*.md` permanecem como registro histórico, incluindo pendências que foram resolvidas depois. Consulte o [README](../README.md), [PRODUCAO.md](PRODUCAO.md) e [LANCAMENTO.md](LANCAMENTO.md) para instruções atuais.

## Melhorias e validação restante

- As imagens de entrega foram convertidas para WebP, com variantes responsivas. Originais e integridade permanecem preservados; avaliar em rede móvel.
- Redução do tamanho do SCSS dos modais, atualmente com aviso de orçamento.
- Comparação visual em diferentes telas e validação de gestos, teclado, movimento reduzido e tecnologias assistivas.
- Medição de desempenho e áudio em dispositivos físicos.

O inventário em `release-manifest.json` é histórico e pode ser regenerado após uma compilação aprovada.
