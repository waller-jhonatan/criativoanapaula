// Lê automaticamente todas as pastas de /produtos. Para adicionar um produto,
// basta criar uma pasta com um produto.json (veja o README).
import config from '../loja.config.json';
import { gerarSTL, lerSTL } from './engine.js';

const fichas = import.meta.glob('../produtos/*/produto.json', { eager: true, import: 'default' });
const modelos = import.meta.glob('../produtos/*/*.scad', { query: '?raw', import: 'default' });
const giros = import.meta.glob('../produtos/*/giro.json', { eager: true, import: 'default' });
const desenhos = import.meta.glob('../produtos/*/*.svg', { eager: true, query: '?raw', import: 'default' });
const arquivos = import.meta.glob('../produtos/*/*.{stl,png,jpg,jpeg,webp,mp4}', { eager: true, query: '?url', import: 'default' });

export { config };

export const produtos = Object.entries(fichas)
  .map(([caminho, ficha]) => {
    const pasta = caminho.replace(/\/produto\.json$/, '');
    const id = pasta.split('/').pop();
    const parametros = ficha.parametros || [];
    const primeiraCor = parametros.find((p) => p.tipo === 'cor');
    return {
      ...ficha,
      id,
      pasta,
      parametros,
      partes: ficha.partes || [{ id: null, rotulo: 'Peça', cor: primeiraCor?.id }],
      personalizavel: parametros.some((p) => p.tipo !== 'cor'),
      // produto "original": o arquivo 3D fica com a loja; o site mostra um desenho no lugar da prévia 3D
      sem3d: ficha.tipo === 'original',
      // vista 360°: uma folha de imagens da peça girando (ver README)
      // vídeo real do produto: toca na página de detalhes (a primeira foto continua sendo a capa)
      videoUrl: ficha.video ? arquivos[`${pasta}/${ficha.video}`] : null,
      videoCapaUrl: (ficha.videoCapa && arquivos[`${pasta}/${ficha.videoCapa}`]) || null,
      giroM1Url: (ficha.giro?.mascaras && arquivos[`${pasta}/${ficha.giro.mascaras[0]}`]) || null,
      giroM2Url: (ficha.giro?.mascaras && arquivos[`${pasta}/${ficha.giro.mascaras[1]}`]) || null,
      giroDados: giros[`${pasta}/giro.json`] || null,
      giroUrl: ficha.giro ? arquivos[`${pasta}/${ficha.giro.arquivo}`] : null,
      // fotos reais do produto (arquivos na própria pasta); a primeira vira a capa
      fotosUrl: (ficha.fotos || (ficha.capa ? [ficha.capa] : [])).map((f) => arquivos[`${pasta}/${f}`]).filter(Boolean),
    };
  })
  .filter((p) => !p.oculto)
  .sort((a, b) => (a.ordem ?? 99) - (b.ordem ?? 99));

export const porId = (id) => produtos.find((p) => p.id === id);

export const filamento = (id) => config.filamentos.find((f) => f.id === id) || config.filamentos[0];
export const fonte = (id) => config.fontes.find((f) => f.id === id) || config.fontes[0];

/** Um campo (ou regra) com "quando" só vale se a outra escolha tiver um dos valores listados. */
export function ativo(regra, valores) {
  return Object.entries(regra.quando || {}).every(([id, lista]) => lista.map(String).includes(String(valores[id])));
}

