// ---------- Eventos de autenticação ----------

$('t-entrar').onclick = () => trocarModo('entrar');

$('t-criar').onclick = () => trocarModo('criar');

$('troca').onclick = () =>
  trocarModo(modo === 'entrar' ? 'criar' : 'entrar');

$('senha').oninput = forcaSenha;

$('ver').onclick = () => {
  const mostrar = $('senha').type === 'password';

  $('senha').type = $('senha2').type =
    mostrar ? 'text' : 'password';

  $('ver').textContent =
    mostrar ? 'Ocultar' : 'Mostrar';
};

$('auth-ok').onclick = enviarAuth;

['usuario', 'senha', 'senha2'].forEach((id) => {
  $(id).onkeydown = (evento) => {
    if (evento.key === 'Enter') {
      enviarAuth();
    }
  };
});

// ---------- Saída da conta ----------

$('sair').onclick = () => {
  // Remove a sessão salva e limpa os dados em memória da conta atual.
  localStorage.removeItem('sessao');
  localStorage.removeItem('sessaoId');

  usuario = null;
  usuarioId = null;

  animais = [];
  vacinas = [];
  doencas = [];
  medicamentos = [];
  consultas = [];
  pesos = [];

  mostrarPainelSaude(null);

  limparCampos(['nome', 'ident', 'nasc']);

  $('tipo').selectedIndex = 0;
  $('sexo').selectedIndex = 0;

  $('busca').value = '';
  $('filtro').value = '';

  aviso($('msg'), '');

  // Limpar formulários de saúde.

  [
    'painel-vacinas',
    'painel-doencas',
    'painel-medicamentos',
    'painel-consultas',
    'painel-peso'
  ].forEach((id) => {
    $(id)
      .querySelectorAll('input, select, textarea')
      .forEach((campo) => {
        campo.value = '';
      });
  });

  [
    'vac-animal',
    'doe-animal',
    'med-animal',
    'con-animal',
    'peso-animal',
    'peso-ver'
  ].forEach((id) => {
    $(id).replaceChildren(
      new Option('Selecione um animal', '')
    );
  });

  $('doe-gravidade').value = 'Não avaliada';
  $('doe-situacao').value = 'Em observação';

  [
    'vac-msg',
    'doe-msg',
    'med-msg',
    'con-msg',
    'peso-msg'
  ].forEach((id) => aviso($(id), ''));

  listarVacinas();
  listarDoencas();
  listarMedicamentos();
  listarConsultas();
  listarPesos();

  limparHistorico();
  limparRelatorios();

  location.hash = '#dashboard';

  mostrarTela();
  listar();
};

// ---------- Eventos dos animais ----------

$('add').onclick = adicionarAnimal;

$('lista').onclick = removerAnimal;

$('busca').oninput = listar;

$('filtro').onchange = listar;

// ---------- Eventos de vacinas ----------

$('btn-vacinas').onclick = abrirVacinas;

$('add-vacina').onclick = adicionarVacina;

$('lista-vacinas').onclick = removerVacina;

// ---------- Eventos de doenças ----------

$('btn-doencas').onclick = abrirDoencas;

$('add-doenca').onclick = adicionarDoenca;

$('lista-doencas').onclick = removerDoenca;

// ---------- Eventos de medicamentos ----------

$('btn-medicamentos').onclick = abrirMedicamentos;

$('add-medicamento').onclick = adicionarMedicamento;

$('lista-medicamentos').onclick = removerMedicamento;

// ---------- Eventos de consultas ----------

$('btn-consultas').onclick = abrirConsultas;

$('add-consulta').onclick = adicionarConsulta;

$('lista-consultas').onclick = removerConsulta;

// ---------- Eventos de controle de peso ----------

$('btn-peso').onclick = abrirPeso;

$('add-peso').onclick = adicionarPeso;

$('lista-pesos').onclick = removerPeso;

$('peso-ver').onchange = listarPesos;

// ---------- Eventos do histórico ----------

$('btn-historico').onclick = abrirHistorico;

$('hist-animal').onchange = listarHistorico;

$('hist-filtro').onchange = listarHistorico;

// ---------- Eventos dos relatórios ----------

$('rel-atualizar').onclick = atualizarRelatorios;

$('rel-especie').onchange = atualizarRelatorios;

$('rel-periodo').onchange = atualizarRelatorios;

// Atualizar as cores caso o tema do sistema seja alterado.

window.matchMedia('(prefers-color-scheme: dark)')
  .addEventListener('change', () => {
    if (usuario && location.hash === '#relatorios') {
      atualizarRelatorios();
    }

    if (usuario && !$('painel-peso').classList.contains('hide')) {
      listarPesos();
    }
  });

// ---------- Inicialização ----------

window.onhashchange = mostrarTela;

// Se já houver sessão salva no navegador, busca os dados atualizados do banco.
if (usuario && usuarioId) {
  if (!location.hash) {
    location.hash = '#dashboard';
  }
  carregarDadosDoBanco()
    .then(() => {
      mostrarTela();
      listar();
    })
    .catch(() => {
      // Encerra a sessão local se o servidor recusar ou o usuário não existir mais.
      localStorage.removeItem('sessao');
      localStorage.removeItem('sessaoId');
      usuario = null;
      usuarioId = null;
      mostrarTela();
    });
} else {
  mostrarTela();
  listar();
}