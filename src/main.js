import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/instrument-sans';
import './style.css';
import './giro.js';
import { config, produtos, porId, valoresPadrao, construir, filamento, ilustrar } from './catalogo.js';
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
const urlDuvida = urlWhatsApp('Olá! Vim pelo catálogo e queria tirar uma dúvida.');

/* ---------- favoritos (ficam salvos no aparelho) ---------- */
const CHAVE = 'cap:favoritos';
let favoritos = new Set();
try { favoritos = new Set(JSON.parse(localStorage.getItem(CHAVE) || '[]')); } catch {}
function alternarFavorito(id) {
  favoritos.has(id) ? favoritos.delete(id) : favoritos.add(id);
  try { localStorage.setItem(CHAVE, JSON.stringify([...favoritos])); } catch {}
  document.querySelectorAll(`[data-fav="${id}"]`).forEach((b) => b.setAttribute('aria-pressed', String(favoritos.has(id))));
}
app.addEventListener('click', (e) => {
  const b = e.target.closest('[data-fav]');
  if (!b) return;
  e.preventDefault();
  alternarFavorito(b.dataset.fav);
});
const botaoFav = (p, classe = '') => `<button class="fav ${classe}" data-fav="${h(p.id)}" aria-pressed="${favoritos.has(p.id)}" aria-label="Favoritar ${h(p.nome)}">${icone.coracao}</button>`;

const precoTexto = (p) => (typeof p.preco === 'number' ? p.preco.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : 'Sob consulta');

/* ---------- tema claro / escuro ---------- */
// O tema inicial é definido no index.html (escolha salva ou preferência do aparelho).
const botaoTema = () => `<button class="redondo tema" data-tema-alternar aria-label="Alternar entre tema claro e escuro"><span class="lua">${icone.lua}</span><span class="sol">${icone.sol}</span></button>`;
app.addEventListener('click', (e) => {
  if (!e.target.closest('[data-tema-alternar]')) return;
  const novo = document.documentElement.dataset.tema === 'claro' ? 'escuro' : 'claro';
  document.documentElement.dataset.tema = novo;
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', novo === 'claro' ? '#F6F3FC' : '#0B0A12');
  try { localStorage.setItem('cap:tema', novo); } catch {}
  window.dispatchEvent(new Event('temamudou'));
});

/* ---------- partes fixas da interface ---------- */
function cabecalho(busca = '') {
  return `
  <header class="topo">
    <a class="marca" href="#/" aria-label="${h(config.nome)} — início">
      <span class="marca-selo">${icone.cubo}</span>
      <span class="marca-nome">${h(config.nome)}</span>
    </a>
    <label class="busca">${icone.busca}<input id="busca" type="search" placeholder="Buscar peças…" value="${h(busca)}" autocomplete="off" aria-label="Buscar peças"></label>
    ${botaoTema()}
  </header>`;
}

function barra(ativa) {
  const item = (id, href, rotulo, ic, extra = '') => `<a class="barra-item ${ativa === id ? 'ativo' : ''}" href="${href}" ${extra} ${ativa === id ? 'aria-current="page"' : ''}>${ic}<span>${rotulo}</span></a>`;
  return `
  <nav class="barra" aria-label="Navegação">
    ${item('inicio', '#/', 'Início', icone.inicio)}
    ${item('favoritos', '#/favoritos', 'Favoritos', icone.coracao)}
    <a class="barra-centro ${ativa === 'catalogo' ? 'ativo' : ''}" href="#/catalogo" aria-label="Catálogo">${icone.grade}</a>
    ${item('como', '#/como-funciona', 'Ajuda', icone.info)}
    ${item('whats', urlDuvida, 'WhatsApp', icone.whats, 'target="_blank" rel="noopener"')}
  </nav>`;
}

