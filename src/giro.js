// Vista 360°: arrastar gira a peça trocando o quadro da folha de imagens.
// Funciona por delegação — basta existir um elemento .giro na página.
function mostrar(el, q) {
  const n = +el.dataset.quadros, c = +el.dataset.colunas;
  q = ((Math.round(q) % n) + n) % n;
  el.dataset.quadro = q;
  el.style.setProperty('--qx', q % c);
  el.style.setProperty('--qy', Math.floor(q / c));
  if (el.dataset.cantos) texto(el, q);
}

// Nome que acompanha o giro: leva o retângulo do texto aos 4 cantos do quadro atual.
function texto(el, q) {
  const b = el.querySelector('.giro-texto'), lado = el.querySelector('i').clientWidth;
  const k = (el._cantos ||= JSON.parse(el.dataset.cantos))[q];
  if (!b || !k || !lado) return;
  el.dataset.pronto = '1';
  const d = k.map((v) => v * lado);
  // de frente o retângulo fica no sentido horário; de costas, some
  const frente = (d[2] - d[0]) * (d[7] - d[1]) - (d[3] - d[1]) * (d[6] - d[0]);
  if (frente < lado * lado * 0.0004) { b.style.visibility = 'hidden'; return; }
  const W = 364, H = 84, o = [0, 0, W, 0, W, H, 0, H];
  const A = [];
  for (let i = 0; i < 4; i++) {
    const x = o[i * 2], y = o[i * 2 + 1], u = d[i * 2], v = d[i * 2 + 1];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]);
  }
  for (let c = 0; c < 8; c++) { // eliminação de Gauss
    let p = c; for (let r = c + 1; r < 8; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    [A[c], A[p]] = [A[p], A[c]];
    for (let r = 0; r < 8; r++) if (r !== c) { const f = A[r][c] / A[c][c]; for (let j = c; j < 9; j++) A[r][j] -= f * A[c][j]; }
  }
  const h = A.map((l, i) => l[8] / l[i]);
  b.style.transform = `matrix3d(${h[0]},${h[3]},0,${h[6]},${h[1]},${h[4]},0,${h[7]},0,0,1,0,${h[2]},${h[5]},0,1)`;
  b.style.visibility = 'visible';
}

let arrasto = null;
document.addEventListener('pointerdown', (e) => {
  const el = e.target.closest?.('.giro');
  if (!el || el.closest('.cartao-foto')) return;
  arrasto = { el, x: e.clientX, q: +el.dataset.quadro, passo: Math.max(6, el.clientWidth / +el.dataset.quadros / 1.4) };
  el.classList.add('girando');
  el.dataset.mexeu = '1';
});
document.addEventListener('pointermove', (e) => {
  if (arrasto) mostrar(arrasto.el, arrasto.q - (e.clientX - arrasto.x) / arrasto.passo);
});
for (const ev of ['pointerup', 'pointercancel']) document.addEventListener(ev, () => { arrasto?.el.classList.remove('girando'); arrasto = null; });
document.addEventListener('keydown', (e) => {
  const el = e.target.closest?.('.giro');
  if (el && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { el.dataset.mexeu = '1'; mostrar(el, +el.dataset.quadro + (e.key === 'ArrowRight' ? 1 : -1)); }
});

// gira devagar sozinho até a pessoa mexer
const calmo = matchMedia('(prefers-reduced-motion: reduce)');
setInterval(() => {
  document.querySelectorAll('.giro[data-cantos]:not([data-pronto])').forEach((el) => mostrar(el, +el.dataset.quadro));
  if (calmo.matches || document.hidden) return;
  document.querySelectorAll('.palco .giro:not([data-mexeu])').forEach((el) => mostrar(el, +el.dataset.quadro + 1));
}, 130);

addEventListener('resize', () => document.querySelectorAll('.giro[data-cantos]').forEach((el) => mostrar(el, +el.dataset.quadro)));
