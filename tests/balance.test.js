import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { medir } from './bots.js';

/** Oleada media de la versión anterior (un solo camino), medida con los mismos bots. */
const base = JSON.parse(readFileSync(new URL('./balance-base.json', import.meta.url), 'utf8'));
const TOLERANCIA = 2;

test('la dificultad queda a ±2 oleadas de la versión anterior', () => {
  const ahora = medir();
  const fuera = [];
  for (const modo of ['normal', 'hardcore']) {
    for (const estilo of ['azar', 'bien']) {
      if (Math.abs(ahora[modo][estilo] - base[modo][estilo]) > TOLERANCIA) {
        fuera.push(`${modo} ${estilo}: ${ahora[modo][estilo]} (antes ${base[modo][estilo]})`);
      }
    }
  }
  assert.deepEqual(fuera, []);
});
