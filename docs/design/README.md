# Diseño UI/UX – PetShop

| Carpeta / archivo | Contenido |
|---|---|
| [`ui-ux-spec.md`](ui-ux-spec.md) | Especificación, modelo de datos y criterios de aceptación para TDD |
| [`tokens.json`](tokens.json) | Tokens del sistema de diseño (colores, tipografía, radios, tamaños) |
| [`prototype/`](prototype/) | Prototipo navegable en HTML estático. Abre `prototype/index.html` en el navegador |
| [`screenshots/`](screenshots/) | Capturas de página completa a 1440 px de cada pantalla |

## Pantallas

| Pantalla | Prototipo | Captura |
|---|---|---|
| Sistema de diseño | [design-system.html](prototype/design-system.html) | [png](screenshots/design-system.png) |
| Inicio | [index.html](prototype/index.html) | [png](screenshots/index.png) |
| Catálogo | [catalogo.html](prototype/catalogo.html) | [png](screenshots/catalogo.png) |
| Detalle de producto | [producto.html](prototype/producto.html) | [png](screenshots/producto.png) |
| Carrito | [carrito.html](prototype/carrito.html) | [png](screenshots/carrito.png) |
| Checkout | [checkout.html](prototype/checkout.html) | [png](screenshots/checkout.png) |
| Ingresar / Registrarse | [login.html](prototype/login.html) | [png](screenshots/login.png) |

El prototipo usa solo HTML con estilos en línea y la fuente de Google Fonts, sin dependencias.
Los nombres y precios de productos son de ejemplo, y los textos entre corchetes (`[MARCA]`,
`[MONTO MÍNIMO]`) marcan datos reales pendientes. Este prototipo es la referencia para las
vistas Blade: al implementar, lleva `tokens.json` a `tailwind.config.js`.
