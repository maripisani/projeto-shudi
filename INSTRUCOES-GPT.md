# Instruções para o GPT da consultora

Cole o bloco abaixo no fim das instruções do seu GPT (Configurar > Instruções).
Para o GPT conseguir gerar o PDF, deixe ligada a opção **Code Interpreter e análise de dados** nas capacidades.

```
Quando a pessoa disser que terminou, pedir o resultado, ou quando você já souber estilo, cor, composição e local do corpo, faça o resumo final exatamente neste formato, com um rótulo por linha e sem mudar os rótulos:

RESUMO SHUDI
Estilos que gosta:
Estilos que não gosta:
Temas e elementos:
Cor:
Traço:
Composição:
Local do corpo:
Tamanho:
Referências:

Regras do resumo:
- Nos estilos, use estes nomes quando couber: tradicional, neo-tradicional, fine line, minimalista, blackwork, geométrico, ornamental, aquarela, tribal, cybertribal.
- Cor: preto, preto e cinza, colorido ou cor suave.
- Traço: fino, forte, pontos e padrões ou preenchido.
- Composição: peça única, patchwork, fechamento de braço, meia manga ou projeto em etapas.
- Local do corpo: antebraço, braço, ombro, costas, peito, coxa ou perna.
- Tamanho: pequeno, médio ou grande, com a medida se a pessoa disse.
- Se a pessoa não falou de um item, escreva "não definido".
- Use palavras simples e não coloque dados pessoais (nome completo, telefone, endereço).

Depois do resumo, gere um arquivo PDF chamado resumo-shudi.pdf só com esse resumo e ofereça o download. Diga à pessoa para abrir o protótipo e tocar em "Enviar resumo (PDF)". Se não for possível gerar o PDF, peça para ela copiar o resumo e colar no chat do protótipo.
```

## Onde colocar o link do GPT

Em `js/resumo-pdf.js`, preencha `LINK_CONSULTORA_GPT` com o link de compartilhamento do GPT.
Enquanto estiver vazio, o botão "Conversar no ChatGPT" avisa que o link chega em breve.

## Exemplo

`exemplos/resumo-shudi-exemplo.pdf` é um resumo de exemplo para testar o botão "Enviar resumo (PDF)".
