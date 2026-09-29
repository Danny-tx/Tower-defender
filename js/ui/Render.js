import { Cola } from '../estructuras/Cola.js';
import { TOTAL_PASOS_CAMINO } from '../motor/Enemigo.js';
import { claveEnemigo, COLOR_MUNICION, sprite } from './Sprites.js';

/** @typedef {import('../motor/Juego.js').Juego} Juego */
/** @typedef {import('../motor/Defensa.js').Defensa} Defensa */
/** @typedef {import('../motor/Enemigo.js').Enemigo} Enemigo */

/**
 * @typedef {object} Vista
 * @property {Juego} juego
 * @property {number} progreso 0..1 dentro del turno actual (para interpolar)
 * @property {Defensa | null} seleccion
 * @property {number | null} pasoResaltado
 * @property {{ clave: string, rango: number } | null} fantasma defensa que se está colocando
 * @property {boolean} pausa
 * @property {number} ahora ms (performance.now)
 */

/**
 * @typedef {object} Efecto
 * @property {'texto' | 'banner' | 'flash' | 'puff' | 'llegada'} tipo
 * @property {number} x
 * @property {number} y
 * @property {string} texto
 * @property {string} color
 * @property {number} inicio
 * @property {number} duracion
 * @property {number} [tam] tamaño de letra (banner)
 */

/** Dibujo del mapa en Canvas 2D con sprites pixel art. */

const C = 32; // tamaño lógico de una casilla
const COLS = 10;
const FILAS = 9;
const ANCHO = COLS * C;
const ALTO = FILAS * C;
const ESCALA = 3; // resolución interna: cada píxel del sprite = 3x3 px reales
const FUENTE = '"Press Start 2P", monospace';

/** @typedef {readonly [number, number]} Casilla (col, fila) */

/** Casilla de cada paso del camino (0..20), en forma de serpiente. @type {readonly Casilla[]} */
const PASOS = [
  [1, 1], [2, 1], [3, 1], [4, 1], [5, 1], [6, 1], [7, 1], [8, 1],
  [8, 2], [8, 3],
  [8, 4], [7, 4], [6, 4], [5, 4], [4, 4], [3, 4], [2, 4], [1, 4],
  [1, 5], [1, 6], [1, 7],
];

/** Casilla de pasto junto a cada paso, donde se paran las defensas. @type {readonly Casilla[]} */
const RANURAS = [
  [1, 0], [2, 0], [3, 0], [4, 0], [5, 0], [6, 0], [7, 0], [8, 0],
  [9, 2], [9, 3],
  [9, 4], [7, 3], [6, 3], [5, 3], [4, 3], [3, 3], [2, 3], [1, 3],
  [0, 5], [0, 6], [0, 7],
];

/** Hitos ambateños del camino. */
const HITOS = [
  { paso: 0, nombre: 'FICOA', sprite: 'hito-ficoa', celda: [0, 1], color: '#4f8a3a' },
  { paso: 5, nombre: 'CATEDRAL', sprite: 'hito-catedral', celda: [6, 2], color: '#7d7d8c' },
  { paso: 10, nombre: 'RELOJ', sprite: 'hito-reloj', celda: [8, 5], color: '#b7892f' },
  { paso: 15, nombre: 'UTA', sprite: 'hito-uta', celda: [3, 5], color: '#b83227' },
  { paso: 20, nombre: 'GUAYTAMBOS', sprite: 'hito-guaytambos', celda: [2, 7], color: '#d9366f' },
];

/** Árboles del Campo de Guaytambos. @type {readonly Casilla[]} */
const ARBOLES = [[4, 8], [5, 7], [6, 8], [7, 7], [8, 8], [9, 7], [7, 6], [9, 6], [3, 8], [5, 5]];

/** Efectos visuales activos (textos flotantes, banners, destellos). @type {Cola<Efecto>} */
let efectos = new Cola();

