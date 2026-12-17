/* =============================================================================
 * app.js — INTERFACE: liga os botões ao grafo, ao gerador e ao algoritmo
 * ========================================================================== */

const $ = (id) => document.getElementById(id);
const formatar = (n, casas = 0) =>
  n.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas });

// O grafo é sempre o mesmo: é criado uma única vez, ao abrir a página.
const GRAFO = criarGrafoSudoku();

/* ---------- Estado da simulação atual ---------- */
const estado = {
  matriz: [],          // matriz 9x9 gerada (0 = vazia)
  pistas: [],          // pré-coloração: vetor de 81 posições, nunca alterado
  cores: [],           // cores mostradas agora (pistas + solução ou manual)
  resolvido: false,    // o algoritmo já preencheu o tabuleiro?
  selecionado: -1,     // vértice selecionado
  sobre: -1,           // vértice sob o mouse, na aba Grafo
  animacao: null,      // dados da animação em andamento
};

/* ---------- Criação das células e do teclado ---------- */
const celulas = GRAFO.vertices.map((v) => {
  const b = document.createElement("button");
  b.type = "button";
  b.dataset.base = "celula" +
    (colunaDe(v) % 3 === 2 && colunaDe(v) < 8 ? " fim-bloco-col" : "") +
    (linhaDe(v) % 3 === 2 && linhaDe(v) < 8 ? " fim-bloco-lin" : "") +
    (colunaDe(v) === 8 ? " ultima-col" : "") + (linhaDe(v) === 8 ? " ultima-lin" : "");
  b.addEventListener("click", () => selecionar(v));
  $("tabuleiro").appendChild(b);
  return b;
});

const teclas = [1, 2, 3, 4, 5, 6, 7, 8, 9, SEM_COR].map((cor) => {
  const b = document.createElement("button");
  b.type = "button";
  b.className = cor ? `tecla tom-${cor}` : "tecla apagar";
  b.textContent = cor || "Apagar";
  b.addEventListener("click", () => digitar(cor));
  $("teclado").appendChild(b);
  return b;
});

const desenho = criarDesenhoDoGrafo($("grafo"), GRAFO, {
  aoPassar: (v) => { if (v !== estado.sobre) { estado.sobre = v; desenhar(); } },
  aoEscolher: (v) => { estado.selecionado = v === estado.selecionado ? -1 : v; desenhar(); },
});

/* ---------- Desenho da tela ---------- */
function avisar(texto, tipo = "") {
  $("mensagem").textContent = texto;
  $("mensagem").className = `mensagem ${tipo}`;
}

function desenhar() {
  const { cores, pistas, selecionado, animacao } = estado;
  const vizinhos = new Set(selecionado >= 0 ? GRAFO.adjacencia[selecionado] : []);

  celulas.forEach((b, v) => {
    const ehPista = pistas[v] !== SEM_COR;
    const conflito = vizinhosEmConflito(GRAFO, cores, v).length > 0;
    const doAlgoritmo = estado.resolvido || animacao;
    let classe = b.dataset.base, origem = "vazia";
    if (ehPista) { classe += " pista"; origem = "pista"; }
    else if (cores[v] !== SEM_COR) {
      classe += doAlgoritmo ? " solucao" : " manual";
      origem = doAlgoritmo ? "algoritmo" : "digitado";
    }
    if (conflito) classe += " conflito";
    if (vizinhos.has(v)) classe += " vizinha";
    if (v === selecionado) classe += " selecionada";
    if (animacao && v === animacao.vertice) classe += " atual";
    if (b.className !== classe) b.className = classe;
    b.textContent = cores[v] || "";
    b.tabIndex = v === Math.max(selecionado, 0) ? 0 : -1;
    b.setAttribute("aria-label",
      `Linha ${linhaDe(v) + 1}, coluna ${colunaDe(v) + 1}: ${cores[v] || "vazia"}` +
      (cores[v] ? `, ${origem}` : "") + (conflito ? ", em conflito" : ""));
  });

  const podeDigitar = selecionado >= 0 && pistas[selecionado] === SEM_COR && !estado.resolvido && !animacao;
  teclas.forEach((b) => { b.disabled = !podeDigitar; });

  const foco = estado.sobre >= 0 ? estado.sobre : animacao ? animacao.vertice : selecionado;
  if (!$("vista-grafo").hidden) {
    desenho.atualizar(cores, pistas, foco);
    descreverVertice(foco);
  }

  $("controles-animacao").hidden = !$("animar").checked && !animacao;
  $("btn-pausar").disabled = $("btn-passo").disabled = $("btn-pular").disabled = !animacao;
  $("btn-pausar").textContent = animacao && animacao.pausada ? "Continuar" : "Pausar";
  $("btn-resolver").disabled = Boolean(animacao) || estado.resolvido;

  $("m-coloridos").textContent = `${cores.filter((c) => c !== SEM_COR).length} de 81`;
  $("m-arestas").textContent =
    `${validarColoracao(GRAFO, cores, pistas).arestasValidas} de ${GRAFO.arestas.length}`;
}

