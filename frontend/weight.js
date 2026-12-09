// ---------- Controle de peso ----------

// O gráfico de peso fica fora do objeto "graficos" para não ser
// destruído quando a tela dos relatórios é atualizada.

let graficoPeso = null;

function abrirPeso() {
  if (!usuario) return;

  mostrarPainelSaude('painel-peso');

  atualizarSelectAnimais('peso-animal');
  atualizarSelectAnimais('peso-ver');

  listarPesos();
}

async function adicionarPeso() {
  if (!usuario) return;

  const animal = animalSelecionado('peso-animal');

  const peso = valor('peso-valor');

  const registro = {
    id: Date.now(),
    animalId: animal?.id,
    data: valor('peso-data'),
    peso: peso === '' ? null : Number(peso),
    observacoes: valor('peso-obs')
  };

  if (!animal || !registro.data || registro.peso === null) {
    return aviso(
      $('peso-msg'),
      'Preencha os campos obrigatórios.',
      true
    );
  }

  if (dataFutura(registro.data)) {
    return aviso(
      $('peso-msg'),
      'A pesagem não pode estar no futuro.',
      true
    );
  }

  if (
    !$('peso-valor').validity.valid ||
    !Number.isFinite(registro.peso) ||
    registro.peso <= 0
  ) {
    return aviso(
      $('peso-msg'),
      'Informe um peso válido (maior que zero).',
      true
    );
  }

  const duplicada = pesos.some(
    (p) =>
      String(p.animalId) === String(animal.id) &&
      p.data === registro.data
  );

  if (duplicada) {
    return aviso(
      $('peso-msg'),
      'Este animal já tem uma pesagem nessa data.',
      true
    );
  }

  // Grava a pesagem no banco e atualiza o gráfico com o novo registro.
  try {
    const res = await api('/api/pesos', 'POST', registro);
    registro.id = res.id;
    pesos.unshift(registro);

    // Mostrar logo a evolução do animal que acabou de ser pesado.
    $('peso-ver').value = String(animal.id);

    listarPesos();
    aviso($('peso-msg'), 'Pesagem registrada com sucesso.');
    limparCampos(['peso-data', 'peso-valor', 'peso-obs']);
  } catch (e) {
    aviso($('peso-msg'), e.message, true);
  }
}

async function removerPeso(evento) {
  if (!usuario) return;

  const id = confirmarRemocao(evento);
  if (id === null) return;

  // Exclui a pesagem no banco e atualiza a tabela e o gráfico.
  try {
    await api(`/api/pesos?id=${id}&usuarioId=${usuarioId}`, 'DELETE');
    pesos = pesos.filter((p) => String(p.id) !== id);
    listarPesos();
  } catch (e) {
    aviso($('peso-msg'), e.message, true);
  }
}

// ---------- Formatação ----------

