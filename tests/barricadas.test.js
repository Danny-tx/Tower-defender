import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sembrar } from '../js/motor/Azar.js';
import { Juego } from '../js/motor/Juego.js';

const en = (j, o, d) => j.mapa.casillaDeCalle(o, d, 2);
/** Partida con una cantidad fija de flores, para no depender del balance. */
function juego(flores = 110) {
  const j = new Juego(false);
  j.jugador.gastarPuntos(j.jugador.getPuntos() - flores);
  return j;
}

test('poner, rechazar y quitar barricadas en preparación', () => {
  const j = juego();
  assert.equal(j.ponerBarricada(j.mapa.casillaDeLugar('catedral')).ok, false);
  assert.equal(j.ponerBarricada(999).ok, false);
  assert.equal(j.ponerBarricada(en(j, 'ficoa', 'catedral')).ok, true);
  assert.equal(j.jugador.getPuntos(), 85);
  assert.equal(j.ponerBarricada(en(j, 'uta', 'campo')).ok, false); // dejaría sin camino
  assert.equal(j.mapa.grafo.sonAdyacentes('uta', 'campo'), true);
  assert.equal(j.ponerBarricada(en(j, 'ficoa', 'catedral')).ok, false); // calle ya cerrada
  assert.equal(j.jugador.getPuntos(), 85);
  assert.equal(j.getRutaPrevista('PLAGA').numero, 2);
  assert.equal(j.getRutaPrevista('ANIMAL').numero, 2);
  assert.equal(j.getRutaPrevista('CLIMA'), null);
  // cualquier casilla de la calle sirve para quitarla
  assert.equal(j.quitarBarricada(j.mapa.casillaDeCalle('ficoa', 'catedral', 4)).ok, true);
  assert.equal(j.jugador.getPuntos(), 110);
  assert.equal(j.quitarBarricada(en(j, 'ficoa', 'catedral')).ok, false);
  assert.equal(j.getBarricadas().estaVacia(), true);
});

test('máximo dos barricadas', () => {
  const j = juego();
  j.ponerBarricada(en(j, 'catedral', 'reloj'));
  j.ponerBarricada(en(j, 'montalvo', 'reloj')); // queda la ruta 3
  assert.equal(j.ponerBarricada(en(j, 'uta', 'campo')).ok, false);
  assert.equal(j.jugador.getPuntos(), 60);
  assert.equal(j.getBarricadas().getTamanio(), 2);
  assert.equal(j.mapa.grafo.sonAdyacentes('uta', 'campo'), true);
});

test('sin flores suficientes no se cierra la calle', () => {
  const j = juego(10);
  assert.equal(j.ponerBarricada(en(j, 'ficoa', 'catedral')).ok, false);
  assert.equal(j.mapa.grafo.sonAdyacentes('ficoa', 'catedral'), true);
  assert.equal(j.jugador.getPuntos(), 10);
});

test('en combate no se pueden poner ni quitar', () => {
  const j = new Juego(false);
  j.ponerBarricada(en(j, 'ficoa', 'catedral'));
  j.avanzarTurno();
  const puntos = j.jugador.getPuntos();
  assert.equal(j.quitarBarricada(en(j, 'ficoa', 'catedral')).ok, false);
  assert.equal(j.ponerBarricada(en(j, 'catedral', 'reloj')).ok, false);
  assert.equal(j.jugador.getPuntos(), puntos);
  assert.equal(j.getBarricadas().getTamanio(), 1);
});

test('plagas y animales evitan la calle cerrada y al superar la oleada se retira sin reembolso', () => {
  sembrar(2);
  const j = new Juego(false);
  j.ponerBarricada(en(j, 'ficoa', 'catedral'));
  j.avanzarTurno();
  for (const e of j.getEnemigos()) {
    if (e.getAmenaza() !== 'CLIMA') assert.equal(e.getRuta().numero, 2);
  }
  while (!j.huboOleadaNueva()) {
    const antes = j.jugador.getPuntos();
    j.avanzarTurno();
    if (j.huboOleadaNueva()) assert.equal(j.jugador.getPuntos(), antes);
  }
  assert.equal(j.getBarricadas().estaVacia(), true);
  assert.equal([...j.mapa.getRutasAbiertas()].length, 3);
});
