# LUQUADRADOS

Um jogo de quebra-blocos inspirado em Arkanoid, com identidade visual própria baseada em gravuras japonesas, papel impresso e paleta de tinta.

## Como jogar
- **← / →** ou **A / D**: mover a base.
- **↑**: lançar a bola.
- **P** ou **Esc**: pausar / continuar.
- Mouse, toque e arraste também funcionam.

## Recursos
- 3 vidas, pontuação, recorde local e fases progressivas.
- Blocos resistentes nas fases seguintes.
- Itens de bônus ocasionais: base ampliada (W) e bola lenta (S).
- Efeitos sonoros sintetizados no navegador, com botão para desligar.
- HTML, CSS e JavaScript puros; não exige instalação ou build.

## Código-fonte
O pacote completo está dividido nos arquivos `luquadrados-source.part00` até `luquadrados-source.part03b`. Para remontar e extrair no Mac:

```bash
cat luquadrados-source.part00 luquadrados-source.part01 luquadrados-source.part02 luquadrados-source.part03a luquadrados-source.part03b | base64 -d > luquadrados-source.zip
unzip -o luquadrados-source.zip -d luquadrados-source
```

## Publicar no GitHub Pages
O workflow em `.github/workflows/pages.yml` publica automaticamente os arquivos do jogo na branch `gh-pages` a cada atualização da `main`. Para ativar o site uma única vez, abra **Settings → Pages**, selecione **Deploy from a branch**, branch `gh-pages`, pasta `/ (root)` e salve.
