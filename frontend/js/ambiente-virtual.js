/* =========================================================
   ambiente-virtual.js — a página do Ambiente Virtual (o segundo item do menu)
   Abre sozinha a mesma tela do controle da mesinha (js/fliperama.js) e reabre quando o Vestiário
   ou o Desafio da Água fecham. Sair (X ou Esc) leva para a Página inicial.
   ========================================================= */

const usuario = Sessao.semAmbiente(Sessao.usuario()) ? (location.replace(Sessao.destino(Sessao.usuario())), null)
  : Sessao.exigir(['usuario', 'admin', 'suporte'], { funcao: null });

document.getElementById('helpyAvatar').outerHTML = Helpy.avatar('acenando');
const helpy = new Helpy(document.getElementById('helpyRaiz'), document.getElementById('helpyFeed'), { balao: true });
if (usuario) helpy.viver({ nome: TicketUI.esc(Helpy.apelido(usuario.nome)), id: usuario.id });
Escritorio.montar();

if (usuario) {
  Sessao.montarMenu(usuario);
  document.getElementById('botaoFliperama').click();
  let vazia = 0;   // duas voltas seguidas sem nada aberto: as telas trocam com um respiro entre elas
  setInterval(() => {
    const livre = window.Fliperama && !Fliperama.indo() && !document.querySelector('.flip, .hloja, .agua-tela');
    vazia = livre ? vazia + 1 : 0;
    if (vazia > 1) { vazia = 0; Fliperama.abrir(); }
  }, 300);
}