const escapar = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** Desenho do produto com as cores e o texto escolhidos (para produtos sem prévia 3D). */
export function ilustrar(produto, valores = valoresPadrao(produto), { quadro, mini = true } = {}) {
  const il = produto.ilustracao;
  if (produto.giroUrl) {
    const g = produto.giro;
    const q = quadro ?? g.inicio ?? 0;
    const linhas = Math.ceil(g.quadros / g.colunas);
    // o desenho entra como detalhe quando há um texto para mostrar (ex.: gravação da plaquinha)
    const p = il?.texto && produto.parametros.find((x) => x.id === il.texto.param);
    const temTexto = p && ((ativo(p, valores) && String(valores[p.id]).trim()) || Object.keys(il.texto.vazio || {}).some((k) => Object.values(valores).includes(k)));
    if (g.mascaras) {
      if (!g.texto) return `<div class="giro giro-2" data-quadros="${g.quadros}" data-colunas="${g.colunas}" data-quadro="${q}" style="--folha:url('${produto.giroUrl}');--m1:url('${produto.giroM1Url}');--m2:url('${produto.giroM2Url}');--c1:${filamento(valores[g.cor]).hex};--c2:${filamento(valores[g.cor2]).hex};--cols:${g.colunas};--lins:${linhas};--qx:${q % g.colunas};--qy:${Math.floor(q / g.colunas)}"><i></i></div>`;
      // o nome acompanha o giro: o navegador deforma o texto para os cantos de cada quadro (giro.js)
      const f = fonte(valores[g.texto.fonte]);
      const texto = String(valores[g.texto.param] ?? '').trim();
      const tam = Math.min(70, (364 * 1.6) / Math.max(texto.length, 1));
      const nome = `<b class="giro-texto" style="--fonte:'${f.css}';--peso:${f.peso || 400}"><svg viewBox="0 0 364 84"><text x="182" y="44" text-anchor="middle" dominant-baseline="central" font-size="${tam.toFixed(1)}">${escapar(texto)}</text></svg></b>`;
      return `<div class="giro giro-2" data-quadros="${g.quadros}" data-colunas="${g.colunas}" data-quadro="${q}" data-cantos='${JSON.stringify(produto.giroDados?.texto || [])}' style="--folha:url('${produto.giroUrl}');--m1:url('${produto.giroM1Url}');--m2:url('${produto.giroM2Url}');--c1:${filamento(valores[g.cor]).hex};--c2:${filamento(valores[g.cor2]).hex};--cols:${g.colunas};--lins:${linhas};--qx:${q % g.colunas};--qy:${Math.floor(q / g.colunas)}"><i>${nome}</i></div>`;
    }
    const detalhe = mini && temTexto ? `<div class="giro-detalhe">${desenhar(produto, valores)}</div>` : '';
    return `<div class="giro" data-quadros="${g.quadros}" data-colunas="${g.colunas}" data-quadro="${q}" style="--folha:url('${produto.giroUrl}');--c1:${filamento(valores[g.cor]).hex};--cols:${g.colunas};--lins:${linhas};--qx:${q % g.colunas};--qy:${Math.floor(q / g.colunas)}"><i></i>${detalhe}</div>`;
  }
  return desenhar(produto, valores);
}

function desenhar(produto, valores) {
  const il = produto.ilustracao;
  let svg = (il && desenhos[`${produto.pasta}/${il.arquivo}`]) || '';
  const estilo = Object.entries(il?.cores || {}).map(([v, id]) => `--${v}:${filamento(valores[id]).hex}`);
  if (il?.texto) {
    const t = il.texto;
    const p = produto.parametros.find((x) => x.id === t.param);
    let texto = p && ativo(p, valores) ? String(valores[t.param]).trim() : '';
    if (!texto) for (const [id, v] of Object.entries(t.vazio || {})) if (Object.values(valores).includes(id)) texto = v;
    const f = fonte(valores[t.fonte]);
    estilo.push(`--fonte:'${f.css}'`, `--peso:${f.peso || 400}`);
    const tam = Math.min(t.max, (t.largura * 1.75) / Math.max(texto.length, 1));
    svg = svg.replace('{{texto}}', escapar(texto)).replace('{{tam}}', tam.toFixed(1)).replace('{{y}}', (t.y + tam * 0.34).toFixed(1));
  }
  return `<div class="ilustra" style="${estilo.join(';')}">${svg}</div>`;
}