/* ---------- fotos dos cartões (renderizadas a partir do modelo real) ---------- */
const miniaturas = new Map();
let fila = Promise.resolve();
function miniatura(produto) {
  if (!miniaturas.has(produto.id)) {
    miniaturas.set(produto.id, (fila = fila.catch(() => {}).then(async () => {
      const partes = await construir(produto, valoresPadrao(produto), { vitrine: true });
      const v = new Viewer(document.createElement('div'), { interativo: false, girar: false, mesa: false, tamanho: { w: 520, h: 520 } });
      v.mostrar(partes, { reenquadrar: true });
      const url = v.foto();
      v.destruir();
      return url;
    })));
  }
  return miniaturas.get(produto.id);
}
function carregarFotos(raiz = app) {
  raiz.querySelectorAll('[data-foto]').forEach((el) => {
    miniatura(porId(el.dataset.foto)).then((url) => {
      if (!el.isConnected || el.querySelector('img.render')) return;
      const img = new Image();
      img.className = 'render';
      img.alt = '';
      img.src = url;
      el.prepend(img);
    }).catch(() => {});
  });
}

function cartao(p) {
  return `
  <article class="cartao" data-tipo="${p.personalizavel ? 'sob-medida' : 'pronto'}" data-busca="${h((p.nome + ' ' + (p.categoria || '') + ' ' + (p.resumo || '')).toLowerCase())}">
    <div class="cartao-foto ${p.fotosUrl.length ? 'tem-foto' : ''} ${p.fotoInteira ? 'foto-inteira' : ''}" ${p.fotoFundo ? `style="background:${h(p.fotoFundo)}"` : ''} ${p.sem3d || p.fotosUrl.length ? '' : `data-foto="${h(p.id)}"`}>${p.sem3d && !p.fotosUrl.length ? ilustrar(p, undefined, { mini: false }) : ''}${p.fotosUrl.length ? `<img class="foto-real" src="${h(p.fotosUrl[0])}" alt="Foto de ${h(p.nome)}" loading="lazy">` : ''}${botaoFav(p)}${p.personalizavel ? `<span class="selo">${icone.pincel} Personalizável</span>` : ''}</div>
    <h3><a href="#/p/${h(p.id)}">${h(p.nome)}</a></h3>
    <p class="preco">${precoTexto(p)}</p>
  </article>`;
}

function ligarBusca() {
  const campo = app.querySelector('#busca');
  campo?.addEventListener('input', () => {
    if (!location.hash.startsWith('#/catalogo')) {
      sessionStorage.setItem('cap:busca', campo.value);
      location.hash = '#/catalogo';
    }
  });
}

