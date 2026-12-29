// Pequenos utilitários de interface.
export const h = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const icone = {
  whats: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="M3.500 20.500l1.300-4.600A8.500 8.500 0 1 1 8.200 19.300z"/><path fill="currentColor" d="M9.200 7.600c-.3 0-.6.100-.8.400-.4.500-.8 1.100-.8 2 0 1.800 1.700 3.900 3.300 5 1.500 1 2.900 1.400 3.700 1.400.900 0 1.700-.500 2-1.200.2-.5.200-.900.100-1.100l-2.100-1.100c-.2-.1-.500 0-.6.200l-.7.9c-.2.2-.4.2-.6.100-.900-.4-2.100-1.400-2.700-2.500-.1-.2-.1-.4.100-.6l.6-.7c.1-.2.2-.4.100-.600l-.9-2c-.1-.2-.3-.200-.700-.200z"/></svg>',
  seta: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="M5 12h14m-6-6 6 6-6 6"/></svg>',
  voltar: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="M19 12H5m6 6-6-6 6-6"/></svg>',
  cubo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="M12 3 20 7.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9"/></svg>',
};

