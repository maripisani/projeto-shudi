-- Área dos tatuadores · esquema do banco no Supabase
-- Cole este arquivo inteiro no SQL Editor do Supabase e clique em Run.
-- Pode rodar de novo sem problema: ele apaga e recria as regras de acesso.
--
-- Quem pode o quê:
--   Visitante (cliente, sem login)
--     - vê só tatuadores aprovados e visíveis, e o portfólio deles;
--     - envia pedido para um tatuador aprovado (com consentimento marcado);
--     - nunca lê pedidos de ninguém.
--   Tatuador (com login)
--     - cria e edita o próprio perfil, mas não consegue se aprovar sozinho;
--     - sobe e apaga as próprias artes;
--     - vê, atualiza e apaga só os pedidos enviados a ele.
--   Você (dona do projeto)
--     - aprova tatuadores no Table Editor, marcando "aprovado" na tabela tatuadores.

-- ------------------------------------------------------------------
-- Tabelas
-- ------------------------------------------------------------------

create table if not exists public.tatuadores (
  id uuid primary key references auth.users (id) on delete cascade,
  nome_artistico text not null check (char_length(nome_artistico) between 2 and 80),
  cidade text check (char_length(cidade) <= 80),
  estilos text[] not null default '{}' check (cardinality(estilos) <= 10),
  bio text check (char_length(bio) <= 600),
  instagram text check (instagram ~ '^[A-Za-z0-9._]{1,30}$'),
  visivel boolean not null default true,
  aprovado boolean not null default false,
  criado_em timestamptz not null default now()
);

create table if not exists public.portfolio (
  id uuid primary key default gen_random_uuid(),
  tatuador_id uuid not null default auth.uid() references public.tatuadores (id) on delete cascade,
  imagem text not null check (char_length(imagem) <= 200),
  titulo text check (char_length(titulo) <= 80),
  estilo text check (char_length(estilo) <= 40),
  regiao text check (char_length(regiao) <= 40),
  criado_em timestamptz not null default now()
);
create index if not exists portfolio_tatuador on public.portfolio (tatuador_id, criado_em desc);