/* ---------- início ---------- */
function paginaInicial() {
  const vitrine = produtos.find((p) => p.personalizavel && !p.sem3d) || produtos.find((p) => !p.sem3d);
  const pronto = produtos.find((p) => !p.personalizavel && !p.sem3d);
  app.innerHTML = `
  ${cabecalho()}
  <main class="inicio">
    <section class="faixa faixa-heroi">
      <div class="faixa-texto">
        <span class="sobre">${h(config.slogan)}</span>
        <h1>Seu nome,<br>impresso em 3D</h1>
        <a class="btn btn-claro" href="#/p/${h(vitrine.id)}">Personalizar</a>
      </div>
      <div class="faixa-palco" id="palco-heroi"><div class="carregando"><i></i></div></div>
    </section>

    <section class="secao">
      <div class="secao-topo"><h2>Populares</h2><a href="#/catalogo">Ver tudo</a></div>
      <div class="trilho">${produtos.map(cartao).join('')}</div>
    </section>

    ${pronto ? `
    <a class="faixa faixa-2" href="#/p/${h(pronto.id)}">
      <div class="faixa-texto">
        <span class="sobre">Pronta entrega</span>
        <h2>${h(pronto.nome)}</h2>
        <span class="btn btn-claro">Ver peça</span>
      </div>
      ${pronto.fotosUrl.length
        ? `<div class="faixa-foto faixa-foto-real"><img src="${h(pronto.fotosUrl[0])}" alt="Foto de ${h(pronto.nome)}"></div>`
        : `<div class="faixa-foto" data-foto="${h(pronto.id)}"></div>`}
    </a>` : ''}

    <section class="secao" id="como-funciona">
      <div class="secao-topo"><h2>Como funciona</h2></div>
      <ol class="passos">
        <li><b>1</b><div><h3>Escolha a peça</h3><p>Toque num produto para ver os detalhes.</p></div></li>
        <li><b>2</b><div><h3>Deixe do seu jeito</h3><p>Nome, tamanho e cores. A prévia em 3D muda na hora.</p></div></li>
        <li><b>3</b><div><h3>Peça pelo WhatsApp</h3><p>O pedido vai com todas as escolhas e o modelo já gerado.</p></div></li>
      </ol>
    </section>
  </main>
  ${barra(location.hash.includes('como-funciona') ? 'como' : 'inicio')}`;

  ligarBusca();
  if (location.hash.includes('como-funciona')) app.querySelector('#como-funciona').scrollIntoView();

  let viewer, vivo = true;
  const palco = app.querySelector('#palco-heroi');
  construir(vitrine, valoresPadrao(vitrine), { vitrine: true }).then((partes) => {
    if (!vivo) return;
    palco.innerHTML = '';
    viewer = new Viewer(palco, { mesa: false });
    viewer.mostrar(partes);
    carregarFotos();
  }).catch(() => { if (vivo) { palco.innerHTML = ''; carregarFotos(); } });
  return () => { vivo = false; viewer?.destruir(); };
}

/* ---------- catálogo e favoritos ---------- */
function paginaCatalogo({ soFavoritos = false } = {}) {
  const buscaInicial = soFavoritos ? '' : sessionStorage.getItem('cap:busca') || '';
  sessionStorage.removeItem('cap:busca');
  const lista = soFavoritos ? produtos.filter((p) => favoritos.has(p.id)) : produtos;
  app.innerHTML = `
  ${cabecalho(buscaInicial)}
  <main class="lista">
    <div class="secao-topo">
      <h1>${soFavoritos ? 'Favoritos' : 'Catálogo'}</h1>
      <span class="fraco" id="contagem"></span>
    </div>
    ${soFavoritos ? '' : `
    <div class="filtros" role="group" aria-label="Filtrar catálogo">
      <button class="chip ativo" data-filtro="todos">Tudo</button>
      <button class="chip" data-filtro="sob-medida">Personalizáveis</button>
      <button class="chip" data-filtro="pronto">Prontos</button>
    </div>`}
    <div class="grade">${lista.map(cartao).join('')}</div>
    <p class="vazio" id="vazio" hidden>${soFavoritos ? 'Toque no coração de uma peça para guardá-la aqui.' : 'Nenhuma peça encontrada. Tente outra palavra.'}</p>
  </main>
  ${barra(soFavoritos ? 'favoritos' : 'catalogo')}`;

  const campo = app.querySelector('#busca');
  let filtro = 'todos';
  const semAcento = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  function aplicar() {
    const termo = semAcento(campo.value.trim());
    let visiveis = 0;
    app.querySelectorAll('.grade .cartao').forEach((c) => {
      const ok = (filtro === 'todos' || c.dataset.tipo === filtro) && (!termo || semAcento(c.dataset.busca).includes(termo));
      c.hidden = !ok;
      if (ok) visiveis++;
    });
    app.querySelector('#vazio').hidden = visiveis > 0;
    app.querySelector('#contagem').textContent = `${visiveis} ${visiveis === 1 ? 'peça' : 'peças'}`;
  }
  campo.addEventListener('input', aplicar);
  app.querySelector('.filtros')?.addEventListener('click', (e) => {
    const b = e.target.closest('.chip');
    if (!b) return;
    filtro = b.dataset.filtro;
    app.querySelectorAll('.filtros .chip').forEach((c) => c.classList.toggle('ativo', c === b));
    aplicar();
  });
  aplicar();
  if (buscaInicial) { campo.focus(); campo.setSelectionRange(campo.value.length, campo.value.length); }
  carregarFotos();
  return null;
}