export function valoresPadrao(produto) {
  return Object.fromEntries(produto.parametros.map((p) => [p.id, p.padrao]));
}

/** Corrige valores vindos de um link (limites, tipos, opções inexistentes). */
export function normalizar(produto, valores) {
  const out = {};
  for (const p of produto.parametros) {
    let v = valores[p.id] ?? p.padrao;
    if (p.tipo === 'numero') {
      v = Number(v);
      if (!Number.isFinite(v)) v = p.padrao;
      v = Math.min(p.max, Math.max(p.min, v));
    } else if (p.tipo === 'booleano') {
      v = v === true || v === 'true' || v === '1';
    } else if (p.tipo === 'opcao') {
      const op = p.opcoes.find((o) => String(o.valor) === String(v));
      v = op ? op.valor : p.padrao;
    } else if (p.tipo === 'cor') {
      v = config.filamentos.some((f) => f.id === v) ? v : p.padrao;
    } else if (p.tipo === 'fonte') {
      v = config.fontes.some((f) => f.id === v) ? v : p.padrao;
    } else if (p.tipo === 'texto') {
      v = limparTexto(String(v), p.max);
    }
    out[p.id] = v;
  }
  return out;
}

export function limparTexto(s, max = 20) {
  return s.replace(/[^\p{L}\p{N} .,!&'+\-]/gu, '').replace(/\s+/g, ' ').slice(0, max);
}

export function textoValor(p, v) {
  if (p.tipo === 'texto' && !String(v ?? '').trim() && p.vazio) return p.vazio;
  if (p.tipo === 'numero') return `${String(v).replace('.', ',')} ${p.unidade || ''}`.trim();
  if (p.tipo === 'booleano') return v ? 'Sim' : 'Não';
  if (p.tipo === 'opcao') return p.opcoes.find((o) => o.valor === v)?.rotulo ?? String(v);
  if (p.tipo === 'cor') return filamento(v).nome;
  if (p.tipo === 'fonte') return fonte(v).nome;
  return String(v);
}

const cacheFixos = new Map();

/**
 * Gera a geometria de um produto com os valores escolhidos.
 * Retorna [{ id, rotulo, cor (hex), posicoes (Float32Array) }].
 * inteiro=true devolve a peça numa malha só (para o STL).
 */
export async function construir(produto, valores, { inteiro = false, vitrine = false } = {}) {
  const partes = inteiro ? [{ id: null, rotulo: 'Peça', cor: produto.partes[0].cor }] : produto.partes;
  const cor = (parte) => filamento(valores[parte.cor]).hex;

  if (produto.sem3d) throw new Error('Este produto não tem prévia 3D.');
  if (produto.tipo === 'fixo') {
    const url = arquivos[`${produto.pasta}/${produto.arquivo}`];
    if (!cacheFixos.has(url)) cacheFixos.set(url, fetch(url).then((r) => r.arrayBuffer()));
    const buffer = await cacheFixos.get(url);
    const parte = produto.partes[0];
    return [{ id: parte.id, rotulo: parte.rotulo, cor: cor(parte), posicoes: lerSTL(buffer), bruto: buffer }];
  }

  const scad = await modelos[`${produto.pasta}/${produto.modelo}`]();
  const defs = {};
  for (const p of produto.parametros) if (p.tipo !== 'cor') defs[p.id] = valores[p.id];
  if (vitrine && produto.vitrine) Object.assign(defs, produto.vitrine); // exemplos extras só na apresentação
  const extras = (produto.arquivos || []).map((nome) => ({ nome, url: new URL(arquivos[`${produto.pasta}/${nome}`], document.baseURI).href }));
  const buffers = await gerarSTL({ scad, defs, partes: partes.map((p) => p.id), arquivos: extras });
  return partes.map((p, i) => ({ id: p.id, rotulo: p.rotulo, cor: cor(p), posicoes: lerSTL(buffers[i]), bruto: buffers[i] }));
}
