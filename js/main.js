import { Cola } from './estructuras/Cola.js';
import { sembrar } from './motor/Azar.js';
import { Juego } from './motor/Juego.js';
import { INICIO, META } from './motor/Mapa.js';
import { Municion } from './motor/Municion.js';
import { registroUnico, SalonFama } from './motor/SalonFama.js';
import { TipoDefensa } from './motor/TipoDefensa.js';
import { TipoMunicion } from './motor/TipoMunicion.js';
import { htmlAcciones, htmlBitacora, htmlEstructuras, htmlHud, htmlResumen, htmlSalon } from './ui/Paneles.js';
import { guardarRecord, leerRecord } from './ui/Record.js';
import { anunciarDerrota, dibujar, invalidarFondo, limpiarEfectos, casillaEnPunto, prepararLienzo, registrarEfectos } from './ui/Render.js';
import { precargarSprites } from './ui/Sprites.js';

/** @typedef {import('./motor/Juego.js').Resultado} Resultado */
/** @typedef {import('./motor/NivelMejora.js').RamaMejora} RamaMejora */

/**
 * @typedef {import('./ui/Paneles.js').EstadoPaneles & {
 *   pausa: boolean,
 *   velocidad: 1 | 2,
 *   acumulado: number,
 *   casillaResaltada: number | null,
 *   finEn: number | null,
 * }} Partida
 */

/** Duración de un turno a velocidad x1, en ms (un turno = un "Avanzar turno" de la Fase 1). */
const MS_POR_TURNO = 1200;
/** Tiempo que se ve el último turno antes de la pantalla de Game Over, en ms. */
const MS_ANTES_DEL_FIN = 2400;
/** Tiempo en cada paso de un recorrido animado, en ms. */
const MS_POR_VISITA = 500;

/** @param {string} id */
const $ = (id) => /** @type {HTMLElement} */ (document.getElementById(id));
const lienzo = /** @type {HTMLCanvasElement} */ ($('lienzo'));
const ctx = prepararLienzo(lienzo);
const semilla = leerSemilla();
/** @type {Partida | null} */
let partida = null;
const salones = { normal: new SalonFama(almacenLocal(), false), hardcore: new SalonFama(almacenLocal(), true) };
/** @type {{ salon: SalonFama, guardar: ReturnType<typeof registroUnico> } | null} partida terminada sin registrar */
let pendiente = null;

/** @returns {Storage | null} null si el navegador bloquea el almacenamiento */
function almacenLocal() {
  try {
    return localStorage;
  } catch {
    return null;
  }
}

/**
 * @param {number | null} [enNormal] entrada resaltada en el modo normal
 * @param {number | null} [enHardcore] entrada resaltada en hardcore
 */
function pintarSalonMenu(enNormal = null, enHardcore = null) {
  $('menu-salon').innerHTML = htmlSalon(salones.normal, enNormal) + htmlSalon(salones.hardcore, enHardcore);
}

/** Registra la partida terminada con el nombre escrito (una sola vez). */
function guardarPendiente() {
  if (pendiente === null) return;
  pendiente.guardar(/** @type {HTMLInputElement} */ ($('nombre-jugador')).value);
  $('form-salon').hidden = true;
  $('fin-salon').innerHTML = htmlSalon(pendiente.salon);
  pendiente = null;
}

/** @param {string} arg "modo:orden" */
function darDeBaja(arg) {
  const [modo, orden] = arg.split(':');
  const salon = modo === 'hardcore' ? salones.hardcore : salones.normal;
  detenerRecorrido();
  salon.darDeBaja(Number(orden));
  pintarSalonMenu();
  if (!$('pantalla-fin').hidden) $('fin-salon').innerHTML = htmlSalon(salon);
}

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

/** @type {ReturnType<typeof setInterval> | null} recorrido animado en curso */
let temporizador = null;

function detenerRecorrido() {
  if (temporizador !== null) clearInterval(temporizador);
  temporizador = null;
  if (partida) partida.recorrido = null;
}

/**
 * Muestra los pasos de un recorrido uno a uno; al final pinta null.
 * @template T
 * @param {T[]} pasos
 * @param {(paso: T | null) => void} pintar
 */
function animarRecorrido(pasos, pintar) {
  detenerRecorrido();
  let i = 0;
  pintar(pasos[0] ?? null);
  temporizador = setInterval(() => {
    if (++i < pasos.length) return pintar(pasos[i]);
    detenerRecorrido();
    pintar(null);
  }, MS_POR_VISITA);
}

