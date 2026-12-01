/**
 * Escapa un texto para insertarlo en HTML.
 * @param {string} texto
 */
export function esc(texto) {
  return texto.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}
