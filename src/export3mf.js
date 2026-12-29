// Monta um .3mf no formato de projeto do Bambu Studio: um objeto com uma peça
// por cor, cada peça já atribuída a um filamento (1 = base, 2 = letras...).
// Outros fatiadores (Orca, Prusa) abrem o mesmo arquivo como objeto de várias peças.
import { zipSync, strToU8 } from 'fflate';

const esc = (s) => String(s).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
const XML = '<?xml version="1.0" encoding="UTF-8"?>\n';
const NS = 'xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02" xmlns:BambuStudio="http://schemas.bambulab.com/package/2021" xmlns:p="http://schemas.microsoft.com/3dmanufacturing/production/2015/06" requiredextensions="p"';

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

/** partes: [{ rotulo, cor: '#RRGGBB', posicoes: Float32Array }] — a ordem define o filamento (1, 2, ...). */
export function criar3MF(partes, titulo) {
  const uuid = () => crypto.randomUUID();
  const idConjunto = partes.length + 1;

  // 1) malhas: um objeto por peça, num arquivo próprio (como o Bambu Studio grava)
  const o = [XML + `<model unit="millimeter" xml:lang="en-US" ${NS}>`, ' <metadata name="BambuStudio:3mfVersion">1</metadata>', ' <resources>'];
  const faces = [];
  partes.forEach((p, i) => {
    const { vertices, tri } = soldar(p.posicoes);
    let n = 0;
    o.push(`  <object id="${i + 1}" p:UUID="${uuid()}" type="model"><mesh><vertices>`);
    for (let v = 0; v < vertices.length; v += 3) o.push(`<vertex x="${vertices[v]}" y="${vertices[v + 1]}" z="${vertices[v + 2]}"/>`);
    o.push('</vertices><triangles>');
    for (let t = 0; t < tri.length; t += 3) {
      if (tri[t] === tri[t + 1] || tri[t + 1] === tri[t + 2] || tri[t] === tri[t + 2]) continue;
      o.push(`<triangle v1="${tri[t]}" v2="${tri[t + 1]}" v3="${tri[t + 2]}"/>`);
      n++;
    }
    o.push('</triangles></mesh></object>');
    faces.push(n);
  });
  o.push(' </resources>', '</model>');

  // 2) modelo principal: o conjunto que junta as peças
  const hoje = new Date().toISOString().slice(0, 10);
  const m = [XML + `<model unit="millimeter" xml:lang="en-US" ${NS}>`,
    ' <metadata name="Application">BambuStudio-02.04.00.70</metadata>',
    ' <metadata name="BambuStudio:3mfVersion">1</metadata>',
    ` <metadata name="CreationDate">${hoje}</metadata>`,
    ` <metadata name="Title">${esc(titulo)}</metadata>`,
    ' <resources>',
    `  <object id="${idConjunto}" p:UUID="${uuid()}" type="model">`,
    '   <components>'];
  partes.forEach((_, i) => m.push(`    <component p:path="/3D/Objects/object_1.model" objectid="${i + 1}" p:UUID="${uuid()}" transform="1 0 0 0 1 0 0 0 1 0 0 0"/>`));
  m.push('   </components>', '  </object>', ' </resources>',
    ` <build p:UUID="${uuid()}">`,
    `  <item objectid="${idConjunto}" p:UUID="${uuid()}" transform="1 0 0 0 1 0 0 0 1 128 128 0" printable="1"/>`,
    ' </build>', '</model>');

  // 3) configuração do Bambu Studio: nome e filamento de cada peça
  const c = [XML + '<config>', `  <object id="${idConjunto}">`,
    `    <metadata key="name" value="${esc(titulo)}"/>`,
    '    <metadata key="extruder" value="1"/>'];
  partes.forEach((p, i) => c.push(
    `    <part id="${i + 1}" subtype="normal_part">`,
    `      <metadata key="name" value="${esc(p.rotulo)}"/>`,
    '      <metadata key="matrix" value="1 0 0 0 0 1 0 0 0 0 1 0 0 0 0 1"/>',
    `      <metadata key="extruder" value="${i + 1}"/>`,
    `      <mesh_stat face_count="${faces[i]}" edges_fixed="0" degenerate_facets="0" facets_removed="0" facets_reversed="0" backwards_edges="0"/>`,
    '    </part>'));
  c.push('  </object>', '  <plate>',
    '    <metadata key="plater_id" value="1"/>',
    '    <metadata key="plater_name" value=""/>',
    '    <metadata key="locked" value="false"/>',
    '    <model_instance>',
    `      <metadata key="object_id" value="${idConjunto}"/>`,
    '      <metadata key="instance_id" value="0"/>',
    '      <metadata key="identify_id" value="1"/>',
    '    </model_instance>', '  </plate>', '  <assemble>', '  </assemble>', '</config>');

  return zipSync({
    '[Content_Types].xml': strToU8(XML + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>'),
    '_rels/.rels': strToU8(XML + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel-1" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>'),
    '3D/3dmodel.model': strToU8(m.join('\n')),
    '3D/_rels/3dmodel.model.rels': strToU8(XML + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/Objects/object_1.model" Id="rel-1" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>'),
    '3D/Objects/object_1.model': strToU8(o.join('\n')),
    'Metadata/model_settings.config': strToU8(c.join('\n')),
  }, { level: 6 });
}
