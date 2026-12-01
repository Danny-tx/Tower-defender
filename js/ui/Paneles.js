import { NOMBRES_LUGAR } from '../motor/Mapa.js';
import { Jugador } from '../motor/Jugador.js';
import { TipoDefensa } from '../motor/TipoDefensa.js';
import { TipoMunicion } from '../motor/TipoMunicion.js';
import { claveEnemigo, rutaSprite } from './Sprites.js';
import { esc } from './Texto.js';
import { htmlArbolBinario, htmlArbolGeneral } from './VisorArboles.js';
import { htmlVisorMapa } from './VisorMapa.js';

/** @typedef {import('../motor/Juego.js').Juego} Juego */
/** @typedef {import('../motor/Defensa.js').Defensa} Defensa */
/** @typedef {import('../motor/Municion.js').Municion} Municion */
/** @typedef {import('../motor/Enemigo.js').Enemigo} Enemigo */
/** @typedef {import('../motor/NivelMejora.js').NivelMejora} NivelMejora */
/** @typedef {import('../estructuras/Cola.js').Cola<Municion>} ColaMunicion */
/** @typedef {import('../estructuras/NodoArbol.js').NodoArbol<NivelMejora>} NodoNivel */
/** @typedef {'normal' | 'colocar' | 'mover' | 'barricada'} ModoInteraccion */
/** @typedef {'colas' | 'mapa' | 'arboles'} Pestania */

/**
 * @typedef {object} EstadoPaneles
 * @property {Juego} juego
 * @property {Defensa | null} seleccion
 * @property {ModoInteraccion} modo
 * @property {TipoDefensa | null} tipoAColocar
 * @property {ColaMunicion} borrador patrón de munición que se está armando
 * @property {Pestania} pestania parte visible de las estructuras en vivo
 * @property {import('../motor/Mapa.js').Lugar | null} recorrido lugar resaltado en el recorrido del grafo
 */

/** Paneles HTML: HUD, acciones, estructuras en vivo y resumen final. */


/**
 * Imagen pixel art.
 * @param {string} nombre
 * @param {string} [clase]
 * @param {string} [alt]
 */
function img(nombre, clase = '', alt = '') {
  return `<img class="px ${clase}" src="${rutaSprite(nombre)}" alt="${esc(alt)}" draggable="false">`;
}

/** @param {Defensa} d */
function nombreRama(d) {
  const rama = d.getNivelActual().getRama();
  return rama === 'RAPIDA' ? 'rama rápida' : rama === 'DOBLE' ? 'rama doble' : 'base';
}

/** @param {boolean} condicion */
function desactivar(condicion) {
  return condicion ? 'disabled' : '';
}

// ------------------------------------------------------------------ HUD

/**
 * @param {Juego} j
 * @param {number | null} semilla
 */
export function htmlHud(j, semilla) {
  const jug = j.jugador;
  const vida = jug.isModoHardcore()
    ? `<b class="sin-margen">Sin margen</b><small>1 plaga en el campo = fin</small>`
    : `<b>${jug.getVida()}<span>/${Jugador.VIDA_MAXIMA}</span></b>
       <span class="barra-vida"><i style="width:${(jug.getVida() / Jugador.VIDA_MAXIMA) * 100}%"></i></span>`;
  /** @param {string} icono @param {string} etiqueta @param {string | number} valor */
  const dato = (icono, etiqueta, valor) =>
    `<div class="stat">${img(icono, 'stat-icono')}<div><small>${etiqueta}</small><b>${valor}</b></div></div>`;
  return `
    <div class="stat stat-vida">${img(jug.isModoHardcore() ? 'icono-eliminados' : 'icono-vida', 'stat-icono')}<div><small>${jug.isModoHardcore() ? 'Hardcore' : 'Salud'}</small>${vida}</div></div>
    ${dato('icono-flor', 'Flores', jug.getPuntos())}
    ${dato('icono-oleada', 'Oleada', jug.getOleadaActual())}
    ${dato('icono-eliminados', 'Plagas', jug.getEnemigosEliminados())}
    ${dato('icono-turno', 'Turno', j.getTurno())}
    ${semilla !== null ? `<span class="insignia debug">seed ${semilla}</span>` : ''}`;
}

// ------------------------------------------------------------------ ACCIONES

