import assert from 'node:assert/strict';
import { test } from 'node:test';
import { jugarPartida } from './bots.js';

test('la partida de un bot termina y es reproducible', () => {
  const a = jugarPartida(false, 'bien', 7);
  assert.ok(a > 1);
  assert.equal(jugarPartida(false, 'bien', 7), a);
});
