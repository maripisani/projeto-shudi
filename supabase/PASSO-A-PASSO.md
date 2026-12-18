# Ligar a área dos tatuadores na nuvem (Supabase)

São uns 15 minutos e dá para fazer pelo celular. O plano gratuito basta para a fase de validação.

Enquanto isso não for feito, o site continua em **modo demonstração**: a área do tatuador abre com qualquer e-mail e senha e tudo fica só no navegador de quem usa.

## 1. Criar o projeto

1. Entre em [supabase.com](https://supabase.com) e crie sua conta (dá para entrar com a conta do GitHub).
2. Toque em **New project** e preencha:
   - **Name:** `projeto-shudi`
   - **Database Password:** crie uma senha forte e guarde num lugar seguro. Ela não vai para o site.
   - **Region:** South America (São Paulo)
   - Plano **Free**
3. Espere o projeto terminar de criar (um ou dois minutos).

## 2. Criar as tabelas e as regras de acesso

1. No menu do projeto, abra **SQL Editor** e toque em **New query**.
2. Abra o arquivo [`supabase/esquema.sql`](esquema.sql) do repositório, copie **tudo** e cole no editor.
3. Toque em **Run**. Deve aparecer "Success. No rows returned".

Pode rodar de novo quando quiser: o arquivo não apaga dados, só recria as regras.

## 3. Ajustar o login

1. Abra **Authentication** e depois **Sign In / Providers** (em algumas versões, **Providers > Email**).
2. Desligue **Confirm email** e salve.

   Por quê: o envio de e-mail que vem de graça no Supabase só entrega para quem é da equipe do projeto (no máximo 2 por hora). Com a confirmação ligada, os tatuadores não recebem o link e ficam sem entrar. Sem ela, eles entram logo depois de criar a conta, e ninguém aparece para os clientes até você aprovar (passo 6).

3. Ainda em **Authentication**, abra **URL Configuration**:
   - **Site URL:** `https://maripisani.github.io/projeto-shudi/`
   - Em **Redirect URLs**, toque em **Add URL** e coloque `https://maripisani.github.io/projeto-shudi/tatuador.html`

## 4. Pegar as duas chaves públicas

1. Toque em **Connect**, no topo do projeto (ou abra **Project Settings > API Keys**).
2. Copie:
   - **Project URL** (algo como `https://abcdxyz.supabase.co`)
   - **Publishable key** (começa com `sb_publishable_`; em projetos antigos aparece como `anon`)
3. Mande as duas para mim. Elas são públicas por natureza e podem ficar no GitHub; quem protege os dados são as regras do passo 2.

**Nunca mande nem cole no site a Secret key** (`sb_secret_...` ou `service_role`). Ela passa por cima de todas as regras.

## 5. Publicar

Eu coloco as chaves em `js/config.js` e publico no GitHub. A partir daí, a área do tatuador e o envio de pedidos usam a nuvem.

## 6. Aprovar tatuadores

Quem cria conta entra no painel, monta o perfil e o portfólio, mas só aparece para os clientes depois da sua aprovação:

1. Abra **Table Editor** e escolha a tabela **tatuadores**.
2. Na linha do tatuador, toque na célula **aprovado**, mude para `TRUE` e salve.

Para tirar alguém do ar, volte para `FALSE`. O próprio tatuador também pode se esconder desmarcando "Mostrar meu perfil".

## O que cada pessoa vê

| Quem | Pode |
| --- | --- |
| Cliente (sem login) | Ver tatuadores aprovados e o portfólio deles; enviar pedido com consentimento marcado. Não lê pedido nenhum. |
| Tatuador (com login) | Editar o próprio perfil (sem conseguir se aprovar), subir e apagar as próprias artes, ver, atualizar e apagar só os pedidos enviados a ele. |
| Você (painel do Supabase) | Ver e editar tudo, aprovar tatuadores, apagar contas e pedidos. |

Travas extras: no máximo 3 pedidos por hora do mesmo contato, 30 por hora para o mesmo tatuador, 60 artes por portfólio, imagens de até 3 MB (portfólio) e 2 MB (pedidos), só JPG, PNG ou WebP.

## Limites do plano gratuito

- 500 MB de banco, 1 GB de arquivos e 5 GB de tráfego por mês. As fotos são reduzidas antes do envio, então cabem muitas centenas de artes.
- **O projeto pausa depois de 1 semana sem uso.** Para voltar, entre no painel do Supabase e toque em **Restore project**. Durante a pausa, a área do tatuador e o envio de pedidos ficam fora do ar.
- "Esqueci minha senha" só funciona para todos quando você ligar um serviço de e-mail próprio (Authentication > Emails > SMTP Settings; há opções gratuitas, como Brevo ou Resend). Até lá, se um tatuador perder a senha, apague a conta dele em **Authentication > Users** e peça para ele criar de novo.

## Dados pessoais (LGPD)

O pedido guarda nome, contato e o briefing do cliente, e só o tatuador escolhido e você conseguem ler. Antes de abrir para o público, vale:

- publicar uma política de privacidade curta no site (o que é coletado, para quê, quem vê, por quanto tempo e como pedir exclusão);
- combinar por quanto tempo os pedidos ficam guardados (por exemplo, apagar os encerrados depois de alguns meses);
- ter um contato para a pessoa pedir que os dados dela sejam apagados. Você apaga em **Table Editor > pedidos**, e o tatuador também consegue apagar pelo painel.

Isto é um ponto de partida, não orientação jurídica.