/**
 * @param {number} valor
 * @param {number} maximo
 * @param {string} etiqueta
 */
function barraStat(valor, maximo, etiqueta) {
  return `<span class="stat-barra"><small>${etiqueta}</small><span class="barra"><i style="width:${Math.min(100, (valor / maximo) * 100)}%"></i></span><b>${valor}</b></span>`;
}

/** @param {EstadoPaneles} e */
export function htmlAcciones(e) {
  const j = e.juego;
  const puntos = j.jugador.getPuntos();

  let h = `<section class="caja"><h2>Defensas <span class="etiqueta">se apilan en la Pila · +10% de costo por cada una</span></h2><div class="tienda">`;
  for (const tipo of TipoDefensa.values()) {
    const activo = e.modo === 'colocar' && e.tipoAColocar === tipo ? ' activo' : '';
    const inicial = tipo.getMunicionInicial();
    const costo = j.costoColocar(tipo);
    h += `<button class="carta-defensa${activo}" data-accion="colocar" data-arg="${tipo.clave}" ${desactivar(puntos < costo)}>
      <span class="retrato">${img('defensa-' + tipo.clave, '', tipo.getNombre())}</span>
      <span class="carta-info">
        <span class="carta-titulo"><b>${esc(tipo.getNombre())}</b><span class="precio">${img('icono-flor')}${costo}</span></span>
        <small>${esc(tipo.getDescripcion())}</small>
        ${barraStat(tipo.getDanioBase(), 16, 'Daño')}
        ${barraStat(tipo.getRango(), 5, 'Rango')}
        <small class="municion-inicial">${img('municion-' + inicial.clave)} Dispara: ${esc(inicial.getNombre())}</small>
      </span></button>`;
  }
  h += '</div>';
  if (e.modo === 'colocar' || e.modo === 'mover') {
    const texto = e.modo === 'colocar' ? 'Toca una casilla del camino para colocarla.' : 'Toca la casilla a la que quieres mover el tope.';
    h += `<p class="aviso">${texto}<button class="btn-chico" data-accion="cancelar">Cancelar</button></p>`;
  }
  h += '</section>';

  h += htmlBarricadas(e);

  h += '<section class="caja"><h2>Defensa seleccionada</h2>';
  const d = e.seleccion;
  if (d === null) {
    h += '<p class="vacio">Toca una defensa en el mapa o en la Pila para mejorarla o cargarle munición.</p>';
  } else {
    const n = d.getNivelActual();
    h += `<div class="ficha-defensa">
        <span class="retrato grande">${img('defensa-' + d.getTipo().clave, '', d.getNombre())}</span>
        <div><b>${esc(d.getNombre())}</b>
          <span class="insignia">Nivel ${n.getNumeroNivel()} · ${nombreRama(d)}</span>
          <small>${esc(n.getDescripcion())}</small></div>
      </div>
      <div class="cifras">
        <span><small>Daño</small><b>${j.danioDe(d)}</b></span>
        <span><small>Disparos</small><b>${d.getDisparosPorTurno()}</b></span>
        <span><small>Rango</small><b>${d.getRango()}</b></span>
      </div><p class="ubicacion">Está ${esc(j.mapa.describirUbicacion(d.getCasilla()))}.</p><div class="fila">`;
    if (d.puedeElegirRama()) {
      const costoRama = j.costoMejora(d);
      const sinPuntos = desactivar(puntos < costoRama);
      h += `<button class="btn-principal" data-accion="rama" data-arg="RAPIDA" ${sinPuntos}>Rama rápida<small>${costoRama} flores · +disparos</small></button>
        <button class="btn-principal" data-accion="rama" data-arg="DOBLE" ${sinPuntos}>Rama doble<small>${costoRama} flores · +daño</small></button>`;
    } else {
      const maximo = !d.puedeMejorar();
      const costoMejora = j.costoMejora(d);
      h += `<button class="btn-principal" data-accion="mejorar" ${desactivar(maximo || puntos < costoMejora)}>${
        maximo ? 'Nivel máximo' : `Mejorar<small>${costoMejora} flores</small>`
      }</button>`;
    }
    h += `<button data-accion="desmejorar" ${desactivar(!d.puedeDegradar())}>Degradar<small>+${j.reembolsoDegradar(d)} flores</small></button></div>`;

    const rebaja = j.tecnologias.estaDesbloqueada('feria') ? ' · 25% menos en el total' : '';
    h += `<h3>Comprar munición <span class="etiqueta">arma el patrón${rebaja}</span></h3><div class="municiones">`;
    for (const t of TipoMunicion.values()) {
      h += `<button class="btn-municion" data-accion="municion-agregar" data-arg="${t.clave}" title="Agregar ${esc(t.getNombre())}">
        ${img('municion-' + t.clave, 'icono-municion')}<span>${esc(t.getNombre())}<small>${t.getCosto() === 0 ? 'gratis' : t.getCosto() + ' c/u'}</small></span></button>`;
    }
    const costo = j.costoPatron(e.borrador);
    let chips = '';
    for (const m of e.borrador) {
      chips += `<span class="chip" title="${esc(m.getNombre())}">${img('municion-' + m.getTipo().clave)}</span>`;
    }
    const noSePuede = desactivar(e.borrador.estaVacia() || puntos < costo);
    h += `</div><div class="borrador">${chips || '<span class="vacio">Toca las municiones para armar un patrón</span>'}</div>
      <div class="fila compra">
        <span class="precio">${img('icono-flor')}${costo}</span>
        <button class="btn-principal" data-accion="municion-comprar" data-arg="reemplazar" ${noSePuede}>Reemplazar</button>
        <button data-accion="municion-comprar" data-arg="extender" ${noSePuede}>Extender</button>
        <button class="btn-chico" data-accion="municion-limpiar" ${desactivar(e.borrador.estaVacia())}>Limpiar</button>
      </div>`;
  }
  h += '</section>';

  if (!j.jugador.isModoHardcore()) {
    const costo = j.costoVida();
    const lleno = j.jugador.getVida() >= Jugador.VIDA_MAXIMA;
    h += `<section class="caja"><h2>Salud de los Guaytambos</h2><button class="btn-vida" data-accion="vida" ${desactivar(lleno || puntos < costo)}>
      ${img('icono-vida')}<span>Curar los Guaytambos (+15)<small>${lleno ? 'salud al máximo' : costo + ' flores (sube 10 cada compra)'}</small></span></button></section>`;
  }
  return h + htmlTecnologias(j);
}

