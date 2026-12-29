// Página do produto: prévia 3D + painel de personalização + pedido.
import { config, valoresPadrao, normalizar, construir, limparTexto, textoValor, filamento } from './catalogo.js';
import { Viewer } from './viewer.js';
import { criar3MF } from './export3mf.js';
import { novoCodigo, linkDoPedido, mensagem, urlWhatsApp, nomeArquivo, baixar } from './pedido.js';
import { h, icone } from './ui.js';

// Tipo oficial do 3MF. Por dentro o 3MF é um zip, e alguns apps de mensagem
// trocam a extensão para .zip quando não reconhecem o tipo do arquivo.
const TIPO_3MF = 'application/vnd.ms-package.3dmanufacturing-3dmodel+xml';

const mm = (n) => (Math.round(n * 10) / 10).toString().replace('.', ',');

function controle(p, v, amostra) {
  const id = `c-${p.id}`;
  const ajuda = p.ajuda ? `<p class="ajuda">${h(p.ajuda)}</p>` : '';
  if (p.tipo === 'texto') {
    return `<div class="campo" data-id="${p.id}">
      <label for="${id}">${h(p.rotulo)} <span class="contador">${String(v).length}/${p.max}</span></label>
      <input class="entrada entrada-g" id="${id}" type="text" maxlength="${p.max}" value="${h(v)}" spellcheck="false" autocomplete="off">${ajuda}</div>`;
  }
  if (p.tipo === 'fonte') {
    return `<div class="campo" data-id="${p.id}"><span class="rotulo">${h(p.rotulo)}</span>
      <div class="fontes" role="radiogroup" aria-label="${h(p.rotulo)}">${config.fontes.map((f) => `
        <button type="button" role="radio" aria-checked="${f.id === v}" class="fonte" data-valor="${h(f.id)}">
          <span class="fonte-amostra" style="font-family:'${f.css}';font-weight:${f.peso || 400}">${h(amostra)}</span>
          <span class="fonte-nome">${h(f.nome)}</span>
        </button>`).join('')}</div>${ajuda}</div>`;
  }
  if (p.tipo === 'numero') {
    return `<div class="campo" data-id="${p.id}">
      <label for="${id}">${h(p.rotulo)} <output>${h(textoValor(p, v))}</output></label>
      <input id="${id}" type="range" min="${p.min}" max="${p.max}" step="${p.passo || 1}" value="${v}" style="--p:${((v - p.min) / (p.max - p.min)) * 100}%">${ajuda}</div>`;
  }
  if (p.tipo === 'opcao') {
    return `<div class="campo" data-id="${p.id}"><span class="rotulo">${h(p.rotulo)}</span>
      <div class="segmentos" role="radiogroup" aria-label="${h(p.rotulo)}">${p.opcoes.map((o) => `
        <button type="button" role="radio" aria-checked="${o.valor === v}" data-valor="${h(o.valor)}">${h(o.rotulo)}</button>`).join('')}</div>${ajuda}</div>`;
  }
  if (p.tipo === 'booleano') {
    return `<div class="campo campo-linha" data-id="${p.id}">
      <label for="${id}">${h(p.rotulo)}</label>
      <input class="chave" id="${id}" type="checkbox" role="switch" ${v ? 'checked' : ''}>${ajuda}</div>`;
  }
  if (p.tipo === 'cor') {
    return `<div class="campo" data-id="${p.id}"><span class="rotulo">${h(p.rotulo)} <output>${h(filamento(v).nome)}</output></span>
      <div class="cores" role="radiogroup" aria-label="${h(p.rotulo)}">${config.filamentos.map((f) => `
        <button type="button" role="radio" aria-checked="${f.id === v}" class="cor" data-valor="${f.id}" title="${h(f.nome)}" aria-label="${h(f.nome)}" style="--cor:${f.hex}"></button>`).join('')}</div>${ajuda}</div>`;
  }
  return '';
}

