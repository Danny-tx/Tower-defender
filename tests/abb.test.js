import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ArbolABB } from '../js/estructuras/ArbolABB.js';

const arbol = (...numeros) => {
  const t = new ArbolABB((a, b) => a - b);
  for (const n of numeros) t.insertar(n);
  return t;
};

/** Cada hijo debe apuntar a su padre. */
function comprobarPadres(nodo) {
  if (nodo === null) return;
  for (const hijo of [nodo.izquierdo, nodo.derecho]) {
    if (hijo) assert.equal(hijo.padre, nodo);
    comprobarPadres(hijo);
  }
}

test('recorridos, mayor, menor y búsqueda', () => {
  const t = arbol(50, 30, 70, 20, 40, 60, 80);
  assert.deepEqual([...t.inorden()], [20, 30, 40, 50, 60, 70, 80]);
  assert.deepEqual([...t.preorden()], [50, 30, 20, 40, 70, 60, 80]);
  assert.deepEqual([...t.postorden()], [20, 40, 30, 60, 80, 70, 50]);
  assert.equal(t.obtenerMayor(), 80);
  assert.equal(t.obtenerMenor(), 20);
  assert.equal(t.buscar(60), 60);
  assert.equal(t.buscar(65), null);
  assert.equal(t.getTamanio(), 7);
});

test('bajas: hoja, un hijo y dos hijos en la raíz', () => {
  const t = arbol(50, 30, 70, 20, 40, 60, 80);
  assert.equal(t.eliminar(20), true); // hoja
  assert.equal(t.eliminar(30), true); // un hijo
  comprobarPadres(t.getRaiz());
  assert.equal(t.eliminar(50), true); // dos hijos, en la raíz
  assert.equal(t.eliminar(99), false);
  assert.deepEqual([...t.inorden()], [40, 60, 70, 80]);
  assert.equal(t.getTamanio(), 4);
  assert.equal(t.getRaiz().padre, null);
  comprobarPadres(t.getRaiz());
});

test('dos hijos cuando el sucesor tiene un hijo derecho', () => {
  const t = arbol(50, 30, 80, 60, 90, 70);
  assert.equal(t.eliminar(50), true); // sucesor 60, que tiene a 70
  assert.deepEqual([...t.preorden()], [60, 30, 80, 70, 90]);
  comprobarPadres(t.getRaiz());
});

test('se puede vaciar y volver a llenar', () => {
  const t = arbol(2, 1, 3);
  for (const n of [1, 2, 3]) t.eliminar(n);
  assert.equal(t.getRaiz(), null);
  assert.equal(t.obtenerMayor(), null);
  assert.equal(t.obtenerMenor(), null);
  assert.equal(t.inorden().estaVacia(), true);
  t.insertar(5);
  assert.equal(t.obtenerMayor(), 5);
});
