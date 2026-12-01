import assert from 'node:assert/strict';
import { test } from 'node:test';
import { NodoGeneral, transformarABinario } from '../js/estructuras/ArbolGeneral.js';
import { Cola } from '../js/estructuras/Cola.js';
import { sembrar } from '../js/motor/Azar.js';
import { Juego } from '../js/motor/Juego.js';
import { Municion } from '../js/motor/Municion.js';
import { Tecnologias } from '../js/motor/Tecnologias.js';
import { TipoDefensa } from '../js/motor/TipoDefensa.js';
import { TipoMunicion } from '../js/motor/TipoMunicion.js';

/** Juego con flores de sobra y esas tecnologías compradas. */
function juegoCon(...claves) {
  const j = new Juego(false);
  j.jugador.ganarPuntos(500);
  for (const clave of claves) assert.equal(j.desbloquearTecnologia(clave).ok, true, clave);
  return j;
}

test('transformar árbol general a binario: primer hijo y siguiente hermano', () => {
  const a = new NodoGeneral('a');
  const b = a.agregarHijo('b');
  a.agregarHijo('c');
  a.agregarHijo('d');
  b.agregarHijo('e');
  const bin = transformarABinario(a);
  assert.equal(bin.derecho, null);
  assert.equal(bin.izquierdo.dato, 'b');
  assert.equal(bin.izquierdo.derecho.dato, 'c');
  assert.equal(bin.izquierdo.derecho.derecho.dato, 'd');
  assert.equal(bin.izquierdo.izquierdo.dato, 'e');
  assert.equal(bin.izquierdo.derecho.padre, bin.izquierdo);
});

test('el árbol de tecnologías se consulta en su forma binaria', () => {
  const t = new Tecnologias();
  const raiz = t.getRaizBinaria();
  assert.equal(raiz.derecho, null);
  assert.equal(raiz.izquierdo.dato.clave, 'cosecha');
  assert.equal(raiz.izquierdo.derecho.dato.clave, 'oficios');
  assert.equal(raiz.izquierdo.derecho.derecho.dato.clave, 'minga');
  assert.equal(raiz.izquierdo.izquierdo.dato.clave, 'abono');
  assert.equal(raiz.izquierdo.izquierdo.derecho.dato.clave, 'riego');
  assert.equal(t.getRaizGeneral().dato.clave, 'comuna');
  assert.equal(t.padreGeneral('riego'), 'cosecha');
  assert.equal(t.padreGeneral('minga'), 'comuna');
  assert.equal(t.padreGeneral('comuna'), null);
  assert.equal(t.padreGeneral('nada'), null);
  assert.equal(t.buscar('cuadrilla').dato.costo, 60);
});

test('solo se desbloquea con el padre general ya desbloqueado', () => {
  const t = new Tecnologias();
  assert.equal(t.estaDesbloqueada('comuna'), true);
  assert.equal(t.desbloquear('abono'), false);
  assert.equal(t.desbloquear('cosecha'), true);
  assert.equal(t.desbloquear('cosecha'), false);
  assert.equal(t.desbloquear('abono'), true);
  assert.equal(t.desbloquear('nada'), false);
  assert.equal(t.puedeDesbloquear('riego'), true);
  assert.equal(t.puedeDesbloquear('receta'), false);
});

test('comprar cobra el costo y sin flores no desbloquea', () => {
  const j = new Juego(false);
  j.jugador.gastarPuntos(j.jugador.getPuntos() - 110); // quedan 110 flores
  assert.equal(j.desbloquearTecnologia('cosecha').ok, true);
  assert.equal(j.jugador.getPuntos(), 80);
  assert.equal(j.desbloquearTecnologia('abono').ok, true); // 20
  assert.equal(j.desbloquearTecnologia('oficios').ok, false);
  assert.equal(j.jugador.getPuntos(), 20);
  assert.equal(j.tecnologias.estaDesbloqueada('oficios'), false);
});