/** Anima los vértices que visita la búsqueda de rutas en el grafo. */
function recorrerMapa() {
  if (!partida) return;
  const p = partida;
  /** @type {import('./motor/Mapa.js').Lugar[]} */
  const visitas = [];
  p.juego.mapa.grafo.caminosSimples(INICIO, META, (lugar) => visitas.push(lugar));
  animarRecorrido(visitas, (lugar) => {
    p.recorrido = lugar;
    refrescar();
  });
}

/** @param {string} modo "normal" o "hardcore" */
function recorrerSalon(modo) {
  const salon = modo === 'hardcore' ? salones.hardcore : salones.normal;
  animarRecorrido([...salon.getArbol().inorden()].map((e) => e.orden), (orden) => {
    if ($('pantalla-fin').hidden) pintarSalonMenu(modo === 'hardcore' ? null : orden, modo === 'hardcore' ? orden : null);
    else $('fin-salon').innerHTML = htmlSalon(salon, orden);
  });
}

/** @param {string} id */
function mostrarPantalla(id) {
  detenerRecorrido();
  for (const p of ['pantalla-menu', 'pantalla-juego', 'pantalla-fin']) $(p).hidden = p !== id;
  window.scrollTo(0, 0);
}

function mostrarMenu() {
  partida = null;
  $('menu-record-normal').textContent = String(leerRecord(false));
  $('menu-record-hardcore').textContent = String(leerRecord(true));
  pintarSalonMenu();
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
    pestania: 'colas',
    recorrido: null,
    pausa: true,
    velocidad: 1,
    acumulado: 0,
    casillaResaltada: null,
    finEn: null,
  };
  mostrarPantalla('pantalla-juego');
  avisar('Elige una defensa, colócala en el camino y pulsa ▶ Jugar.', true);
  refrescar();
}

/** @param {Juego} juego */
function terminarPartida(juego) {
  const hardcore = juego.jugador.isModoHardcore();
  const oleada = juego.jugador.getOleadaActual();
  const previo = leerRecord(hardcore);
  const esNuevo = oleada > previo;
  if (esNuevo) guardarRecord(hardcore, oleada);
  $('resumen-fin').innerHTML = htmlResumen(juego, previo, esNuevo);
  const salon = hardcore ? salones.hardcore : salones.normal;
  pendiente = { salon, guardar: registroUnico(salon, oleada, juego.jugador.getEnemigosEliminados()) };
  /** @type {HTMLInputElement} */ ($('nombre-jugador')).value = '';
  $('form-salon').hidden = false;
  $('fin-salon').innerHTML = htmlSalon(salon);
  partida = null;
  mostrarPantalla('pantalla-fin');
}

/**
 * Cambia la defensa seleccionada. El patrón de munición en armado se descarta
 * al cambiar de defensa, para no comprárselo a la torre equivocada.
 * @param {Partida} p
 * @param {import('./motor/Defensa.js').Defensa | null} d
 */
function seleccionar(p, d) {
  if (p.seleccion !== d) p.borrador = new Cola();
  p.seleccion = d;
}

/**
 * Si la defensa seleccionada ya no está en la Pila, se deselecciona.
 * @param {Partida} p
 */