/** Fondo estático pre-dibujado (pasto, camino, hitos, árboles). @type {HTMLCanvasElement | null} */
let fondo = null;

/**
 * @param {HTMLCanvasElement} lienzo
 * @returns {CanvasRenderingContext2D}
 */
export function prepararLienzo(lienzo) {
  lienzo.width = ANCHO * ESCALA;
  lienzo.height = ALTO * ESCALA;
  const ctx = /** @type {CanvasRenderingContext2D} */ (lienzo.getContext('2d'));
  ctx.setTransform(ESCALA, 0, 0, ESCALA, 0, 0);
  ctx.imageSmoothingEnabled = false;
  return ctx;
}

/** Vuelve a pintar el fondo (llamar cuando terminan de cargar sprites y fuentes). */
export function invalidarFondo() {
  fondo = null;
}

/**
 * Convierte un clic en el canvas al paso del camino (casilla del camino o su ranura).
 * @param {HTMLCanvasElement} lienzo
 * @param {number} x clientX
 * @param {number} y clientY
 * @returns {number | null}
 */
export function pasoEnPunto(lienzo, x, y) {
  const r = lienzo.getBoundingClientRect();
  const col = Math.floor((((x - r.left) / r.width) * ANCHO) / C);
  const fila = Math.floor((((y - r.top) / r.height) * ALTO) / C);
  for (let i = 0; i <= TOTAL_PASOS_CAMINO; i++) {
    if ((PASOS[i][0] === col && PASOS[i][1] === fila) || (RANURAS[i][0] === col && RANURAS[i][1] === fila)) {
      return i;
    }
  }
  return null;
}

/**
 * Crea los efectos del turno recién jugado (puntos, daño recibido, oleada nueva).
 * @param {Juego} juego
 * @param {number} ahora
 */
export function registrarEfectos(juego, ahora) {
  for (const baja of juego.getBajas()) {
    const [x, y] = centroPaso(baja.enemigo.getPosicion());
    efectos.encolar({ tipo: 'puff', x, y, texto: '', color: '#fff3a0', inicio: ahora + 250, duracion: 450 });
    efectos.encolar({ tipo: 'texto', x, y: y - 10, texto: '+' + baja.puntos, color: '#ffd166', inicio: ahora + 250, duracion: 1300 });
  }
  for (const llegada of juego.getLlegadas()) {
    const [x, y] = centroPaso(TOTAL_PASOS_CAMINO);
    efectos.encolar({ tipo: 'llegada', x, y, texto: claveEnemigo(llegada.enemigo.getNombre()), color: '', inicio: ahora, duracion: 2200 });
    efectos.encolar({ tipo: 'texto', x, y: y - 12, texto: '-' + llegada.danio, color: '#ff5a5a', inicio: ahora, duracion: 1400 });
    efectos.encolar({ tipo: 'flash', x: 0, y: 0, texto: '', color: '#e84a4a', inicio: ahora, duracion: 450 });
  }
  if (juego.huboOleadaNueva()) {
    const texto = `OLEADA ${juego.jugador.getOleadaActual()}`;
    efectos.encolar({ tipo: 'banner', x: ANCHO / 2, y: ALTO / 2, texto, color: '#f7a8c4', inicio: ahora + 300, duracion: 1800 });
  }
}

/**
 * Anuncio final cuando se pierden los Guaytambos (antes de la pantalla de Game Over).
 * @param {number} ahora
 */
export function anunciarDerrota(ahora) {
  efectos.encolar({ tipo: 'banner', x: ANCHO / 2, y: ALTO / 2, texto: '¡SE PERDIERON LOS GUAYTAMBOS!', color: '#e84a4a', inicio: ahora + 500, duracion: 2000, tam: 8 });
}