test('receta: +10% de daño, también en los disparos', () => {
  const j = juegoCon('oficios', 'receta');
  j.colocarDefensa(TipoDefensa.VENDEDORA_CHOCLO, j.mapa.casillaDeLugar('ficoa'));
  const d = j.defensas.verTope();
  assert.equal(j.danioDe(d), 54);
  j.avanzarTurno();
  const [disparo] = j.getDisparos();
  assert.equal(disparo.objetivo.getVidaActual(), disparo.objetivo.getVidaBase() - 54);
});

test('feria: munición 25% más barata', () => {
  const patron = new Cola();
  patron.encolar(new Municion(TipoMunicion.EXPLOSIVA));
  patron.encolar(new Municion(TipoMunicion.EXPLOSIVA));
  assert.equal(new Juego(false).costoPatron(patron), 16);
  const j = juegoCon('oficios', 'feria');
  assert.equal(j.costoPatron(patron), 12);
  j.colocarDefensa(TipoDefensa.PANADERO_PINLLO, 0);
  const antes = j.jugador.getPuntos();
  j.comprarMunicion(j.defensas.verTope(), patron, true);
  assert.equal(j.jugador.getPuntos(), antes - 12);
});

test('riego: curar cuesta la mitad; en Hardcore no se vende', () => {
  assert.equal(new Juego(false).costoVida(), 15);
  const j = juegoCon('cosecha', 'riego');
  assert.equal(j.costoVida(), 8);
  j.jugador.recibirDanio(30);
  const antes = j.jugador.getPuntos();
  assert.equal(j.comprarVida().ok, true);
  assert.equal(j.jugador.getPuntos(), antes - 8);
  assert.equal(j.jugador.getVida(), 85);
  const h = new Juego(true);
  h.jugador.ganarPuntos(500);
  h.desbloquearTecnologia('cosecha');
  assert.equal(h.desbloquearTecnologia('riego').ok, false);
});

test('abono: +1 flor por enemigo eliminado', () => {
  const ganado = (conAbono) => {
    sembrar(4);
    const j = conAbono ? juegoCon('cosecha', 'abono') : juegoCon();
    for (let i = 0; i < 3; i++) j.colocarDefensa(TipoDefensa.VENDEDORA_CHOCLO, j.mapa.casillaDeLugar('ficoa'));
    const antes = j.jugador.getPuntosTotalesAcumulados();
    while (!j.huboOleadaNueva()) j.avanzarTurno();
    return [j.jugador.getPuntosTotalesAcumulados() - antes, j.jugador.getEnemigosEliminados()];
  };
  const [sin, bajas] = ganado(false);
  const [con, bajasCon] = ganado(true);
  assert.ok(bajas > 0);
  assert.equal(bajasCon, bajas);
  assert.equal(con, sin + bajas);
});

test('minga: barricadas a 15 flores y una tercera', () => {
  const j = juegoCon('minga', 'madera', 'cuadrilla');
  assert.equal(j.costoBarricada(), 15);
  assert.equal(j.maxBarricadas(), 3);
  const antes = j.jugador.getPuntos();
  j.ponerBarricada(j.mapa.casillaDeCalle('ficoa', 'catedral', 2));
  assert.equal(j.jugador.getPuntos(), antes - 15);
});

test('una partida nueva empieza con el mapa completo y el árbol bloqueado', () => {
  const j = juegoCon('minga', 'madera', 'cuadrilla');
  j.ponerBarricada(j.mapa.casillaDeCalle('ficoa', 'catedral', 2));
  const nuevo = new Juego(false);
  assert.equal([...nuevo.mapa.getRutasAbiertas()].length, 3);
  assert.equal(nuevo.costoBarricada(), 25);
  assert.equal(nuevo.tecnologias.estaDesbloqueada('minga'), false);
  assert.equal(nuevo.tecnologias.estaDesbloqueada('comuna'), true);
});
