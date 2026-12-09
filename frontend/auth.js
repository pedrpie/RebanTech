// ---------- Telas ----------

function mostrarTela() {
  const info = location.hash === '#informacoes';
  const dashboard = location.hash === '#dashboard';
  const saude = location.hash === '#saude';
  const relatorios = location.hash === '#relatorios';

  const registro =
    !info && !dashboard && !saude && !relatorios;

  $('v-informacoes').classList.toggle('hide', !info);

  $('v-dashboard').classList.toggle(
    'hide', !dashboard || !usuario
  );

  $('v-saude').classList.toggle(
    'hide', !saude || !usuario
  );

  $('v-relatorios').classList.toggle(
    'hide', !relatorios || !usuario
  );

  $('v-registro').classList.toggle(
    'hide', !registro || !usuario
  );

  $('v-auth').classList.toggle(
    'hide', info || Boolean(usuario)
  );

  $('n-registro').classList.toggle('on', registro);
  $('n-dashboard').classList.toggle('on', dashboard);
  $('n-saude').classList.toggle('on', saude);
  $('n-relatorios').classList.toggle('on', relatorios);
  $('n-informacoes').classList.toggle('on', info);

  $('userbox').classList.toggle('hide', !usuario);

  $('ola').textContent = usuario
    ? 'Olá, ' + usuario
    : '';

  if (saude && usuario) {
    atualizarPainelSaude();
  }

  if (relatorios && usuario) {
    atualizarRelatorios();
  } else {
    destruirGraficos();
  }
}

// ---------- Autenticação ----------

function trocarModo(novoModo) {
  modo = novoModo;

  const criar = modo === 'criar';

  $('t-entrar').classList.toggle('on', !criar);
  $('t-criar').classList.toggle('on', criar);

  ['conf-box', 'forca', 'dica'].forEach((id) =>
    $(id).classList.toggle('hide', !criar)
  );

  $('auth-titulo').textContent = criar
    ? 'Crie sua conta'
    : 'Bem-vindo de volta';

  $('auth-sub').textContent = criar
    ? 'Leva menos de um minuto.'
    : 'Entre para acessar o seu rebanho.';

  $('auth-ok').textContent = criar
    ? 'Criar conta'
    : 'Entrar';

  $('auth-troca-txt').textContent = criar
    ? 'Já tem conta? '
    : 'Ainda não tem conta? ';

  $('troca').textContent = criar
    ? 'Entrar'
    : 'Criar conta';

  aviso($('auth-msg'), '');
}

function forcaSenha() {
  const s = $('senha').value;

  const pontos = [
    s.length >= 6,
    s.length >= 10,
    /[a-z]/.test(s) && /[A-Z]/.test(s) && /\d/.test(s),
    s.length >= 8 && /[^A-Za-z0-9]/.test(s)
  ].filter(Boolean).length;

  $('forca-i').className = 'n' + pontos;

  $('forca-t').textContent = s
    ? 'Força da senha: ' +
      ['Muito curta', 'Fraca', 'Razoável', 'Boa', 'Forte'][pontos]
    : 'Use pelo menos 6 caracteres.';
}

async function enviarAuth() {
  const nome = valor('usuario').toLowerCase();
  const senha = $('senha').value;

  let erro = '';

  if (modo === 'entrar') {
    if (!nome || !senha) {
      erro = 'Preencha usuário e senha.';
    }
  } else if (!/^[a-z][a-z0-9_]{2,19}$/.test(nome)) {
    erro = 'Usuário: 3 a 20 caracteres, começando com letra.';
  } else if (senha.length < 6) {
    erro = 'A senha precisa ter pelo menos 6 caracteres.';
  } else if (senha !== $('senha2').value) {
    erro = 'As senhas não conferem.';
  }

  if (erro) {
    return aviso($('auth-msg'), erro, true);
  }

  // Valida usuário e senha no banco de dados através da API Java.
  try {
    const rota = modo === 'criar' ? '/api/cadastro' : '/api/login';
    const conta = await api(rota, 'POST', { nome, senha });
    await entrar(conta.nome, conta.id);
  } catch (e) {
    aviso($('auth-msg'), e.message, true);
  }
}

async function entrar(nome, id) {
  usuario = nome;
  usuarioId = id;

  // Salva a sessão no navegador e carrega os dados do usuário direto do banco.
  salvar('sessao', nome);
  salvar('sessaoId', id);

  await carregarDadosDoBanco();

  limparCampos(['usuario', 'senha', 'senha2']);

  $('senha').type = 'password';
  $('senha2').type = 'password';
  $('ver').textContent = 'Mostrar';

  forcaSenha();
  trocarModo('entrar');

  location.hash = '#dashboard';

  mostrarTela();
  listar();
}