export function limpiarEfectos() {
  efectos = new Cola();
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {Vista} v
 */
export function dibujar(ctx, v) {
  if (fondo === null) fondo = pintarFondo();
  ctx.drawImage(fondo, 0, 0, ANCHO, ALTO);
  dibujarResaltados(ctx, v);
  dibujarDefensas(ctx, v);
  dibujarEnemigos(ctx, v);
  dibujarDisparos(ctx, v);
  dibujarEfectos(ctx, v.ahora);
  dibujarAvisos(ctx, v);
}

// ------------------------------------------------------------------ utilidades

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {string} color
 * @param {number} x
 * @param {number} y
 * @param {number} w
 * @param {number} h
 */
function rect(ctx, color, x, y, w, h) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}

/**
 * Texto con contorno oscuro (legible sobre cualquier fondo).
 * @param {CanvasRenderingContext2D} ctx
 * @param {string} texto
 * @param {number} x
 * @param {number} y
 * @param {number} tam
 * @param {string} color
 */
function textoPixel(ctx, texto, x, y, tam, color) {
  ctx.font = `${tam}px ${FUENTE}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#1b1210';
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]]) ctx.fillText(texto, x + dx * 0.7, y + dy * 0.7);
  ctx.fillStyle = color;
  ctx.fillText(texto, x, y);
}

/**
 * Centro en píxeles de una posición (fraccionaria) del camino.
 * @param {number} pos
 * @returns {[number, number]}
 */
function centroPaso(pos) {
  const p = Math.max(0, Math.min(TOTAL_PASOS_CAMINO, pos));
  const i = Math.floor(p);
  const j = Math.min(TOTAL_PASOS_CAMINO, i + 1);
  const t = p - i;
  const x = (PASOS[i][0] + (PASOS[j][0] - PASOS[i][0]) * t) * C + C / 2;
  const y = (PASOS[i][1] + (PASOS[j][1] - PASOS[i][1]) * t) * C + C / 2;
  return [x, y];
}

/** @param {number} t */
function suavizar(t) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

/**
 * @param {Enemigo} e
 * @param {number} progreso
 */
function posicionAnimada(e, progreso) {
  const a = e.getPosicionAnterior();
  return a + (e.getPosicion() - a) * suavizar(Math.min(1, progreso * 1.4));
}

/** @param {number} p */
function pasoValido(p) {
  return Math.max(0, Math.min(TOTAL_PASOS_CAMINO, p));
}

// ------------------------------------------------------------------ fondo

/** @returns {HTMLCanvasElement} */
function pintarFondo() {
  const lienzo = document.createElement('canvas');
  lienzo.width = ANCHO * ESCALA;
  lienzo.height = ALTO * ESCALA;
  const ctx = /** @type {CanvasRenderingContext2D} */ (lienzo.getContext('2d'));
  ctx.setTransform(ESCALA, 0, 0, ESCALA, 0, 0);
  ctx.imageSmoothingEnabled = false;

  // pasto con matas y florcitas (patrón fijo por casilla)
  for (let f = 0; f < FILAS; f++) {
    for (let c = 0; c < COLS; c++) {
      const x = c * C;
      const y = f * C;
      rect(ctx, (c + f) % 2 === 0 ? '#6aa84f' : '#64a249', x, y, C, C);
      const h = (c * 7 + f * 13) % 11;
      rect(ctx, '#57913f', x + 4 + h, y + 6 + (h % 5), 2, 2);
      rect(ctx, '#57913f', x + 5 + h, y + 5 + (h % 5), 1, 1);
      rect(ctx, '#57913f', x + 20 - h, y + 22 - (h % 4), 2, 2);
      if (h % 3 === 0) {
        rect(ctx, '#f7a8c4', x + 24 - h, y + 12, 2, 2);
        rect(ctx, '#fff3a0', x + 25 - h, y + 13, 1, 1);
      }
      if (h % 4 === 1) rect(ctx, '#fff3a0', x + 8 + h, y + 26, 2, 2);
    }
  }

  // camino de tierra (los hitos son plazas de piedra)
  for (let i = 0; i <= TOTAL_PASOS_CAMINO; i++) {
    const [c, f] = PASOS[i];
    const x = c * C;
    const y = f * C;
    const esHito = i % 5 === 0;
    rect(ctx, esHito ? '#a09785' : '#b8935a', x, y, C, C);
    rect(ctx, esHito ? '#cfc6b4' : '#d9b77e', x + 1, y + 1, C - 2, C - 3);
    if (esHito) {
      for (let k = 0; k < 4; k++) rect(ctx, '#bdb3a0', x + 1, y + 8 * k + 7, C - 2, 1);
      for (let k = 0; k < 4; k++) rect(ctx, '#bdb3a0', x + 8 * k + ((k * 5) % 7), y + 1, 1, C - 3);
    } else {
      rect(ctx, '#c9a66d', x + 5, y + 7, 3, 2);
      rect(ctx, '#e6c996', x + 20, y + 18, 4, 2);
      rect(ctx, '#c9a66d', x + 13, y + 24, 2, 2);
      rect(ctx, '#e6c996', x + 24, y + 6, 2, 1);
    }
    ctx.font = `5px ${FUENTE}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = esHito ? '#5f5f6b' : '#8a6038';
    ctx.fillText(String(i), x + 2, y + 2);
  }

  // árboles del campo y los hitos
  for (const [c, f] of ARBOLES) {
    const img = sprite('guaytambo');
    if (img) ctx.drawImage(img, c * C + 4, f * C + 4);
  }
  for (const hito of HITOS) {
    const x = hito.celda[0] * C;
    const y = hito.celda[1] * C;
    const img = sprite(hito.sprite);
    if (img) ctx.drawImage(img, x, y);
    // letrero
    ctx.font = `5px ${FUENTE}`;
    const ancho = Math.ceil(ctx.measureText(hito.nombre).width) + 6;
    const cx = Math.max(ancho / 2 + 1, Math.min(ANCHO - ancho / 2 - 1, x + C / 2));
    const cy = y + C - 3;
    rect(ctx, '#1b1210', cx - ancho / 2 - 1, cy - 5, ancho + 2, 10);
    rect(ctx, hito.color, cx - ancho / 2, cy - 4, ancho, 8);
    ctx.fillStyle = '#fff8e8';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(hito.nombre, cx, cy + 0.5);
  }
  return lienzo;
}

