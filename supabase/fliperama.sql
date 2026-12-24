-- =========================================================
-- fliperama.sql: o Ambiente Virtual só para quem tem crachá
--
-- 1) Tempo real: as salas "mutility-flip…" (posição dos Helpys, chat e duelos) só REPASSAM
--    mensagens. Com estas regras, entra nelas somente quem está logado E tem acesso em
--    mutility_acessos. Sem elas o Ambiente funciona, mas num canal comum (quem tiver a chave
--    pública do site consegue escutar).
-- 2) O que fica guardado (na mutility_registros): onde cada Helpy parou (colecao 'ambiente',
--    uma linha por pessoa) e as últimas 100 mensagens do chat (colecao 'ambiente-chat').
--    A equipe já lê e grava pelas regras do seguranca.sql. Aqui o SUPORTE ganha acesso só a
--    essas duas coleções: lê, escreve no chat, apaga as PRÓPRIAS mensagens e guarda o lugar do
--    PRÓPRIO Helpy.
--
-- Como usar: rode antes o seguranca.sql; depois cole este arquivo em Supabase › SQL Editor › Run.
-- O seguranca.sql apaga as regras da tabela: sempre que rodar ele de novo, rode este depois.
-- Quem estiver com o M-Utility aberto precisa fechar e abrir a aba.
-- =========================================================

begin;

drop policy if exists "fliperama: escuta" on realtime.messages;
drop policy if exists "fliperama: envia"  on realtime.messages;

create policy "fliperama: escuta" on realtime.messages
  for select to authenticated
  using (
    realtime.topic() like 'mutility-flip%'
    and extension in ('broadcast', 'presence')
    and (select public.mutility_meu_acesso()) is not null
  );

create policy "fliperama: envia" on realtime.messages
  for insert to authenticated
  with check (
    realtime.topic() like 'mutility-flip%'
    and extension in ('broadcast', 'presence')
    and (select public.mutility_meu_acesso()) is not null
  );

-- o número do crachá de quem está logado
create or replace function public.mutility_minha_conta() returns text
language sql stable security definer
set search_path = public
as $$
  select id from public.mutility_registros
  where colecao = 'contas' and not apagado and lower(dados ->> 'email') = public.mutility_email()
  limit 1
$$;
revoke all on function public.mutility_minha_conta() from public, anon;
grant execute on function public.mutility_minha_conta() to authenticated;

drop policy if exists "ambiente: suporte lê"         on public.mutility_registros;
drop policy if exists "ambiente: suporte escreve"    on public.mutility_registros;
drop policy if exists "ambiente: suporte muda o seu" on public.mutility_registros;
drop policy if exists "ambiente: suporte apaga o seu" on public.mutility_registros;

create policy "ambiente: suporte lê" on public.mutility_registros
  for select to authenticated
  using ((select public.mutility_meu_acesso()) = 'suporte' and colecao in ('ambiente', 'ambiente-chat'));

create policy "ambiente: suporte escreve" on public.mutility_registros
  for insert to authenticated
  with check (
    (select public.mutility_meu_acesso()) = 'suporte'
    and length(dados::text) < 2000
    and (colecao = 'ambiente-chat' or (colecao = 'ambiente' and id = (select public.mutility_minha_conta())))
  );

create policy "ambiente: suporte muda o seu" on public.mutility_registros
  for update to authenticated
  using ((select public.mutility_meu_acesso()) = 'suporte' and colecao = 'ambiente' and id = (select public.mutility_minha_conta()))
  with check (length(dados::text) < 2000 and colecao = 'ambiente' and id = (select public.mutility_minha_conta()));

-- cada um apaga só as mensagens que ele mesmo mandou no chat
create policy "ambiente: suporte apaga o seu" on public.mutility_registros
  for delete to authenticated
  using ((select public.mutility_meu_acesso()) = 'suporte' and colecao = 'ambiente-chat' and dados ->> 'uid' = (select public.mutility_minha_conta()));

commit;
