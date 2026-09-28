/** Carga de los sprites pixel art (PNG en assets/sprites) y colores del tema. */

const BASE = 'assets/sprites/';

const NOMBRES = [
  'defensa-vendedora', 'defensa-panadero', 'defensa-helados',
  'mirlo-comefruta', 'hormiga-arriera', 'pulgon-del-durazno', 'mosca-de-la-fruta', 'conejo-silvestre', 'cuy-escapado',
  'torcaza-hambrienta', 'polilla-oriental-del-durazno', 'oidio-ceniza-del-durazno', 'cloca-hoja-enrollada',
  'tuza', 'raposa', 'viento-de-agosto',
  'monilia-pudricion-del-fruto', 'chivo-trepador', 'granizada', 'ceniza-del-tungurahua', 'vaca-suelta',
  'helada', 'sequia',
  'municion-normal', 'municion-helado', 'municion-perforante', 'municion-explosiva',
  'icono-vida', 'icono-flor', 'icono-oleada', 'icono-eliminados', 'icono-turno',
  'guaytambo', 'hito-ficoa', 'hito-catedral', 'hito-reloj', 'hito-uta', 'hito-guaytambos',
];

/** @type {Record<string, HTMLImageElement>} */
const cargados = {};

/** @type {Record<import('../motor/TipoMunicion.js').ClaveMunicion, string>} */
export const COLOR_MUNICION = {
  normal: '#f1c40f',
  helado: '#b07cd8',
  perforante: '#8fd16f',
  explosiva: '#ff6b3d',
};

/**
 * Precarga todos los sprites; si alguno falta, el dibujo usa formas simples.
 * @returns {Promise<void>}
 */
export async function precargarSprites() {
  await Promise.all(
    NOMBRES.map(
      (nombre) =>
        new Promise((listo) => {
          const img = new Image();
          img.onload = () => {
            cargados[nombre] = img;
            listo(undefined);
          };
          img.onerror = () => listo(undefined);
          img.src = rutaSprite(nombre);
        }),
    ),
  );
}

/**
 * @param {string} nombre
 * @returns {HTMLImageElement | null}
 */
export function sprite(nombre) {
  return cargados[nombre] ?? null;
}

/**
 * Ruta relativa del PNG (para usar en <img>).
 * @param {string} nombre
 */
export function rutaSprite(nombre) {
  return BASE + nombre + '.png';
}

/**
 * Nombre del sprite de un enemigo a partir de su nombre ("Mirlo comefruta" -> "mirlo-comefruta").
 * @param {string} nombreEnemigo
 */
export function claveEnemigo(nombreEnemigo) {
  return nombreEnemigo
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}
