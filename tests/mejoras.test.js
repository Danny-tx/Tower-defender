import assert from 'node:assert/strict';
import { test } from 'node:test';
import { NodoArbol } from '../js/estructuras/NodoArbol.js';
import { Defensa } from '../js/motor/Defensa.js';
import { Juego } from '../js/motor/Juego.js';
import { TipoDefensa } from '../js/motor/TipoDefensa.js';

test('NodoArbol enlaza al padre y calcula su nivel', () => {
  const raiz = new NodoArbol('a');
  const hijo = raiz.ponerIzquierdo('b');
  const nieto = hijo.ponerDerecho('c');
  assert.equal(nieto.padre, hijo);
  assert.equal(nieto.nivel(), 3);
  assert.equal(raiz.esHoja(), false);
  assert.equal(nieto.esHoja(), true);
});

test('mejorar, ramificar y degradar por el árbol', () => {
  const d = new Defensa(TipoDefensa.VENDEDORA_CHOCLO, 0); // casilla 0
  assert.equal(d.getNodoActual().nivel(), 1);
  assert.equal(d.puedeDegradar(), false);
  d.mejorar();
  assert.equal(d.puedeElegirRama(), true);
  assert.throws(() => d.mejorar());
  d.elegirRama('DOBLE');
  assert.equal(d.getNodoActual(), d.getRaizMejoras().izquierdo.derecho);
  d.mejorar();
  assert.equal(d.getNodoActual().nivel(), 4);
  assert.equal(d.getNivelActual().getNumeroNivel(), 4);
  assert.equal(d.puedeMejorar(), false);
  assert.throws(() => d.mejorar());
  d.degradar();
  d.degradar();
  assert.equal(d.puedeElegirRama(), true);
});

test('degradar devuelve la mitad del nivel', () => {
  const j = new Juego(false);
  j.jugador.gastarPuntos(j.jugador.getPuntos() - 110); // quedan 110 flores
  j.colocarDefensa(TipoDefensa.VENDEDORA_CHOCLO, 0); // 50
  const d = j.defensas.verTope();
  j.mejorar(d); // 29
  assert.equal(j.reembolsoDegradar(d), 11);
  j.desmejorar(d);
  assert.equal(j.jugador.getPuntos(), 40);
  assert.equal(j.desmejorar(d).ok, false);
  assert.equal(j.jugador.getPuntos(), 40);
});
