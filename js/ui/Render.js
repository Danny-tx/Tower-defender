import { Cola } from '../estructuras/Cola.js';
import { CALLES, Mapa, META } from '../motor/Mapa.js';
import { CELDAS, COLS, FILAS, HITOS_CELDAS, RANURAS } from './Disposicion.js';
import { claveEnemigo, COLOR_MUNICION, sprite } from './Sprites.js';

/** @typedef {import('../motor/Juego.js').Juego} Juego */
/** @typedef {import('../motor/Defensa.js').Defensa} Defensa */
/** @typedef {import('../motor/Enemigo.js').Enemigo} Enemigo */
/** @typedef {import('../motor/Mapa.js').Ruta} Ruta */
/** @typedef {import('../motor/Mapa.js').Lugar} Lugar */

/**
 * @typedef {object} Vista
 * @property {Juego} juego
 * @property {number} progreso 0..1 dentro del turno actual (para interpolar)
 * @property {Defensa | null} seleccion
 * @property {number | null} casillaResaltada
 * @property {{ clave: string, rango: number } | null} fantasma defensa que se está colocando
 * @property {boolean} pausa
 * @property {import('../motor/Mapa.js').Lugar | null} lugarResaltado recorrido del grafo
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

const C = 32; // tamaño lógico de una celda
const ANCHO = COLS * C;
const ALTO = FILAS * C;
const ESCALA = 3; // resolución interna: cada píxel del sprite = 3x3 px reales
const FUENTE = '"Press Start 2P", monospace';

/** Geometría fija del mapa (calles y casillas); las barricadas se consultan al juego. */
const MAPA = new Mapa();

/** Letrero y dibujo de cada lugar. Sin sprite propio se dibuja uno simple. */
const HITOS = /** @type {{ lugar: Lugar, nombre: string, sprite: string, color: string }[]} */ ([
  { lugar: 'ficoa', nombre: 'FICOA', sprite: 'hito-ficoa', color: '#4f8a3a' },
  { lugar: 'catedral', nombre: 'CATEDRAL', sprite: 'hito-catedral', color: '#7d7d8c' },
  { lugar: 'montalvo', nombre: 'MONTALVO', sprite: 'guaytambo', color: '#2f7f6f' },
  { lugar: 'reloj', nombre: 'RELOJ', sprite: 'hito-reloj', color: '#b7892f' },
  { lugar: 'mercado', nombre: 'MERCADO', sprite: '', color: '#c4622d' },
  { lugar: 'uta', nombre: 'UTA', sprite: 'hito-uta', color: '#b83227' },
  { lugar: 'campo', nombre: 'GUAYTAMBOS', sprite: 'hito-guaytambos', color: '#d9366f' },
]);

/** Casilla donde se rotula el número de cada ruta (una que solo recorre ella). */
const MARCAS_RUTA = /** @type {[number, import('../motor/Mapa.js').Lugar, import('../motor/Mapa.js').Lugar][]} */ ([
  [1, 'catedral', 'reloj'],
  [2, 'ficoa', 'montalvo'],
  [3, 'catedral', 'mercado'],
]);

/** Árboles de adorno en celdas libres. @type {readonly (readonly [number, number])[]} */
const ARBOLES = [[0, 0], [2, 0], [9, 0], [13, 0], [15, 1], [12, 1], [0, 8], [2, 9], [4, 10], [0, 10], [3, 7], [11, 8], [15, 3]];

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
 * Convierte un clic en el canvas a la casilla tocada (la casilla o su ranura).
 * @param {HTMLCanvasElement} lienzo
 * @param {number} x clientX
 * @param {number} y clientY
 * @returns {number | null}
 */
export function casillaEnPunto(lienzo, x, y) {
  const r = lienzo.getBoundingClientRect();
  const col = Math.floor((((x - r.left) / r.width) * ANCHO) / C);
  const fila = Math.floor((((y - r.top) / r.height) * ALTO) / C);
  /** @param {readonly [number, number]} celda */
  const es = (celda) => celda[0] === col && celda[1] === fila;
  for (let id = 0; id < CELDAS.length; id++) if (es(CELDAS[id])) return id;
  for (let id = 0; id < RANURAS.length; id++) if (es(RANURAS[id])) return id;
  return null;
}

