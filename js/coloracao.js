/* =============================================================================
 * coloracao.js — ALGORITMO DE COLORAÇÃO: BACKTRACKING COM HEURÍSTICA DSATUR
 * =============================================================================
 *  Saturação de um vértice = quantidade de cores DIFERENTES já usadas pelos
 *  seus vizinhos. O DSatur colore sempre o vértice mais saturado.
 *
 *  Com 9 cores fixas:  cores disponíveis = 9 - saturação.
 *  Logo, "maior saturação" é o mesmo que "menos valores restantes": neste
 *  problema, DSatur e MRV (Minimum Remaining Values) escolhem pelo mesmo
 *  critério.
 *
 *  Passos:
 *    1. Escolhe o vértice sem cor de maior saturação (empate: o que tem mais
 *       vizinhos ainda sem cor).
 *    2. Testa cada cor que nenhum vizinho usa.
 *    3. Chama a si mesmo para o restante do grafo.
 *    4. Se não der certo, desfaz a cor (BACKTRACK) e tenta a próxima.
 *
 *  Reinício: com poucas pistas, uma escolha ruim no começo pode prender a
 *  busca por muito tempo. Se ela passar de um limite de backtracks, recomeça
 *  das pistas com outra ordem de desempate e de cores. O limite cresce a cada
 *  reinício, então a busca continua completa: se há solução, ela é achada.
 * ========================================================================== */

/** Embaralhamento de Fisher-Yates: todas as ordens são igualmente prováveis. */
function embaralhar(lista, sortear = Math.random) {
  const a = [...lista];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(sortear() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Sorteio com semente fixa (gerador congruente linear). Os reinícios ficam
 * variados, mas o mesmo tabuleiro sempre produz a mesma sequência de passos.
 */
function sorteioComSemente(semente) {
  let x = semente;
  return () => {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
    return x / 4294967296;
  };
}

const LIMITE_INICIAL = 200;

/**
 * Completa a coloração do grafo a partir de uma pré-coloração.
 *
 * @param grafo        resultado de criarGrafoSudoku()
 * @param preColoracao vetor de 81 posições (0 = sem cor)
 * @param opcoes.aleatorio  sorteia a ordem das cores e os desempates (gerador)
 * @param opcoes.aoPasso    função (tipo, vertice, cor) chamada a cada passo,
 *                          com tipo "atribuir" ou "desfazer" (animação)
 * @returns { resolvido, cores, tentativas, backtracks }
 */
function colorirDSatur(grafo, preColoracao, { aleatorio = false, aoPasso = null } = {}) {
  const { adjacencia } = grafo;
  const cores = new Array(TOTAL_VERTICES).fill(SEM_COR);

  // usos[v][c] = quantos vizinhos de v têm a cor c
  const usos = Array.from({ length: TOTAL_VERTICES }, () => new Array(N + 1).fill(0));
  const saturacao = new Array(TOTAL_VERTICES).fill(0);
  const vizinhosSemCor = adjacencia.map((lista) => lista.length);

  let tentativas = 0;   // atribuições de cor feitas pelo algoritmo
  let backtracks = 0;   // atribuições desfeitas

  function pintar(v, cor) {
    cores[v] = cor;
    for (const u of adjacencia[v]) {
      if (usos[u][cor]++ === 0) saturacao[u]++;    // cor nova na vizinhança de u
      vizinhosSemCor[u]--;
    }
  }

  function despintar(v) {
    const cor = cores[v];
    cores[v] = SEM_COR;
    for (const u of adjacencia[v]) {
      if (--usos[u][cor] === 0) saturacao[u]--;    // a cor sumiu da vizinhança
      vizinhosSemCor[u]++;
    }
  }

  // PRÉ-COLORAÇÃO: as pistas são pintadas aqui, fora da busca. Como a busca só
  // escolhe vértices sem cor, as pistas nunca são trocadas nem apagadas.
  for (let v = 0; v < TOTAL_VERTICES; v++) {
    const cor = preColoracao[v];
    if (cor === SEM_COR) continue;
    if (usos[v][cor] > 0) {                        // duas pistas em conflito
      return { resolvido: false, cores: [...preColoracao], tentativas, backtracks };
    }
    pintar(v, cor);
  }

  const sortear = sorteioComSemente(2026);
  let ordemVertices = aleatorio ? embaralhar(grafo.vertices) : grafo.vertices;
  let paleta = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  let limite = LIMITE_INICIAL;       // backtracks permitidos nesta rodada
  let backtracksNaRodada = 0;

  /** HEURÍSTICA DSATUR: devolve o próximo vértice, ou -1 se acabou. */
  function escolherVertice() {
    let melhor = -1;
    for (const v of ordemVertices) {
      if (cores[v] !== SEM_COR) continue;
      if (
        melhor === -1 ||
        saturacao[v] > saturacao[melhor] ||
        (saturacao[v] === saturacao[melhor] && vizinhosSemCor[v] > vizinhosSemCor[melhor])
      ) {
        melhor = v;
      }
    }
    return melhor;
  }

  /** BACKTRACKING: true quando todos os vértices foram coloridos. */
  function buscar() {
    const v = escolherVertice();
    if (v === -1) return true;                     // coloração completa
    if (saturacao[v] === N) return false;          // sem cor possível: volta

    for (const cor of aleatorio ? embaralhar(paleta) : paleta) {
      if (usos[v][cor] > 0) continue;              // algum vizinho já usa a cor

      pintar(v, cor);
      tentativas++;
      if (aoPasso) aoPasso("atribuir", v, cor);

      if (buscar()) return true;

      despintar(v);
      backtracks++;
      backtracksNaRodada++;
      if (aoPasso) aoPasso("desfazer", v, cor);
      if (backtracksNaRodada >= limite) return false;   // encerra a rodada
    }
    return false;                                  // nenhuma cor serviu
  }

  let resolvido = buscar();
  // Só recomeça se a rodada parou pelo limite. Se terminou antes dele, todas
  // as possibilidades foram testadas e não existe solução.
  while (!resolvido && backtracksNaRodada >= limite) {
    limite += LIMITE_INICIAL;
    backtracksNaRodada = 0;
    ordemVertices = embaralhar(grafo.vertices, sortear);
    paleta = embaralhar([1, 2, 3, 4, 5, 6, 7, 8, 9], sortear);
    resolvido = buscar();
  }
  return { resolvido, cores, tentativas, backtracks };
}