function validarSeleccion(p) {
  if (p.seleccion === null) return;
  for (const d of p.juego.defensas) if (d === p.seleccion) return;
  seleccionar(p, null);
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
  if (partida && partida.finEn !== null) {
    // último turno: se deja ver quién llegó al campo antes del Game Over
    partida.acumulado = Math.min(MS_POR_TURNO, partida.acumulado + dt);
    if (ahora >= partida.finEn) terminarPartida(partida.juego);
  } else if (partida && !partida.pausa) {
    partida.acumulado += dt * partida.velocidad;
    if (partida.acumulado >= MS_POR_TURNO) {
      partida.acumulado = 0;
      partida.juego.avanzarTurno();
      registrarEfectos(partida.juego, ahora);
      if (partida.juego.huboOleadaNueva()) {
        // fase de preparación: el juego espera a que se pulse Jugar
        partida.pausa = true;
        avisar('¡Oleada superada! Pon barricadas y defensas, y pulsa ▶ Jugar.', true);
      }
      if (partida.juego.terminado()) {
        partida.finEn = ahora + MS_ANTES_DEL_FIN;
        partida.modo = 'normal';
        anunciarDerrota(ahora);
      }
      refrescar();
    }
  }
  if (partida) {
    const tipo = partida.modo === 'colocar' ? partida.tipoAColocar : null;
    const fantasma = tipo ? { clave: tipo.clave, rango: tipo.getRango() } : null;
    dibujar(ctx, {
      juego: partida.juego,
      progreso: partida.acumulado / MS_POR_TURNO,
      seleccion: partida.seleccion,
      casillaResaltada: partida.casillaResaltada,
      fantasma,
      pausa: partida.pausa,
      lugarResaltado: partida.recorrido,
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
  if (accion === 'menu') {
    guardarPendiente();
    return mostrarMenu();
  }
  if (accion === 'baja') return darDeBaja(arg);
  if (accion === 'recorrer-salon') return recorrerSalon(arg);
  if (!partida || partida.finEn !== null) return;
  const j = partida.juego;
  const d = partida.seleccion;
  switch (accion) {
    case 'colocar':
      partida.tipoAColocar = TipoDefensa.values().find((t) => t.clave === arg) ?? null;
      partida.modo = 'colocar';
      avisar('Toca una casilla del camino. En azul verás su alcance.', true);
      break;
    case 'pestania':
      detenerRecorrido();
      partida.pestania = /** @type {import('./ui/Paneles.js').Pestania} */ (arg);
      break;
    case 'recorrer-mapa':
      return recorrerMapa();
    case 'tecnologia':
      return aplicar(j.desbloquearTecnologia(arg));
    case 'barricada':
      partida.modo = 'barricada';
      avisar('Toca una calle para cerrarla. Si ya tiene barricada, se quita.', true);
      break;
    case 'cancelar':
      partida.modo = 'normal';
      break;
    case 'mover-tope':
      partida.modo = 'mover';
      seleccionar(partida, j.defensas.verTope());
      avisar('Toca la casilla a la que quieres mover el tope.', true);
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
        if (i++ === Number(arg)) seleccionar(partida, x);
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
  if (!partida || partida.finEn !== null) return;
  partida.pausa = !partida.pausa;
  if (!partida.pausa && partida.modo === 'barricada') partida.modo = 'normal';
  refrescar();
});

$('btn-velocidad').addEventListener('click', () => {
  if (!partida) return;
  partida.velocidad = partida.velocidad === 1 ? 2 : 1;
  refrescar();
});

$('btn-salir').addEventListener('click', () => {
  // si ya se perdió, la partida cuenta: se salta la animación y se guarda el resultado
  if (partida && partida.finEn !== null) terminarPartida(partida.juego);
  else mostrarMenu();
});

$('form-salon').addEventListener('submit', (ev) => {
  ev.preventDefault();
  guardarPendiente();
});

lienzo.addEventListener('click', (ev) => {
  if (!partida || partida.finEn !== null) return;
  const casilla = casillaEnPunto(lienzo, ev.clientX, ev.clientY);
  if (casilla === null) return;
  const j = partida.juego;
  if (partida.modo === 'colocar' && partida.tipoAColocar) {
    partida.modo = 'normal';
    partida.casillaResaltada = null;
    const r = j.colocarDefensa(partida.tipoAColocar, casilla);
    if (r.ok) seleccionar(partida, j.defensas.verTope());
    return aplicar(r);
  }
  if (partida.modo === 'barricada') {
    partida.modo = 'normal';
    partida.casillaResaltada = null;
    return aplicar(j.getBarricadaEn(casilla) ? j.quitarBarricada(casilla) : j.ponerBarricada(casilla));
  }
  if (partida.modo === 'mover') {
    partida.modo = 'normal';
    partida.casillaResaltada = null;
    return aplicar(j.moverTope(casilla));
  }
  // seleccionar la defensa más reciente en esa casilla
  for (const d of j.defensas) {
    if (d.getCasilla() === casilla) {
      seleccionar(partida, d);
      return refrescar();
    }
  }
});

lienzo.addEventListener('pointermove', (ev) => {
  if (partida) partida.casillaResaltada = partida.modo === 'normal' ? null : casillaEnPunto(lienzo, ev.clientX, ev.clientY);
});

lienzo.addEventListener('pointerleave', () => {
  if (partida) partida.casillaResaltada = null;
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
