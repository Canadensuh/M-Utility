-- =========================================================
-- fliperama.sql: o salão do Fliperama do Helpy só para quem tem crachá
--
-- O salão (posição dos Helpys, chat e duelos) usa o Realtime do Supabase só para REPASSAR
-- mensagens: nada fica gravado nas tabelas do M-Utility.
-- Estas regras deixam entrar nas salas "mutility-flip…" somente quem está logado E tem acesso em
-- mutility_acessos. Sem elas o Fliperama funciona, mas num canal comum (quem tiver a chave pública
-- do site consegue escutar).
--
-- Como usar: rode antes o seguranca.sql; depois cole este arquivo em Supabase › SQL Editor › Run.
-- Pode rodar de novo sem problema. Quem estiver com o M-Utility aberto precisa fechar e abrir a aba.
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

commit;
