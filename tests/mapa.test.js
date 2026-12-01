import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Mapa } from '../js/motor/Mapa.js';

const numeros = (rutas) => [...rutas].map((r) => r.numero);

test('7 lugares, 46 casillas y 3 rutas numeradas', () => {
  const m = new Mapa();
  assert.equal([...m.getCasillas()].length, 46);
  assert.deepEqual([...m.getRutas()].map((r) => [...r.lugares].join('-')), [
    'ficoa-catedral-reloj-uta-campo',
    'ficoa-montalvo-reloj-uta-campo',
    'ficoa-catedral-mercado-campo']);
  assert.deepEqual([...m.getRutas()].map((r) => r.pasos), [20, 21, 21]);
  assert.equal(m.grafo.esCiclico(), false);
});

test('cada ruta es una ListaDoble de casillas del inicio al campo', () => {
  const m = new Mapa();
  for (const ruta of m.getRutas()) {
    assert.equal(ruta.casillas.getTamanio(), ruta.pasos + 1);
    assert.equal(ruta.casillaEn(0).lugar, 'ficoa');
    assert.equal(ruta.casillaEn(ruta.pasos).lugar, 'campo');
    assert.equal(ruta.nodoDe(ruta.casillaEn(3).id).anterior.dato, ruta.casillaEn(2));
  }
  const [r1] = [...m.getRutas()];
  assert.equal(r1.casillaEn(5).lugar, 'catedral');
  assert.equal(r1.casillaEn(99).lugar, 'campo');
  assert.equal(r1.nodoDe(m.casillaDeLugar('mercado')), null);
});

test('cobertura: se mide a lo largo de las rutas que pasan por la defensa', () => {
  const m = new Mapa();
  const ck1 = m.casillaDeCalle('catedral', 'mercado', 1);
  assert.equal(m.cubre(ck1, 2, m.casillaDeCalle('ficoa', 'catedral', 4)), true);
  assert.equal(m.cubre(ck1, 2, m.casillaDeCalle('catedral', 'reloj', 1)), false);
  assert.equal(m.cubre(ck1, 2, m.casillaDeCalle('ficoa', 'catedral', 3)), false);
  const cat = m.casillaDeLugar('catedral');
  assert.equal(m.cubre(cat, 2, m.casillaDeCalle('catedral', 'reloj', 1)), true);
  assert.equal(m.cubre(cat, 2, ck1), true);
  assert.equal(m.cubre(cat, 2, m.casillaDeCalle('montalvo', 'reloj', 1)), false);
  // Catedral ±2: ella, dos hacia Ficoa y dos por cada una de las dos calles que salen
  const cubiertas = [...m.casillasCubiertas(cat, 2)];
  assert.equal(cubiertas.length, 7);
  assert.equal(new Set(cubiertas).size, 7);
});

test('cerrar calles nunca deja el campo sin camino', () => {
  const m = new Mapa();
  assert.equal(m.cerrarCalle('ficoa', 'catedral'), true);
  assert.deepEqual(numeros(m.getRutasAbiertas()), [2]);
  assert.equal(m.cerrarCalle('uta', 'campo'), false);
  assert.equal(m.grafo.sonAdyacentes('uta', 'campo'), true);
  assert.equal(m.grafo.getPeso('uta', 'campo'), 5);
  assert.equal(m.cerrarCalle('ficoa', 'catedral'), false);
  m.abrirCalle('ficoa', 'catedral');
  assert.deepEqual(numeros(m.getRutasAbiertas()), [1, 2, 3]);
  assert.deepEqual(numeros(m.getRutas()), [1, 2, 3]);
  assert.equal(m.cerrarCalle('campo', 'ficoa'), false);
});

test('cerrar y abrir calles deja la multilista exactamente como estaba', () => {
  const m = new Mapa();
  const multilista = () => [...m.grafo].map((v) => `${v}:${[...m.grafo.obtenerAdyacentes(v)].join(',')}`).join(' ');
  const original = multilista();
  m.cerrarCalle('montalvo', 'reloj');
  assert.equal(m.cerrarCalle('ficoa', 'catedral'), false); // rechazada: se repone
  m.abrirCalle('montalvo', 'reloj');
  assert.equal(multilista(), original);
  m.cerrarCalle('ficoa', 'catedral');
  m.cerrarCalle('catedral', 'reloj');
  m.abrirCalle('ficoa', 'catedral'); // se abre en otro orden
  m.abrirCalle('catedral', 'reloj');
  assert.equal(multilista(), original);
});

test('ubicaciones y casillas inexistentes', () => {
  const m = new Mapa();
  assert.equal(m.describirUbicacion(m.casillaDeLugar('catedral')), 'en Catedral');
  assert.equal(m.describirUbicacion(m.casillaDeCalle('ficoa', 'catedral', 2)), 'entre Ficoa y Catedral');
  assert.equal(m.getCasilla(999), null);
  assert.equal(m.getCasilla(m.casillaDeLugar('ficoa')).calle, null);
});

test('cada mapa es independiente', () => {
  new Mapa().cerrarCalle('ficoa', 'catedral');
  assert.deepEqual(numeros(new Mapa().getRutasAbiertas()), [1, 2, 3]);
});
