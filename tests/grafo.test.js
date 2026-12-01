import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Grafo } from '../js/estructuras/Grafo.js';

const lista = (cola) => [...cola].join('');

/** Grafo del ejemplo de matriz de adyacencia de las diapositivas de la materia. */
function ejemplo() {
  const g = new Grafo();
  for (const v of 'ABCDE') g.insertarVertice(v);
  for (const [a, b] of ['AC', 'AD', 'BC', 'CD', 'CE', 'DE', 'ED']) g.insertarArco(a, b, 1);
  return g;
}

test('matriz de adyacencia, grados, adyacencia e incidencia', () => {
  const g = ejemplo();
  assert.deepEqual(g.matrizAdyacencia().vertices, ['A', 'B', 'C', 'D', 'E']);
  assert.deepEqual(g.matrizAdyacencia().pesos, [
    [0, 0, 1, 1, 0], [0, 0, 1, 0, 0], [0, 0, 0, 1, 1], [0, 0, 0, 0, 1], [0, 0, 0, 1, 0]]);
  assert.equal(g.gradoEntrada('D'), 3);
  assert.equal(g.gradoSalida('D'), 1);
  assert.equal(lista(g.obtenerIncidentes('D')), 'ACE');
  assert.equal(lista(g.obtenerAdyacentes('A')), 'CD');
  assert.equal(g.getPeso('A', 'C'), 1);
  assert.equal(g.getPeso('C', 'A'), null);
  assert.equal([...g].join(''), 'ABCDE');
});

test('caminos y ciclos', () => {
  const g = ejemplo();
  assert.equal(g.esCiclico(), true);
  assert.equal(g.existeCamino('D', 'A'), false);
  assert.equal(g.existeCamino('A', 'A'), true);
  assert.equal(lista(g.caminoDeLongitud('A', 'E', 3)), 'ACDE');
  assert.equal(g.caminoDeLongitud('B', 'A', 2), null);
  assert.deepEqual([...g.caminosSimples('A', 'E')].map(lista), ['ACDE', 'ACE', 'ADE']);
  // las marcas se limpian: la segunda búsqueda da lo mismo
  assert.deepEqual([...g.caminosSimples('A', 'E')].map(lista), ['ACDE', 'ACE', 'ADE']);
});

test('caminosSimples avisa cada vértice visitado', () => {
  const visitados = [];
  ejemplo().caminosSimples('A', 'E', (v) => visitados.push(v));
  assert.equal(visitados.join(''), 'ACDEEDE');
});

test('altas y bajas mantienen el contador de referencia', () => {
  const g = ejemplo();
  assert.equal(g.insertarArco('A', 'C', 1), false);
  assert.equal(g.insertarVertice('A'), false);
  assert.equal(g.eliminarArco('A', 'B'), false);
  assert.equal(g.eliminarVertice('D'), true);
  assert.equal(g.gradoEntrada('E'), 1);
  assert.equal(g.esCiclico(), false);
  assert.equal(g.sonAdyacentes('A', 'D'), false);
  assert.equal(g.getCantidadVertices(), 4);
  assert.equal(g.eliminarArco('A', 'C'), true);
  assert.equal(g.gradoEntrada('C'), 1);
});

test('insertarArco puede reponer un arco en su posición original', () => {
  const g = ejemplo();
  assert.equal(g.posicionArco('A', 'C'), 0);
  assert.equal(g.posicionArco('A', 'B'), -1);
  g.eliminarArco('A', 'C');
  assert.equal(g.insertarArco('A', 'C', 1, 0), true);
  assert.equal(lista(g.obtenerAdyacentes('A')), 'CD');
  g.insertarArco('A', 'B', 1, 1);
  assert.equal(lista(g.obtenerAdyacentes('A')), 'CBD');
  g.insertarArco('A', 'E', 1, 99); // posición fuera de rango: al final
  assert.equal(lista(g.obtenerAdyacentes('A')), 'CBDE');
  assert.equal(g.gradoEntrada('C'), 2); // A -> C y B -> C
  assert.equal(g.gradoEntrada('B'), 1);
});

test('eliminar el primer y el último vértice deja la lista usable', () => {
  const g = ejemplo();
  g.eliminarVertice('A');
  g.eliminarVertice('E');
  g.insertarVertice('F');
  assert.equal([...g].join(''), 'BCDF');
  assert.equal(g.gradoEntrada('C'), 1);
});

test('grafo vacío, vértices inexistentes y bucles', () => {
  const g = new Grafo();
  assert.equal(g.estaVacio(), true);
  assert.equal(g.esCiclico(), false);
  assert.equal(g.insertarArco('X', 'Y', 1), false);
  assert.equal(g.eliminarVertice('X'), false);
  assert.equal(g.sonAdyacentes('X', 'Y'), false);
  assert.equal(g.getPeso('X', 'Y'), null);
  assert.equal(g.gradoEntrada('X'), 0);
  assert.equal(g.gradoSalida('X'), 0);
  assert.equal(g.obtenerAdyacentes('X').estaVacia(), true);
  assert.equal(g.obtenerIncidentes('X').estaVacia(), true);
  assert.equal(g.existeCamino('X', 'X'), false);
  assert.equal(g.caminoDeLongitud('X', 'Y', 1), null);
  assert.equal(g.caminosSimples('X', 'Y').estaVacia(), true);
  g.insertarVertice('A');
  assert.equal(g.estaVacio(), false);
  g.insertarArco('A', 'A', 1);
  assert.equal(g.esCiclico(), true);
});
