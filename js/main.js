import { Cola } from './estructuras/Cola.js';
import { sembrar } from './motor/Azar.js';
import { Juego } from './motor/Juego.js';
import { Municion } from './motor/Municion.js';
import { TipoDefensa } from './motor/TipoDefensa.js';
import { TipoMunicion } from './motor/TipoMunicion.js';
import { htmlAcciones, htmlBitacora, htmlEstructuras, htmlHud, htmlResumen } from './ui/Paneles.js';
import { guardarRecord, leerRecord } from './ui/Record.js';
import { dibujar, invalidarFondo, limpiarEfectos, pasoEnPunto, prepararLienzo, registrarEfectos } from './ui/Render.js';
import { precargarSprites } from './ui/Sprites.js';

/** @typedef {import('./motor/Juego.js').Resultado} Resultado */
/** @typedef {import('./motor/NivelMejora.js').RamaMejora} RamaMejora */

/**
 * @typedef {import('./ui/Paneles.js').EstadoPaneles & {
 *   pausa: boolean,
 *   velocidad: 1 | 2,
 *   acumulado: number,
 *   pasoResaltado: number | null,
 * }} Partida
 */

/** Duración de un turno a velocidad x1, en ms (un turno = un "Avanzar turno" de la Fase 1). */
const MS_POR_TURNO = 1200;

/** @param {string} id */
const $ = (id) => /** @type {HTMLElement} */ (document.getElementById(id));
const lienzo = /** @type {HTMLCanvasElement} */ ($('lienzo'));
const ctx = prepararLienzo(lienzo);
const semilla = leerSemilla();
/** @type {Partida | null} */
let partida = null;

/**
 * Modo debug: ?seed=123 fija la semilla aleatoria.
 * @returns {number | null}
 */
function leerSemilla() {
  const valor = new URLSearchParams(location.search).get('seed');
  if (valor === null || valor.trim() === '') return null;
  const n = Number(valor);
  return Number.isFinite(n) ? Math.trunc(n) : null;
}

/** @param {string} id */
function mostrarPantalla(id) {
  for (const p of ['pantalla-menu', 'pantalla-juego', 'pantalla-fin']) $(p).hidden = p !== id;
  window.scrollTo(0, 0);
}

function mostrarMenu() {
  partida = null;
  $('menu-record').textContent = String(leerRecord());
  mostrarPantalla('pantalla-menu');
}

/** @param {boolean} hardcore */
function iniciarPartida(hardcore) {
  if (semilla !== null) sembrar(semilla);
  limpiarEfectos();
  partida = {
    juego: new Juego(hardcore),
    seleccion: null,
    modo: 'normal',
    tipoAColocar: null,
    borrador: new Cola(),
    pausa: true,
    velocidad: 1,
    acumulado: 0,
    pasoResaltado: null,
  };
  mostrarPantalla('pantalla-juego');
  avisar('Elige una defensa, colócala en el camino y pulsa ▶ Jugar.', true);
  refrescar();
}

/** @param {Juego} juego */
function terminarPartida(juego) {
  const oleada = juego.jugador.getOleadaActual();
  const previo = leerRecord();
  const esNuevo = oleada > previo;
  if (esNuevo) guardarRecord(oleada);
  $('resumen-fin').innerHTML = htmlResumen(juego, previo, esNuevo);
  partida = null;
  mostrarPantalla('pantalla-fin');
}

/**
 * Si la defensa seleccionada ya no está en la Pila, se deselecciona.
 * @param {Partida} p
 */
function validarSeleccion(p) {
  if (p.seleccion === null) return;
  for (const d of p.juego.defensas) if (d === p.seleccion) return;
  p.seleccion = null;
}

function refrescar() {
  if (!partida) return;
  validarSeleccion(partida);
  $('hud').innerHTML = htmlHud(partida.juego, semilla);
  $('panel-acciones').innerHTML = htmlAcciones(partida);
  $('panel-estructuras').innerHTML = htmlEstructuras(partida);
  $('bitacora-texto').innerHTML = htmlBitacora(partida.juego);
  $('btn-pausa').innerHTML = partida.pausa ? '▶ Jugar' : '❚❚ Pausa';
  $('btn-pausa').classList.toggle('btn-principal', partida.pausa);
  $('btn-velocidad').textContent = `x${partida.velocidad}`;
  lienzo.classList.toggle('colocando', partida.modo !== 'normal');
}

/**
 * @param {string} texto
 * @param {boolean} ok
 */
function avisar(texto, ok) {
  const m = $('mensaje');
  m.textContent = texto;
  m.className = 'mensaje ' + (ok ? 'ok' : 'error');
}

/** @param {Resultado} r */
function aplicar(r) {
  avisar(r.mensaje, r.ok);
  refrescar();
}

// ------------------------------------------------------------------ GAME LOOP

let ultimo = performance.now();