/* ---------- detalhes do produto ---------- */
function paginaDetalhe(produto) {
  const opcoes = produto.parametros.filter((p) => p.tipo !== 'cor');
  const temCor = produto.parametros.some((p) => p.tipo === 'cor');
  app.innerHTML = `
  <header class="topo topo-interno">
    <a class="redondo" href="#/catalogo" aria-label="Voltar para o catálogo">${icone.voltar}</a>
    <strong>Detalhes</strong>
    <span class="topo-acoes">${botaoTema()}${botaoFav(produto, 'redondo')}</span>
  </header>
  <main class="detalhe">
    <section class="detalhe-palco">
      <div class="palco palco-g" id="palco"><div class="carregando"><i></i><span>Carregando o modelo 3D…</span></div></div>
      ${produto.fotosUrl.length ? `
      <div class="galeria" role="group" aria-label="Fotos e modelo 3D">
        ${produto.videoUrl
          ? `<button class="mini mini-video ativo" data-foto-url="${h(produto.videoUrl)}" aria-label="Ver o vídeo"><img src="${h(produto.videoCapaUrl || produto.fotosUrl[0])}" alt=""><b>▶</b></button>`
          : ''}
        ${(produto.capaSoNoCartao ? produto.fotosUrl.slice(1) : produto.fotosUrl).map((u, i) => `<button class="mini ${i === 0 && !produto.videoUrl ? 'ativo' : ''}" data-foto-url="${h(u)}" aria-label="Foto ${i + 1}"><img src="${h(u)}" alt=""></button>`).join('')}
        <button class="mini mini-3d" data-foto-url="" aria-label="${produto.sem3d ? 'Ver o desenho' : 'Ver em 3D'}">${icone.cubo}<span>${produto.giroUrl ? '360°' : produto.sem3d ? 'Cor' : '3D'}</span></button>
      </div>` : ''}
    </section>
    <section class="detalhe-texto">
      <span class="sobre">${h(produto.categoria || '')}</span>
      <h1>${h(produto.nome)}</h1>
      <p class="preco preco-g">${precoTexto(produto)}</p>
      <div class="etiquetas">
        <span class="selo selo-solto">${produto.personalizavel ? `${icone.pincel} Personalizável` : 'Produto pronto'}</span>
        <span class="selo selo-solto selo-neutro" id="tamanho" hidden></span>
      </div>

      <h2>Descrição</h2>
      <p class="lide">${h(produto.descricao || produto.resumo || '')}</p>

      ${opcoes.length ? `
      <h2>O que você pode personalizar</h2>
      <ul class="opcoes">${opcoes.map((p) => `<li>${h(p.rotulo)}</li>`).join('')}</ul>` : ''}

      ${temCor ? `
      <h2>Cores disponíveis</h2>
      <div class="amostras">${config.filamentos.map((f) => `<i title="${h(f.nome)}" style="--cor:${f.hex}"></i>`).join('')}</div>` : ''}

      ${produto.credito ? `<p class="fraco credito">${h(produto.credito)}</p>` : ''}
    </section>
  </main>
  <div class="acao-fixa">
    <a class="btn btn-fantasma btn-icone" href="${urlDuvida}" target="_blank" rel="noopener" aria-label="Tirar dúvida no WhatsApp">${icone.whats}</a>
    <a class="btn btn-primario btn-cheio" href="#/p/${h(produto.id)}/personalizar">${produto.personalizavel ? `${icone.pincel} Personalizar` : 'Escolher cor e pedir'}</a>
  </div>`;

  let viewer, vivo = true;
  const palco = app.querySelector('#palco');
  const valores = valoresPadrao(produto);

  // galeria: a foto real fica por cima do palco; "3D" volta para o modelo
  const fotoGrande = document.createElement('img');
  fotoGrande.className = 'palco-foto' + (produto.fotoInteira ? ' foto-inteira' : '');
  if (produto.fotoFundo) fotoGrande.style.background = produto.fotoFundo;
  fotoGrande.alt = `Foto de ${produto.nome}`;
  const video = document.createElement('video');
  video.className = 'palco-foto' + (produto.fotoInteira ? ' foto-inteira' : '');
  Object.assign(video, { muted: true, loop: true, playsInline: true, controls: true, hidden: true, preload: 'metadata' });
  video.setAttribute('aria-label', `Vídeo de ${produto.nome}`);
  function verFoto(url) {
    const eVideo = !!url && url === produto.videoUrl;
    video.hidden = !eVideo;
    if (eVideo) { if (!video.src) { video.poster = produto.videoCapaUrl || produto.fotosUrl[0]; video.src = url; } video.play().catch(() => {}); } else video.pause();
    fotoGrande.hidden = !url || eVideo;
    if (url && !eVideo) fotoGrande.src = url;
    palco.classList.toggle('com-foto', !!url);
    app.querySelectorAll('.galeria .mini').forEach((b) => b.classList.toggle('ativo', b.dataset.fotoUrl === url));
  }
  if (produto.fotosUrl.length) {
    palco.after(fotoGrande);
    if (produto.videoUrl) fotoGrande.after(video);
    palco.parentElement.classList.add('tem-galeria');
    verFoto(produto.videoUrl || produto.fotosUrl[0]);
    app.querySelector('.galeria').addEventListener('click', (e) => {
      const b = e.target.closest('.mini');
      if (b) verFoto(b.dataset.fotoUrl);
    });
  }
  if (produto.sem3d) {
    palco.classList.add('palco-ilustra');
    palco.innerHTML = ilustrar(produto, valores);
    if (produto.tamanho) { const el = app.querySelector('#tamanho'); el.hidden = false; el.textContent = produto.tamanho; }
    return () => {};
  }
  construir(produto, valores, { vitrine: true }).then((partes) => {
    if (!vivo) return;
    palco.innerHTML = '';
    viewer = new Viewer(palco);
    const t = viewer.mostrar(partes);
    const mm = (n) => (Math.round(n * 10) / 10).toString().replace('.', ',');
    const el = app.querySelector('#tamanho');
    el.hidden = false;
    el.textContent = produto.tamanho || `${produto.personalizavel ? 'Exemplo: ' : ''}${mm(t.x)} × ${mm(t.y)} × ${mm(t.z)} mm`;
  }).catch(() => { if (vivo) palco.innerHTML = '<div class="carregando"><span>Não foi possível carregar a prévia 3D neste aparelho.</span></div>'; });
  return () => { vivo = false; viewer?.destruir(); };
}

/* ---------- rotas ---------- */
function rota() {
  limpar?.();
  limpar = null;
  const [caminho, consulta = ''] = location.hash.replace(/^#/, '').split('?');
  const m = caminho.match(/^\/p\/([\w-]+)(\/personalizar)?/);
  const produto = m && porId(m[1]);
  window.scrollTo(0, 0);
  document.title = `${produto ? produto.nome + ' · ' : ''}${config.nome}`;
  if (produto && (m[2] || consulta)) limpar = paginaProduto(app, produto, new URLSearchParams(consulta));
  else if (produto) limpar = paginaDetalhe(produto);
  else if (caminho === '/catalogo') limpar = paginaCatalogo();
  else if (caminho === '/favoritos') limpar = paginaCatalogo({ soFavoritos: true });
  else limpar = paginaInicial();
}
window.addEventListener('hashchange', rota);
rota();
