// Ponte entre a interface e o worker do OpenSCAD.
import config from '../loja.config.json';

let worker;
let seq = 0;
const pendentes = new Map();

const urlBase = new URL('./', document.baseURI).href;
export const fontes = config.fontes.map((f) => ({ nome: f.arquivo, url: urlBase + 'fonts/' + f.arquivo }));

function iniciar() {
  if (worker) return;
  worker = new Worker(new URL('./scad.worker.js', import.meta.url), { type: 'module' });
  worker.onmessage = (e) => {
    const { id, ok, partes, erro } = e.data;
    const p = pendentes.get(id);
    if (!p) return;
    pendentes.delete(id);
    ok ? p.resolve(partes) : p.reject(new Error(erro));
  };
  worker.onerror = (e) => {
    for (const p of pendentes.values()) p.reject(new Error(e.message || 'Falha no gerador 3D'));
    pendentes.clear();
  };
}

/** Gera uma lista de STL binários (um por parte). partes: [null] gera a peça inteira. */
export function gerarSTL({ scad, defs, partes = [null], arquivos = [] }) {
  iniciar();
  const id = ++seq;
  return new Promise((resolve, reject) => {
    pendentes.set(id, { resolve, reject });
    worker.postMessage({ id, tarefa: { scad, defs, partes, fontes, arquivos } });
  });
}

/** STL binário -> Float32Array de posições (9 números por triângulo). */
export function lerSTL(buffer) {
  const dv = new DataView(buffer);
  const n = dv.getUint32(80, true);
  const pos = new Float32Array(n * 9);
  let o = 84;
  for (let i = 0; i < n; i++) {
    o += 12;
    for (let j = 0; j < 9; j++, o += 4) pos[i * 9 + j] = dv.getFloat32(o, true);
    o += 2;
  }
  return pos;
}