/** @param {Juego} j árbol de tecnologías como lista anidada, del árbol general */
function htmlTecnologias(j) {
  const puntos = j.jugador.getPuntos();
  /** @param {import('../estructuras/ArbolGeneral.js').NodoGeneral<import('../motor/Tecnologias.js').Tecnologia>} nodo @returns {string} */
  const rama = (nodo) => {
    const { clave, nombre, costo, descripcion } = nodo.dato;
    if (clave === 'riego' && j.jugador.isModoHardcore()) return '';
    const comprada = j.tecnologias.estaDesbloqueada(clave);
    const disponible = j.tecnologias.puedeDesbloquear(clave);
    const estado = comprada ? 'comprada' : disponible ? 'disponible' : 'bloqueada';
    const precio = comprada ? '✔' : `${costo} flores`;
    let hijos = '';
    for (const h of nodo.hijos) hijos += rama(h);
    return `<li><button class="tec ${estado}" data-accion="tecnologia" data-arg="${clave}" ${desactivar(!disponible || puntos < costo)}>
      <b>${esc(nombre)}</b><small>${esc(descripcion)} · ${precio}</small></button>${hijos ? `<ul>${hijos}</ul>` : ''}</li>`;
  };
  return `<section class="caja"><h2>Tecnologías <span class="etiqueta">árbol general → binario</span></h2>
    <ul class="tecnologias">${rama(j.tecnologias.getRaizGeneral())}</ul></section>`;
}

