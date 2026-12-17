/* =============================================================================
 * desenho-grafo.js — REPRESENTAÇÃO VISUAL DO GRAFO (SVG)
 * =============================================================================
 *  Desenha os 81 vértices e as 810 arestas. Os vértices ficam na posição das
 *  células; arestas de linha e coluna são curvas, para que uma não esconda a
 *  outra. Ao destacar um vértice, só as suas 20 arestas ficam em evidência.
 * ========================================================================== */

function criarDesenhoDoGrafo(svg, grafo, { aoPassar, aoEscolher }) {
  const NS = "http://www.w3.org/2000/svg";
  const PASSO = 100, MARGEM = 60, RAIO = 27;
  const posicao = (v) => ({
    x: MARGEM + colunaDe(v) * PASSO + Math.floor(colunaDe(v) / 3) * 14,
    y: MARGEM + linhaDe(v) * PASSO + Math.floor(linhaDe(v) / 3) * 14,
  });

  const criar = (nome, atributos, pai) => {
    const el = document.createElementNS(NS, nome);
    for (const [k, valor] of Object.entries(atributos)) el.setAttribute(k, valor);
    pai.appendChild(el);
    return el;
  };

  const lado = MARGEM * 2 + PASSO * 8 + 28;
  svg.setAttribute("viewBox", `0 0 ${lado} ${lado}`);
  const camadaArestas = criar("g", {}, svg);
  const camadaVertices = criar("g", {}, svg);

  // --- Arestas ---------------------------------------------------------------
  const linhasSvg = grafo.arestas.map(({ u, v, tipo }) => {
    const a = posicao(u), b = posicao(v);
    const curva = tipo === "bloco" ? 0 : Math.hypot(b.x - a.x, b.y - a.y) * 0.13;
    const cx = (a.x + b.x) / 2 + (tipo === "coluna" ? curva : 0);
    const cy = (a.y + b.y) / 2 - (tipo === "linha" ? curva : 0);
    const d = `M${a.x} ${a.y}Q${cx} ${cy} ${b.x} ${b.y}`;
    return criar("path", { d, class: `aresta aresta-${tipo}` }, camadaArestas);
  });

  // --- Vértices --------------------------------------------------------------
  const vertices = grafo.vertices.map((v) => {
    const { x, y } = posicao(v);
    const g = criar("g", { class: "vertice" }, camadaVertices);
    criar("circle", { cx: x, cy: y, r: RAIO }, g);
    const texto = criar("text", { x, y: y + 10 }, g);
    return { g, texto };
  });

  // --- Interação: acha o vértice mais próximo do mouse/dedo ------------------
  function verticeEm(evento) {
    const caixa = svg.getBoundingClientRect();
    const x = ((evento.clientX - caixa.left) / caixa.width) * lado;
    const y = ((evento.clientY - caixa.top) / caixa.height) * lado;
    let melhor = -1, menor = 52;
    for (const v of grafo.vertices) {
      const p = posicao(v), d = Math.hypot(p.x - x, p.y - y);
      if (d < menor) { menor = d; melhor = v; }
    }
    return melhor;
  }
  svg.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") aoPassar(verticeEm(e)); });
  svg.addEventListener("pointerleave", () => aoPassar(-1));
  svg.addEventListener("click", (e) => aoEscolher(verticeEm(e)));

  /** Redesenha cores e destaques. foco = vértice em evidência (-1 = nenhum). */
  function atualizar(cores, pistas, foco) {
    const vizinhos = new Set(foco >= 0 ? grafo.adjacencia[foco] : []);
    svg.classList.toggle("com-foco", foco >= 0);
    vertices.forEach(({ g, texto }, v) => {
      let classe = `vertice cor-${cores[v]}`;
      if (pistas[v] !== SEM_COR) classe += " pista";
      if (v === foco) classe += " foco";
      if (vizinhos.has(v)) classe += " vizinho";
      if (g.getAttribute("class") !== classe) g.setAttribute("class", classe);
      const rotulo = cores[v] === SEM_COR ? "" : String(cores[v]);
      if (texto.textContent !== rotulo) texto.textContent = rotulo;
    });
    grafo.arestas.forEach(({ u, v }, i) => {
      linhasSvg[i].classList.toggle("acesa", u === foco || v === foco);
    });
  }
  return { atualizar };
}
