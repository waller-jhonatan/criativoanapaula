// Roda o OpenSCAD (WebAssembly) fora da thread principal.
import { createOpenSCAD } from 'openscad-wasm-prebuilt';

const cache = new Map(); // url -> Uint8Array

async function baixar(url) {
  if (!cache.has(url)) {
    const r = await fetch(url);
    if (!r.ok) throw new Error(`Não consegui carregar ${url}`);
    cache.set(url, new Uint8Array(await r.arrayBuffer()));
  }
  return cache.get(url);
}

function literal(v) {
  if (typeof v === 'string') return JSON.stringify(v);
  if (typeof v === 'boolean') return v ? 'true' : 'false';
  return String(Number(v));
}

async function gerar({ scad, defs, parte, fontes, arquivos }) {
  const log = [];
  const openscad = await createOpenSCAD({ print: (s) => log.push(s), printErr: (s) => log.push(s) });
  const inst = openscad.getInstance();
  const FS = inst.FS;
  FS.mkdir('/fonts');
  FS.writeFile('/fonts/fonts.conf', '<?xml version="1.0"?><fontconfig><dir>/fonts</dir></fontconfig>');
  for (const f of fontes) FS.writeFile('/fonts/' + f.nome, await baixar(f.url));
  for (const a of arquivos || []) FS.writeFile('/' + a.nome, await baixar(a.url));
  FS.writeFile('/in.scad', scad);

  const args = ['/in.scad', '--backend=manifold', '--enable=textmetrics', '--export-format=binstl'];
  for (const [k, v] of Object.entries(defs)) args.push('-D', `${k}=${literal(v)}`);
  if (parte) args.push('-D', `part=${literal(parte)}`);
  args.push('-o', '/out.stl');

  let codigo;
  try {
    codigo = inst.callMain(args);
  } catch (e) {
    codigo = -1;
    log.push(String(e));
  }
  let stl = null;
  try {
    stl = FS.readFile('/out.stl');
  } catch {}
  if (codigo !== 0 || !stl || stl.length < 84) {
    const erro = log.filter((l) => /ERROR|WARNING/.test(l)).join('\n') || log.slice(-4).join('\n');
    throw new Error(erro || 'O modelo não pôde ser gerado.');
  }
  return stl.buffer.slice(stl.byteOffset, stl.byteOffset + stl.byteLength);
}

self.onmessage = async (e) => {
  const { id, tarefa } = e.data;
  try {
    const partes = [];
    for (const parte of tarefa.partes) partes.push(await gerar({ ...tarefa, parte }));
    self.postMessage({ id, ok: true, partes }, partes);
  } catch (err) {
    self.postMessage({ id, ok: false, erro: String(err.message || err) });
  }
};
