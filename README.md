# Descubra sua tattoo · protótipo

Protótipo web de um app que ajuda a pessoa a descobrir o estilo e a composição de tatuagem que combinam com ela e a ver a ideia no corpo em 3D antes de ir ao estúdio.

O nome é provisório. Este protótipo serve para apresentar a ideia: não tem servidor, não envia dados e a consultora e a conversa livre são simuladas.

## O que dá para fazer

1. **Quiz funil**: 9 perguntas rápidas (gosto visual, cor, traço, formas, tema, região, tamanho, composição e tatuagens que a pessoa já tem). Se os dois estilos principais empatam, aparece uma pergunta extra de desempate.
2. **Prévia e desbloqueio**: a pessoa vê o nome do estilo principal e desbloqueia o resultado completo com nome e contato, com consentimento separado para uso dos dados e para comunicações (LGPD). No protótipo nada é enviado; fica só no navegador.
3. **Resultado**: nome do perfil (ex.: "Tribal de traço forte"), afinidade com o estilo principal e dois secundários, composição sugerida (peça única, patchwork, fechamento de braço, meia manga ou projeto em etapas) e região sugerida.
4. **Consultora de estilo**: conversa roteirizada que explica o resultado, sugere composição e região, troca de estilo, leva ao provador e monta o briefing para o tatuador. Ela orienta estilo e composição; não gera arte e não dá orientação médica.
5. **Provador 3D**: criador de corpo com malha humana realista. Escolha entre corpo feminino e masculino, com quatro pontos de partida em cada (curvilíneo, suave, forte e esguia; atlético, médio, esguio e robusto) e controles deslizantes para traços, altura, peso, musculatura, ombros, busto, cintura, quadril e barriga, além de corpo aleatório. Aba de visual com 12 tons de pele, cor do cabelo e da roupa. Iluminação de estúdio com sombras, câmera com transições suaves (frente, lado, costas, rosto e "ver tattoo"), tatuagem projetada na pele (peça única, patchwork, fechamento de braço e meia manga) e toque no corpo para posicionar. O top se ajusta sozinho quando a tatuagem vai no peito ou nas costas.
   - **Medidas do cliente**: na aba Medidas, a pessoa digita altura, peso, peito ou busto, cintura, quadril e braço (pode deixar em branco o que não souber) e o corpo se molda a elas em cerca de um segundo. Os campos mostram, em cinza, as medidas do corpo que está na tela. As medidas vão no briefing.
   - **Tamanho real**: a tatuagem é mostrada e ajustada em centímetros, porque o corpo está em escala real (com as medidas do cliente, na altura dele).
   - **Imagem própria**: a pessoa anexa a imagem da tatuagem que quer, recorta e o protótipo tira o fundo pela cor da borda do recorte. Desenho em fundo claro sai limpo; foto de tatuagem na pele pede um recorte justo. A imagem não sai do aparelho.
   - **Salvar e mandar**: monta uma imagem com a tattoo de perto, de frente e de costas, com estilo, local, tamanho e medidas, e abre o compartilhamento do celular (WhatsApp, Instagram etc.). No computador, baixa o arquivo.
6. **Conversa livre (demonstração)**: para quem não quer fazer o quiz. A pessoa escreve do jeito dela ("gosto de coisas delicadas, com flores, nada colorido") e o protótipo reconhece palavras, inclusive negações, para sugerir estilo, composição e região. Depois ela pode ver no corpo 3D ou desbloquear o resultado completo, como no quiz. É um roteiro por palavras-chave, sem IA de conversa: a IA real fica para o MVP.
7. **Estilos pelas fotos**: dentro da conversa, a pessoa envia fotos de tatuagens de que gosta. Primeiro sai uma leitura rápida (cores, preto preenchido, espessura do traço). Se ela quiser, uma IA de visão roda no próprio aparelho e diz quais estilos aparecem, comparando com o resultado do quiz quando houver. As fotos não saem do aparelho.
8. **Resumo da consultora no ChatGPT**: a pessoa conversa com o GPT da consultora, que termina com um "RESUMO SHUDI" em PDF. No protótipo ela toca em "Enviar resumo (PDF)" (ou cola o texto no chat), e ele lê o PDF no próprio aparelho, mostra o que entendeu de cada campo e cruza com o quiz e as fotos para sugerir estilo, composição e região. Daí ela segue para o corpo 3D ou para o resultado completo. As instruções para colar no GPT estão em `INSTRUCOES-GPT.md`, e há um PDF de teste em `exemplos/`.
9. **Briefing**: resumo com estilo, composição, região, tamanho, referências e imagem do provador, com botão para copiar o texto.