function formatarPeso(numero) {
  return numero.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function formatarVariacaoPeso(variacao) {
  if (!variacao) return '—';

  const sinal = variacao.variacao > 0 ? '+' : '';

  return sinal + formatarPeso(variacao.variacao) + ' kg';
}

function formatarGmd(variacao) {
  if (!variacao || variacao.gmd === null) return '—';

  const sinal = variacao.gmd > 0 ? '+' : '';

  return (
    sinal +
    Math.round(variacao.gmd).toLocaleString('pt-BR') +
    ' g/dia'
  );
}

// ---------- Cálculo da variação de peso ----------

// Compara cada pesagem com a anterior do mesmo animal.
// O ganho médio diário (GMD) é dado em gramas por dia.

function calcularVariacoesPeso() {
  const resultado = new Map();
  const porAnimal = new Map();

  pesos.forEach((registro) => {
    const chave = String(registro.animalId);

    if (!porAnimal.has(chave)) {
      porAnimal.set(chave, []);
    }

    porAnimal.get(chave).push(registro);
  });

  porAnimal.forEach((lista) => {
    lista.sort((a, b) => a.data.localeCompare(b.data));

    lista.forEach((registro, i) => {
      if (i === 0) {
        resultado.set(registro.id, null);
        return;
      }

      const anterior = lista[i - 1];

      const dias = Math.round(
        (
          new Date(registro.data + 'T00:00:00') -
          new Date(anterior.data + 'T00:00:00')
        ) / 86400000
      );

      const diferenca = registro.peso - anterior.peso;

      resultado.set(registro.id, {
        variacao: diferenca,
        gmd: dias > 0 ? (diferenca * 1000) / dias : null
      });
    });
  });

  return resultado;
}

// ---------- Listagem ----------

function listarPesos() {
  const variacoes = calcularVariacoesPeso();

  const animal = animalSelecionado('peso-ver');

  const visiveis = pesos
    .filter(
      (p) => !animal || String(p.animalId) === String(animal.id)
    )
    .sort((a, b) => b.data.localeCompare(a.data));

  const linhas = visiveis.map((registro) => {
    const linha = document.createElement('tr');

    const variacao = variacoes.get(registro.id);

    criarCelulas(linha, [
      nomeAnimal(registro.animalId),
      formatarData(registro.data),
      formatarPeso(registro.peso),
      formatarVariacaoPeso(variacao),
      formatarGmd(variacao)
    ]);

    linha.insertCell().append(
      criarBotaoRemover(registro.id)
    );

    return linha;
  });

  $('lista-pesos').replaceChildren(...linhas);

  $('peso-vazio').classList.toggle(
    'hide', visiveis.length > 0
  );

  atualizarEvolucaoPeso(animal);
}

// ---------- Indicadores e gráfico do animal selecionado ----------

function destruirGraficoPeso() {
  if (graficoPeso) {
    graficoPeso.destroy();
    graficoPeso = null;
  }
}

function atualizarEvolucaoPeso(animal) {
  destruirGraficoPeso();

  const area = $('peso-area');
  const vazio = $('peso-grafico-vazio');

  $('peso-stats').replaceChildren();

  if (!animal) {
    area.classList.add('hide');
    vazio.classList.remove('hide');

    vazio.textContent =
      'Selecione um animal para ver a evolução do peso.';

    return;
  }

  const historico = pesos
    .filter((p) => String(p.animalId) === String(animal.id))
    .sort((a, b) => a.data.localeCompare(b.data));

  if (historico.length === 0) {
    area.classList.add('hide');
    vazio.classList.remove('hide');

    vazio.textContent =
      'Este animal ainda não tem pesagens registradas.';

    return;
  }

  const primeiro = historico[0];
  const ultimo = historico[historico.length - 1];

  let ganhoTotal = '—';
  let gmdPeriodo = '—';

  if (historico.length > 1) {
    const diferenca = ultimo.peso - primeiro.peso;

    const dias = Math.round(
      (
        new Date(ultimo.data + 'T00:00:00') -
        new Date(primeiro.data + 'T00:00:00')
      ) / 86400000
    );

    ganhoTotal = formatarVariacaoPeso({ variacao: diferenca });

    gmdPeriodo = formatarGmd({
      gmd: dias > 0 ? (diferenca * 1000) / dias : null
    });
  }

  criarIndicadores('peso-stats', [
    ['Peso atual', formatarPeso(ultimo.peso) + ' kg'],
    ['Variação total', ganhoTotal],
    ['Ganho médio diário', gmdPeriodo]
  ]);

  if (typeof Chart === 'undefined') {
    area.classList.add('hide');
    vazio.classList.remove('hide');

    vazio.textContent =
      'Não foi possível carregar o gráfico. Verifique sua conexão com a internet.';

    return;
  }

  if (historico.length < 2) {
    area.classList.add('hide');
    vazio.classList.remove('hide');

    vazio.textContent =
      'Registre mais uma pesagem para ver a evolução no gráfico.';

    return;
  }

  vazio.classList.add('hide');
  area.classList.remove('hide');

  desenharGraficoPeso(historico);
}

function desenharGraficoPeso(historico) {
  const estilo = getComputedStyle(document.documentElement);

  const corTexto = estilo.getPropertyValue('--text').trim();
  const corLinha = estilo.getPropertyValue('--line').trim();
  const corCard = estilo.getPropertyValue('--card').trim();

  graficoPeso = new Chart($('grafico-peso'), {
    type: 'line',

    data: {
      labels: historico.map((p) => formatarData(p.data)),

      datasets: [{
        label: 'Peso (kg)',
        data: historico.map((p) => p.peso),

        borderColor: coresGraficos.verde,
        backgroundColor: 'rgba(63, 107, 58, 0.18)',
        borderWidth: 3,

        fill: true,
        tension: 0.3,

        pointRadius: 5,
        pointHoverRadius: 7,
        pointBackgroundColor: coresGraficos.verde,
        pointBorderColor: corCard,
        pointBorderWidth: 2
      }]
    },

    options: {
      responsive: true,
      maintainAspectRatio: false,

      layout: {
        padding: 12
      },

      animation: {
        duration: 350
      },

      plugins: {
        legend: {
          display: false
        },

        tooltip: {
          callbacks: {
            label(contexto) {
              return `Peso: ${formatarPeso(contexto.raw)} kg`;
            }
          }
        },

        // Evita rótulos automáticos caso o plugin esteja ativo.

        datalabels: {
          display: false
        }
      },

      scales: {
        x: {
          ticks: {
            color: corTexto
          },

          grid: {
            display: false
          }
        },

        y: {
          grace: '15%',

          title: {
            display: true,
            text: 'Peso (kg)',
            color: corTexto
          },

          ticks: {
            color: corTexto
          },

          grid: {
            color: corLinha
          }
        }
      }
    }
  });
}