export function paginaProduto(app, produto, consulta) {
  const doLink = Object.fromEntries(consulta);
  let valores = normalizar(produto, { ...valoresPadrao(produto), ...doLink });
  const pedido = consulta.get('pedido') ? limparTexto(consulta.get('pedido'), 16) : null;
  const qtdLink = Math.max(1, Math.min(999, parseInt(consulta.get('qtd') || '1', 10) || 1));
  const forma = produto.parametros.filter((p) => p.tipo !== 'cor');
  const cores = produto.parametros.filter((p) => p.tipo === 'cor');
  const campoTexto = produto.parametros.find((p) => p.tipo === 'texto');
  const amostra = (campoTexto && String(valores[campoTexto.id]).trim()) || 'Abc';
  const preco = typeof produto.preco === 'number'
    ? produto.preco.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
    : null;

  app.innerHTML = `
  <header class="topo topo-interno">
    <a class="redondo" href="#/p/${h(produto.id)}" aria-label="Voltar para os detalhes">${icone.voltar}</a>
    <strong>Personalizar</strong>
    <button class="redondo tema" data-tema-alternar aria-label="Alternar entre tema claro e escuro"><span class="lua">${icone.lua}</span><span class="sol">${icone.sol}</span></button>
  </header>
  <main class="produto">
    <section class="produto-palco">
      <div class="palco palco-g" id="palco"><div class="carregando"><i></i><span>Gerando o modelo 3D…</span></div></div>
      <div class="palco-info">
        <span class="pilula" id="tamanho" hidden></span>
        <span class="pilula pilula-clara" id="estado" hidden>Atualizando…</span>
      </div>
    </section>

    <section class="painel">
      ${pedido ? `
      <div class="producao">
        <span class="sobre">Pedido recebido</span>
        <strong>${h(pedido)} · ${qtdLink} ${qtdLink > 1 ? 'unidades' : 'unidade'}</strong>
        <p>Este link recria o modelo exatamente como o cliente escolheu.</p>
        <ul class="impressao" id="impressao" hidden></ul>
        <div class="producao-acoes">
          <button class="btn btn-escuro btn-p" id="baixar-3mf">Baixar .3mf (duas cores)</button>
          ${produto.partes.map((parte, i) => `<button class="btn btn-fantasma btn-p" data-stl="${i}">Baixar .stl${produto.partes.length > 1 ? ' · ' + h(parte.rotulo) : ''}</button>`).join('')}
        </div>
      </div>` : ''}
      <span class="sobre">${h(produto.categoria || '')} · ${produto.personalizavel ? 'Personalizável' : 'Produto pronto'}</span>
      <h1>${h(produto.nome)}</h1>

      <form class="controles" id="controles" autocomplete="off">
        ${forma.length ? `<fieldset><legend>Do seu jeito</legend>${forma.map((p) => controle(p, valores[p.id], amostra)).join('')}</fieldset>` : ''}
        ${cores.length ? `<fieldset><legend>Cores</legend>${cores.map((p) => controle(p, valores[p.id], amostra)).join('')}</fieldset>` : ''}
      </form>
      <p class="erro" id="erro" hidden></p>
      ${produto.credito ? `<p class="fraco credito">${h(produto.credito)}</p>` : ''}

      <div class="fechar">
        <div class="fechar-preco">
          <span class="sobre">${preco ? 'Valor por unidade' : 'Valor'}</span>
          <strong>${preco || 'Combinado no WhatsApp'}</strong>
        </div>
        <button class="btn btn-primario" id="pedir">${icone.whats}<span>Pedir pelo WhatsApp</span></button>
      </div>
    </section>
  </main>

  <dialog class="folha" id="folha">
    <form method="dialog" class="folha-corpo" id="folha-form">
      <button class="folha-x" value="fechar" aria-label="Fechar">×</button>
      <div id="passo-1">
        <span class="sobre">Quase lá</span>
        <h2>Confira o pedido</h2>
        <ul class="resumo" id="resumo"></ul>
        <div class="campo campo-linha">
          <label for="qtd">Quantidade</label>
          <div class="contador-qtd">
            <button type="button" data-d="-1" aria-label="Diminuir">−</button>
            <input id="qtd" type="number" inputmode="numeric" min="1" max="999" value="1">
            <button type="button" data-d="1" aria-label="Aumentar">+</button>
          </div>
        </div>
        <div class="campo"><label for="cliente">Seu nome</label><input class="entrada" id="cliente" type="text" maxlength="60" autocomplete="name"></div>
        <div class="campo"><label for="obs">Observações <span class="fraco">(opcional)</span></label><textarea class="entrada" id="obs" rows="2" maxlength="300" placeholder="Data da festa, entrega, dúvidas…"></textarea></div>
        <button type="button" class="btn btn-whats btn-cheio" id="enviar">${icone.whats}<span>Enviar pedido no WhatsApp</span></button>
        <p class="fraco centro">Abre a conversa com a mensagem pronta. É só tocar em enviar.</p>
      </div>
      <div id="passo-2" hidden>
        <span class="sobre">Pedido <b id="cod"></b></span>
        <h2>Agora é só enviar a mensagem</h2>
        <p>O WhatsApp abriu com o pedido escrito e o link do seu modelo 3D. Toque em enviar por lá para concluir.</p>
        <button type="button" class="btn btn-escuro btn-cheio" id="anexar" hidden>Anexar o arquivo 3D na conversa</button>
        <a class="btn btn-fantasma btn-cheio" id="reabrir" target="_blank" rel="noopener">Abrir o WhatsApp de novo</a>
        <button class="btn btn-texto btn-cheio" value="fechar">Voltar para a peça</button>
      </div>
    </form>
  </dialog>`;

  const $ = (s) => app.querySelector(s);
  const palco = $('#palco');
  let viewer = null, vivo = true, temporizador, corrida = 0, partesAtuais = null, tamanhoTexto = '';

  function mostrarTamanho(t) {
    // no modelo: X = largura, Y = altura do desenho, Z = espessura
    tamanhoTexto = `${mm(t.x)} × ${mm(t.y)} × ${mm(t.z)} mm`;
    const el = $('#tamanho');
    el.hidden = false;
    el.innerHTML = `<b>${tamanhoTexto}</b> ${h(produto.medidas || 'largura × altura × espessura')}`;
  }

  // Só no link do pedido: dados para fatiar (Bambu Lab A1, bico 0,4 mm)
  function dadosDeImpressao(partes) {
    const el = $('#impressao');
    if (!el) return;
    const linhas = ['Bambu Lab A1 · bico 0,4 mm · camada 0,16 ou 0,20 mm · sem suporte'];
    if (partes.length > 1) linhas.push('O .3mf já vem com cada parte no seu filamento. Nos .stl, cada cor é um arquivo: abra os dois juntos no Bambu Studio e aceite carregar como um objeto de várias peças.');
    if (partes.length > 1) {
      let z = Infinity;
      const v = partes[1].posicoes;
      for (let i = 2; i < v.length; i += 3) if (v[i] < z) z = v[i];
      const camada = (h) => Math.round(z / h) + 1;
      linhas.push(`Troca de cor em Z = ${mm(z)} mm (camada ${camada(0.2)} em 0,20 · camada ${camada(0.16)} em 0,16)`);
      linhas.push(`${partes[0].rotulo}: ${filamento(valores[produto.partes[0].cor]).nome} · ${partes[1].rotulo}: ${filamento(valores[produto.partes[1].cor]).nome}`);
    }
    el.hidden = false;
    el.innerHTML = linhas.map((l) => `<li>${h(l)}</li>`).join('');
  }

  async function gerar() {
    const n = ++corrida;
    $('#estado').hidden = !viewer;
    try {
      const partes = await construir(produto, valores);
      if (!vivo || n !== corrida) return;
      if (!viewer) { palco.innerHTML = ''; viewer = new Viewer(palco); }
      partesAtuais = partes;
      mostrarTamanho(viewer.mostrar(partes));
      dadosDeImpressao(partes);
      $('#erro').hidden = true;
    } catch (err) {
      if (!vivo || n !== corrida) return;
      console.error(err);
      $('#erro').hidden = false;
      $('#erro').textContent = 'Não deu para gerar a peça com essas medidas. Tente ajustar o nome ou os tamanhos.';
      if (!viewer) palco.innerHTML = '<div class="carregando"><span>Não foi possível carregar a prévia 3D neste aparelho.</span></div>';
    } finally {
      if (vivo && n === corrida) $('#estado').hidden = true;
    }
  }

  function definir(id, valor, campo) {
    const p = produto.parametros.find((x) => x.id === id);
    valores = normalizar(produto, { ...valores, [id]: valor });
    const v = valores[id];
    const saida = campo.querySelector('output');
    if (saida) saida.textContent = textoValor(p, v);
    campo.querySelectorAll('[role=radio]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.valor === String(v))));
    if (p.tipo === 'cor') {
      produto.partes.forEach((parte, i) => {
        if (parte.cor === id) { viewer?.colorir(i, filamento(v).hex); if (partesAtuais) partesAtuais[i].cor = filamento(v).hex; }
      });
      if (partesAtuais) dadosDeImpressao(partesAtuais);
      return;
    }
    if (p.tipo === 'texto') {
      campo.querySelector('.contador').textContent = `${String(v).length}/${p.max}`;
      app.querySelectorAll('.fonte-amostra').forEach((a) => (a.textContent = v.trim() || 'Abc'));
      if (!v.trim()) return; // espera o cliente digitar algo
    }
    clearTimeout(temporizador);
    temporizador = setTimeout(gerar, p.tipo === 'texto' || p.tipo === 'numero' ? 160 : 0);
  }

  $('#controles').addEventListener('input', (e) => {
    const campo = e.target.closest('.campo');
    if (!campo) return;
    const t = e.target;
    if (t.type === 'range') t.style.setProperty('--p', `${((t.value - t.min) / (t.max - t.min)) * 100}%`);
    if (t.type === 'text') {
      const limpo = limparTexto(t.value, +t.maxLength);
      if (limpo !== t.value) t.value = limpo;
    }
    definir(campo.dataset.id, t.type === 'checkbox' ? t.checked : t.value, campo);
  });
  $('#controles').addEventListener('click', (e) => {
    const b = e.target.closest('[role=radio]');
    if (b) definir(b.closest('.campo').dataset.id, b.dataset.valor, b.closest('.campo'));
  });
  $('#controles').addEventListener('submit', (e) => e.preventDefault());

  /* ---------- pedido ---------- */
  const folha = $('#folha');
  const textoObrigatorio = () => produto.parametros.find((p) => p.tipo === 'texto' && !String(valores[p.id]).trim());
  let arquivo = null;

  $('#pedir').addEventListener('click', () => {
    const vazio = textoObrigatorio();
    if (vazio) { const el = $(`#c-${vazio.id}`); el.focus(); el.classList.add('tremer'); setTimeout(() => el.classList.remove('tremer'), 500); return; }
    $('#resumo').innerHTML = `<li><span>Produto</span><b>${h(produto.nome)}</b></li>` +
      produto.parametros.map((p) => `<li><span>${h(p.rotulo)}</span><b>${p.tipo === 'cor' ? `<i class="bolinha" style="--cor:${filamento(valores[p.id]).hex}"></i>` : ''}${h(textoValor(p, valores[p.id]))}</b></li>`).join('') +
      (tamanhoTexto ? `<li><span>Tamanho final</span><b>${tamanhoTexto}</b></li>` : '');
    $('#passo-1').hidden = false;
    $('#passo-2').hidden = true;
    folha.showModal();
  });
  folha.addEventListener('click', (e) => { if (e.target === folha) folha.close(); });
  app.querySelector('.contador-qtd').addEventListener('click', (e) => {
    const d = Number(e.target.dataset?.d || 0);
    if (d) $('#qtd').value = Math.max(1, Math.min(999, (parseInt($('#qtd').value, 10) || 1) + d));
  });

  $('#enviar').addEventListener('click', () => {
    const codigo = novoCodigo();
    const quantidade = Math.max(1, Math.min(999, parseInt($('#qtd').value, 10) || 1));
    const link = linkDoPedido(produto, valores, { pedido: codigo, qtd: quantidade });
    const texto = mensagem({
      produto, valores, codigo, quantidade, link,
      cliente: $('#cliente').value.trim(), obs: $('#obs').value.trim(), tamanho: tamanhoTexto,
    });
    const url = urlWhatsApp(texto);
    window.open(url, '_blank', 'noopener');
    $('#cod').textContent = codigo;
    $('#reabrir').href = url;
    $('#passo-1').hidden = true;
    $('#passo-2').hidden = false;

    // Arquivo 3D para anexar na conversa (celulares com compartilhamento de arquivos)
    arquivo = null;
    $('#anexar').hidden = true;
    if (config.anexarArquivo && produto.tipo !== 'fixo' && partesAtuais && navigator.canShare) {
      const bytes = criar3MF(partesAtuais, `${produto.nome} · ${codigo}`);
      const f = new File([bytes], nomeArquivo(produto, valores, codigo, '3mf'), { type: TIPO_3MF });
      if (navigator.canShare({ files: [f] })) { arquivo = f; $('#anexar').hidden = false; }
    }
  });
  $('#anexar').addEventListener('click', async () => {
    try { await navigator.share({ files: [arquivo], title: arquivo.name }); } catch {}
  });

  /* ---------- modo produção (link aberto pela loja) ---------- */
  $('#baixar-3mf')?.addEventListener('click', () => {
    if (!partesAtuais) return;
    baixar(criar3MF(partesAtuais, `${produto.nome} · ${pedido}`), nomeArquivo(produto, valores, pedido, '3mf'), TIPO_3MF);
  });
  // Um STL por cor: o formato não guarda cor, então cada parte vai num arquivo.
  // Os arquivos usam as mesmas coordenadas e se encaixam ao abrir juntos no fatiador.
  app.querySelector('.producao-acoes')?.addEventListener('click', (e) => {
    const b = e.target.closest('[data-stl]');
    if (!b || !partesAtuais) return;
    const parte = partesAtuais[+b.dataset.stl];
    const sufixo = partesAtuais.length > 1 ? '_' + String(parte.rotulo).normalize('NFD').replace(/[^\w]+/g, '').toLowerCase() : '';
    baixar(parte.bruto, nomeArquivo(produto, valores, pedido, 'stl').replace(/\.stl$/, sufixo + '.stl'), 'model/stl');
  });

  gerar();
  return () => { vivo = false; clearTimeout(temporizador); viewer?.destruir(); if (folha.open) folha.close(); };
}
