-- =====================================================================
-- M-Utility · segurança do banco online (Supabase)
--
-- Rode no Supabase › SQL Editor (cole tudo e clique em Run). Pode rodar
-- de novo sempre que mudar a lista de acessos (é idempotente).
--
-- O que isto garante (no SERVIDOR, não dá para burlar pelo navegador):
--   • só entra quem está na tabela mutility_acessos (o resto não lê nada);
--   • 'equipe' (Colaborador / Administrador) lê e grava como sempre;
--   • 'suporte' (ex.: SUPORTE CX) SÓ LÊ, e só:
--       - os volumes dos clientes marcados no crachá dele (Crachás › Clientes que vê),
--       - o cadastro desses clientes,
--       - o próprio crachá e o "meta geral" (mês aberto);
--     não lê os outros clientes, os outros crachás, a auditoria, as etiquetas
--     nem as fotos dos anexos, e não grava NADA (a não ser a própria auditoria,
--     pela função mutility_auditar, que carimba o e-mail do login);
--   • a tabela de contadores do #ID só é usada pela equipe.
--
-- ANTES de rodar, confira os e-mails dos logins (Authentication › Users):
--   select email from auth.users order by email;
-- Quem não estiver na lista do passo 1 fica SEM acesso (o app avisa e sai).
-- Se travar alguém por engano: o SQL Editor sempre funciona; é só incluir o
-- e-mail no passo 1 e rodar de novo.
-- =====================================================================

begin;

-- ---------------------------------------------------------------------
-- 1) Quem pode entrar, e com qual acesso
-- ---------------------------------------------------------------------
create table if not exists public.mutility_acessos (
  email     text primary key check (email = lower(email)),
  perfil    text not null check (perfil in ('equipe', 'suporte')),
  criado_em timestamptz not null default now()
);
alter table public.mutility_acessos enable row level security;
-- sem policies de propósito: ninguém lê nem muda esta tabela pela API (só aqui no SQL Editor)
revoke all on public.mutility_acessos from anon, authenticated;

insert into public.mutility_acessos (email, perfil) values
  ('murilonb@mutility.com.br',   'equipe'),
  ('rafaelasb@mutility.com.br',  'equipe'),
  ('totalguest@mutility.com.br', 'equipe'),
  ('crossetr@mutility.com.br',   'equipe'),
  ('manoelass@mutility.com.br',  'equipe'),
  ('francielyes@mutility.com.br', 'equipe'),
  ('suportecx@mutility.com.br',  'suporte')
on conflict (email) do update set perfil = excluded.perfil;

-- ---------------------------------------------------------------------
-- 2) Funções usadas pelas regras (e pelo app)
-- ---------------------------------------------------------------------
create or replace function public.mutility_email() returns text
language sql stable
set search_path = public
as $$ select lower(coalesce(auth.jwt() ->> 'email', '')) $$;

-- 'equipe' | 'suporte' | null (sem acesso)
create or replace function public.mutility_meu_acesso() returns text
language sql stable security definer
set search_path = public
as $$ select perfil from public.mutility_acessos where email = public.mutility_email() $$;

-- os clientes que o suporte vê: vêm do crachá dele (a equipe marca em Crachás › Clientes que vê;
-- o suporte não consegue mudar, porque não grava nada)
create or replace function public.mutility_clientes_suporte() returns int[]
language sql stable security definer
set search_path = public
as $$
  select coalesce(array_agg(distinct c.valor::int), '{}')
  from public.mutility_registros r
  cross join lateral jsonb_array_elements_text(
    case when jsonb_typeof(r.dados -> 'clientes') = 'array' then r.dados -> 'clientes' else '[]'::jsonb end
  ) as c(valor)
  where r.colecao = 'contas'
    and not r.apagado
    and lower(r.dados ->> 'email') = public.mutility_email()
    and r.dados ->> 'perfil' = 'suporte'
    and c.valor ~ '^\d+$'
$$;

-- a auditoria do suporte (entrou, baixou planilha…): grava com o e-mail do login, sem sobrescrever nada
create or replace function public.mutility_auditar(p_uid text, p_dados jsonb) returns void
language plpgsql security definer
set search_path = public
as $$
begin
  if public.mutility_meu_acesso() is null then raise exception 'sem acesso'; end if;
  if p_uid !~ '^[a-z0-9]{6,40}$' then raise exception 'uid inválido'; end if;
  if length(coalesce(p_dados, '{}'::jsonb)::text) > 4000 then raise exception 'registro grande demais'; end if;
  insert into public.mutility_registros (colecao, id, dados, apagado, atualizado_em)
  values ('auditoria', p_uid,
          (coalesce(p_dados, '{}'::jsonb) - 'login_email') || jsonb_build_object('uid', p_uid, 'login_email', public.mutility_email()),
          false, now())
  on conflict (colecao, id) do nothing;
end
$$;

