# Dinodex

Juego web 3D para aprender de dinosaurios jugando. Eres un explorador que se para junto a dinosaurios de tamaño real, abre su ficha y supera su minijuego.

**Prototipo 1: Tyrannosaurus rex.** Un claro del Cretácico, un T. rex de 12,3 m, su ficha con regla de escala, tres pistas escondidas y el minijuego "Escapa del T. rex".

## Cómo jugarlo en tu computador

No hay que compilar nada. Desde esta carpeta:

```
npx http-server -p 8080 -c-1
```

Luego abre http://localhost:8080.

| Acción | Computador | Celular |
| --- | --- | --- |
| Caminar / correr | WASD o flechas / Shift | Pulgar izquierdo |
| Mirar | Arrastrar | Pulgar derecho |
| Abrir ficha | Clic en el T. rex o E | Tocar al T. rex |
| Ver con tus ojos | V | Botón "Mis ojos" |
| Minijuego | Flechas o WASD | Deslizar |

## Estructura

| Archivo | Qué hace |
| --- | --- |
| `index.html`, `css/juego.css` | Pantallas y estilos |
| `js/main.js` | Flujo del juego, controles, cámara, comportamiento del T. rex, ficha |
| `js/run.js` | Minijuego y sus preguntas (`PREGUNTAS`) |
| `js/rex.js`, `js/human.js` | Modelos y animación, en metros reales |
| `js/sculpt.js` | Convierte formas simples en una malla orgánica con huesos |
| `js/world.js` | Terreno, plantas, cielo y luz |
| `js/audio.js` | Sonidos sintetizados |
| `js/three.min.js` | Three.js r160 (licencia MIT) |

Los modelos, texturas y sonidos se generan con código: no hay recursos de terceros, salvo Three.js y las fuentes de Google Fonts.

Con `#prueba` al final de la dirección, el juego no avanza solo y expone `window.juego` para pruebas automáticas.

## Fuentes de los datos

- Tamaño: ["Sue", Field Museum](https://www.fieldmuseum.org/blog/sue-t-rex) y [Wikipedia](https://en.wikipedia.org/wiki/Tyrannosaurus)
- Velocidad: [Sellers y otros, 2017](https://pmc.ncbi.nlm.nih.gov/articles/PMC5518979/)
- Vista: [Stevens, 2006, en Science News](https://sciencenews.org/article/sight-saur-eyes-t-rex-vision-was-among-natures-best)
- Huella: [Tyrannosauripus](https://en.wikipedia.org/wiki/Tyrannosauripus)
- Coprolito: [Chin y otros, 1998](https://pubs.usgs.gov/publication/70020469)
