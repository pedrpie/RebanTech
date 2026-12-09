// Sessão fica no localStorage; os dados do rebanho são salvos no PostgreSQL via API Java.

// ---------- Funções auxiliares ----------

const $ = (id) => document.getElementById(id);

const ler = (chave, padrao) =>
  JSON.parse(localStorage.getItem(chave)) ?? padrao;

const salvar = (chave, valor) =>
  localStorage.setItem(chave, JSON.stringify(valor));

const plural = (n, singular, plurais) =>
  `${n} ${n === 1 ? singular : plurais}`;

const aviso = (el, texto, erro) => {
  el.textContent = texto;
  el.classList.toggle('err', Boolean(erro));
};

const valor = (id) => $(id).value.trim();

const limparCampos = (ids) =>
  ids.forEach((id) => ($(id).value = ''));

function formatarData(data) {
  return data ? data.split('-').reverse().join('/') : '—';
}

function hojeLocal() {
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  return hoje;
}

function dataFutura(data) {
  return data && new Date(data + 'T00:00:00') > hojeLocal();
}

// ---------- Armazenamento e conexão com o banco ----------

// Mantém apenas o usuário logado no navegador; as listas vêm do banco de dados.
let usuario = ler('sessao', null);
let usuarioId = ler('sessaoId', null);

if (!usuario || !usuarioId) {
  usuario = null;
  usuarioId = null;
}

let animais = [];
let vacinas = [];
let doencas = [];
let medicamentos = [];
let consultas = [];
let pesos = [];

let modo = 'entrar';

// Envia requisições JSON para a API Java e trata erros retornados pelo servidor.
async function api(caminho, metodo = 'GET', corpo = null) {
  const opcoes = { method: metodo, headers: {} };

  if (corpo !== null) {
    opcoes.headers['Content-Type'] = 'application/json';
    opcoes.body = JSON.stringify(corpo);
  }

  const resposta = await fetch(caminho, opcoes);
  const dados = await resposta.json().catch(() => ({}));

  if (!resposta.ok) {
    throw new Error(dados.erro || 'Erro ao comunicar com o servidor.');
  }

  return dados;
}

// Busca todas as listas do usuário no PostgreSQL após login ou recarregamento.
async function carregarDadosDoBanco() {
  if (!usuarioId) return;

  const dados = await api('/api/dados?usuarioId=' + usuarioId);

  animais = dados.animais || [];
  vacinas = dados.vacinas || [];
  doencas = dados.doencas || [];
  medicamentos = dados.medicamentos || [];
  consultas = dados.consultas || [];
  pesos = dados.pesos || [];
}

// ---------- Controle dos gráficos ----------

const graficos = {};

const coresGraficos = {
  verde: '#3f6b3a',
  verdeClaro: '#a6c48a',
  azul: '#5289b5',
  vermelho: '#c66b5b',
  amarelo: '#d5a64a',
  roxo: '#9274b5',
  cinza: '#9ca3af',
  laranja: '#d88a45'
};
