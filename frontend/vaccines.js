// ---------- Vacinas ----------

function abrirVacinas() {
  if (!usuario) return;

  mostrarPainelSaude('painel-vacinas');

  atualizarSelectAnimais('vac-animal');

  listarVacinas();
}

async function adicionarVacina() {
  if (!usuario) return;

  const animal = animalSelecionado('vac-animal');

  const vacina = {
    id: Date.now(),
    animalId: animal?.id,
    nome: valor('vac-nome'),
    data: valor('vac-data'),
    dose: valor('vac-dose'),
    lote: valor('vac-lote'),
    proxima: valor('vac-proxima'),
    responsavel: valor('vac-responsavel'),
    observacoes: valor('vac-obs')
  };

  if (
    !animal ||
    !vacina.nome ||
    !vacina.data ||
    !vacina.dose ||
    !vacina.responsavel
  ) {
    return aviso(
      $('vac-msg'),
      'Preencha os campos obrigatórios.',
      true
    );
  }

  if (dataFutura(vacina.data)) {
    return aviso(
      $('vac-msg'),
      'A aplicação não pode estar no futuro.',
      true
    );
  }

  if (vacina.proxima && vacina.proxima < vacina.data) {
    return aviso(
      $('vac-msg'),
      'A próxima dose não pode ser anterior à aplicação.',
      true
    );
  }

  // Grava a vacina no banco e atualiza o registro local com o id retornado.
  try {
    const res = await api('/api/vacinas', 'POST', vacina);
    vacina.id = res.id;
    vacinas.unshift(vacina);

    listarVacinas();
    aviso($('vac-msg'), 'Vacinação registrada com sucesso.');
    limparCampos([
      'vac-nome', 'vac-data', 'vac-dose', 'vac-lote',
      'vac-proxima', 'vac-responsavel', 'vac-obs'
    ]);
  } catch (e) {
    aviso($('vac-msg'), e.message, true);
  }
}

function listarVacinas() {
  const linhas = vacinas.map((vacina) => {
    const linha = document.createElement('tr');

    criarCelulas(linha, [
      nomeAnimal(vacina.animalId),
      vacina.nome,
      formatarData(vacina.data),
      vacina.dose,
      formatarData(vacina.proxima)
    ]);

    linha.insertCell().append(
      criarBotaoRemover(vacina.id)
    );

    return linha;
  });

  $('lista-vacinas').replaceChildren(...linhas);

  $('vac-vazio').classList.toggle(
    'hide', vacinas.length > 0
  );
}

async function removerVacina(evento) {
  if (!usuario) return;

  const id = confirmarRemocao(evento);
  if (id === null) return;

  // Exclui a vacina no banco e remove da lista em tela.
  try {
    await api(`/api/vacinas?id=${id}&usuarioId=${usuarioId}`, 'DELETE');
    vacinas = vacinas.filter((v) => String(v.id) !== id);
    listarVacinas();
  } catch (e) {
    aviso($('vac-msg'), e.message, true);
  }
}