revoke all on function public.mutility_email()              from public, anon;
revoke all on function public.mutility_meu_acesso()         from public, anon;
revoke all on function public.mutility_clientes_suporte()   from public, anon;
revoke all on function public.mutility_auditar(text, jsonb) from public, anon;
grant execute on function public.mutility_email()              to authenticated;
grant execute on function public.mutility_meu_acesso()         to authenticated;
grant execute on function public.mutility_clientes_suporte()   to authenticated;
grant execute on function public.mutility_auditar(text, jsonb) to authenticated;

-- ---------------------------------------------------------------------
-- 3) Regras da tabela principal e dos contadores
--    (apaga TODAS as regras antigas destas duas tabelas: uma regra antiga
--     "authenticated pode tudo" somaria com estas e liberaria o suporte)
-- ---------------------------------------------------------------------
alter table public.mutility_registros  enable row level security;
alter table public.mutility_contadores enable row level security;
revoke all on public.mutility_registros  from anon;
revoke all on public.mutility_contadores from anon;

do $$
declare p record;
begin
  for p in
    select policyname, tablename from pg_policies
    where schemaname = 'public' and tablename in ('mutility_registros', 'mutility_contadores')
  loop
    execute format('drop policy %I on public.%I', p.policyname, p.tablename);
  end loop;
end
$$;

create policy "equipe lê" on public.mutility_registros
  for select to authenticated
  using ((select public.mutility_meu_acesso()) = 'equipe');

create policy "equipe insere" on public.mutility_registros
  for insert to authenticated
  with check ((select public.mutility_meu_acesso()) = 'equipe');

create policy "equipe altera" on public.mutility_registros
  for update to authenticated
  using ((select public.mutility_meu_acesso()) = 'equipe')
  with check ((select public.mutility_meu_acesso()) = 'equipe');

create policy "equipe apaga" on public.mutility_registros
  for delete to authenticated
  using ((select public.mutility_meu_acesso()) = 'equipe');

create policy "suporte lê só os clientes do crachá" on public.mutility_registros
  for select to authenticated
  using (
    (select public.mutility_meu_acesso()) = 'suporte'
    and not apagado
    and (
      (colecao = 'volumes' and case when dados ->> 'cliente_id' ~ '^\d+$'
         then (dados ->> 'cliente_id')::int = any (public.mutility_clientes_suporte()) else false end)
      or (colecao = 'clientes' and case when id ~ '^\d+$'
         then id::int = any (public.mutility_clientes_suporte()) else false end)
      or (colecao = 'contas' and lower(dados ->> 'email') = (select public.mutility_email()))
      or (colecao = 'meta' and id = 'geral')
    )
  );

create policy "equipe usa os contadores" on public.mutility_contadores
  for all to authenticated
  using ((select public.mutility_meu_acesso()) = 'equipe')
  with check ((select public.mutility_meu_acesso()) = 'equipe');

commit;

-- ---------------------------------------------------------------------
-- 4) Fotos dos anexos (Storage, bucket "anexos"): só a equipe
--    Fica fora da transação: se o Supabase não deixar apagar alguma regra
--    antiga do Storage aqui, faça em Storage › Policies (apague as regras do
--    bucket "anexos" que não sejam estas duas).
-- ---------------------------------------------------------------------
do $$
declare p record;
begin
  for p in
    select policyname from pg_policies
    where schemaname = 'storage' and tablename = 'objects'
      and (coalesce(qual, '') ilike '%anexos%' or coalesce(with_check, '') ilike '%anexos%')
  loop
    execute format('drop policy %I on storage.objects', p.policyname);
  end loop;
end
$$;

create policy "anexos: equipe lê e grava" on storage.objects
  for all to authenticated
  using (bucket_id = 'anexos' and (select public.mutility_meu_acesso()) = 'equipe')
  with check (bucket_id = 'anexos' and (select public.mutility_meu_acesso()) = 'equipe');

-- ---------------------------------------------------------------------
-- 5) Conferir
-- ---------------------------------------------------------------------
-- Logins e o acesso de cada um (perfil vazio = sem acesso):
--   select u.email, a.perfil from auth.users u left join public.mutility_acessos a on a.email = lower(u.email) order by 1;
-- Regras ativas:
--   select tablename, policyname, cmd from pg_policies where tablename in ('mutility_registros', 'mutility_contadores', 'objects') order by 1, 2;
-- Crachá novo da equipe:   insert into public.mutility_acessos values ('email@mutility.com.br', 'equipe');
-- Crachá novo de suporte:  insert into public.mutility_acessos values ('email@empresa.com', 'suporte');
-- Tirar o acesso de alguém: delete from public.mutility_acessos where email = 'email@...';
--
-- A função mutility_proximo (reserva do #ID) não é deste arquivo. Para o suporte não
-- conseguir chamá-la, abra Database › Functions › mutility_proximo e coloque, no começo:
--   if public.mutility_meu_acesso() is distinct from 'equipe' then raise exception 'sem acesso'; end if;
