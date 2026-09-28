# Guardianes del Guaytambo: Tower Defense Ambato

Proyecto de Estructuras de Datos.

- **Fase 1** (consola, Java): carpeta `TowerDefenseAmbato/`.
- **Fase 2** (web): raíz del repo. Es HTML, CSS y JavaScript puro con módulos ES, sin frameworks ni paso de build.

```
index.html
css/estilos.css
js/estructuras/   Cola, Pila, ListaCircular, ListaDoble, ColaCircular, ColaPrioridad (+ nodos)
js/motor/         Juego, GestorOleadas, MazoEnemigos, Jugador, Defensa, TipoDefensa, Municion, TipoMunicion...
js/ui/            Render (canvas), Paneles (HTML), Sprites, Record
js/main.js        pantallas y game loop
assets/sprites/   arte pixel art (PNG)
```

## Estructuras (hechas a mano, con JSDoc `@template T`)

| Estructura      | Uso en el juego                                  |
| --------------- | ------------------------------------------------ |
| `Cola`          | Enemigos en el camino (FIFO)                     |
| `Pila`          | Defensas colocadas; solo se mueve o quita el tope |
| `ListaCircular` | Mazo de 20 enemigos, barajado sin repetir        |
| `ListaDoble`    | Progresión de mejoras (ramas rápida y doble)     |
| `ColaCircular`  | Patrón de munición de cada defensa               |
| `ColaPrioridad` | Objetivo de cada disparo (el más avanzado)       |

El motor (`js/motor/`) no usa el DOM, así que se puede probar desde Node.

## Correr en local

Los módulos ES no funcionan abriendo el archivo con doble clic (`file://`), así que hace falta un servidor estático. Cualquiera de estos sirve:

```bash
python -m http.server 8000
```

```bash
npx serve .
```

Después abre `http://localhost:8000` (o el puerto que indique `serve`). En VS Code también funciona la extensión Live Server.

Para el modo debug con semilla fija: `http://localhost:8000/?seed=123`.

## Desplegar en Vercel

1. Sube el repo a GitHub.
2. En Vercel elige **Add New → Project** e importa el repo.
3. En **Framework Preset** elige **Other**. Deja vacío el comando de build y usa la raíz como directorio de salida.
4. Pulsa **Deploy**.

El archivo `.vercelignore` deja fuera la carpeta de Java.

## Arte

Los sprites de `assets/sprites/` son PNG pixel art: 16×16 para defensas y enemigos, 8×8 para munición e íconos, 24×24 para el guaytambo y 32×32 para los hitos. Se pueden editar en cualquier editor de pixel art (Piskel, Aseprite) sin cambiar el código, siempre que se mantenga el nombre del archivo.
