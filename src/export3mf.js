// Monta um arquivo .3mf com cada parte como um objeto separado e colorido —
// abre direto no Bambu Studio / OrcaSlicer / PrusaSlicer pronto para multicor.
import { zipSync, strToU8 } from 'fflate';

const esc = (s) => String(s).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));

function soldar(pos) {
  const mapa = new Map();
  const vertices = [];
  const tri = [];
  for (let i = 0; i < pos.length; i += 3) {
    const x = +pos[i].toFixed(4), y = +pos[i + 1].toFixed(4), z = +pos[i + 2].toFixed(4);
    const k = x + ',' + y + ',' + z;
    let idx = mapa.get(k);
    if (idx === undefined) { idx = vertices.length / 3; mapa.set(k, idx); vertices.push(x, y, z); }
    tri.push(idx);
  }
  return { vertices, tri };
}

/** partes: [{ rotulo, cor: '#RRGGBB', posicoes: Float32Array }] */
export function criar3MF(partes, titulo) {
  const x = [];
  x.push('<?xml version="1.0" encoding="UTF-8"?>');
  x.push('<model unit="millimeter" xml:lang="pt-BR" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">');
  x.push(`<metadata name="Title">${esc(titulo)}</metadata>`);
  x.push('<metadata name="Application">Criativo Ana Paula</metadata>');
  x.push('<resources>');
  x.push('<basematerials id="1">');
  for (const p of partes) x.push(`<base name="${esc(p.rotulo)}" displaycolor="${p.cor.toUpperCase()}FF"/>`);
  x.push('</basematerials>');
  partes.forEach((p, i) => {
    const { vertices, tri } = soldar(p.posicoes);
    x.push(`<object id="${i + 2}" type="model" name="${esc(p.rotulo)}" pid="1" pindex="${i}"><mesh><vertices>`);
    for (let v = 0; v < vertices.length; v += 3) x.push(`<vertex x="${vertices[v]}" y="${vertices[v + 1]}" z="${vertices[v + 2]}"/>`);
    x.push('</vertices><triangles>');
    for (let t = 0; t < tri.length; t += 3) {
      if (tri[t] === tri[t + 1] || tri[t + 1] === tri[t + 2] || tri[t] === tri[t + 2]) continue;
      x.push(`<triangle v1="${tri[t]}" v2="${tri[t + 1]}" v3="${tri[t + 2]}"/>`);
    }
    x.push('</triangles></mesh></object>');
  });
  const idConjunto = partes.length + 2;
  x.push(`<object id="${idConjunto}" type="model" name="${esc(titulo)}"><components>`);
  partes.forEach((_, i) => x.push(`<component objectid="${i + 2}"/>`));
  x.push('</components></object>');
  x.push('</resources>');
  x.push(`<build><item objectid="${idConjunto}"/></build>`);
  x.push('</model>');

  return zipSync({
    '[Content_Types].xml': strToU8('<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>'),
    '_rels/.rels': strToU8('<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>'),
    '3D/3dmodel.model': strToU8(x.join('\n')),
  }, { level: 6 });
}
