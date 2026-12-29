// Vista 360°: arrastar gira a peça trocando o quadro da folha de imagens.
// Funciona por delegação — basta existir um elemento .giro na página.
function mostrar(el, q) {
  const n = +el.dataset.quadros, c = +el.dataset.colunas;
  q = ((Math.round(q) % n) + n) % n;
  el.dataset.quadro = q;
  el.style.setProperty('--qx', q % c);
  el.style.setProperty('--qy', Math.floor(q / c));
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
  if (calmo.matches || document.hidden) return;
  document.querySelectorAll('.palco .giro:not([data-mexeu])').forEach((el) => mostrar(el, +el.dataset.quadro + 1));
}, 130);