/** @param {EstadoPaneles} e botón de barricada y rutas previstas */
function htmlBarricadas(e) {
  const j = e.juego;
  const preparando = j.getFase() === 'PREPARACION';
  const usadas = j.getBarricadas().getTamanio();
  const activo = e.modo === 'barricada' ? ' activo' : '';
  let h = `<section class="caja"><h2>Barricadas <span class="etiqueta">quitan un arco del grafo por una oleada</span></h2>
    <button class="btn-barricada${activo}" data-accion="barricada" ${desactivar(!preparando)}>Poner o quitar barricada<small>${j.costoBarricada()} flores · usadas ${usadas}/${j.maxBarricadas()}</small></button>`;
  if (e.modo === 'barricada') {
    h += '<p class="aviso">Toca una calle: si ya tiene barricada, se quita.<button class="btn-chico" data-accion="cancelar">Cancelar</button></p>';
  }
  if (!preparando) return h + '<p class="vacio">Se ponen entre oleadas.</p></section>';
  /** @param {'PLAGA' | 'ANIMAL' | 'CLIMA'} amenaza @param {string} regla */
  const fila = (amenaza, regla) => {
    const ruta = j.getRutaPrevista(amenaza);
    return `<li><b>${NOMBRES_AMENAZA[amenaza]}</b>: ${ruta ? 'ruta ' + ruta.numero : 'cualquier ruta'} <small>(${regla})</small></li>`;
  };
  return h + `<h3>Por dónde vendrán</h3><ul class="prevision">
    ${fila('PLAGA', 'la abierta más corta')}
    ${fila('ANIMAL', 'la abierta menos vigilada')}
    ${fila('CLIMA', 'al azar, ignora barricadas')}</ul></section>`;
}

// ------------------------------------------------------------------ ESTRUCTURAS EN VIVO

/** Nombre del tipo de amenaza en pantalla. */
export const NOMBRES_AMENAZA = Object.freeze({ PLAGA: 'plaga', ANIMAL: 'animal', CLIMA: 'clima' });

/**
 * Una Cola de enemigos como cinta de nodos, de frente a fin.
 * @param {Iterable<Enemigo>} cola
 * @param {(e: Enemigo) => string} detalle
 */
function htmlCinta(cola, detalle) {
  let h = '<div class="cinta"><span class="marca">FRENTE</span>';
  for (const en of cola) {
    const frac = Math.max(0, en.getVidaActual() / en.getVidaBase());
    h += `<span class="nodo-enemigo cat-${en.getCategoria().nombre.toLowerCase()}${en.estaRalentizado() ? ' lento' : ''}" title="${esc(en.toString())}">
        ${img(claveEnemigo(en.getNombre()), 'mini')}
        <span class="nodo-texto"><b>${esc(en.getNombre())}</b>
        <span class="hp"><i style="width:${frac * 100}%"></i></span><small>${esc(detalle(en))}</small></span>
      </span><span class="enlace">→</span>`;
  }
  return h + '<span class="marca">FIN</span></div>';
}

/** @param {Juego} j una Cola por ruta, o la oleada que espera la preparación */
function htmlColas(j) {
  if (j.getFase() === 'PREPARACION') {
    const pendiente = j.getOleadaPendiente();
    return `<section class="caja ancho"><h2>Próxima oleada <span class="etiqueta">Cola · al pulsar Jugar cada enemigo elige su ruta</span><span class="contador">${pendiente.getTamanio()}</span></h2>
      ${htmlCinta(pendiente, (e) => NOMBRES_AMENAZA[e.getAmenaza()])}</section>`;
  }
  let h = '';
  for (const ruta of j.mapa.getRutas()) {
    const cola = j.getColaDeRuta(ruta);
    let recorrido = '';
    for (const lugar of ruta.lugares) recorrido += (recorrido ? ' → ' : '') + NOMBRES_LUGAR[lugar];
    h += `<section class="caja ancho"><h2>Ruta ${ruta.numero} <span class="etiqueta">Cola FIFO · ${esc(recorrido)}</span><span class="contador">${cola.getTamanio()}</span></h2>
      ${htmlCinta(cola, (e) => `${NOMBRES_AMENAZA[e.getAmenaza()]} · paso ${e.getPosicion()}/${ruta.pasos}`)}</section>`;
  }
  return h;
}

const PESTANIAS = /** @type {const} */ ([['colas', 'Colas y Pila'], ['mapa', 'Mapa (grafo)'], ['arboles', 'Árboles']]);

/** @param {EstadoPaneles} e */
export function htmlEstructuras(e) {
  let h = '<nav class="pestanias ancho">';
  for (const [clave, titulo] of PESTANIAS) {
    h += `<button class="${e.pestania === clave ? 'activa' : ''}" data-accion="pestania" data-arg="${clave}">${titulo}</button>`;
  }
  h += '</nav>';
  if (e.pestania === 'mapa') return h + htmlPestaniaMapa(e);
  if (e.pestania === 'arboles') return h + htmlPestaniaArboles(e);
  return h + htmlPestaniaColas(e);
}