/**
 * Crea los efectos del turno recién jugado (puntos, daño recibido, oleada nueva).
 * @param {Juego} juego
 * @param {number} ahora
 */
export function registrarEfectos(juego, ahora) {
  for (const baja of juego.getBajas()) {
    const [x, y] = centroEnRuta(/** @type {Ruta} */ (baja.enemigo.getRuta()), baja.enemigo.getPosicion());
    efectos.encolar({ tipo: 'puff', x, y, texto: '', color: '#fff3a0', inicio: ahora + 250, duracion: 450 });
    efectos.encolar({ tipo: 'texto', x, y: y - 10, texto: '+' + baja.puntos, color: '#ffd166', inicio: ahora + 250, duracion: 1300 });
  }
  for (const llegada of juego.getLlegadas()) {
    const [x, y] = centroCelda(CELDAS[MAPA.casillaDeLugar(META)]);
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
  dibujarBarricadas(ctx, v);
  dibujarResaltados(ctx, v);
  dibujarDefensas(ctx, v);
  dibujarMarcasRuta(ctx);
  dibujarEnemigos(ctx, v);
  dibujarDisparos(ctx, v);
  dibujarEfectos(ctx, v.ahora);
  if (v.lugarResaltado) dibujarVisita(ctx, v.lugarResaltado, v.ahora);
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
 * @param {readonly [number, number]} celda
 * @returns {[number, number]} centro en píxeles
 */
function centroCelda(celda) {
  return [celda[0] * C + C / 2, celda[1] * C + C / 2];
}

/**
 * Centro en píxeles de una posición (fraccionaria) dentro de una ruta.
 * @param {Ruta} ruta
 * @param {number} pos
 * @returns {[number, number]}
 */
function centroEnRuta(ruta, pos) {
  const p = Math.max(0, Math.min(ruta.pasos, pos));
  const i = Math.floor(p);
  const nodo = /** @type {NonNullable<ReturnType<Ruta['nodoDe']>>} */ (ruta.nodoDe(ruta.casillaEn(i).id));
  const [x0, y0] = centroCelda(CELDAS[nodo.dato.id]);
  const [x1, y1] = centroCelda(CELDAS[(nodo.siguiente ?? nodo).dato.id]);
  return [x0 + (x1 - x0) * (p - i), y0 + (y1 - y0) * (p - i)];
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

  // calles de tierra: primero el borde y luego el centro, uniendo casillas vecinas
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [color, ancho] of /** @type {[string, number][]} */ ([['#b8935a', 24], ['#d9b77e', 20]])) {
    ctx.strokeStyle = color;
    ctx.lineWidth = ancho;
    for (const ruta of MAPA.getRutas()) {
      ctx.beginPath();
      for (const casilla of ruta.casillas) {
        const [x, y] = centroCelda(CELDAS[casilla.id]);
        if (casilla === ruta.casillas.getCabeza()?.dato) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }
  // cada casilla se marca con unas piedritas; los lugares son plazas de piedra
  for (const casilla of MAPA.getCasillas()) {
    const x = CELDAS[casilla.id][0] * C;
    const y = CELDAS[casilla.id][1] * C;
    if (casilla.lugar !== null) {
      rect(ctx, '#a09785', x + 2, y + 2, C - 4, C - 4);
      rect(ctx, '#cfc6b4', x + 3, y + 3, C - 6, C - 7);
      for (let k = 1; k < 4; k++) rect(ctx, '#bdb3a0', x + 3, y + 7 * k + 2, C - 6, 1);
    } else {
      rect(ctx, '#c9a66d', x + 11, y + 13, 3, 2);
      rect(ctx, '#e6c996', x + 18, y + 18, 4, 2);
      rect(ctx, '#c9a66d', x + 15, y + 16, 2, 2);
    }
  }

  // árboles de adorno y los lugares con su letrero
  for (const [c, f] of ARBOLES) {
    const img = sprite('guaytambo');
    if (img) ctx.drawImage(img, c * C + 4, f * C + 4);
  }
  for (const hito of HITOS) {
    const [c, f] = HITOS_CELDAS[hito.lugar];
    const x = c * C;
    const y = f * C;
    const img = hito.sprite ? sprite(hito.sprite) : null;
    if (img) ctx.drawImage(img, x + (C - img.width) / 2, y + (C - img.height) / 2);
    else if (!hito.sprite) pintarPuesto(ctx, x, y);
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

/**
 * Puesto del Mercado Modelo: toldo a rayas sobre un mesón con fruta.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x
 * @param {number} y
 */
function pintarPuesto(ctx, x, y) {
  rect(ctx, '#5f3b1f', x + 5, y + 8, 2, 20);
  rect(ctx, '#5f3b1f', x + 25, y + 8, 2, 20);
  for (let k = 0; k < 6; k++) rect(ctx, k % 2 ? '#fff8e8' : '#d9366f', x + 4 + k * 4, y + 4, 4, 8);
  rect(ctx, '#8a6038', x + 4, y + 20, 24, 7);
  for (let k = 0; k < 5; k++) rect(ctx, k % 2 ? '#f08a5d' : '#8fd16f', x + 6 + k * 4, y + 17, 3, 3);
}

/**
 * Anillo sobre el lugar que visita el recorrido del grafo.
 * @param {CanvasRenderingContext2D} ctx
 * @param {Lugar} lugar
 * @param {number} ahora
 */
function dibujarVisita(ctx, lugar, ahora) {
  const [x, y] = centroCelda(CELDAS[MAPA.casillaDeLugar(lugar)]);
  ctx.strokeStyle = Math.floor(ahora / 150) % 2 === 0 ? '#ffffff' : '#d9366f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, 18, 0, Math.PI * 2);
  ctx.stroke();
}

// ------------------------------------------------------------------ barricadas

/**
 * Valla de madera a rayas sobre la casilla donde se cerró la calle.
 * @param {CanvasRenderingContext2D} ctx
 * @param {Vista} v
 */
function dibujarBarricadas(ctx, v) {
  for (const b of v.juego.getBarricadas()) {
    const x = CELDAS[b.casilla][0] * C;
    const y = CELDAS[b.casilla][1] * C;
    rect(ctx, 'rgba(0,0,0,0.28)', x + 4, y + 24, 24, 3);
    rect(ctx, '#3d2a1c', x + 6, y + 8, 3, 18);
    rect(ctx, '#3d2a1c', x + 23, y + 8, 3, 18);
    for (const alto of [10, 18]) {
      rect(ctx, '#1b1210', x + 3, y + alto - 1, 26, 7);
      for (let k = 0; k < 6; k++) rect(ctx, k % 2 ? '#fff8e8' : '#e84a4a', x + 4 + k * 4, y + alto, 4, 5);
    }
  }
}

// ------------------------------------------------------------------ resaltados

/**
 * Cobertura de la defensa seleccionada, casilla bajo el puntero y vista previa al colocar.
 * @param {CanvasRenderingContext2D} ctx
 * @param {Vista} v
 */
function dibujarResaltados(ctx, v) {
  /** @param {number} centro @param {number} rango @param {string} color */
  const pintarCobertura = (centro, rango, color) => {
    for (const id of v.juego.mapa.casillasCubiertas(centro, rango)) {
      ctx.fillStyle = color;
      ctx.fillRect(CELDAS[id][0] * C + 5, CELDAS[id][1] * C + 5, C - 10, C - 10);
    }
  };
  if (v.seleccion) pintarCobertura(v.seleccion.getCasilla(), v.seleccion.getRango(), 'rgba(255, 214, 90, 0.55)');
  if (v.casillaResaltada === null) return;
  if (v.fantasma) pintarCobertura(v.casillaResaltada, v.fantasma.rango, 'rgba(143, 211, 255, 0.6)');
  const parpadeo = Math.floor(v.ahora / 300) % 2 === 0 ? '#ffffff' : '#fff3a0';
  ctx.strokeStyle = parpadeo;
  ctx.lineWidth = 1;
  for (const [c, f] of [CELDAS[v.casillaResaltada], RANURAS[v.casillaResaltada]]) {
    ctx.strokeRect(c * C + 1.5, f * C + 1.5, C - 3, C - 3);
  }
  if (v.fantasma) {
    const img = sprite('defensa-' + v.fantasma.clave);
    const [c, f] = RANURAS[v.casillaResaltada];
    if (img) {
      ctx.globalAlpha = 0.6;
      ctx.drawImage(img, c * C + 8, f * C + 8);
      ctx.globalAlpha = 1;
    }
  }
}

/** @param {CanvasRenderingContext2D} ctx número de cada ruta sobre su propio tramo */
function dibujarMarcasRuta(ctx) {
  for (const [numero, origen, destino] of MARCAS_RUTA) {
    const [x, y] = centroCelda(CELDAS[MAPA.casillaDeCalle(origen, destino, 2)]);
    rect(ctx, '#1b1210', x - 7, y - 6, 14, 12);
    rect(ctx, '#f6e7c8', x - 6, y - 5, 12, 10);
    ctx.font = `6px ${FUENTE}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#2b1d14';
    ctx.fillText(String(numero), x + 0.5, y + 0.5);
  }
}

// ------------------------------------------------------------------ defensas

/**
 * Posición de una defensa dentro de su ranura (hasta 4 visibles por ranura).
 * @param {number} casilla
 * @param {number} indice
 * @returns {[number, number]}
 */
function posicionDefensa(casilla, indice) {
  const [c, f] = RANURAS[casilla];
  const k = indice % 4;
  return [c * C + (k % 2) * 16, f * C + 1 + Math.floor(k / 2) * 14];
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {Vista} v
 */
function dibujarDefensas(ctx, v) {
  const porRanura = new Array(CELDAS.length).fill(0);
  let esTope = true;
  for (const d of v.juego.defensas) {
    const casilla = d.getCasilla();
    const [x, y0] = posicionDefensa(casilla, porRanura[casilla]++);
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
  // Cada Cola nunca deja que alguien adelante al de enfrente, pero sí que lo
  // alcance, y las rutas comparten casillas: los que coinciden se dibujan en
  // fila, cada uno un poco más atrás por su ruta, para que se vea el orden.
  const porCasilla = new Array(CELDAS.length).fill(0);
  let k = 0;
  /** @param {Enemigo} e @param {Ruta} ruta @param {number} pos */
  const pintar = (e, ruta, pos) => {
    const n = porCasilla[ruta.casillaEn(Math.round(pos)).id]++;
    const atras = Math.min(n, 3) * 0.32;
    const [xSig0] = centroEnRuta(ruta, pos + 0.5);
    const [x0] = centroEnRuta(ruta, pos);
    let [x, y] = centroEnRuta(ruta, Math.max(0, pos - atras));
    if (pos - atras < 0 || n > 3) {
      // en la salida o si hay muchos juntos: fila escalonada
      x += (((n % 4) - 1.5) * 7);
      y += ((Math.floor(n / 4) % 3) - 1) * 7;
    }
    dibujarEnemigo(ctx, e, x, y, xSig0 < x0 - 0.1, v.ahora, k++);
  };
  for (const e of v.juego.getEnemigos()) pintar(e, /** @type {Ruta} */ (e.getRuta()), posicionAnimada(e, v.progreso));
  // la oleada que espera la preparación se ve reunida en Ficoa
  const [salida] = v.juego.mapa.getRutas();
  for (const e of v.juego.getOleadaPendiente()) pintar(e, salida, 0);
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
    const casilla = ev.defensa.getCasilla();
    // índice de la defensa dentro de su ranura (mismo orden que dibujarDefensas)
    let indice = 0;
    for (const d of v.juego.defensas) {
      if (d === ev.defensa) break;
      if (d.getCasilla() === casilla) indice++;
    }
    const [xd, yd] = posicionDefensa(casilla, indice);
    const x0 = xd + 8;
    const y0 = yd + 6;
    const [x1, y1] = centroEnRuta(/** @type {Ruta} */ (ev.objetivo.getRuta()), posicionAnimada(ev.objetivo, v.progreso));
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
  const preparando = v.juego.getFase() === 'PREPARACION';
  const titulo = inicio ? '¡PREPARA TUS DEFENSAS!' : preparando ? 'PREPARA LA OLEADA' : 'EN PAUSA';
  const sub = inicio ? 'Elige una defensa y toca el camino' : preparando ? 'Barricadas, defensas y luego Jugar' : 'Pulsa Jugar para continuar';
  const y = 16;
  rect(ctx, 'rgba(27, 18, 16, 0.78)', 0, y - 12, ANCHO, 26);
  textoPixel(ctx, titulo, ANCHO / 2, y - 3, 8, '#fff3a0');
  textoPixel(ctx, sub, ANCHO / 2, y + 7, 5, '#f6e7c8');
}
