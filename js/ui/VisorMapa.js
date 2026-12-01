/** El grafo del mapa en vivo: multilista, matriz de adyacencia y rutas. */

import { NOMBRES_LUGAR } from '../motor/Mapa.js';
import { esc } from './Texto.js';

/** @typedef {import('../motor/Mapa.js').Lugar} Lugar */

/**
 * @param {import('../motor/Juego.js').Juego} juego
 * @param {Lugar | null} [resaltado] lugar que se está visitando en el recorrido
 */
export function htmlVisorMapa(juego, resaltado = null) {
  const grafo = juego.mapa.grafo;
  const clase = (/** @type {Lugar} */ l) => (l === resaltado ? ' resaltado' : '');

  let multilista = '';
  for (const lugar of grafo) {
    let arcos = '';
    for (const destino of grafo.obtenerAdyacentes(lugar)) {
      arcos += `<span class="enlace">→</span><span class="arco">${esc(NOMBRES_LUGAR[destino])} <b>${grafo.getPeso(lugar, destino)}</b></span>`;
    }
    multilista += `<div class="fila-lista"><span class="vertice${clase(lugar)}">${esc(NOMBRES_LUGAR[lugar])}
      <small>entran ${grafo.gradoEntrada(lugar)} · salen ${grafo.gradoSalida(lugar)}</small></span>${arcos || '<small class="vacio">sin arcos</small>'}</div>`;
  }

  const { vertices, pesos } = grafo.matrizAdyacencia();
  const corto = (/** @type {Lugar} */ l) => l.slice(0, 3);
  const cabecera = vertices.map((v) => `<th title="${esc(NOMBRES_LUGAR[v])}">${corto(v)}</th>`).join('');
  const filas = vertices
    .map((v, i) => `<tr><th>${esc(NOMBRES_LUGAR[v])}</th>${pesos[i].map((p) => `<td class="${p ? 'hay' : 'cero'}">${p}</td>`).join('')}</tr>`)
    .join('');

  let rutas = '';
  for (const ruta of juego.mapa.getRutas()) {
    const abierta = juego.mapa.estaAbierta(ruta);
    let recorrido = '';
    for (const lugar of ruta.lugares) recorrido += (recorrido ? ' → ' : '') + NOMBRES_LUGAR[lugar];
    rutas += `<tr class="${abierta ? '' : 'no-disponible'}"><td>${ruta.numero}</td><th>${esc(recorrido)}</th><td>${ruta.pasos}</td>
      <td>${juego.peligroDe(ruta)}</td><td>${abierta ? 'abierta' : 'cerrada'}</td></tr>`;
  }

  return `<div class="visor-mapa">
    <div><h3>Multilista <small>cada vértice con su lista de arcos y su contador de referencia</small></h3>${multilista}</div>
    <div><h3>Matriz de adyacencia <small>fila = origen, columna = destino, valor = pasos</small></h3>
      <div class="tabla-scroll"><table class="matriz"><thead><tr><th></th>${cabecera}</tr></thead><tbody>${filas}</tbody></table></div>
      <p>El grafo es <b>${grafo.esCiclico() ? 'cíclico' : 'acíclico'}</b> y dirigido, ponderado por los arcos.</p></div>
    <div><h3>Rutas <small>caminos simples de Ficoa al Campo</small></h3>
      <div class="tabla-scroll"><table class="rutas"><thead><tr><th>#</th><th>Recorrido</th><th>Pasos</th><th>Peligro</th><th>Estado</th></tr></thead><tbody>${rutas}</tbody></table></div></div>
  </div>`;
}
