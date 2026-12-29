import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/instrument-sans';
import './style.css';
import { config, produtos, porId, valoresPadrao, construir, limparTexto } from './catalogo.js';
import { Viewer } from './viewer.js';
import { paginaProduto } from './produto.js';
import { urlWhatsApp } from './pedido.js';
import { h, icone } from './ui.js';

// As mesmas fontes usadas no modelo 3D também aparecem nos botões de escolha.
for (const f of config.fontes) {
  const face = new FontFace(f.css, `url(${new URL('fonts/' + f.arquivo, document.baseURI).href})`, { weight: String(f.peso || 400) });
  face.load().then((x) => document.fonts.add(x)).catch(() => {});
}

const app = document.getElementById('app');
let limpar = null;

function cabecalho() {
  return `
  <header class="topo">
    <a class="marca" href="#/" aria-label="${h(config.nome)} — início">
      <span class="marca-selo">${icone.cubo}</span>
      <span class="marca-nome">${h(config.nome)}</span>
    </a>
    <a class="btn btn-fantasma btn-p" href="${urlWhatsApp('Olá! Vim pelo catálogo e queria tirar uma dúvida.')}" target="_blank" rel="noopener">${icone.whats}<span>Falar no WhatsApp</span></a>
  </header>`;
}

function rodape() {
  return `
  <footer class="rodape">
    <span class="marca-selo">${icone.cubo}</span>
    <p><strong>${h(config.nome)}</strong> · ${h(config.slogan)}</p>
    <p class="fraco">Cada peça é gerada e impressa especialmente para o seu pedido.</p>
  </footer>`;
}

/* ---------- miniaturas do catálogo (renderizadas a partir do modelo real) ---------- */
const miniaturas = new Map();
let fila = Promise.resolve();
function miniatura(produto) {
  if (produto.capaUrl) return Promise.resolve(produto.capaUrl);
  if (!miniaturas.has(produto.id)) {
    miniaturas.set(produto.id, (fila = fila.catch(() => {}).then(async () => {
      const partes = await construir(produto, valoresPadrao(produto));
      const caixa = document.createElement('div');
      const v = new Viewer(caixa, { interativo: false, girar: false, tamanho: { w: 560, h: 440 } });
      v.mostrar(partes, { reenquadrar: true });
      const url = v.foto();
      v.destruir();
      return url;
    })));
  }
  return miniaturas.get(produto.id);
}

function cartao(p) {
  return `
  <a class="cartao" href="#/p/${h(p.id)}" data-id="${h(p.id)}" data-tipo="${p.personalizavel ? 'sob-medida' : 'pronto'}">
    <div class="cartao-foto"><span class="etiqueta ${p.personalizavel ? 'etiqueta-cor' : ''}">${p.personalizavel ? 'Personalizável' : 'Pronto'}</span></div>
    <div class="cartao-texto">
      <span class="sobre">${h(p.categoria || '')}</span>
      <h3>${h(p.nome)}</h3>
      <p>${h(p.resumo || '')}</p>
      <span class="cartao-acao">${p.personalizavel ? 'Personalizar' : 'Ver peça'} ${icone.seta}</span>
    </div>
  </a>`;
}

