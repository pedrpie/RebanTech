// ---------- Medicamentos ----------

function abrirMedicamentos() {
  if (!usuario) return;

  mostrarPainelSaude('painel-medicamentos');

  atualizarSelectAnimais('med-animal');

  listarMedicamentos();
}

async function adicionarMedicamento() {
  if (!usuario) return;

  const animal = animalSelecionado('med-animal');

  const carne = valor('med-carne');
  const leite = valor('med-leite');

  const medicamento = {
    id: Date.now(),
    animalId: animal?.id,
    nome: valor('med-nome'),
    finalidade: valor('med-finalidade'),
    dose: valor('med-dose'),
    via: valor('med-via'),
    frequencia: valor('med-frequencia'),
    inicio: valor('med-inicio'),
    fim: valor('med-fim'),
    carenciaCarne: carne === '' ? null : Number(carne),
    carenciaLeite: leite === '' ? null : Number(leite),
    veterinario: valor('med-veterinario'),
    responsavel: valor('med-responsavel'),
    observacoes: valor('med-obs')
  };

  if (
    !animal ||
    !medicamento.nome ||
    !medicamento.finalidade ||
    !medicamento.dose ||
    !medicamento.via ||
    !medicamento.frequencia ||
    !medicamento.inicio ||
    !medicamento.responsavel
  ) {
    return aviso(
      $('med-msg'),
      'Preencha os campos obrigatórios.',
      true
    );
  }

  if (dataFutura(medicamento.inicio)) {
    return aviso(
      $('med-msg'),
      'O início do tratamento não pode estar no futuro.',
      true
    );
  }

  if (
    medicamento.fim &&
    medicamento.fim < medicamento.inicio
  ) {
    return aviso(
      $('med-msg'),
      'A última aplicação não pode ser anterior ao início.',
      true
    );
  }

  if (dataFutura(medicamento.fim)) {
    return aviso(
      $('med-msg'),
      'A última aplicação não pode estar no futuro.',
      true
    );
  }

  const carencias = [
    medicamento.carenciaCarne,
    medicamento.carenciaLeite
  ];

  if (
    !$('med-carne').validity.valid ||
    !$('med-leite').validity.valid ||
    carencias.some(
      (n) => n !== null && (!Number.isInteger(n) || n < 0)
    )
  ) {
    return aviso(
      $('med-msg'),
      'Informe períodos de carência válidos.',
      true
    );
  }

  // Salva o medicamento no banco e guarda o id gerado pelo PostgreSQL.
  try {
    const res = await api('/api/medicamentos', 'POST', medicamento);
    medicamento.id = res.id;
    medicamentos.unshift(medicamento);

    listarMedicamentos();
    aviso($('med-msg'), 'Medicamento registrado com sucesso.');
    limparFormularioMedicamento();
  } catch (e) {
    aviso($('med-msg'), e.message, true);
  }
}

function limparFormularioMedicamento() {
  limparCampos([
    'med-animal',
    'med-nome',
    'med-finalidade',
    'med-dose',
    'med-via',
    'med-frequencia',
    'med-inicio',
    'med-fim',
    'med-carne',
    'med-leite',
    'med-veterinario',
    'med-responsavel',
    'med-obs'
  ]);
}

// ---------- Cálculo de carência ----------

function calcularCarencia(dataFinal, dias) {
  if (!dataFinal || dias == null) return null;

  const data = new Date(dataFinal + 'T00:00:00');

  data.setDate(data.getDate() + dias);

  return Number.isNaN(data.getTime())
    ? null
    : data;
}

function formatarCarencia(data) {
  return data
    ? data.toLocaleDateString('pt-BR')
    : 'Não definida';
}

function situacaoMedicamento(medicamento) {
  if (!medicamento.fim) {
    return 'Em tratamento';
  }

  const carne = calcularCarencia(
    medicamento.fim,
    medicamento.carenciaCarne
  );

  const leite = calcularCarencia(
    medicamento.fim,
    medicamento.carenciaLeite
  );

  const hoje = hojeLocal();

  if (
    (carne && carne >= hoje) ||
    (leite && leite >= hoje)
  ) {
    return 'Em carência';
  }

  if (!carne || !leite) {
    return 'Carência não definida';
  }

  return 'Períodos encerrados';
}

function listarMedicamentos() {
  const linhas = medicamentos.map((medicamento) => {
    const linha = document.createElement('tr');

    const carne = calcularCarencia(
      medicamento.fim,
      medicamento.carenciaCarne
    );

    const leite = calcularCarencia(
      medicamento.fim,
      medicamento.carenciaLeite
    );

    criarCelulas(linha, [
      nomeAnimal(medicamento.animalId),
      medicamento.nome,
      medicamento.dose,
      formatarData(medicamento.inicio),
      formatarData(medicamento.fim),
      formatarCarencia(carne),
      formatarCarencia(leite)
    ]);

    linha.insertCell().append(
      criarSituacao(situacaoMedicamento(medicamento))
    );

    linha.insertCell().append(
      criarBotaoRemover(medicamento.id)
    );

    return linha;
  });

  $('lista-medicamentos').replaceChildren(...linhas);

  $('med-vazio').classList.toggle(
    'hide', medicamentos.length > 0
  );
}

async function removerMedicamento(evento) {
  if (!usuario) return;

  const id = confirmarRemocao(evento);
  if (id === null) return;

  // Exclui o medicamento no banco e atualiza a tabela.
  try {
    await api(`/api/medicamentos?id=${id}&usuarioId=${usuarioId}`, 'DELETE');
    medicamentos = medicamentos.filter((m) => String(m.id) !== id);
    listarMedicamentos();
  } catch (e) {
    aviso($('med-msg'), e.message, true);
  }
}

