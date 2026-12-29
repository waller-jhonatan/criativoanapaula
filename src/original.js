// Produtos "originais": o projeto .3mf da loja é devolvido exatamente como está,
// mudando só o que o cliente escolheu — a cor do filamento e a peça de texto.
// Tudo acontece no navegador de quem abre o pedido; o arquivo não vai para o site.
import { unzipSync, zipSync, strFromU8, strToU8 } from 'fflate';
import scadTexto from './texto-original.scad?raw';
import { gerarSTL, lerSTL } from './engine.js';
import { filamento, ativo } from './catalogo.js';

const esc = (s) => String(s).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
const exp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Troca a cor de um filamento (1, 2, ...) nas listas de cores do projeto, sem tocar no resto. */
function trocarCor(json, posicao, hex) {
  let trocou = false;
  for (const chave of ['filament_colour', 'filament_multi_colour']) {
    json = json.replace(new RegExp(`("${chave}"\\s*:\\s*\\[)([^\\]]*)(\\])`), (_, a, lista, c) => {
      let i = 0;
      const nova = lista.replace(/"[^"]*"/g, (atual) => {
        if (++i !== posicao) return atual;
        trocou = true;
        return `"${hex.toUpperCase()}${atual.length === 11 ? 'FF' : ''}"`; // mantém #RRGGBB ou #RRGGBBAA
      });
      return a + nova + c;
    });
  }
  return trocou ? json : null;
}

function malhaXML(pos) {
  const mapa = new Map(), v = [], t = [];
  const idx = [];
  for (let i = 0; i < pos.length; i += 3) {
    const k = pos[i].toFixed(5) + ',' + pos[i + 1].toFixed(5) + ',' + pos[i + 2].toFixed(5);
    let n = mapa.get(k);
    if (n === undefined) { n = mapa.size; mapa.set(k, n); v.push(`     <vertex x="${+pos[i].toFixed(5)}" y="${+pos[i + 1].toFixed(5)}" z="${+pos[i + 2].toFixed(5)}"/>`); }
    idx.push(n);
  }
  for (let i = 0; i < idx.length; i += 3) {
    if (idx[i] === idx[i + 1] || idx[i + 1] === idx[i + 2] || idx[i] === idx[i + 2]) continue;
    t.push(`     <triangle v1="${idx[i]}" v2="${idx[i + 1]}" v3="${idx[i + 2]}"/>`);
  }
  return { xml: `\n   <mesh>\n    <vertices>\n${v.join('\n')}\n    </vertices>\n    <triangles>\n${t.join('\n')}\n    </triangles>\n   </mesh>\n  `, faces: t.length };
}

/** Conta os corpos soltos de uma malha (triângulos que não se tocam). */
export function corpos(pos) {
  const mapa = new Map(), pai = [];
  const raiz = (x) => { while (pai[x] !== x) { pai[x] = pai[pai[x]]; x = pai[x]; } return x; };
  const v = (i) => {
    const k = pos[i].toFixed(3) + ',' + pos[i + 1].toFixed(3) + ',' + pos[i + 2].toFixed(3);
    let n = mapa.get(k);
    if (n === undefined) { n = pai.length; mapa.set(k, n); pai.push(n); }
    return n;
  };
  for (let i = 0; i < pos.length; i += 9) {
    const a = raiz(v(i)), b = raiz(v(i + 3)), c = raiz(v(i + 6));
    pai[b] = a; pai[c] = a;
  }
  return new Set(pai.map((_, i) => raiz(i))).size;
}

/** Divide o texto em até `max` linhas, uma palavra por linha (o resto fica na última). */
export function emLinhas(texto, max = 1) {
  const palavras = String(texto).trim().split(/\s+/).filter(Boolean);
  if (max <= 1 || palavras.length <= 1) return [palavras.join(' ')];
  const linhas = palavras.slice(0, max - 1);
  linhas.push(palavras.slice(max - 1).join(' '));
  return linhas.filter(Boolean);
}

/** Gera a malha do texto no tamanho da peça que ele substitui. */
export async function malhaDoTexto(t, texto, fonte) {
  const linhas = emLinhas(texto, t.linhas || 1);
  const defs = { l1: linhas[0] || '', l2: linhas[1] || '', l3: linhas[2] || '', fonte, largura: t.largura, altura: t.altura, espessura: t.espessura, espelhar: !!t.espelhar, unir: !!t.unir };
  // Peça que precisa sair inteira (nome colado na moldura): aumenta a ligação entre as
  // letras só o necessário, até não sobrar pingo, acento ou palavra solta.
  let pos;
  for (const [fecho, ponte] of t.unir ? [[0.085, 0.24], [0.12, 0.32], [0.16, 0.4], [0.2, 0.5], [0.26, 0.62]] : [[0, 0]]) {
    const [stl] = await gerarSTL({ scad: scadTexto, defs: { ...defs, fecho, ponte }, partes: [null], arquivos: [] });
    pos = lerSTL(stl);
    if (!t.unir || corpos(pos) === 1) break;
  }
  return pos;
}

