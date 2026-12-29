// Monta o pedido: código, link que recria o modelo e a mensagem do WhatsApp.
import { config, textoValor } from './catalogo.js';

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

export function mensagem({ produto, valores, codigo, quantidade, cliente, obs, tamanho, link }) {
  const l = [];
  l.push(`*Novo pedido · ${config.nome}*`);
  l.push(`Pedido: *${codigo}*`);
  l.push(`Produto: ${produto.nome}`);
  l.push(`Quantidade: ${quantidade}`);
  if (produto.parametros.length) {
    l.push('');
    l.push(produto.personalizavel ? '*Personalização*' : '*Opções*');
    for (const p of produto.parametros) l.push(`• ${p.rotulo}: ${textoValor(p, valores[p.id])}`);
  }
  if (tamanho) l.push(`• Tamanho final: ${tamanho}`);
  l.push('');
  if (cliente) l.push(`Cliente: ${cliente}`);
  if (obs) l.push(`Obs.: ${obs}`);
  l.push('');
  l.push(produto.tipo === 'fixo' ? 'Ver o pedido:' : 'Arquivo 3D deste pedido (abre o modelo pronto para baixar):');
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
