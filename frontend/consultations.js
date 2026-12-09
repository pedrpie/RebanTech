// ---------- Consultas veterinárias ----------

function abrirConsultas() {
  if (!usuario) return;

  mostrarPainelSaude('painel-consultas');

  atualizarSelectAnimais('con-animal');

  listarConsultas();
}

async function adicionarConsulta() {
  if (!usuario) return;

  const animal = animalSelecionado('con-animal');

  const peso = valor('con-peso');
  const temperatura = valor('con-temperatura');

  const consulta = {
    id: Date.now(),
    animalId: animal?.id,
    veterinario: valor('con-veterinario'),
    crmv: valor('con-crmv'),
    data: valor('con-data'),
    motivo: valor('con-motivo'),
    tipo: valor('con-tipo'),
    peso: peso === '' ? null : Number(peso),
    temperatura: temperatura === '' ? null : Number(temperatura),
    avaliacao: valor('con-avaliacao'),
    diagnostico: valor('con-diagnostico'),
    prescricao: valor('con-prescricao'),
    recomendacoes: valor('con-recomendacoes'),
    retorno: valor('con-retorno'),
    observacoes: valor('con-obs')
  };

  if (
    !animal ||
    !consulta.veterinario ||
    !consulta.data ||
    !consulta.motivo ||
    !consulta.tipo
  ) {
    return aviso(
      $('con-msg'),
      'Preencha os campos obrigatórios.',
      true
    );
  }

  if (dataFutura(consulta.data)) {
    return aviso(
      $('con-msg'),
      'A consulta não pode estar no futuro.',
      true
    );
  }

  if (
    consulta.retorno &&
    consulta.retorno < consulta.data
  ) {
    return aviso(
      $('con-msg'),
      'O retorno não pode ser anterior à consulta.',
      true
    );
  }

  if (
    !$('con-peso').validity.valid ||
    (
      consulta.peso !== null &&
      (!Number.isFinite(consulta.peso) || consulta.peso <= 0)
    )
  ) {
    return aviso(
      $('con-msg'),
      'Informe um peso válido.',
      true
    );
  }

  if (
    !$('con-temperatura').validity.valid ||
    (
      consulta.temperatura !== null &&
      (
        !Number.isFinite(consulta.temperatura) ||
        consulta.temperatura <= 0
      )
    )
  ) {
    return aviso(
      $('con-msg'),
      'Informe uma temperatura válida.',
      true
    );
  }

  // Salva a consulta veterinária no banco e guarda o id retornado.
  try {
    const res = await api('/api/consultas', 'POST', consulta);
    consulta.id = res.id;
    consultas.unshift(consulta);

    listarConsultas();
    aviso($('con-msg'), 'Consulta veterinária registrada com sucesso.');
    limparFormularioConsulta();
  } catch (e) {
    aviso($('con-msg'), e.message, true);
  }
}

function limparFormularioConsulta() {
  limparCampos([
    'con-animal',
    'con-veterinario',
    'con-crmv',
    'con-data',
    'con-motivo',
    'con-tipo',
    'con-peso',
    'con-temperatura',
    'con-avaliacao',
    'con-diagnostico',
    'con-prescricao',
    'con-recomendacoes',
    'con-retorno',
    'con-obs'
  ]);
}

function listarConsultas() {
  const linhas = consultas.map((consulta) => {
    const linha = document.createElement('tr');

    criarCelulas(linha, [
      nomeAnimal(consulta.animalId),
      consulta.veterinario,
      formatarData(consulta.data),
      consulta.tipo,
      consulta.motivo,
      formatarData(consulta.retorno)
    ]);

    linha.insertCell().append(
      criarBotaoRemover(consulta.id)
    );

    return linha;
  });

  $('lista-consultas').replaceChildren(...linhas);

  $('con-vazio').classList.toggle(
    'hide', consultas.length > 0
  );
}

async function removerConsulta(evento) {
  if (!usuario) return;

  const id = confirmarRemocao(evento);
  if (id === null) return;

  // Exclui a consulta no banco e atualiza a lista na tela.
  try {
    await api(`/api/consultas?id=${id}&usuarioId=${usuarioId}`, 'DELETE');
    consultas = consultas.filter((c) => String(c.id) !== id);
    listarConsultas();
  } catch (e) {
    aviso($('con-msg'), e.message, true);
  }
}

