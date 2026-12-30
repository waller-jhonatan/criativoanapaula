// Monta o pedido: código, link que recria o modelo e a mensagem do WhatsApp.
import { config, textoValor, ativo } from './catalogo.js';

export function novoCodigo() {
  const letras = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for (const n of crypto.getRandomValues(new Uint8Array(4))) s += letras[n % letras.length];
  return `${config.prefixoPedido}-${s}`;
}

/** Link que abre o produto já com as escolhas (fica só no # — não vai para o servidor). */
export function linkDoPedido(produto, valores, extra = {}) {
  const q = new URLSearchParams();
  for (const p of produto.parametros) q.set(p.id, String(valores[p.id]));
  for (const [k, v] of Object.entries(extra)) q.set(k, String(v));
  return `${location.origin}${location.pathname}#/p/${produto.id}/personalizar?${q}`;
}

export function mensagem({ produto, valores, codigo, quantidade, cliente, obs, tamanho, link, imagem }) {
  const l = [];
  l.push(`*Novo pedido · ${config.nome}*`);
  l.push(`Pedido: *${codigo}*`);
  l.push(`Produto: ${produto.nome}`);
  l.push(`Quantidade: ${quantidade}`);
  if (produto.parametros.length) {
    l.push('');
    l.push(produto.personalizavel ? '*Personalização*' : '*Opções*');
    for (const p of produto.parametros) if (ativo(p, valores)) l.push(`• ${p.rotulo}: ${textoValor(p, valores[p.id]) || '—'}`);
  }
  for (const p of produto.parametros) if (p.lembrete && ativo(p, valores)) l.push('• Imagem do desenho: se eu tiver, envio aqui na conversa');
  if (imagem) l.push('• Imagem do desenho: vou enviar aqui na conversa');
  if (tamanho) l.push(`• Tamanho final: ${tamanho}`);
  l.push('');
  if (cliente) l.push(`Cliente: ${cliente}`);
  if (obs) l.push(`Obs.: ${obs}`);
  l.push('');
  l.push(produto.tipo === 'parametrico' ? 'Arquivo 3D deste pedido (abre o modelo pronto para baixar):' : 'Ver o pedido:');
  l.push(link);
  return l.join('\n');
}

export const urlWhatsApp = (texto) => `https://wa.me/${config.whatsapp}?text=${encodeURIComponent(texto)}`;

export function nomeArquivo(produto, valores, codigo, ext) {
  const texto = produto.parametros.find((p) => p.tipo === 'texto');
  const nome = texto ? '_' + String(valores[texto.id]).normalize('NFD').replace(/[^\w]+/g, '') : '';
  return `${codigo}_${produto.id}${nome}.${ext}`;
}

export function baixar(bytes, nome, tipo = 'application/octet-stream') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([bytes], { type: tipo }));
  a.download = nome;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

/**
 * Junta as partes num único STL binário SEM fundi-las: cada parte continua
 * sendo um corpo fechado dentro do arquivo, e o fatiador consegue separá-las.
 */
export function criarSTL(partes) {
  const total = partes.reduce((n, p) => n + p.posicoes.length / 9, 0);
  const buf = new ArrayBuffer(84 + total * 50);
  const dv = new DataView(buf);
  dv.setUint32(80, total, true);
  let o = 84;
  for (const p of partes) {
    const v = p.posicoes;
    for (let i = 0; i < v.length; i += 9) {
      // normal do triângulo
      const ax = v[i + 3] - v[i], ay = v[i + 4] - v[i + 1], az = v[i + 5] - v[i + 2];
      const bx = v[i + 6] - v[i], by = v[i + 7] - v[i + 1], bz = v[i + 8] - v[i + 2];
      let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
      const m = Math.hypot(nx, ny, nz) || 1;
      dv.setFloat32(o, nx / m, true); dv.setFloat32(o + 4, ny / m, true); dv.setFloat32(o + 8, nz / m, true);
      o += 12;
      for (let j = 0; j < 9; j++, o += 4) dv.setFloat32(o, v[i + j], true);
      o += 2;
    }
  }
  return new Uint8Array(buf);
}
