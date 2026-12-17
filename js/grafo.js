/* =============================================================================
 * grafo.js — MODELAGEM DO SUDOKU COMO UM GRAFO G = (V, E)
 * =============================================================================
 *  V (vértices): as 81 células do tabuleiro, numeradas de 0 a 80.
 *                vértice = linha * 9 + coluna   (linha e coluna de 0 a 8)
 *
 *  E (arestas):  {u, v} pertence a E quando u e v estão na mesma LINHA,
 *                na mesma COLUNA ou no mesmo BLOCO 3x3.
 *
 *  Cores:        os números de 1 a 9. O valor 0 significa "sem cor".
 *
 *  Propriedades conhecidas (conferidas pelos testes):
 *    |V| = 81, todo vértice tem grau 20, |E| = 81 * 20 / 2 = 810.
 * ========================================================================== */

const N = 9;                    // lado do tabuleiro e quantidade de cores
const TOTAL_VERTICES = N * N;   // |V| = 81
const SEM_COR = 0;              // célula vazia

const linhaDe = (v) => Math.floor(v / N);
const colunaDe = (v) => v % N;
const blocoDe = (v) => Math.floor(linhaDe(v) / 3) * 3 + Math.floor(colunaDe(v) / 3);

/** Nome legível do vértice, ex.: vértice 0 -> "L1C1". */
const nomeDe = (v) => `L${linhaDe(v) + 1}C${colunaDe(v) + 1}`;

/**
 * Motivo da adjacência entre u e v: "linha", "coluna", "bloco"
 * ou null quando NÃO existe aresta. Se os dois estão na mesma linha e no
 * mesmo bloco, a aresta é uma só e fica classificada como "linha".
 */
function tipoDeAresta(u, v) {
  if (u === v) return null;                         // o grafo não tem laços
  if (linhaDe(u) === linhaDe(v)) return "linha";
  if (colunaDe(u) === colunaDe(v)) return "coluna";
  if (blocoDe(u) === blocoDe(v)) return "bloco";
  return null;
}

/**
 * CRIAÇÃO DO GRAFO G = (V, E).
 * Examina cada par {u, v} uma única vez (u < v). Se houver aresta, ela entra
 * na lista E e cada vértice entra na LISTA DE ADJACÊNCIA do outro.
 */
function criarGrafoSudoku() {
  const vertices = Array.from({ length: TOTAL_VERTICES }, (_, v) => v);   // V
  const arestas = [];                                                     // E
  const adjacencia = vertices.map(() => []);       // adjacencia[v] = vizinhos

  for (let u = 0; u < TOTAL_VERTICES; u++) {
    for (let v = u + 1; v < TOTAL_VERTICES; v++) {
      const tipo = tipoDeAresta(u, v);
      if (tipo) {
        arestas.push({ u, v, tipo });
        adjacencia[u].push(v);
        adjacencia[v].push(u);
      }
    }
  }
  return { vertices, arestas, adjacencia };
}

/** Vizinhos de v que já usam a cor dada (lista vazia = nenhum conflito). */
function vizinhosEmConflito(grafo, cores, v, cor = cores[v]) {
  if (cor === SEM_COR) return [];
  return grafo.adjacencia[v].filter((u) => cores[u] === cor);
}

/** Cores de 1 a 9 que nenhum vizinho de v está usando. */
function coresDisponiveis(grafo, cores, v) {
  const usadas = new Set(grafo.adjacencia[v].map((u) => cores[u]));
  return [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((c) => !usadas.has(c));
}

/**
 * VALIDAÇÃO DA SOLUÇÃO. A coloração é aceita somente se:
 *   1) todos os vértices têm uma cor de 1 a 9;
 *   2) em TODAS as 810 arestas, as duas pontas têm cores diferentes
 *      (definição de coloração própria);
 *   3) nenhuma pista inicial (pré-coloração) foi alterada.
 */
function validarColoracao(grafo, cores, pistas) {
  const completa = cores.every((c) => Number.isInteger(c) && c >= 1 && c <= N);
  const arestasValidas = grafo.arestas.filter(
    ({ u, v }) => cores[u] !== SEM_COR && cores[v] !== SEM_COR && cores[u] !== cores[v]
  ).length;
  const pistasIntactas = pistas.every((p, v) => p === SEM_COR || p === cores[v]);
  return {
    completa, arestasValidas, pistasIntactas,
    valida: completa && pistasIntactas && arestasValidas === grafo.arestas.length,
  };
}