/** @param {EstadoPaneles} e */
function htmlPestaniaMapa(e) {
  return `<section class="caja ancho"><h2>Mapa de Ambato <span class="etiqueta">Grafo en multilista</span></h2>
    <button data-accion="recorrer-mapa">Ver recorrido<small>búsqueda recursiva de las rutas</small></button>
    ${htmlVisorMapa(e.juego, e.recorrido)}</section>`;
}

/** @param {EstadoPaneles} e árbol de mejoras y tecnologías en sus dos formas */
function htmlPestaniaArboles(e) {
  const d = e.seleccion;
  const t = e.juego.tecnologias;
  // se resalta la última tecnología comprada, en los dos árboles a la vez
  const ultima = t.getUltimaDesbloqueada();
  const texto = (/** @type {import('../motor/Tecnologias.js').Tecnologia} */ x) => x.nombre;
  const esUltima = (/** @type {import('../motor/Tecnologias.js').Tecnologia} */ x) => x.clave === ultima;
  return `<section class="caja ancho"><h2>Árbol de mejoras <span class="etiqueta">Árbol binario · bajar = mejorar · subir al padre = degradar</span></h2>
    ${d === null ? '<p class="vacio">Selecciona una defensa para ver su árbol.</p>' : htmlArbol(d)}</section>
    <section class="caja"><h2>Tecnologías <span class="etiqueta">árbol general</span></h2>${htmlArbolGeneral(t.getRaizGeneral(), texto, esUltima)}</section>
    <section class="caja"><h2>La misma, en binario <span class="etiqueta">izq = primer hijo · der = siguiente hermano</span></h2>${htmlArbolBinario(t.getRaizBinaria(), texto, esUltima)}</section>`;
}

/** @param {EstadoPaneles} e */
function htmlPestaniaColas(e) {
  const j = e.juego;
  let h = htmlColas(j);

  // Pila LIFO de defensas
  h += `<section class="caja"><h2>Pila de defensas <span class="etiqueta">LIFO</span><span class="contador">${j.defensas.getTamanio()}</span></h2>
    <div class="fila">
      <button data-accion="mover-tope" ${desactivar(j.defensas.estaVacia())}>Mover tope</button>
      <button data-accion="quitar-tope" ${desactivar(j.defensas.estaVacia())}>Desapilar${j.defensas.estaVacia() ? '' : `<small>reembolso +${j.reembolsoTope()}</small>`}</button>
    </div><div class="pila">`;
  let i = 0;
  for (const d of j.defensas) {
    h += `<button class="bloque${d === e.seleccion ? ' sel' : ''}" data-accion="seleccionar" data-arg="${i}">
      ${i === 0 ? '<span class="marca">TOPE</span>' : ''}${img('defensa-' + d.getTipo().clave, 'mini')}
      <span><b>${esc(d.getNombre())}</b><small>Nv ${d.getNivelActual().getNumeroNivel()} · ${esc(j.mapa.describirUbicacion(d.getCasilla()))}</small></span></button>`;
    i++;
  }
  h += `${j.defensas.estaVacia() ? '<p class="vacio">[ vacía ]</p>' : ''}<div class="base">base</div></div></section>`;

  // Cola circular de munición de la defensa seleccionada
  const d = e.seleccion;
  h += `<section class="caja"><h2>Patrón de munición <span class="etiqueta">Cola circular</span></h2>
    ${d === null ? '<p class="vacio">Selecciona una defensa para ver su patrón.</p>' : htmlPatron(d)}</section>`;
  return h;
}

/**
 * Anillo SVG con el patrón circular; la aguja apunta al próximo disparo.
 * @param {Defensa} d
 */