function descreverVertice(v) {
  const caixa = $("info-vertice");
  caixa.replaceChildren();
  const paragrafo = (t) => { const p = document.createElement("p"); p.textContent = t; caixa.appendChild(p); };
  if (v < 0) {
    paragrafo("Passe o mouse ou toque em um vértice para ver os seus 20 vizinhos de linha, coluna e bloco.");
    return;
  }
  const livres = coresDisponiveis(GRAFO, estado.cores, v);
  const cor = estado.cores[v] === SEM_COR ? "sem cor" : `cor ${estado.cores[v]}`;
  paragrafo(`Vértice ${nomeDe(v)} (nº ${v}): ${cor}, grau ${GRAFO.adjacencia[v].length}, saturação ${N - livres.length}`);
  if (estado.cores[v] === SEM_COR) paragrafo(`Cores disponíveis: ${livres.join(", ") || "nenhuma"}`);
  paragrafo(`Vizinhos: ${GRAFO.adjacencia[v].map(nomeDe).join(", ")}`);
}

function limparMetricas() {
  for (const id of ["m-tempo", "m-tentativas", "m-backtracks"]) $(id).textContent = "–";
}

function mostrarMetricas({ tempo, tentativas, backtracks }) {
  $("m-tempo").textContent = textoDoTempo(tempo);
  $("m-tentativas").textContent = formatar(tentativas);
  $("m-backtracks").textContent = formatar(backtracks);
}

/** Navegadores arredondam performance.now(); se der 0, mostra o limite medido. */
function textoDoTempo(ms) {
  if (ms > 0) return `${formatar(ms, 3)} ms`;
  const inicio = performance.now();
  let agora = inicio;
  while (agora === inicio) agora = performance.now();
  return `menos de ${formatar(agora - inicio, 3)} ms`;
}

/* ---------- Quantidade de pistas (17 a 81) ---------- */
let avisoDeAjuste = "";   // aparece na mensagem do próximo tabuleiro gerado
function lerPistas() {
  const valor = Number.parseInt($("pistas-numero").value, 10);
  const corrigido = Math.min(MAX_PISTAS, Math.max(MIN_PISTAS, Number.isNaN(valor) ? MIN_PISTAS : valor));
  if (corrigido !== valor) {
    avisoDeAjuste = `O limite é de 17 a 81 pistas, então usei ${corrigido}. `;
  }
  $("pistas-numero").value = $("pistas-slider").value = corrigido;
  return corrigido;
}
$("pistas-slider").addEventListener("input", () => {
  $("pistas-numero").value = $("pistas-slider").value;
  avisoDeAjuste = "";
});
$("pistas-numero").addEventListener("change", lerPistas);

/** No celular os botões ficam abaixo do tabuleiro: volta para ele. */
function mostrarPalco() {
  const palco = document.querySelector(".palco");
  if (palco.getBoundingClientRect().top < 0) palco.scrollIntoView({ block: "start" });
}