// ------------------------------------------------------------------ resaltados

/**
 * Rango de la defensa seleccionada, casilla bajo el puntero y vista previa al colocar.
 * @param {CanvasRenderingContext2D} ctx
 * @param {Vista} v
 */
function dibujarResaltados(ctx, v) {
  /** @param {number} centro @param {number} rango @param {string} color */
  const pintarRango = (centro, rango, color) => {
    for (let i = 0; i <= TOTAL_PASOS_CAMINO; i++) {
      if (Math.abs(i - centro) <= rango) {
        ctx.fillStyle = color;
        ctx.fillRect(PASOS[i][0] * C + 1, PASOS[i][1] * C + 1, C - 2, C - 3);
      }
    }
  };
  if (v.seleccion) pintarRango(v.seleccion.getPosicionEnCamino(), v.seleccion.getRango(), 'rgba(255, 214, 90, 0.35)');
  if (v.pasoResaltado === null) return;
  if (v.fantasma) pintarRango(v.pasoResaltado, v.fantasma.rango, 'rgba(143, 211, 255, 0.4)');
  const parpadeo = Math.floor(v.ahora / 300) % 2 === 0 ? '#ffffff' : '#fff3a0';
  ctx.strokeStyle = parpadeo;
  ctx.lineWidth = 1;
  for (const [c, f] of [PASOS[v.pasoResaltado], RANURAS[v.pasoResaltado]]) {
    ctx.strokeRect(c * C + 1.5, f * C + 1.5, C - 3, C - 3);
  }
  if (v.fantasma) {
    const img = sprite('defensa-' + v.fantasma.clave);
    const [c, f] = RANURAS[v.pasoResaltado];
    if (img) {
      ctx.globalAlpha = 0.6;
      ctx.drawImage(img, c * C + 8, f * C + 8);
      ctx.globalAlpha = 1;
    }
  }
}

