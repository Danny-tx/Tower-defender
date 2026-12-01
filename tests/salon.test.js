import assert from 'node:assert/strict';
import { test } from 'node:test';
import { registroUnico, SalonFama } from '../js/motor/SalonFama.js';
import { htmlSalon } from '../js/ui/Paneles.js';

/** Almacén en memoria con la misma interfaz que localStorage. */
function almacen(inicial) {
  const datos = new Map();
  if (inicial !== undefined) datos.set('td-ambato-salon-normal', inicial);
  return { getItem: (k) => datos.get(k) ?? null, setItem: (k, v) => datos.set(k, String(v)), datos };
}

const nombres = (salon) => [...salon.tabla()].map((e) => e.nombre);

test('puntaje y nombres', () => {
  assert.equal(SalonFama.puntaje(5, 12), 512);
  const s = new SalonFama(almacen(), false);
  assert.equal(s.registrar('  Ana  ', 5, 12).nombre, 'Ana');
  assert.equal(s.registrar('   ', 1, 0).nombre, 'Anónimo');
  assert.equal(s.registrar('abcdefghijklmnopqrst', 1, 0).nombre, 'abcdefghijkl');
});

test('la tabla va de mayor a menor y en empate manda la más antigua', () => {
  const s = new SalonFama(almacen(), false);
  s.registrar('b', 3, 0);
  s.registrar('a', 7, 0);
  s.registrar('primero', 5, 0);
  s.registrar('segundo', 5, 0);
  assert.deepEqual(nombres(s), ['a', 'primero', 'segundo', 'b']);
});

test('solo quedan los 10 mejores', () => {
  const s = new SalonFama(almacen(), false);
  for (const oleada of [5, 9, 2, 7, 11, 1, 8, 4, 10, 6, 3]) s.registrar('j' + oleada, oleada, 0);
  assert.equal(nombres(s).length, SalonFama.MAXIMO);
  assert.equal(nombres(s).includes('j1'), false);
  assert.equal(nombres(s)[0], 'j11');
});

test('recargar reconstruye el mismo árbol y las bajas persisten', () => {
  const a = almacen();
  const s = new SalonFama(a, false);
  for (const oleada of [5, 3, 8, 4]) s.registrar('j' + oleada, oleada, 0);
  const forma = (salon) => [...salon.getArbol().preorden()].map((e) => e.nombre);
  assert.deepEqual(forma(new SalonFama(a, false)), forma(s));
  const baja = [...s.tabla()][0];
  assert.equal(s.darDeBaja(baja.orden), true);
  assert.equal(s.darDeBaja(999), false);
  assert.deepEqual(nombres(new SalonFama(a, false)), ['j5', 'j4', 'j3']);
});

test('después de recargar los números de orden no se repiten', () => {
  const a = almacen();
  new SalonFama(a, false).registrar('uno', 5, 0);
  const s = new SalonFama(a, false);
  s.registrar('dos', 5, 0);
  assert.deepEqual(nombres(s), ['uno', 'dos']);
});

test('cada modo tiene su ranking', () => {
  const a = almacen();
  new SalonFama(a, false).registrar('normal', 2, 0);
  assert.equal(nombres(new SalonFama(a, true)).length, 0);
});

test('datos dañados o almacenamiento bloqueado no rompen el juego', () => {
  const entradaMala = '[{"nombre":1,"oleada":"x","eliminados":0,"orden":1}]';
  for (const basura of ['{}', '[{"x":1}]', 'no-json', 'null', '5', '[null]', entradaMala]) {
    const s = new SalonFama(almacen(basura), false);
    assert.equal(nombres(s).length, 0, basura);
    s.registrar('ok', 1, 0);
    assert.deepEqual(nombres(s), ['ok']);
  }
  const bloqueado = {
    getItem: () => { throw new Error('bloqueado'); },
    setItem: () => { throw new Error('bloqueado'); },
  };
  const s = new SalonFama(bloqueado, false);
  s.registrar('sin disco', 1, 0);
  assert.deepEqual(nombres(s), ['sin disco']);
  assert.deepEqual(nombres(new SalonFama(null, false)), []);
});

test('un nombre con HTML se muestra como texto', () => {
  const s = new SalonFama(almacen(), false);
  s.registrar('<img src=x>', 1, 0);
  const html = htmlSalon(s);
  assert.equal(html.includes('<img src=x>'), false);
  assert.equal(html.includes('&#60;img src=x&#62;'), true);
});

test('una partida se registra una sola vez', () => {
  const s = new SalonFama(almacen(), false);
  const guardar = registroUnico(s, 4, 10);
  assert.equal(guardar('Ana').puntaje, 410);
  assert.equal(guardar('Ana'), null);
  assert.deepEqual(nombres(s), ['Ana']);
});
