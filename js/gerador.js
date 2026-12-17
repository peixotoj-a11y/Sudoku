/* =============================================================================
 * gerador.js — GERAÇÃO DO TABULEIRO INICIAL
 * =============================================================================
 *  Garantia de solução:
 *    1. Gera um tabuleiro COMPLETO e válido, colorindo o grafo vazio com o
 *       próprio DSatur em ordem aleatória.
 *    2. Remove células sorteadas até sobrar a quantidade de pistas pedida.
 *  O tabuleiro completo do passo 1 sempre é uma solução do resultado; por isso
 *  existe pelo menos uma solução, qualquer que seja a quantidade de pistas.
 *
 *  Observação: 17 é o mínimo NECESSÁRIO para um Sudoku ter solução única, mas
 *  ter 17 pistas (ou mais) não basta para garantir que a solução seja única.
 * ========================================================================== */

const MIN_PISTAS = 17;
const MAX_PISTAS = 81;

/** Devolve uma matriz 9x9 com as pistas; as células vazias valem 0. */
function gerarTabuleiro(grafo, quantidadePistas) {
  if (!Number.isInteger(quantidadePistas) ||
      quantidadePistas < MIN_PISTAS || quantidadePistas > MAX_PISTAS) {
    throw new RangeError(`A quantidade de pistas deve estar entre ${MIN_PISTAS} e ${MAX_PISTAS}.`);
  }

  // 1. Tabuleiro completo = coloração própria do grafo sem pistas
  const vazio = new Array(TOTAL_VERTICES).fill(SEM_COR);
  const { cores } = colorirDSatur(grafo, vazio, { aleatorio: true });

  // 2. Remove (81 - pistas) células sorteadas
  for (const v of embaralhar(grafo.vertices).slice(0, TOTAL_VERTICES - quantidadePistas)) {
    cores[v] = SEM_COR;
  }

  // 3. Converte o vetor de 81 posições em matriz 9x9
  return Array.from({ length: N }, (_, l) => cores.slice(l * N, (l + 1) * N));
}