function paginaInicial() {
  const vitrine = produtos.find((p) => p.tipo === 'parametrico' && p.parametros.some((x) => x.tipo === 'texto'));
  const campoTexto = vitrine?.parametros.find((x) => x.tipo === 'texto');
  app.innerHTML = `
  ${cabecalho()}
  <main>
    <section class="heroi">
      <div class="heroi-texto">
        <span class="sobre">${h(config.slogan)}</span>
        <h1>Escreva um nome.<br><em>A gente imprime.</em></h1>
        <p class="lide">Escolha uma peça, deixe do seu jeito e veja em 3D como ela vai ficar. O pedido chega pronto no nosso WhatsApp.</p>
        ${vitrine ? `
        <form class="teste" autocomplete="off">
          <label for="teste-nome">Teste com um nome</label>
          <div class="teste-linha">
            <input id="teste-nome" type="text" maxlength="${campoTexto.max || 12}" value="${h(campoTexto.padrao)}" spellcheck="false" enterkeyhint="go">
            <button class="btn btn-primario" type="submit">Personalizar ${icone.seta}</button>
          </div>
        </form>` : ''}
      </div>
      <div class="heroi-palco">
        <div class="palco" id="palco-heroi"><div class="carregando"><i></i><span>Preparando o modelo 3D…</span></div></div>
        <span class="adesivo adesivo-a">gira com o dedo</span>
        ${vitrine ? `<span class="adesivo adesivo-b">${h(vitrine.nome)}</span>` : ''}
      </div>
    </section>

    <section class="passos" aria-label="Como funciona">
      <div class="passo"><b>1</b><div><h3>Escolha a peça</h3><p>No catálogo abaixo tem peça pronta e peça para personalizar.</p></div></div>
      <div class="passo"><b>2</b><div><h3>Deixe do seu jeito</h3><p>Nome, tamanho e cores. A prévia em 3D muda na hora.</p></div></div>
      <div class="passo"><b>3</b><div><h3>Peça pelo WhatsApp</h3><p>O pedido vai com todas as escolhas e o modelo já gerado.</p></div></div>
    </section>

    <section class="catalogo" id="catalogo">
      <div class="catalogo-topo">
        <h2>Catálogo</h2>
        <div class="filtros" role="group" aria-label="Filtrar catálogo">
          <button class="chip ativo" data-filtro="todos">Tudo</button>
          <button class="chip" data-filtro="sob-medida">Personalizáveis</button>
          <button class="chip" data-filtro="pronto">Prontos</button>
        </div>
      </div>
      <div class="grade">${produtos.map(cartao).join('')}</div>
    </section>
  </main>
  ${rodape()}`;

  // filtros
  const grade = app.querySelector('.grade');
  app.querySelector('.filtros').addEventListener('click', (e) => {
    const b = e.target.closest('.chip');
    if (!b) return;
    app.querySelectorAll('.filtros .chip').forEach((c) => c.classList.toggle('ativo', c === b));
    grade.querySelectorAll('.cartao').forEach((c) => (c.hidden = b.dataset.filtro !== 'todos' && c.dataset.tipo !== b.dataset.filtro));
  });

  // vitrine 3D viva
  let viewer, vivo = true, temporizador, pedidoAtual = 0;
  const palco = app.querySelector('#palco-heroi');
  const entrada = app.querySelector('#teste-nome');
  async function atualizar() {
    const n = ++pedidoAtual;
    const valores = valoresPadrao(vitrine);
    valores[campoTexto.id] = limparTexto(entrada.value, campoTexto.max).trim() || campoTexto.padrao;
    try {
      const partes = await construir(vitrine, valores);
      if (!vivo || n !== pedidoAtual) return;
      if (!viewer) { palco.innerHTML = ''; viewer = new Viewer(palco); }
      viewer.mostrar(partes);
    } catch (err) {
      if (vivo && !viewer) palco.innerHTML = `<div class="carregando"><span>Não foi possível carregar a prévia 3D neste aparelho.</span></div>`;
    }
  }
  if (vitrine) {
    atualizar().then(() => {
      // depois da vitrine, gera as fotos dos cartões
      grade.querySelectorAll('.cartao').forEach((c) => {
        miniatura(porId(c.dataset.id)).then((url) => {
          if (!c.isConnected) return;
          const img = new Image();
          img.alt = '';
          img.src = url;
          c.querySelector('.cartao-foto').prepend(img);
        }).catch(() => {});
      });
    });
    entrada.addEventListener('input', () => { clearTimeout(temporizador); temporizador = setTimeout(atualizar, 220); });
    app.querySelector('.teste').addEventListener('submit', (e) => {
      e.preventDefault();
      const nome = limparTexto(entrada.value, campoTexto.max).trim();
      location.hash = `#/p/${vitrine.id}` + (nome ? `?${new URLSearchParams({ [campoTexto.id]: nome })}` : '');
    });
  }
  return () => { vivo = false; clearTimeout(temporizador); viewer?.destruir(); };
}

function rota() {
  limpar?.();
  limpar = null;
  const [caminho, consulta = ''] = location.hash.replace(/^#/, '').split('?');
  const m = caminho.match(/^\/p\/([\w-]+)/);
  const produto = m && porId(m[1]);
  window.scrollTo(0, 0);
  if (produto) {
    document.title = `${produto.nome} · ${config.nome}`;
    limpar = paginaProduto(app, produto, new URLSearchParams(consulta), { cabecalho, rodape });
  } else {
    document.title = `${config.nome} · ${config.slogan}`;
    limpar = paginaInicial();
  }
}
window.addEventListener('hashchange', rota);
rota();
