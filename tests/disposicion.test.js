import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Mapa } from '../js/motor/Mapa.js';
import { ARBOLES, CELDAS, COLS, FILAS, HITOS_CELDAS, RANURAS } from '../js/ui/Disposicion.js';

const clave = ([c, f]) => `${c},${f}`;

test('cada casilla y cada ranura tiene una celda propia dentro del lienzo', () => {
  assert.equal(CELDAS.length, 46);
  assert.equal(RANURAS.length, 46);
  assert.ok(COLS <= 16 && FILAS <= 12);
  const todas = [...CELDAS, ...RANURAS, ...Object.values(HITOS_CELDAS)];
  for (const [c, f] of todas) assert.ok(c >= 0 && c < COLS && f >= 0 && f < FILAS, `fuera: ${c},${f}`);
  assert.equal(new Set(todas.map(clave)).size, todas.length);
});

test('las casillas consecutivas de cada ruta se tocan (recto o en diagonal)', () => {
  for (const ruta of new Mapa().getRutas()) {
    let previa = null;
    for (const casilla of ruta.casillas) {
      const [c, f] = CELDAS[casilla.id];
      if (previa) {
        const d = Math.max(Math.abs(c - previa[0]), Math.abs(f - previa[1]));
        assert.equal(d, 1, `ruta ${ruta.numero}: salto hacia la casilla ${casilla.id} (${c},${f})`);
      }
      previa = [c, f];
    }
  }
});

test('cada ranura está junto a su casilla', () => {
  for (let id = 0; id < CELDAS.length; id++) {
    const d = Math.max(Math.abs(CELDAS[id][0] - RANURAS[id][0]), Math.abs(CELDAS[id][1] - RANURAS[id][1]));
    assert.ok(d <= 2, `ranura lejos de la casilla ${id}`);
  }
});

test('los árboles de adorno no tapan casillas, ranuras ni lugares', () => {
  const ocupadas = new Set([...CELDAS, ...RANURAS, ...Object.values(HITOS_CELDAS)].map(clave));
  for (const celda of ARBOLES) {
    assert.ok(celda[0] >= 0 && celda[0] < COLS && celda[1] >= 0 && celda[1] < FILAS, `fuera: ${celda}`);
    assert.equal(ocupadas.has(clave(celda)), false, `árbol encima de ${celda}`);
  }
});