/* ---------- Gerar Tabuleiro: começa uma nova simulação ---------- */
function novaSimulacao() {
  const quantidade = lerPistas();
  pararAnimacao();
  estado.matriz = gerarTabuleiro(GRAFO, quantidade);
  estado.pistas = estado.matriz.flat();      // linha * 9 + coluna = vértice
  estado.cores = [...estado.pistas];
  estado.resolvido = false;
  estado.selecionado = estado.sobre = -1;
  limparMetricas();
  avisar(avisoDeAjuste + (quantidade === MAX_PISTAS
    ? "Tabuleiro gerado com 81 pistas: ele já está completo."
    : `Tabuleiro gerado com ${quantidade} pistas. Resolva com o algoritmo ou preencha você mesmo.`));
  avisoDeAjuste = "";
  desenhar();
}
$("btn-gerar").addEventListener("click", () => { novaSimulacao(); mostrarPalco(); });

/* ---------- Resolver Sudoku: executa a coloração e mede o tempo ---------- */
$("btn-resolver").addEventListener("click", () => {
  // Parte só das pistas; números digitados à mão não entram na busca.
  const inicio = performance.now();
  const resultado = colorirDSatur(GRAFO, estado.pistas);
  resultado.tempo = performance.now() - inicio;

  if ($("animar").checked && resultado.tentativas > 0) animar(resultado);
  else concluir(resultado);
  mostrarPalco();
});

function concluir(resultado) {
  pararAnimacao();
  estado.cores = [...resultado.cores];
  estado.resolvido = true;
  mostrarMetricas(resultado);
  const { valida, arestasValidas } = validarColoracao(GRAFO, estado.cores, estado.pistas);
  if (resultado.resolvido && valida) {
    avisar(`Coloração própria encontrada: nenhuma das ${arestasValidas} arestas liga dois números iguais.`, "sucesso");
  } else {
    avisar("Não existe coloração válida para estas pistas.", "erro");
  }
  desenhar();
}

$("btn-limpar").addEventListener("click", () => {
  pararAnimacao();
  estado.cores = [...estado.pistas];
  estado.resolvido = false;
  limparMetricas();
  avisar("Tabuleiro limpo. Só as pistas iniciais foram mantidas.");
  desenhar();
});

/* ---------- Passo a passo ----------
 * O tempo exibido é o da execução normal, medida antes. A animação repete a
 * mesma busca (o algoritmo é determinístico) só para registrar os passos. */
const PASSOS_POR_SEGUNDO = [2, 8, 30, 150, 1500];
const LIMITE_DE_PASSOS = 200000;

function animar(resultado) {
  const passos = [];
  colorirDSatur(GRAFO, estado.pistas, {
    aoPasso: (tipo, v, cor) => { if (passos.length < LIMITE_DE_PASSOS) passos.push({ tipo, v, cor }); },
  });
  estado.cores = [...estado.pistas];
  estado.animacao = {
    resultado, passos, indice: 0, vertice: -1, tentativas: 0, backtracks: 0,
    pausada: false, acumulado: 0, anterior: performance.now(), quadro: 0,
  };
  estado.animacao.quadro = requestAnimationFrame(quadroDaAnimacao);
  desenhar();
}

function avancar(quantidade) {
  const a = estado.animacao;
  let passo = null;
  while (quantidade-- > 0 && a.indice < a.passos.length) {
    passo = a.passos[a.indice++];
    a.vertice = passo.v;
    if (passo.tipo === "atribuir") { estado.cores[passo.v] = passo.cor; a.tentativas++; }
    else { estado.cores[passo.v] = SEM_COR; a.backtracks++; }
  }
  if (passo) {
    avisar(passo.tipo === "atribuir"
      ? `Passo ${formatar(a.indice)}: ${nomeDe(passo.v)} recebe a cor ${passo.cor}.`
      : `Passo ${formatar(a.indice)}: backtrack, ${nomeDe(passo.v)} perde a cor ${passo.cor}.`);
    mostrarMetricas({ tempo: a.resultado.tempo, tentativas: a.tentativas, backtracks: a.backtracks });
    desenhar();
  }
  if (a.indice >= a.passos.length) concluir(a.resultado);
}