/**
 * Aplica o pedido sobre o arquivo original.
 * Devolve { bytes, feito: [texto do que mudou] } ou lança um erro com mensagem para a loja.
 */
export async function aplicarNoOriginal(bytes, produto, valores) {
  const o = produto.original;
  let zip;
  try { zip = unzipSync(new Uint8Array(bytes)); } catch { throw new Error('Este arquivo não é um .3mf válido.'); }
  const ler = (n) => (zip[n] ? strFromU8(zip[n]) : null);
  const principal = ler('3D/3dmodel.model');
  const projeto = ler('Metadata/project_settings.config');
  if (!principal || !projeto) throw new Error('Este .3mf não é um projeto do Bambu Studio (faltam as configurações).');
  if (o.titulo && !principal.includes(o.titulo)) throw new Error(`Este não parece ser o arquivo de "${produto.nome}". Abra o arquivo ${o.arquivo}.`);

  const feito = [];

  // 1) cores: só a cor do filamento indicado
  let novoProjeto = projeto;
  for (const c of o.cores || []) {
    if (!ativo(c, valores)) continue;
    const f = filamento(valores[c.param]);
    const r = trocarCor(novoProjeto, c.filamento, f.hex);
    if (!r) throw new Error(`O arquivo não tem o filamento ${c.filamento}.`);
    novoProjeto = r;
    feito.push(`Filamento ${c.filamento}: ${f.nome}`);
  }
  if (novoProjeto !== projeto) zip['Metadata/project_settings.config'] = strToU8(novoProjeto);

  // 2) textos: a malha da peça de texto é trocada; posição, placa e ajustes ficam como estão
  let ajustes = ler('Metadata/model_settings.config');
  let novoPrincipal = principal;
  for (const t of o.textos || []) {
    if (!ativo(t, valores)) continue;
    const texto = String(valores[t.param]).trim();
    if (!texto) continue;
    const alvo = ler(t.arquivo);
    const reObj = new RegExp(`(<object id="${t.objeto}"[^>]*>)[\\s\\S]*?(</object>)`);
    if (!alvo || !reObj.test(alvo)) throw new Error('Não encontrei a peça de texto neste arquivo. Ele foi alterado desde que o produto foi cadastrado?');

    const linhas = emLinhas(texto, t.linhas || 1);
    const pos = await malhaDoTexto(t, texto, valores[t.fonte]);
    const { xml, faces } = malhaXML(pos);
    zip[t.arquivo] = strToU8(alvo.replace(reObj, (_, a, b) => a + xml + b));

    if (ajustes) {
      ajustes = ajustes.replace(new RegExp(`(<part id="${t.objeto}"[\\s\\S]*?<mesh_stat face_count=")\\d+`, 'g'), `$1${faces}`);
      for (const [de, para] of t.renomear || []) ajustes = ajustes.replace(new RegExp(`value="${exp(esc(de))}"`, 'g'), () => `value="${esc(para.replace('{texto}', texto))}"`);
      for (const id of t.remover || []) ajustes = ajustes.replace(new RegExp(`\\s*<part id="${id}"[\\s\\S]*?</part>`, 'g'), '');
    }
    const caminho = '/' + t.arquivo;
    for (const id of t.remover || []) {
      novoPrincipal = novoPrincipal.replace(/\s*<component [^>]*\/>/g, (c) => (c.includes(`p:path="${caminho}"`) && c.includes(`objectid="${id}"`) ? '' : c));
    }
    feito.push(`Texto: ${linhas.join(' / ')}`);
  }
  if (ajustes && ajustes !== ler('Metadata/model_settings.config')) zip['Metadata/model_settings.config'] = strToU8(ajustes);
  if (novoPrincipal !== principal) zip['3D/3dmodel.model'] = strToU8(novoPrincipal);

  // imagens já são comprimidas: só guardar
  const saida = {};
  for (const [nome, dados] of Object.entries(zip)) saida[nome] = /\.(png|jpe?g|webp)$/i.test(nome) ? [dados, { level: 0 }] : dados;
  return { bytes: zipSync(saida, { level: 6 }), feito };
}