create table if not exists public.pedidos (
  id uuid primary key default gen_random_uuid(),
  tatuador_id uuid not null references public.tatuadores (id) on delete cascade,
  nome_cliente text not null check (char_length(nome_cliente) between 1 and 80),
  contato text not null check (char_length(contato) between 5 and 120),
  estilo text check (char_length(estilo) <= 80),
  estilo_chave text check (char_length(estilo_chave) <= 40),
  estilos_apoio text check (char_length(estilos_apoio) <= 200),
  composicao text check (char_length(composicao) <= 80),
  regiao text check (char_length(regiao) <= 120),
  tamanho text check (char_length(tamanho) <= 200),
  referencias text check (char_length(referencias) <= 1000),
  mensagem text check (char_length(mensagem) <= 1500),
  imagem text check (char_length(imagem) <= 200),
  consentimento boolean not null check (consentimento),
  status text not null default 'novo'
    check (status in ('novo', 'em_analise', 'orcamento', 'agendado', 'recusado', 'concluido')),
  notas text check (char_length(notas) <= 1500),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index if not exists pedidos_tatuador on public.pedidos (tatuador_id, criado_em desc);

-- ------------------------------------------------------------------
-- Permissões por coluna (o que cada papel pode tocar)
-- ------------------------------------------------------------------

revoke all on public.tatuadores, public.portfolio, public.pedidos from anon, authenticated;

grant select on public.tatuadores to anon, authenticated;
grant insert (id, nome_artistico, cidade, estilos, bio, instagram, visivel) on public.tatuadores to authenticated;
grant update (nome_artistico, cidade, estilos, bio, instagram, visivel) on public.tatuadores to authenticated;

grant select on public.portfolio to anon, authenticated;
grant insert (imagem, titulo, estilo, regiao) on public.portfolio to authenticated;
grant update (titulo, estilo, regiao) on public.portfolio to authenticated;
grant delete on public.portfolio to authenticated;

grant insert (tatuador_id, nome_cliente, contato, estilo, estilo_chave, estilos_apoio, composicao, regiao,
              tamanho, referencias, mensagem, imagem, consentimento)
  on public.pedidos to anon, authenticated;
grant select, delete on public.pedidos to authenticated;
grant update (status, notas) on public.pedidos to authenticated;

-- ------------------------------------------------------------------
-- Regras por linha (RLS)
-- ------------------------------------------------------------------

alter table public.tatuadores enable row level security;
alter table public.portfolio enable row level security;
alter table public.pedidos enable row level security;

drop policy if exists "tatuadores: ver publicos e o proprio" on public.tatuadores;
create policy "tatuadores: ver publicos e o proprio" on public.tatuadores
  for select to anon, authenticated
  using ((aprovado and visivel) or id = (select auth.uid()));

drop policy if exists "tatuadores: criar o proprio" on public.tatuadores;
create policy "tatuadores: criar o proprio" on public.tatuadores
  for insert to authenticated
  with check (id = (select auth.uid()));

drop policy if exists "tatuadores: editar o proprio" on public.tatuadores;
create policy "tatuadores: editar o proprio" on public.tatuadores
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

drop policy if exists "portfolio: ver de tatuadores publicos e o proprio" on public.portfolio;
create policy "portfolio: ver de tatuadores publicos e o proprio" on public.portfolio
  for select to anon, authenticated
  using (
    tatuador_id = (select auth.uid())
    or exists (select 1 from public.tatuadores t where t.id = tatuador_id and t.aprovado and t.visivel)
  );

drop policy if exists "portfolio: subir o proprio" on public.portfolio;
create policy "portfolio: subir o proprio" on public.portfolio
  for insert to authenticated
  with check (tatuador_id = (select auth.uid()) and imagem like (select auth.uid())::text || '/%');

drop policy if exists "portfolio: editar o proprio" on public.portfolio;
create policy "portfolio: editar o proprio" on public.portfolio
  for update to authenticated
  using (tatuador_id = (select auth.uid()))
  with check (tatuador_id = (select auth.uid()));

drop policy if exists "portfolio: apagar o proprio" on public.portfolio;
create policy "portfolio: apagar o proprio" on public.portfolio
  for delete to authenticated
  using (tatuador_id = (select auth.uid()));

drop policy if exists "pedidos: cliente envia" on public.pedidos;
create policy "pedidos: cliente envia" on public.pedidos
  for insert to anon, authenticated
  with check (
    consentimento
    and exists (select 1 from public.tatuadores t where t.id = tatuador_id and t.aprovado and t.visivel)
    and (imagem is null or imagem like tatuador_id::text || '/%')
  );

drop policy if exists "pedidos: tatuador ve os seus" on public.pedidos;
create policy "pedidos: tatuador ve os seus" on public.pedidos
  for select to authenticated
  using (tatuador_id = (select auth.uid()));

drop policy if exists "pedidos: tatuador atualiza os seus" on public.pedidos;
create policy "pedidos: tatuador atualiza os seus" on public.pedidos
  for update to authenticated
  using (tatuador_id = (select auth.uid()))
  with check (tatuador_id = (select auth.uid()));

drop policy if exists "pedidos: tatuador apaga os seus" on public.pedidos;
create policy "pedidos: tatuador apaga os seus" on public.pedidos
  for delete to authenticated
  using (tatuador_id = (select auth.uid()));

-- ------------------------------------------------------------------
-- Travas contra abuso e datas automáticas
-- ------------------------------------------------------------------

create or replace function public.pedido_antes_de_inserir()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.status := 'novo';
  new.notas := null;
  new.criado_em := now();
  new.atualizado_em := now();
  -- no máximo 3 pedidos por hora vindos do mesmo contato
  if (select count(*) from public.pedidos p
      where lower(p.contato) = lower(new.contato) and p.criado_em > now() - interval '1 hour') >= 3 then
    raise exception 'Muitos pedidos deste contato. Tente de novo mais tarde.' using errcode = 'P0001';
  end if;
  -- no máximo 30 pedidos por hora para o mesmo tatuador
  if (select count(*) from public.pedidos p
      where p.tatuador_id = new.tatuador_id and p.criado_em > now() - interval '1 hour') >= 30 then
    raise exception 'Este tatuador recebeu muitos pedidos agora. Tente de novo mais tarde.' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists pedido_antes_de_inserir on public.pedidos;
create trigger pedido_antes_de_inserir before insert on public.pedidos
  for each row execute function public.pedido_antes_de_inserir();

create or replace function public.pedido_antes_de_atualizar()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.atualizado_em := now();
  return new;
end;
$$;

drop trigger if exists pedido_antes_de_atualizar on public.pedidos;
create trigger pedido_antes_de_atualizar before update on public.pedidos
  for each row execute function public.pedido_antes_de_atualizar();

create or replace function public.portfolio_limite()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.portfolio p where p.tatuador_id = new.tatuador_id) >= 60 then
    raise exception 'O portfólio já tem 60 artes. Apague alguma antes de subir outra.' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists portfolio_limite on public.portfolio;
create trigger portfolio_limite before insert on public.portfolio
  for each row execute function public.portfolio_limite();

revoke execute on function public.pedido_antes_de_inserir() from public, anon, authenticated;
revoke execute on function public.pedido_antes_de_atualizar() from public, anon, authenticated;
revoke execute on function public.portfolio_limite() from public, anon, authenticated;

-- ------------------------------------------------------------------
-- Arquivos (Storage)
--   portfolio: público para ver; cada tatuador só escreve na própria pasta
--   pedidos: privado; o cliente só envia; só o tatuador do pedido abre
-- ------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('portfolio', 'portfolio', true, 3145728, array['image/jpeg', 'image/png', 'image/webp']),
  ('pedidos', 'pedidos', false, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "portfolio: ver a propria pasta" on storage.objects;
create policy "portfolio: ver a propria pasta" on storage.objects
  for select to authenticated
  using (bucket_id = 'portfolio' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "portfolio: subir na propria pasta" on storage.objects;
create policy "portfolio: subir na propria pasta" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'portfolio' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "portfolio: apagar da propria pasta" on storage.objects;
create policy "portfolio: apagar da propria pasta" on storage.objects
  for delete to authenticated
  using (bucket_id = 'portfolio' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "pedidos: cliente envia imagem" on storage.objects;
create policy "pedidos: cliente envia imagem" on storage.objects
  for insert to anon, authenticated
  with check (
    bucket_id = 'pedidos'
    and exists (
      select 1 from public.tatuadores t
      where t.id::text = (storage.foldername(name))[1] and t.aprovado and t.visivel
    )
  );

drop policy if exists "pedidos: tatuador abre as suas" on storage.objects;
create policy "pedidos: tatuador abre as suas" on storage.objects
  for select to authenticated
  using (bucket_id = 'pedidos' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "pedidos: tatuador apaga as suas" on storage.objects;
create policy "pedidos: tatuador apaga as suas" on storage.objects
  for delete to authenticated
  using (bucket_id = 'pedidos' and (storage.foldername(name))[1] = (select auth.uid())::text);