function quadroDaAnimacao(agora) {
  const a = estado.animacao;
  if (!a) return;
  if (!a.pausada) {
    const decorrido = Math.min(250, Math.max(0, agora - a.anterior));
    a.acumulado += (decorrido / 1000) * PASSOS_POR_SEGUNDO[$("velocidade").value];
    const inteiros = Math.floor(a.acumulado);
    a.acumulado -= inteiros;
    if (inteiros > 0) avancar(inteiros);
  }
  a.anterior = agora;
  if (estado.animacao === a) a.quadro = requestAnimationFrame(quadroDaAnimacao);
}

function pararAnimacao() {
  if (estado.animacao) cancelAnimationFrame(estado.animacao.quadro);
  estado.animacao = null;
}

$("btn-pausar").addEventListener("click", () => { estado.animacao.pausada = !estado.animacao.pausada; desenhar(); });
$("btn-passo").addEventListener("click", () => { estado.animacao.pausada = true; avancar(1); });
$("btn-pular").addEventListener("click", () => concluir(estado.animacao.resultado));
$("animar").addEventListener("change", desenhar);

/* ---------- Modo manual ---------- */
function selecionar(v) {
  estado.selecionado = v;
  desenhar();
}

function digitar(cor) {
  const v = estado.selecionado;
  if (v < 0 || estado.animacao) return;
  if (estado.pistas[v] !== SEM_COR) { avisar(`${nomeDe(v)} é uma pista inicial e não pode ser alterada.`, "erro"); return; }
  if (estado.resolvido) { avisar("Para jogar neste tabuleiro, use “Limpar e manter pistas”."); return; }

  estado.cores[v] = cor;
  const conflitos = vizinhosEmConflito(GRAFO, estado.cores, v);
  if (conflitos.length > 0) {
    const onde = conflitos.map((u) => `${nomeDe(u)} (${tipoDeAresta(u, v)})`).join(", ");
    avisar(`Conflito: o ${cor} já está em ${onde}.`, "erro");
  } else if (validarColoracao(GRAFO, estado.cores, estado.pistas).valida) {
    avisar("Você completou o Sudoku com uma coloração própria. Parabéns!", "sucesso");
  } else {
    avisar(cor ? `${nomeDe(v)} recebeu ${cor}, sem conflito com os vizinhos.` : `${nomeDe(v)} foi apagada.`);
  }
  desenhar();
}

$("tabuleiro").addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const foco = celulas.indexOf(document.activeElement);
  const mover = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
  if (mover && foco >= 0) {
    e.preventDefault();
    const l = (linhaDe(foco) + mover[0] + N) % N, c = (colunaDe(foco) + mover[1] + N) % N;
    selecionar(l * N + c);
    celulas[l * N + c].focus();
  } else if (/^[1-9]$/.test(e.key)) {
    estado.selecionado = foco;
    digitar(Number(e.key));
  } else if (["Backspace", "Delete", "0"].includes(e.key)) {
    e.preventDefault();
    estado.selecionado = foco;
    digitar(SEM_COR);
  }
});

/* ---------- Abas ---------- */
const ABAS = ["tabuleiro", "grafo"];
function abrirAba(nome) {
  for (const a of ABAS) {
    $(`aba-${a}`).setAttribute("aria-selected", String(a === nome));
    $(`aba-${a}`).tabIndex = a === nome ? 0 : -1;
    $(`vista-${a}`).hidden = a !== nome;
  }
  estado.sobre = -1;
  desenhar();
}
ABAS.forEach((nome, i) => {
  $(`aba-${nome}`).addEventListener("click", () => abrirAba(nome));
  $(`aba-${nome}`).addEventListener("keydown", (e) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    const outra = ABAS[1 - i];
    abrirAba(outra);
    $(`aba-${outra}`).focus();
  });
});

novaSimulacao();
