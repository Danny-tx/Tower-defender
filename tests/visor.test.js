import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Juego } from '../js/motor/Juego.js';
import { NOMBRES_LUGAR } from '../js/motor/Mapa.js';
import { htmlArbolBinario, htmlArbolGeneral } from '../js/ui/VisorArboles.js';
import { htmlVisorMapa } from '../js/ui/VisorMapa.js';

test('el visor del mapa muestra las dos representaciones y las rutas', () => {
  const j = new Juego(false);
  let html = htmlVisorMapa(j);
  for (const nombre of Object.values(NOMBRES_LUGAR)) assert.ok(html.includes(nombre), nombre);
  assert.ok(html.includes('Multilista'));
  assert.ok(html.includes('Matriz de adyacencia'));
  assert.ok(html.includes('acíclico'));
  assert.equal(html.includes('cerrada'), false);
  j.ponerBarricada(j.mapa.casillaDeCalle('ficoa', 'catedral', 2));
  html = htmlVisorMapa(j);
  assert.ok(html.includes('cerrada'));
});

test('el visor del mapa resalta los lugares de un recorrido', () => {
  const html = htmlVisorMapa(new Juego(false), 'mercado');
  assert.equal((html.match(/class="vertice resaltado"/g) ?? []).length, 1);
});

test('los dos visores de árbol muestran las 10 tecnologías y resaltan la misma', () => {
  const t = new Juego(false).tecnologias;
  const texto = (d) => d.nombre;
  const esRiego = (d) => d.clave === 'riego';
  for (const html of [htmlArbolBinario(t.getRaizBinaria(), texto, esRiego), htmlArbolGeneral(t.getRaizGeneral(), texto, esRiego)]) {
    assert.equal((html.match(/class="nodo-arbol/g) ?? []).length, 10);
    assert.equal((html.match(/class="nodo-arbol resaltado"/g) ?? []).length, 1);
    assert.match(html, /nodo-arbol resaltado">Riego a tiempo</);
  }
});

test('un árbol vacío y textos con HTML no rompen el visor', () => {
  assert.ok(htmlArbolBinario(null, String).includes('vacío'));
  const j = new Juego(false);
  const html = htmlArbolGeneral(j.tecnologias.getRaizGeneral(), () => '<i>x</i>');
  assert.equal(html.includes('<i>x</i>'), false);
});
