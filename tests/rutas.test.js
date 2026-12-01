import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sembrar } from '../js/motor/Azar.js';
import { Juego } from '../js/motor/Juego.js';
import { MazoEnemigos } from '../js/motor/MazoEnemigos.js';
import { TipoDefensa } from '../js/motor/TipoDefensa.js';

const rutas = (j) => [...j.mapa.getRutas()];
const enCombate = (j) => [...j.getEnemigos()];
const jugarHastaOleadaNueva = (j) => {
  for (let i = 0; i < 100; i++) {
    j.avanzarTurno();
    if (j.huboOleadaNueva()) return;
  }
  assert.fail('la oleada no terminó');
};

test('las plantillas tienen 7 plagas, 8 animales y 5 climas', () => {
  const mazo = new MazoEnemigos();
  const cuenta = { PLAGA: 0, ANIMAL: 0, CLIMA: 0 };
  for (let i = 0; i < 20; i++) cuenta[mazo.obtenerEnemigoAleatorio().getAmenaza()]++;
  assert.deepEqual(cuenta, { PLAGA: 7, ANIMAL: 8, CLIMA: 5 });
});

test('cada amenaza elige su ruta', () => {
  const j = new Juego(false);
  assert.equal(j.getFase(), 'PREPARACION');
  assert.equal(j.getOleadaPendiente().getTamanio(), 3);
  assert.equal(j.elegirRuta('PLAGA').numero, 1);
  assert.equal(j.elegirRuta('ANIMAL').numero, 1);
  j.colocarDefensa(TipoDefensa.PANADERO_PINLLO, j.mapa.casillaDeCalle('catedral', 'reloj', 2));
  const [r1, r2, r3] = rutas(j);
  assert.deepEqual([j.peligroDe(r1), j.peligroDe(r2), j.peligroDe(r3)], [7, 1, 2]);
  assert.equal(j.elegirRuta('ANIMAL').numero, 2);
  assert.equal(j.elegirRuta('PLAGA').numero, 1);
  j.mapa.cerrarCalle('ficoa', 'montalvo');
  assert.equal(j.elegirRuta('ANIMAL').numero, 3);
  j.mapa.abrirCalle('ficoa', 'montalvo');
  j.mapa.cerrarCalle('catedral', 'reloj');
  assert.equal(j.elegirRuta('PLAGA').numero, 2);
  sembrar(1);
  assert.equal(new Set(Array.from({ length: 60 }, () => j.elegirRuta('CLIMA').numero)).size, 3);
});

test('no se puede colocar ni mover fuera del mapa, y no se cobra', () => {
  const j = new Juego(false);
  const flores = j.jugador.getPuntos();
  assert.equal(j.colocarDefensa(TipoDefensa.PANADERO_PINLLO, 999).ok, false);
  assert.equal(j.jugador.getPuntos(), flores);
  j.colocarDefensa(TipoDefensa.PANADERO_PINLLO, 0);
  assert.equal(j.moverTope(-1).ok, false);
  assert.equal(j.defensas.verTope().getCasilla(), 0);
});

test('al empezar el combate la oleada se reparte y la ruta ya no cambia', () => {
  const j = new Juego(false);
  j.avanzarTurno();
  assert.equal(j.getFase(), 'COMBATE');
  assert.equal(j.getOleadaPendiente().estaVacia(), true);
  assert.equal(enCombate(j).length, 3);
  const antes = new Map(enCombate(j).map((e) => [e, e.getRuta()]));
  j.colocarDefensa(TipoDefensa.PANADERO_PINLLO, j.mapa.casillaDeCalle('catedral', 'reloj', 2));
  j.moverTope(j.mapa.casillaDeCalle('ficoa', 'catedral', 1));
  j.avanzarTurno();
  assert.ok(enCombate(j).length > 0); // la defensa puede haber eliminado a alguno
  for (const e of enCombate(j)) assert.equal(e.getRuta(), antes.get(e));
});

test('superar la oleada vuelve a preparación con la siguiente lista', () => {
  const j = new Juego(false);
  jugarHastaOleadaNueva(j);
  assert.equal(j.getFase(), 'PREPARACION');
  assert.equal(j.jugador.getOleadaActual(), 2);
  assert.equal(j.getOleadaPendiente().getTamanio(), 6);
  assert.equal(enCombate(j).length, 0);
  assert.ok(j.jugador.getVida() < 100);
});

test('una defensa solo dispara a casillas que cubre', () => {
  sembrar(3);
  const j = new Juego(false);
  j.colocarDefensa(TipoDefensa.VENDEDORA_CHOCLO, j.mapa.casillaDeCalle('catedral', 'mercado', 2));
  for (let t = 0; t < 40 && !j.terminado(); t++) {
    j.avanzarTurno();
    for (const ev of j.getDisparos()) {
      const casilla = ev.objetivo.getRuta().casillaEn(ev.objetivo.getPosicion()).id;
      assert.equal(j.mapa.cubre(ev.defensa.getCasilla(), ev.defensa.getRango(), casilla), true);
    }
  }
});

test('nadie adelanta al de enfrente dentro de su cola', () => {
  sembrar(5);
  const j = new Juego(false);
  for (let t = 0; t < 200 && !j.terminado(); t++) {
    j.avanzarTurno();
    for (const ruta of rutas(j)) {
      let anterior = Number.MAX_SAFE_INTEGER;
      for (const e of j.getColaDeRuta(ruta)) {
        assert.ok(e.getPosicion() <= anterior);
        assert.equal(e.getRuta(), ruta);
        anterior = e.getPosicion();
      }
    }
  }
});

test('puntajeCobertura cuenta cada casilla una vez por ruta', () => {
  const j = new Juego(false);
  const cat = j.mapa.casillaDeLugar('catedral');
  // Panadero ±3 desde Catedral (paso 5): 7 casillas en la ruta 1 y 7 en la ruta 3
  assert.equal(j.puntajeCobertura(TipoDefensa.PANADERO_PINLLO, cat), 14);
});
