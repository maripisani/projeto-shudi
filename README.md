# Descubra sua tattoo · protótipo

Protótipo web de um app que ajuda a pessoa a descobrir o estilo e a composição de tatuagem que combinam com ela e a ver a ideia no corpo em 3D antes de ir ao estúdio.

O nome é provisório. Este protótipo serve para apresentar a ideia: não tem servidor, não envia dados e a consultora é simulada.

## O que dá para fazer

1. **Quiz funil**: 9 perguntas rápidas (gosto visual, cor, traço, formas, tema, região, tamanho, composição e tatuagens que a pessoa já tem). Se os dois estilos principais empatam, aparece uma pergunta extra de desempate.
2. **Prévia e desbloqueio**: a pessoa vê o nome do estilo principal e desbloqueia o resultado completo com nome e contato, com consentimento separado para uso dos dados e para comunicações (LGPD). No protótipo nada é enviado; fica só no navegador.
3. **Resultado**: nome do perfil (ex.: "Tribal de traço forte"), afinidade com o estilo principal e dois secundários, composição sugerida (peça única, patchwork, fechamento de braço, meia manga ou projeto em etapas) e região sugerida.
4. **Consultora de estilo**: conversa roteirizada que explica o resultado, sugere composição e região, troca de estilo, leva ao provador e monta o briefing para o tatuador. Ela orienta estilo e composição; não gera arte e não dá orientação médica.
5. **Provador 3D**: três corpos base originais (esguio, curvilíneo, atlético), ajuste de altura, porte e tom de pele, escolha de estilo, composição e região, tamanho e giro da arte, clique no corpo para posicionar a tatuagem e botão para salvar a imagem.
6. **Briefing**: resumo com estilo, composição, região e imagem do provador, com botão para copiar o texto.

Estilos incluídos: tradicional, neo-tradicional, fine line, blackwork, tribal, cybertribal, geométrico/pontilhismo, aquarela, ornamental e minimalista.

## Como abrir no seu computador

O navegador não abre este tipo de página direto do arquivo, então é preciso um servidor local simples. Escolha um dos jeitos:

- **Com Python** (já vem no Mac e no Linux; no Windows, instale pelo site python.org): abra o terminal na pasta do projeto e rode

  ```
  python -m http.server 8000
  ```

  Depois abra http://localhost:8000 no navegador.

- **Com Node.js**: na pasta do projeto, rode

  ```
  npx serve .
  ```

- **No VS Code**: instale a extensão "Live Server", clique com o botão direito em `index.html` e escolha "Open with Live Server".

## Como publicar no GitHub Pages

1. Crie um repositório no GitHub e envie todos os arquivos desta pasta (incluindo `.nojekyll` e a pasta `vendor`).
   - Pelo site: botão **Add file > Upload files**, arraste o conteúdo da pasta e clique em **Commit changes**.
   - Pelo terminal:

     ```
     git init
     git add .
     git commit -m "Protótipo do app de tatuagem"
     git branch -M main
     git remote add origin https://github.com/SEU-USUARIO/NOME-DO-REPOSITORIO.git
     git push -u origin main
     ```
2. No repositório, abra **Settings > Pages**.
3. Em **Build and deployment**, escolha **Deploy from a branch**, branch **main** e pasta **/ (root)**. Clique em **Save**.
4. Em um ou dois minutos o site fica disponível em `https://SEU-USUARIO.github.io/NOME-DO-REPOSITORIO/`.

Observação: no plano gratuito do GitHub, o Pages só funciona em repositório público. Em repositório privado, ele precisa de um plano pago.

## Como o código está organizado

```
index.html          telas do app (início, quiz, prévia, resultado, consultora, provador)
css/estilo.css      visual (tema escuro, funciona no celular)
js/dados.js         estilos, composições, regiões e perguntas do quiz, com os pesos
js/quiz.js          cálculo da pontuação e do resultado
js/agente.js        consultora simulada (ponto de troca pela IA real)
js/artes.js         artes de exemplo desenhadas por código
js/provador3d.js    cena 3D, corpos base e projeção da arte
js/app.js           navegação e ligação entre as telas
vendor/three/       biblioteca Three.js (licença MIT), incluída para funcionar sem internet
```

### Onde mexer

- **Perguntas e pesos do quiz**: `js/dados.js`. Cada opção soma pontos em estilos (`e`), composições (`c`) e regiões (`r`); valores negativos penalizam. Não precisa mexer na lógica.
- **Ligar uma IA de verdade na consultora**: `js/agente.js`, função `responder()`. A troca deve passar por um servidor seu, para a chave da API nunca ficar no navegador. O prompt de sistema e as ações que a consultora pode pedir (abrir no provador, gerar briefing) já estão descritos no arquivo.
- **Corpos e regiões do provador**: `js/provador3d.js` (`CORPOS` e `ALVOS`).

## Próximos passos (do plano de produto)

- Corpos com malha mais realista e ajustes por morph targets, poses prontas e mais regiões.
- Catálogo de referências licenciadas (portfólio de tatuadores que autorizaram, flashes liberados).
- Consultora com IA real, busca de referências e briefing em PDF.
- Área do tatuador (fase 2) e app de celular, realidade aumentada e escaneamento do corpo (fase 3).

## Créditos e direitos

- Todas as artes, os corpos e a interface são originais e feitos para este protótipo; nenhum modelo, arte ou interface de jogo ou app existente foi copiado.
- [Three.js](https://threejs.org) é distribuído sob a licença MIT (veja `vendor/three/LICENSE`).