function htmlPatron(d) {
  const inv = d.getInventario();
  const n = inv.getTamanioPatron();
  const R = n <= 1 ? 0 : Math.max(44, n * 9);
  const r = n <= 1 ? 16 : Math.min(16, ((Math.PI * R) / n) * 0.72);
  const tam = 2 * (R + r + 16);
  const c = tam / 2;
  let fondo = '';
  let nodos = '';
  let lista = '';
  let i = 0;
  for (const { dato, esProximo } of inv.recorrer()) {
    const ang = -Math.PI / 2 + (i * 2 * Math.PI) / Math.max(1, n);
    const x = n === 1 ? c : c + R * Math.cos(ang);
    const y = n === 1 ? c : c + R * Math.sin(ang);
    if (esProximo && n > 1) fondo += `<line x1="${c}" y1="${c}" x2="${x}" y2="${y}" class="aguja"/>`;
    if (n > 1) {
      // flecha de sentido (horario) entre este nodo y el siguiente
      const medio = ang + Math.PI / n;
      const giro = (medio * 180) / Math.PI + 90;
      fondo += `<path d="M -4 -3 L 3 0 L -4 3 Z" transform="translate(${c + R * Math.cos(medio)} ${c + R * Math.sin(medio)}) rotate(${giro})" class="punta"/>`;
    }
    const lado = r * 1.2;
    nodos += `<g class="${esProximo ? 'proximo' : ''}"><circle cx="${x}" cy="${y}" r="${r}"/>
      <image href="${rutaSprite('municion-' + dato.getTipo().clave)}" x="${x - lado / 2}" y="${y - lado / 2}" width="${lado}" height="${lado}"/></g>`;
    lista += `<li${esProximo ? ' class="proximo"' : ''}>${esc(dato.getNombre())}${esProximo ? ' ◀ próximo disparo' : ''}</li>`;
    i++;
  }
  // con un solo nodo, el siguiente es él mismo: se dibuja un lazo
  const anillo = n > 1 ? `<circle cx="${c}" cy="${c}" r="${R}" class="anillo"/>` : `<circle cx="${c}" cy="${c - r - 5}" r="${r * 0.6}" class="anillo"/>`;
  return `<div class="patron-caja"><svg class="patron" viewBox="0 0 ${tam} ${tam}" width="${Math.min(tam, 240)}" role="img" aria-label="Patrón circular de munición">
      ${anillo}${fondo}${nodos}${n > 1 ? `<circle cx="${c}" cy="${c}" r="4" class="eje"/>` : ''}</svg>
    <ol class="lista-patron">${lista}</ol></div>`;
}

/**
 * @param {NodoNivel} nodo
 * @param {Defensa} d
 */
function cajaNivel(nodo, d) {
  const n = nodo.dato;
  return `<div class="nivel${nodo === d.getNodoActual() ? ' actual' : ''}"><b>Nv ${n.getNumeroNivel()}</b>
    <small>x${n.getMultiplicadorDanio()} daño · ${n.getDisparosPorTurno()} disp</small></div>`;
}

/**
 * Niveles en línea mientras solo haya un camino (el hijo izquierdo).
 * @param {NodoNivel} nodo
 * @param {Defensa} d
 * @returns {string}
 */
function cadenaNiveles(nodo, d) {
  const caja = cajaNivel(nodo, d);
  if (nodo.derecho !== null || nodo.izquierdo === null) return caja;
  return caja + '<span class="enlace">—</span>' + cadenaNiveles(nodo.izquierdo, d);
}

/**
 * Último nodo de la cadena: una hoja o el punto donde el árbol se bifurca.
 * @param {NodoNivel} nodo
 * @returns {NodoNivel}
 */
function finDeCadena(nodo) {
  return nodo.derecho === null && nodo.izquierdo !== null ? finDeCadena(nodo.izquierdo) : nodo;
}

/** @param {Defensa} d */
function htmlArbol(d) {
  const activa = d.getRamaActiva();
  const bifurcacion = finDeCadena(d.getRaizMejoras());
  /**
   * @param {NodoNivel | null} nodo
   * @param {import('../motor/NivelMejora.js').RamaMejora} rama
   * @param {string} etiqueta
   */
  const filaRama = (nodo, rama, etiqueta) => {
    if (nodo === null) return '';
    const clase = activa === rama ? ' activa' : activa !== 'BASE' ? ' descartada' : '';
    return `<div class="rama-fila${clase}"><span class="enlace">—</span><span class="etq">${etiqueta}</span>${cadenaNiveles(nodo, d)}</div>`;
  };
  return `<div class="arbol">
    <div class="rama-fila"><span class="etq">BASE</span>${cadenaNiveles(d.getRaizMejoras(), d)}</div>
    <div class="bifurca">
      ${filaRama(bifurcacion.izquierdo, 'RAPIDA', 'IZQ · RÁPIDA')}
      ${filaRama(bifurcacion.derecho, 'DOBLE', 'DER · DOBLE')}
    </div></div>`;
}