/** @param {number} ahora */
function bucle(ahora) {
  const dt = Math.min(100, ahora - ultimo);
  ultimo = ahora;
  if (partida && !partida.pausa) {
    partida.acumulado += dt * partida.velocidad;
    if (partida.acumulado >= MS_POR_TURNO) {
      partida.acumulado = 0;
      partida.juego.avanzarTurno();
      registrarEfectos(partida.juego, ahora);
      if (partida.juego.terminado()) terminarPartida(partida.juego);
      else refrescar();
    }
  }
  if (partida) {
    const tipo = partida.modo === 'colocar' ? partida.tipoAColocar : null;
    const fantasma = tipo ? { clave: tipo.clave, rango: tipo.getRango() } : null;
    dibujar(ctx, {
      juego: partida.juego,
      progreso: partida.acumulado / MS_POR_TURNO,
      seleccion: partida.seleccion,
      pasoResaltado: partida.pasoResaltado,
      fantasma,
      pausa: partida.pausa,
      ahora,
    });
  }
  requestAnimationFrame(bucle);
}

// ------------------------------------------------------------------ ENTRADA

/**
 * @param {string} accion
 * @param {string} arg
 */
function manejarAccion(accion, arg) {
  if (accion === 'menu') return mostrarMenu();
  if (!partida) return;
  const j = partida.juego;
  const d = partida.seleccion;
  switch (accion) {
    case 'colocar':
      partida.tipoAColocar = TipoDefensa.values().find((t) => t.clave === arg) ?? null;
      partida.modo = 'colocar';
      avisar('Toca un paso del camino (0–20). En azul verás su alcance.', true);
      break;
    case 'cancelar':
      partida.modo = 'normal';
      break;
    case 'mover-tope':
      partida.modo = 'mover';
      partida.seleccion = j.defensas.verTope();
      avisar('Toca el paso al que quieres mover el tope.', true);
      break;
    case 'quitar-tope':
      return aplicar(j.quitarTope());
    case 'mejorar':
      if (d) return aplicar(j.mejorar(d));
      break;
    case 'rama':
      if (d) return aplicar(j.elegirRama(d, /** @type {RamaMejora} */ (arg)));
      break;
    case 'desmejorar':
      if (d) return aplicar(j.desmejorar(d));
      break;
    case 'municion-agregar': {
      const tipo = TipoMunicion.values().find((t) => t.clave === arg);
      if (tipo) partida.borrador.encolar(new Municion(tipo));
      break;
    }
    case 'municion-limpiar':
      partida.borrador = new Cola();
      break;
    case 'municion-comprar':
      if (d) {
        const r = j.comprarMunicion(d, partida.borrador, arg === 'reemplazar');
        if (r.ok) partida.borrador = new Cola();
        return aplicar(r);
      }
      break;
    case 'vida':
      return aplicar(j.comprarVida());
    case 'seleccionar': {
      let i = 0;
      for (const x of j.defensas) {
        if (i++ === Number(arg)) partida.seleccion = x;
      }
      break;
    }
  }
  refrescar();
}

document.addEventListener('click', (ev) => {
  const el = /** @type {HTMLElement} */ (ev.target).closest('[data-accion]');
  if (el instanceof HTMLElement && !el.hasAttribute('disabled')) {
    manejarAccion(el.dataset.accion ?? '', el.dataset.arg ?? '');
  }
});

for (const boton of document.querySelectorAll('[data-modo]')) {
  boton.addEventListener('click', () => iniciarPartida(/** @type {HTMLElement} */ (boton).dataset.modo === 'hardcore'));
}

$('btn-pausa').addEventListener('click', () => {
  if (!partida) return;
  partida.pausa = !partida.pausa;
  refrescar();
});

$('btn-velocidad').addEventListener('click', () => {
  if (!partida) return;
  partida.velocidad = partida.velocidad === 1 ? 2 : 1;
  refrescar();
});

$('btn-salir').addEventListener('click', mostrarMenu);

lienzo.addEventListener('click', (ev) => {
  if (!partida) return;
  const paso = pasoEnPunto(lienzo, ev.clientX, ev.clientY);
  if (paso === null) return;
  const j = partida.juego;
  if (partida.modo === 'colocar' && partida.tipoAColocar) {
    partida.modo = 'normal';
    partida.pasoResaltado = null;
    const r = j.colocarDefensa(partida.tipoAColocar, paso);
    if (r.ok) partida.seleccion = j.defensas.verTope();
    return aplicar(r);
  }
  if (partida.modo === 'mover') {
    partida.modo = 'normal';
    partida.pasoResaltado = null;
    return aplicar(j.moverTope(paso));
  }
  // seleccionar la defensa más reciente en ese paso
  for (const d of j.defensas) {
    if (d.getPosicionEnCamino() === paso) {
      partida.seleccion = d;
      return refrescar();
    }
  }
});

lienzo.addEventListener('pointermove', (ev) => {
  if (partida) partida.pasoResaltado = partida.modo === 'normal' ? null : pasoEnPunto(lienzo, ev.clientX, ev.clientY);
});

lienzo.addEventListener('pointerleave', () => {
  if (partida) partida.pasoResaltado = null;
});

// ------------------------------------------------------------------ INICIO

if (semilla !== null) {
  const aviso = $('menu-debug');
  aviso.textContent = `Modo debug: semilla fija ${semilla}`;
  aviso.hidden = false;
}
precargarSprites().then(invalidarFondo);
document.fonts?.ready.then(invalidarFondo);
mostrarMenu();
requestAnimationFrame(bucle);