Estilos incluídos: tradicional, neo-tradicional, fine line, blackwork, tribal, cybertribal, geométrico/pontilhismo, aquarela, ornamental e minimalista.

## Área do tatuador e pedidos

- **Para o cliente:** a aba **Tatuadores** (e o botão "Enviar a um tatuador" no briefing) lista os tatuadores aprovados com o portfólio. A pessoa escolhe um, deixa nome e contato, marca o consentimento e manda o briefing, com a imagem do provador 3D se quiser.
- **Para o tatuador:** `tatuador.html` é a área restrita, com login. Lá ele recebe e analisa os pedidos (situação, anotações, aviso se o estilo pedido está entre os dele, botões de WhatsApp e e-mail para responder), sobe e apaga artes do portfólio e edita o perfil.
- **Onde os dados ficam:** no [Supabase](https://supabase.com) (plano gratuito), com regras no banco para que cada tatuador veja só os próprios pedidos e ninguém de fora leia pedido nenhum. O passo a passo para ligar está em [`supabase/PASSO-A-PASSO.md`](supabase/PASSO-A-PASSO.md) e o banco em [`supabase/esquema.sql`](supabase/esquema.sql).
- **Sem configurar:** enquanto `js/config.js` estiver vazio, tudo roda em modo demonstração, guardado só no navegador. Dá para criar um perfil na área do tatuador, mandar um pedido para ele pela aba Tatuadores e ver o pedido chegar no painel, no mesmo aparelho.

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
index.html          telas do app (início, quiz, prévia, resultado, consultora, conversa, provador)
css/estilo.css      visual (tema escuro, funciona no celular)
js/dados.js         estilos, composições, regiões e perguntas do quiz, com os pesos
js/quiz.js          cálculo da pontuação e do resultado
js/agente.js        consultora simulada (ponto de troca pela IA real)
js/conversa.js      conversa livre por palavras-chave (ponto de troca pela IA real no MVP)
js/fotos.js         leitura de estilos pelas fotos: leitura rápida e IA no navegador
js/resumo-pdf.js    leitura do resumo da consultora no ChatGPT (PDF ou texto colado) e link do GPT
js/artes.js         artes de exemplo desenhadas por código
js/provador3d.js    cena 3D, mistura dos ajustes do corpo, roupa, cabelo e projeção da arte
js/medidas.js       medidas do corpo em cm e kg e ajuste do corpo às medidas do cliente
js/foto-arte.js     imagem própria da tatuagem: recorte e fundo removido, no aparelho
js/compartilhar.js  "Salvar e mandar": imagem com três vistas e compartilhamento
assets/corpo/       corpo base e ajustes já compactados (gerados pelo script abaixo)
ferramentas/        gerar_corpo.py: gera assets/corpo a partir dos dados do MakeHuman
js/app.js           navegação e ligação entre as telas
js/config.js        endereço e chave publicável do Supabase (vazio = modo demonstração)
js/nuvem.js         login, banco e arquivos: Supabase ou demonstração no navegador
js/pedido.js        aba Tatuadores e envio do pedido pelo cliente
js/tatuador.js      área restrita do tatuador (pedidos, portfólio e perfil)
js/imagens.js       reduz as fotos antes de enviar
js/util.js          proteção do texto exibido e links de contato
tatuador.html       página da área restrita
supabase/           esquema do banco (esquema.sql) e passo a passo para ligar a nuvem
vendor/supabase/    biblioteca supabase-js (licença MIT)
vendor/three/       biblioteca Three.js (licença MIT), incluída para funcionar sem internet
vendor/pdfjs/       biblioteca pdf.js (licença Apache 2.0), para ler o PDF no aparelho
exemplos/           resumo-shudi-exemplo.pdf, para testar o envio do resumo
INSTRUCOES-GPT.md   bloco para colar nas instruções do GPT da consultora
```

### Onde mexer

- **Perguntas e pesos do quiz**: `js/dados.js`. Cada opção soma pontos em estilos (`e`), composições (`c`) e regiões (`r`); valores negativos penalizam. Não precisa mexer na lógica.
- **Ligar uma IA de verdade na consultora**: `js/agente.js`, função `responder()`. A troca deve passar por um servidor seu, para a chave da API nunca ficar no navegador. O prompt de sistema e as ações que a consultora pode pedir (abrir no provador, gerar briefing) já estão descritos no arquivo.
- **Palavras que a conversa reconhece**: `js/conversa.js`, lista `PISTAS`. Cada pista tem as palavras, o que a consultora diz ter entendido e os pontos por estilo, composição e região.
- **Link do GPT da consultora e rótulos do resumo**: `js/resumo-pdf.js` (`LINK_CONSULTORA_GPT` e `CAMPOS`). Se mudar um rótulo no GPT, mude aqui também.
- **Descrições de estilo usadas pela IA das fotos**: `js/fotos.js`, objeto `DESCRICOES` (em inglês, a língua do modelo).
- **Pontos de partida, controles e regiões do provador**: `js/provador3d.js` (`CORPOS`, `AJUSTES` e `ALVOS`; em `ALVOS`, `base` é o tamanho típico da arte em cada região, em metros).
- **Como cada medida é tirada do corpo 3D e limites dos campos**: `js/medidas.js` (`medir`, `CAMPOS_MEDIDA`). O peso sai do volume do corpo vezes a densidade média do corpo humano; peito, cintura e quadril saem de cortes do tronco, como a fita métrica.
- **Gerar o corpo de novo ou incluir mais ajustes**: baixe o repositório [MPFB2](https://github.com/makehumancommunity/mpfb2) e rode, com Python 3 e NumPy,

  ```
  python3 ferramentas/gerar_corpo.py CAMINHO/mpfb2/src/mpfb/data assets/corpo
  ```

  O script junta os ajustes (targets) do MakeHuman, comprime com SVD e grava três arquivos que o navegador descompacta sozinho.

### Peso do carregamento

O provador só baixa o 3D quando a pessoa abre a aba. O corpo e os ajustes somam cerca de 950 KB, além da biblioteca Three.js (cerca de 420 KB compactada pelo servidor). No celular, isso leva poucos segundos em 4G.

A leitura do PDF usa o pdf.js (cerca de 1,6 MB, menos com a compactação do servidor), baixado só quando a pessoa envia um PDF.

A IA das fotos (modelo MobileCLIP, da Apple, pela biblioteca Transformers.js) só é baixada quando a pessoa toca em "Sim, analisar com IA": a biblioteca vem do jsDelivr e o modelo do Hugging Face, cerca de 50 MB na primeira vez, guardados no cache do navegador depois. Se não carregar, a conversa segue com a leitura rápida. Ela não foi treinada com tatuagens; compara cada foto com descrições de cada estilo, então acerta os estilos bem marcados e confunde os parecidos.

## Próximos passos (do plano de produto)

- Poses prontas, cabelos e roupas em malha própria, mais regiões e tatuagens nos dois lados do corpo.
- Catálogo de referências licenciadas (portfólio de tatuadores que autorizaram, flashes liberados).
- Consultora e conversa livre com IA real (num servidor próprio, com a chave guardada lá), leitura de fotos com um modelo ajustado com tatuagens rotuladas, busca de referências e briefing em PDF.
- Área do tatuador: e-mail próprio para recuperar senha, aviso de pedido novo por e-mail, política de privacidade e tela de aprovação para você. App de celular, realidade aumentada e escaneamento do corpo (fase 3).

## Créditos e direitos

- As artes, a interface, as roupas e o cabelo pintados no corpo são originais e feitos para este protótipo; nenhum modelo, arte, ícone ou interface de jogo ou app existente foi copiado.
- O corpo humano base e os ajustes de forma vêm do [MakeHuman](http://www.makehumancommunity.org) / [MPFB2](https://github.com/makehumancommunity/mpfb2), cujos dados são de domínio público (licença CC0 1.0). Agradecemos à comunidade MakeHuman.
- [Three.js](https://threejs.org) é distribuído sob a licença MIT (veja `vendor/three/LICENSE`).
- [supabase-js](https://github.com/supabase/supabase-js) é distribuído sob a licença MIT (veja `vendor/supabase/LICENSE`).
- [pdf.js](https://mozilla.github.io/pdf.js/), da Mozilla, é distribuído sob a licença Apache 2.0 (veja `vendor/pdfjs/LICENSE`).
- [Transformers.js](https://github.com/huggingface/transformers.js) (licença Apache 2.0) é carregado do jsDelivr, numa versão fixa, só quando a pessoa pede a IA das fotos. O modelo MobileCLIP é da Apple, na conversão publicada pelo autor do Transformers.js no Hugging Face, e é baixado direto de lá; ele não faz parte deste repositório.