// ------------------------------------------------------------------ defensas

/**
 * Posición de una defensa dentro de su ranura (hasta 4 visibles por ranura).
 * @param {number} paso
 * @param {number} indice
 * @returns {[number, number]}
 */
function posicionDefensa(paso, indice) {
  const [c, f] = RANURAS[pasoValido(paso)];
  const k = indice % 4;
  return [c * C + (k % 2) * 16, f * C + 1 + Math.floor(k / 2) * 14];
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {Vista} v
 */
function dibujarDefensas(ctx, v) {
  const porRanura = new Array(TOTAL_PASOS_CAMINO + 1).fill(0);
  let esTope = true;
  for (const d of v.juego.defensas) {
    const p = pasoValido(d.getPosicionEnCamino());
    const [x, y0] = posicionDefensa(p, porRanura[p]++);
    const saltito = d === v.seleccion && Math.floor(v.ahora / 250) % 2 === 0 ? 1 : 0;
    const y = y0 - saltito;
    rect(ctx, 'rgba(0,0,0,0.28)', x + 3, y0 + 15, 10, 2);
    const img = sprite('defensa-' + d.getTipo().clave);
    if (img) ctx.drawImage(img, x, y);
    else rect(ctx, '#c0392b', x + 3, y + 2, 10, 13);

    // nivel: puntitos del color de la rama
    const nivel = d.getNivelActual();
    const colorRama = nivel.getRama() === 'RAPIDA' ? '#8fd3ff' : nivel.getRama() === 'DOBLE' ? '#ff8a3d' : '#f1c40f';
    for (let i = 0; i < nivel.getNumeroNivel(); i++) {
      rect(ctx, '#1b1210', x + 2 + i * 3, y0 + 13, 3, 3);
      rect(ctx, colorRama, x + 2.5 + i * 3, y0 + 13.5, 2, 2);
    }
    if (d === v.seleccion) {
      ctx.strokeStyle = '#f1c40f';
      ctx.lineWidth = 1;
      ctx.strokeRect(x - 0.5, y - 0.5, 17, 17);
    }
    if (esTope) {
      // flecha del tope de la Pila
      const dy = Math.floor(v.ahora / 400) % 2;
      rect(ctx, '#1b1210', x + 5, y - 7 + dy, 6, 1);
      rect(ctx, '#ffffff', x + 5, y - 6 + dy, 6, 2);
      rect(ctx, '#ffffff', x + 6, y - 4 + dy, 4, 1);
      rect(ctx, '#ffffff', x + 7, y - 3 + dy, 2, 1);
      esTope = false;
    }
  }
}

// ------------------------------------------------------------------ enemigos

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {Vista} v
 */
function dibujarEnemigos(ctx, v) {
  // La Cola nunca deja que alguien adelante al de enfrente, pero sí que lo
  // alcance: varios pueden compartir el mismo paso. Se dibujan en fila, cada
  // uno un poco más atrás que el anterior, para que se vea el orden FIFO.
  const porPaso = new Array(TOTAL_PASOS_CAMINO + 1).fill(0);
  let k = 0;
  for (const e of v.juego.getColaEnemigos()) {
    const pos = posicionAnimada(e, v.progreso);
    const n = porPaso[Math.min(TOTAL_PASOS_CAMINO, Math.round(pos))]++;
    const atras = Math.min(n, 3) * 0.32;
    const [xSig0] = centroPaso(pos + 0.5);
    const [x0] = centroPaso(pos);
    let [x, y] = centroPaso(Math.max(0, pos - atras));
    if (pos - atras < 0 || n > 3) {
      // en la salida (paso 0) o si hay muchos juntos: fila escalonada
      x += (((n % 4) - 1.5) * 7);
      y += ((Math.floor(n / 4) % 3) - 1) * 7;
    }
    dibujarEnemigo(ctx, e, x, y, xSig0 < x0 - 0.1, v.ahora, k++);
  }
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {Enemigo} e
 * @param {number} cx
 * @param {number} cy
 * @param {boolean} mirarIzquierda
 * @param {number} ahora
 * @param {number} indice
 */
function dibujarEnemigo(ctx, e, cx, cy, mirarIzquierda, ahora, indice) {
  const cat = e.getCategoria().nombre;
  const salto = Math.floor(ahora / 200 + indice) % 2;
  const x = Math.round(cx - 8);
  const y = Math.round(cy - 9) - salto;
  rect(ctx, 'rgba(0,0,0,0.28)', x + 3, Math.round(cy - 9) + 15, 10, 2);

  if (cat === 'ELITE') {
    // aura pulsante de los jefes
    const radio = 10 + (Math.floor(ahora / 150) % 3);
    ctx.strokeStyle = e.getNombre().includes('Helada') ? 'rgba(143, 211, 255, 0.8)' : 'rgba(255, 107, 61, 0.8)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(x + 8, y + 8, radio, 0, Math.PI * 2);
    ctx.stroke();
  }

  const img = sprite(claveEnemigo(e.getNombre()));
  if (img) {
    if (mirarIzquierda) {
      ctx.save();
      ctx.translate(x + 16, y);
      ctx.scale(-1, 1);
      ctx.drawImage(img, 0, 0);
      ctx.restore();
    } else {
      ctx.drawImage(img, x, y);
    }
  } else {
    rect(ctx, '#7d3c98', x + 3, y + 3, 10, 10);
  }

  if (e.estaRalentizado()) {
    // gotitas de helado (ralentizado)
    for (const [dx, dy] of [[0, 2], [14, 5], [3, 13]]) {
      rect(ctx, '#ffffff', x + dx, y + dy, 2, 2);
      rect(ctx, '#b07cd8', x + dx + 1, y + dy + 1, 1, 1);
    }
  }

  // barra de vida
  const frac = Math.max(0, e.getVidaActual() / e.getVidaBase());
  rect(ctx, '#1b1210', x + 1, y - 3, 14, 3);
  rect(ctx, '#5a1d1d', x + 2, y - 2, 12, 1);
  rect(ctx, frac > 0.5 ? '#6ee06e' : frac > 0.25 ? '#f1c40f' : '#e84a4a', x + 2, y - 2, Math.max(1, Math.round(12 * frac)), 1);
}

// ------------------------------------------------------------------ disparos

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {Vista} v
 */
function dibujarDisparos(ctx, v) {
  const duracion = 0.45;
  if (v.progreso > duracion) return;
  const t = v.progreso / duracion;
  for (const ev of v.juego.getDisparos()) {
    const p = pasoValido(ev.defensa.getPosicionEnCamino());
    // índice de la defensa dentro de su ranura (mismo orden que dibujarDefensas)
    let indice = 0;
    for (const d of v.juego.defensas) {
      if (d === ev.defensa) break;
      if (pasoValido(d.getPosicionEnCamino()) === p) indice++;
    }
    const [xd, yd] = posicionDefensa(p, indice);
    const x0 = xd + 8;
    const y0 = yd + 6;
    const [x1, y1] = centroPaso(posicionAnimada(ev.objetivo, v.progreso));
    const px = x0 + (x1 - x0) * t;
    const py = y0 + (y1 - y0) * t - Math.sin(t * Math.PI) * 10; // pequeña parábola
    const img = sprite('municion-' + ev.municion.getTipo().clave);
    if (img) ctx.drawImage(img, Math.round(px - 4), Math.round(py - 4));
    else rect(ctx, COLOR_MUNICION[ev.municion.getTipo().clave], px - 2, py - 2, 4, 4);

    if (t > 0.82) {
      // impacto
      const color = COLOR_MUNICION[ev.municion.getTipo().clave];
      const r = ev.municion.esDeArea() ? 4 + (t - 0.82) * 80 : 3 + (t - 0.82) * 20;
      for (let a = 0; a < 8; a++) {
        const ang = (a * Math.PI) / 4;
        rect(ctx, color, x1 + Math.cos(ang) * r - 1, y1 + Math.sin(ang) * r - 1, 2, 2);
      }
    }
  }
}

// ------------------------------------------------------------------ efectos y avisos

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} ahora
 */
function dibujarEfectos(ctx, ahora) {
  for (const ef of efectos) {
    const t = (ahora - ef.inicio) / ef.duracion;
    if (t < 0 || t > 1) continue;
    if (ef.tipo === 'texto') {
      ctx.globalAlpha = t > 0.7 ? (1 - t) / 0.3 : 1;
      textoPixel(ctx, ef.texto, ef.x, ef.y - t * 14, 7, ef.color);
    } else if (ef.tipo === 'puff') {
      ctx.globalAlpha = 1 - t;
      for (let a = 0; a < 10; a++) {
        const ang = (a * Math.PI) / 5;
        const r = 3 + t * 12;
        rect(ctx, a % 2 ? '#ffffff' : ef.color, ef.x + Math.cos(ang) * r - 1.5, ef.y + Math.sin(ang) * r - 1.5, 3, 3);
      }
    } else if (ef.tipo === 'llegada') {
      // el enemigo que llegó salta sobre el campo y se desvanece
      const img = sprite(ef.texto);
      ctx.globalAlpha = t > 0.75 ? (1 - t) / 0.25 : 1;
      const salto = Math.abs(Math.sin(t * Math.PI * 4)) * 6;
      if (img) ctx.drawImage(img, Math.round(ef.x - 8), Math.round(ef.y - 12 - salto));
      rect(ctx, '#e84a4a', ef.x - 9, ef.y + 6, 18, 2);
    } else if (ef.tipo === 'flash') {
      ctx.globalAlpha = 0.35 * (1 - t);
      rect(ctx, ef.color, 0, 0, ANCHO, ALTO);
    } else if (ef.tipo === 'banner') {
      const entrada = Math.min(1, t * 6);
      ctx.globalAlpha = t > 0.8 ? (1 - t) / 0.2 : 1;
      rect(ctx, 'rgba(27, 18, 16, 0.75)', 0, ef.y - 14, ANCHO, 28);
      rect(ctx, ef.color, 0, ef.y - 14, ANCHO, 2);
      rect(ctx, ef.color, 0, ef.y + 12, ANCHO, 2);
      textoPixel(ctx, ef.texto, ef.x - (1 - entrada) * 80, ef.y, ef.tam ?? 14, '#fff3a0');
    }
    ctx.globalAlpha = 1;
  }
  efectos.extraerCoincidencias((ef) => ahora - ef.inicio > ef.duracion);
}

/**
 * Avisos sobre el mapa: preparación inicial y pausa.
 * @param {CanvasRenderingContext2D} ctx
 * @param {Vista} v
 */
function dibujarAvisos(ctx, v) {
  if (!v.pausa) return;
  const inicio = v.juego.getTurno() === 0;
  const titulo = inicio ? '¡PREPARA TUS DEFENSAS!' : 'EN PAUSA';
  const sub = inicio ? 'Elige una defensa y toca el camino' : 'Pulsa Jugar para continuar';
  const y = inicio ? ALTO - 34 : 16;
  rect(ctx, 'rgba(27, 18, 16, 0.78)', 0, y - 12, ANCHO, 26);
  textoPixel(ctx, titulo, ANCHO / 2, y - 3, 8, '#fff3a0');
  textoPixel(ctx, sub, ANCHO / 2, y + 7, 5, '#f6e7c8');
}
