// ---------- Doenças ----------

function abrirDoencas() {
  if (!usuario) return;

  mostrarPainelSaude('painel-doencas');

  atualizarSelectAnimais('doe-animal');

  listarDoencas();
}

async function adicionarDoenca() {
  if (!usuario) return;

  const animal = animalSelecionado('doe-animal');

  const doenca = {
    id: Date.now(),
    animalId: animal?.id,
    nome: valor('doe-nome'),
    data: valor('doe-data'),
    gravidade: valor('doe-gravidade'),
    sintomas: valor('doe-sintomas'),
    diagnostico: valor('doe-diagnostico'),
    situacao: valor('doe-situacao'),
    recuperacao: valor('doe-recuperacao'),
    tratamento: valor('doe-tratamento'),
    responsavel: valor('doe-responsavel')
  };

  if (
    !animal ||
    !doenca.nome ||
    !doenca.data ||
    !doenca.sintomas ||
    !doenca.responsavel
  ) {
    return aviso(
      $('doe-msg'),
      'Preencha os campos obrigatórios.',
      true
    );
  }

  if (dataFutura(doenca.data)) {
    return aviso(
      $('doe-msg'),
      'A identificação não pode estar no futuro.',
      true
    );
  }

  if (
    doenca.recuperacao &&
    doenca.recuperacao < doenca.data
  ) {
    return aviso(
      $('doe-msg'),
      'A recuperação não pode ser anterior à identificação.',
      true
    );
  }

  if (dataFutura(doenca.recuperacao)) {
    return aviso(
      $('doe-msg'),
      'A recuperação não pode estar no futuro.',
      true
    );
  }

  if (
    doenca.situacao === 'Recuperado' &&
    !doenca.recuperacao
  ) {
    return aviso(
      $('doe-msg'),
      'Informe a data da recuperação.',
      true
    );
  }

  if (
    doenca.situacao !== 'Recuperado' &&
    doenca.recuperacao
  ) {
    return aviso(
      $('doe-msg'),
      'A data de recuperação exige a situação Recuperado.',
      true
    );
  }

  // Salva o registro da doença no banco e guarda o id retornado.
  try {
    const res = await api('/api/doencas', 'POST', doenca);
    doenca.id = res.id;
    doencas.unshift(doenca);

    listarDoencas();
    aviso($('doe-msg'), 'Doença registrada com sucesso.');
    limparCampos([
      'doe-nome', 'doe-data', 'doe-sintomas', 'doe-diagnostico',
      'doe-recuperacao', 'doe-tratamento', 'doe-responsavel'
    ]);
    $('doe-gravidade').value = 'Não avaliada';
    $('doe-situacao').value = 'Em observação';
  } catch (e) {
    aviso($('doe-msg'), e.message, true);
  }
}

function criarSituacao(texto) {
  const situacao = document.createElement('span');

  situacao.className = 'situacao';
  situacao.textContent = texto;

  if (
    texto === 'Recuperado' ||
    texto === 'Períodos encerrados'
  ) {
    situacao.classList.add('recuperado');
  } else if (texto === 'Em tratamento') {
    situacao.classList.add('tratamento');
  } else if (texto === 'Em carência') {
    situacao.classList.add('carencia');
  } else {
    situacao.classList.add('observacao');
  }

  return situacao;
}

function listarDoencas() {
  const linhas = doencas.map((doenca) => {
    const linha = document.createElement('tr');

    criarCelulas(linha, [
      nomeAnimal(doenca.animalId),
      doenca.nome,
      formatarData(doenca.data),
      doenca.gravidade
    ]);

    linha.insertCell().append(
      criarSituacao(doenca.situacao)
    );

    linha.insertCell().append(
      criarBotaoRemover(doenca.id)
    );

    return linha;
  });

  $('lista-doencas').replaceChildren(...linhas);

  $('doe-vazio').classList.toggle(
    'hide', doencas.length > 0
  );
}

async function removerDoenca(evento) {
  if (!usuario) return;

  const id = confirmarRemocao(evento);
  if (id === null) return;

  // Remove o registro de doença do banco e atualiza a lista na tela.
  try {
    await api(`/api/doencas?id=${id}&usuarioId=${usuarioId}`, 'DELETE');
    doencas = doencas.filter((d) => String(d.id) !== id);
    listarDoencas();
  } catch (e) {
    aviso($('doe-msg'), e.message, true);
  }
}

