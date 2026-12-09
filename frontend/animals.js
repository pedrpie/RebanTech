// ---------- Funções de idade ----------

function calcularIdadeMeses(data) {
  if (!data) return null;

  const nascimento = new Date(data + 'T00:00:00');

  if (Number.isNaN(nascimento.getTime())) {
    return null;
  }

  const hoje = new Date();

  let meses =
    (hoje.getFullYear() - nascimento.getFullYear()) * 12 +
    hoje.getMonth() - nascimento.getMonth();

  if (hoje.getDate() < nascimento.getDate()) {
    meses--;
  }

  return Math.max(meses, 0);
}

function formatarNascimento(data) {
  const meses = calcularIdadeMeses(data);

  if (meses === null) return '—';

  const anos = Math.floor(meses / 12);
  const resto = meses % 12;

  const idade = anos
    ? plural(anos, 'ano', 'anos') +
      (resto ? ' e ' + plural(resto, 'mês', 'meses') : '')
    : plural(meses, 'mês', 'meses');

  return `${formatarData(data)} (${idade})`;
}

// ---------- Funções auxiliares das tabelas ----------

function criarBotaoRemover(id) {
  const botao = document.createElement('button');

  botao.className = 'ghost';
  botao.textContent = 'Remover';
  botao.dataset.id = id;

  return botao;
}

function confirmarRemocao(evento) {
  const botao = evento.target.closest('button[data-id]');

  if (!botao) return null;

  if (botao.textContent === 'Remover') {
    botao.textContent = 'Confirmar?';
    return null;
  }

  return botao.dataset.id;
}

function criarCelulas(linha, valores) {
  valores.forEach((texto) => {
    linha.insertCell().textContent = texto ?? '—';
  });
}

function nomeAnimal(id) {
  const animal = animais.find(
    (a) => String(a.id) === String(id)
  );

  return animal ? animal.nome : 'Animal removido';
}

function animalSelecionado(id) {
  return animais.find(
    (a) => String(a.id) === $(id).value
  );
}

function criarIndicadores(id, numeros) {
  $(id).replaceChildren(
    ...numeros.map(([rotulo, quantidade]) => {
      const caixa = document.createElement('div');
      const destaque = document.createElement('b');

      caixa.className = 'stat';

      destaque.textContent = quantidade;

      caixa.append(
        destaque,
        document.createTextNode(rotulo)
      );

      return caixa;
    })
  );
}

// ---------- Animais ----------

function criarLinha(animal) {
  const linha = document.createElement('tr');

  criarCelulas(linha, [
    animal.nome,
    animal.ident,
    animal.tipo,
    animal.sexo,
    formatarNascimento(animal.nasc)
  ]);

  linha.insertCell().append(
    criarBotaoRemover(animal.id)
  );

  return linha;
}

function listar() {
  const busca = valor('busca').toLowerCase();
  const tipo = $('filtro').value;

  const visiveis = animais.filter(
    (a) =>
      (!tipo || a.tipo === tipo) &&
      `${a.nome} ${a.ident}`.toLowerCase().includes(busca)
  );

  $('lista').replaceChildren(
    ...visiveis.map(criarLinha)
  );

  $('vazio').classList.toggle(
    'hide', visiveis.length > 0
  );

  criarIndicadores('stats', [
    ['Total', animais.length],

    ['Caprinos',
      animais.filter((a) => a.tipo === 'Caprino').length
    ],

    ['Ovinos',
      animais.filter((a) => a.tipo === 'Ovino').length
    ],

    ['Machos',
      animais.filter((a) => a.sexo === 'Macho').length
    ],

    ['Fêmeas',
      animais.filter((a) => a.sexo === 'Fêmea').length
    ]
  ]);
}

async function adicionarAnimal() {
  if (!usuario) return;

  const animal = {
    nome: valor('nome'),
    ident: valor('ident'),
    tipo: valor('tipo'),
    sexo: valor('sexo'),
    nasc: valor('nasc')
  };

  let erro = '';

  if (!animal.nome || !animal.ident) {
    erro = 'Preencha o nome e o identificador.';
  } else if (dataFutura(animal.nasc)) {
    erro = 'A data de nascimento não pode estar no futuro.';
  } else if (
    animais.some(
      (a) => a.ident.toLowerCase() === animal.ident.toLowerCase()
    )
  ) {
    erro = 'Já existe um animal com esse identificador.';
  }

  if (erro) {
    return aviso($('msg'), erro, true);
  }

  // Envia o animal para o banco e guarda o id gerado pelo PostgreSQL.
  try {
    const res = await api('/api/animais', 'POST', { usuarioId, ...animal });
    animal.id = res.id;
    animais.unshift(animal);

    listar();
    aviso($('msg'), `Animal "${animal.nome}" adicionado.`);
    limparCampos(['nome', 'ident', 'nasc']);
  } catch (e) {
    aviso($('msg'), e.message, true);
  }
}

async function removerAnimal(evento) {
  if (!usuario) return;

  const id = confirmarRemocao(evento);

  if (id === null) return;

  // Remove do banco e recarrega as listas por causa do ON DELETE CASCADE nos registros vinculados.
  try {
    await api(`/api/animais?id=${id}&usuarioId=${usuarioId}`, 'DELETE');
    await carregarDadosDoBanco();
    listar();
  } catch (e) {
    aviso($('msg'), e.message, true);
  }
}

// ---------- Controle dos painéis de saúde ----------

function mostrarPainelSaude(painel) {
  const paineis = [
    'painel-vacinas',
    'painel-doencas',
    'painel-medicamentos',
    'painel-consultas',
    'painel-peso',
    'painel-historico'
  ];

  paineis.forEach((id) => {
    $(id).classList.toggle('hide', id !== painel);
  });
}

function atualizarSelectAnimais(id) {
  const select = $(id);

  const selecionado = select.value;

  select.replaceChildren(
    new Option('Selecione um animal', '')
  );

  animais.forEach((animal) => {
    select.add(
      new Option(
        `${animal.nome} - ${animal.ident}`,
        animal.id
      )
    );
  });

  if (animais.some((a) => String(a.id) === selecionado)) {
    select.value = selecionado;
  }
}

function atualizarPainelSaude() {
  if (!usuario) return;

  if (!$('painel-vacinas').classList.contains('hide')) {
    atualizarSelectAnimais('vac-animal');
    listarVacinas();
  }

  if (!$('painel-doencas').classList.contains('hide')) {
    atualizarSelectAnimais('doe-animal');
    listarDoencas();
  }

  if (!$('painel-medicamentos').classList.contains('hide')) {
    atualizarSelectAnimais('med-animal');
    listarMedicamentos();
  }

  if (!$('painel-consultas').classList.contains('hide')) {
    atualizarSelectAnimais('con-animal');
    listarConsultas();
  }

  if (!$('painel-peso').classList.contains('hide')) {
    atualizarSelectAnimais('peso-animal');
    atualizarSelectAnimais('peso-ver');
    listarPesos();
  }

  if (!$('painel-historico').classList.contains('hide')) {
    atualizarSelectAnimais('hist-animal');
    listarHistorico();
  }
}

