# LUQUADRADOS

Jogo de quebra-blocos inspirado em Arkanoid, com identidade visual baseada em gravuras japonesas, papel impresso e paleta de tinta.

## Como jogar
- **← / →** ou **A / D**: mover a base.
- **↑**: lançar a bola.
- **P** ou **Esc**: pausar / continuar.
- Mouse, toque e arraste também funcionam.

## Recursos
- 3 vidas, pontuação, recorde local e fases progressivas.
- Blocos resistentes nas fases seguintes.
- Itens de bônus: base ampliada (W) e bola lenta (S).
- Efeitos sonoros sintetizados no navegador, com botão para desligar.
- HTML, CSS e JavaScript puros; não exige instalação ou build.

## Arquivos
- `index.html`: estrutura e tela do jogo.
- `style.css`: interface e estilos.
- `game.js`: mecânica, colisões, fases e áudio.

## Publicação
O GitHub Actions publica automaticamente as alterações da branch `main` na branch `gh-pages`. Para ativar o site uma única vez, abra **Settings → Pages**, selecione **Deploy from a branch**, branch `gh-pages`, pasta `/ (root)` e salve.
