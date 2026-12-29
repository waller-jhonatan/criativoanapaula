// Pequenos utilitários de interface.
export const h = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const traco = (d, extra = '') => `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="${d}"/>${extra}</svg>`;

export const icone = {
  whats: traco('M3.5 20.5l1.3-4.6A8.5 8.5 0 1 1 8.2 19.3z', '<path fill="currentColor" d="M9.2 7.6c-.3 0-.6.1-.8.4-.4.5-.8 1.1-.8 2 0 1.8 1.7 3.9 3.3 5 1.5 1 2.9 1.4 3.7 1.4.9 0 1.7-.5 2-1.2.2-.5.2-.9.1-1.1l-2.1-1.1c-.2-.1-.5 0-.6.2l-.7.9c-.2.2-.4.2-.6.1-.9-.4-2.1-1.4-2.7-2.5-.1-.2-.1-.4.1-.6l.6-.7c.1-.2.2-.4.1-.6l-.9-2c-.1-.2-.3-.2-.7-.2z"/>'),
  seta: traco('M5 12h14m-6-6 6 6-6 6'),
  voltar: traco('M19 12H5m6 6-6-6 6-6'),
  cubo: traco('M12 3 20 7.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9'),
  inicio: traco('M4 11.5 12 4l8 7.5V20h-5.5v-5h-5v5H4z'),
  coracao: traco('M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.3 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z'),
  grade: traco('M4.5 4.5h6v6h-6zM13.5 4.5h6v6h-6zM4.5 13.5h6v6h-6zM13.5 13.5h6v6h-6z'),
  info: traco('M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5.5M12 7.6v.1'),
  busca: traco('M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM20 20l-4.8-4.8'),
  sol: traco('M12 16.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4'),
  lua: traco('M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z'),
  pincel: traco('M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19zM14 7l3 3'),
};
