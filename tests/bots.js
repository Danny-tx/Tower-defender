/** Jugadores automáticos para medir el balance del juego. */
import { azarEntero, sembrar } from '../js/motor/Azar.js';
import { TOTAL_PASOS_CAMINO } from '../js/motor/Enemigo.js';
import { Juego } from '../js/motor/Juego.js';
import { TipoDefensa } from '../js/motor/TipoDefensa.js';

const MAX_TURNOS = 3000;
export const PARTIDAS = 100;

const posiciones = () => Array.from({ length: TOTAL_PASOS_CAMINO + 1 }, (_, i) => i);

/** Posición que más pasos nuevos cubre; en empate, la de mayor cobertura total. */
function mejorPosicion(juego, tipo) {
  const defensas = [...juego.defensas];
  const yaCubierto = (q) => defensas.some((d) => Math.abs(q - d.getPosicionEnCamino()) <= d.getRango());
  const valor = (p) => {
    const alcance = posiciones().filter((q) => Math.abs(q - p) <= tipo.getRango());
    return alcance.filter((q) => !yaCubierto(q)).length * 100 + alcance.length;
  };
  return posiciones().reduce((mejor, p) => (valor(p) > valor(mejor) ? p : mejor), 0);
}

const puedeMejorar = (d) => !d.puedeElegirRama() && d.getNodoActual().siguiente !== null;

/** Compra y mejora al azar mientras haya algo pagable. */
function comprarAlAzar(juego) {
  for (;;) {
    const puntos = juego.jugador.getPuntos();
    const acciones = [];
    for (const tipo of TipoDefensa.values()) {
      if (juego.costoColocar(tipo) <= puntos) {
        acciones.push(() => {
          const todas = posiciones();
          juego.colocarDefensa(tipo, todas[azarEntero(todas.length)]);
        });
      }
    }
    for (const d of juego.defensas) {
      if (juego.costoMejora(d) > puntos) continue;
      if (d.puedeElegirRama()) {
        acciones.push(() => juego.elegirRama(d, 'RAPIDA'), () => juego.elegirRama(d, 'DOBLE'));
      } else if (puedeMejorar(d)) {
        acciones.push(() => juego.mejorar(d));
      }
    }
    if (acciones.length === 0) return;
    acciones[azarEntero(acciones.length)]();
  }
}

/** Tres defensas primero; después concentra el dinero en mejorarlas. */
function comprarBien(juego) {
  for (;;) {
    const puntos = juego.jugador.getPuntos();
    const defensas = [...juego.defensas];
    const pagables = TipoDefensa.values()
      .filter((t) => juego.costoColocar(t) <= puntos)
      .sort((a, b) => b.getCosto() - a.getCosto());
    const colocar = () => juego.colocarDefensa(pagables[0], mejorPosicion(juego, pagables[0]));
    if (defensas.length < 3) {
      if (pagables.length === 0) return;
      colocar();
      continue;
    }
    const mejorables = defensas.filter((d) => d.puedeElegirRama() || puedeMejorar(d));
    const candidata = mejorables
      .filter((d) => juego.costoMejora(d) <= puntos)
      .sort((a, b) => a.getNivelActual().getNumeroNivel() - b.getNivelActual().getNumeroNivel())[0];
    if (candidata) {
      if (candidata.puedeElegirRama()) juego.elegirRama(candidata, 'RAPIDA');
      else juego.mejorar(candidata);
      continue;
    }
    if (mejorables.length === 0 && pagables.length > 0) {
      colocar();
      continue;
    }
    return;
  }
}

/**
 * @param {boolean} hardcore
 * @param {'azar' | 'bien'} estilo
 * @param {number} semilla
 * @returns {number} oleada alcanzada
 */
export function jugarPartida(hardcore, estilo, semilla) {
  sembrar(semilla);
  const juego = new Juego(hardcore);
  const comprar = estilo === 'azar' ? comprarAlAzar : comprarBien;
  for (let turno = 0; turno < MAX_TURNOS && !juego.terminado(); turno++) {
    comprar(juego);
    juego.avanzarTurno();
  }
  return juego.jugador.getOleadaActual();
}

/** Oleada media de las semillas 1 a 100 por modo y estilo. */
export function medir() {
  const media = (hardcore, estilo) => {
    let suma = 0;
    for (let s = 1; s <= PARTIDAS; s++) suma += jugarPartida(hardcore, estilo, s);
    return suma / PARTIDAS;
  };
  return {
    normal: { azar: media(false, 'azar'), bien: media(false, 'bien') },
    hardcore: { azar: media(true, 'azar'), bien: media(true, 'bien') },
  };
}