// ------------------------------------------------------------------ BITÁCORA Y FIN

/** @param {Juego} j */
export function htmlBitacora(j) {
  let h = '';
  for (const linea of j.getRegistro()) h += `<div>${esc(linea)}</div>`;
  return h || '<div class="vacio">Aquí aparece lo que pasó en el último turno.</div>';
}

/**
 * @param {Juego} j
 * @param {number} recordPrevio
 * @param {boolean} esNuevo
 */
export function htmlResumen(j, recordPrevio, esNuevo) {
  const jug = j.jugador;
  const modo = jug.isModoHardcore() ? 'Hardcore' : 'Normal';
  return `${img('guaytambo', 'arbol-marchito', 'Guaytambo marchito')}
    <h1>¡Se perdieron los Guaytambos!</h1>
    <p>Las plagas llegaron al campo antes de la Fiesta de las Flores y las Frutas.</p>
    <div class="resumen">
      <div class="stat">${img('icono-oleada', 'stat-icono')}<div><small>Oleada alcanzada</small><b>${jug.getOleadaActual()}</b></div></div>
      <div class="stat">${img('icono-eliminados', 'stat-icono')}<div><small>Plagas eliminadas</small><b>${jug.getEnemigosEliminados()}</b></div></div>
      <div class="stat">${img('icono-flor', 'stat-icono')}<div><small>Flores totales</small><b>${jug.getPuntosTotalesAcumulados()}</b></div></div>
      <div class="stat">${img(jug.isModoHardcore() ? 'icono-eliminados' : 'icono-vida', 'stat-icono')}<div><small>Modo</small><b>${jug.isModoHardcore() ? 'Hardcore' : 'Normal'}</b></div></div>
    </div>
    <p class="record${esNuevo ? ' nuevo' : ''}">${esNuevo ? `¡NUEVO RÉCORD ${modo}! (antes: oleada ${recordPrevio})` : `Récord ${modo}: oleada ${recordPrevio}`}</p>`;
}

/**
 * Tabla de un Salón de la Fama, de mayor a menor.
 * @param {import('../motor/SalonFama.js').SalonFama} salon
 * @param {number | null} [resaltado] orden de la entrada visitada en el recorrido
 */
export function htmlSalon(salon, resaltado = null) {
  const modo = salon.hardcore ? 'hardcore' : 'normal';
  const titulo = `<h3>${salon.hardcore ? 'Hardcore' : 'Normal'}</h3>`;
  const mayor = salon.getArbol().obtenerMayor();
  const menor = salon.getArbol().obtenerMenor();
  if (mayor === null || menor === null) return `<div class="salon">${titulo}<p class="vacio">Todavía no hay nombres.</p></div>`;
  let filas = '';
  let puesto = 1;
  for (const e of salon.tabla()) {
    filas += `<tr class="${e.orden === resaltado ? 'resaltado' : ''}"><td>${puesto++}</td><td class="nombre">${esc(e.nombre)}</td><td>${e.oleada}</td><td>${e.eliminados}</td><td><b>${e.puntaje}</b></td>
      <td><button class="btn-chico" data-accion="baja" data-arg="${modo}:${e.orden}" title="Dar de baja">✕</button></td></tr>`;
  }
  return `<div class="salon">${titulo}
    <p class="extremos">Mayor: <b>${mayor.puntaje}</b> · Menor: <b>${menor.puntaje}</b></p>
    <table><thead><tr><th>#</th><th>Nombre</th><th>Oleada</th><th>Bajas</th><th>Puntaje</th><th></th></tr></thead><tbody>${filas}</tbody></table>
    <button class="btn-chico" data-accion="recorrer-salon" data-arg="${modo}">Ver recorrido inorden</button>
    <p class="etiqueta">Árbol binario de búsqueda</p>
    <div class="tabla-scroll">${htmlArbolBinario(salon.getArbol().getRaiz(), (e) => `${e.nombre} · ${e.puntaje}`, (e) => e.orden === resaltado)}</div></div>`;
}
