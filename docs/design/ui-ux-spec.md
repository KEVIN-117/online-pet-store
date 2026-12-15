# PetShop: especificación UI/UX para desarrollo con TDD

Diseño de referencia (lienzo con 7 pantallas navegables):
https://claude.ai/artifact/XhkpPNgypxeUvqq7QPzzJQ

Prototipo en el repo: [`docs/design/prototype/`](prototype/) (abre `index.html`), capturas en
[`docs/design/screenshots/`](screenshots/) y tokens en [`tokens.json`](tokens.json).

Archivo Figma creado para el proyecto (pendiente de poblar):
https://www.figma.com/design/mY4vZubBftwcQIDJzelpHi

Este documento traduce cada pantalla del diseño en rutas, datos y criterios de
aceptación, para escribir primero las pruebas (Jest en el server NestJS, Vitest y
Playwright en el client) y después la lógica de negocio.

## 1. Sistema de diseño

| Token | Valor | Uso |
|---|---|---|
| `primary` | `#0F766E` | Botones, enlaces, foco |
| `primary-dark` | `#115E59` | Hover, texto sobre fondo claro |
| `primary-light` | `#CCFBF1` | Chips, avisos de éxito |
| `accent` | `#C2410C` | Ofertas, badges, errores |
| `accent-light` | `#FFEDD5` | Avisos, newsletter |
| `ink` | `#1C1917` | Texto principal, footer |
| `muted` | `#57534E` | Texto secundario |
| `background` | `#FFFBF5` | Fondo de página |
| `sand` | `#F5EEE4` | Superficies de fotos |
| `border` | `#E7E1D8` | Bordes y divisores |

- Tipografía: Plus Jakarta Sans (400, 500, 600, 700, 800).
- Escala: Display 56, H1 36, H2 28, H3 20, cuerpo 16, pequeño 14, etiqueta 12.
- Radios: 12 px (controles pequeños), 14–16 px (botones, inputs), 20–32 px (tarjetas, bloques).
- Áreas táctiles de 44 px como mínimo. Contraste de texto AA (4.5:1).
- Componentes: Header (búsqueda, cuenta, carrito con contador), ProductCard, CategoryCard,
  FilterGroup, QuantityStepper, VariantPills, OrderSummary, Stepper de checkout, Input con
  estado de error, Badge, EmptyState, Footer.

Sugerencia: llevar estos tokens a `tailwind.config.js` y crear cada componente como
componente Blade (`resources/views/components/...`).

## 2. Modelo de datos que se desprende del diseño

- `categories` (nombre, slug, tipo de mascota)
- `pets` / `pet_types` (perro, gato, ave, pez, roedor, reptil)
- `brands`
- `products` (nombre, slug, descripción, marca, categoría, tipo de mascota, rating, activo)
- `product_variants` (presentación/talla, SKU, precio, precio anterior, stock)
- `product_images`
- `carts` y `cart_items` (usuario o sesión, variante, cantidad, precio unitario)
- `coupons` (código, tipo, valor, vigencia, mínimo de compra)
- `orders`, `order_items`, `addresses`, `payments` (método: tarjeta, QR, transferencia, contra entrega)
- `users` (con favoritos: `favorites`)

## 3. Pantallas, rutas y criterios de aceptación

### 3.1 Inicio (`GET /`)
- [ ] Responde 200 y muestra las categorías de mascota activas.
- [ ] Muestra los 4 productos más vendidos (por unidades vendidas) solo si están activos y con stock.
- [ ] El contador del carrito del header refleja la cantidad de unidades del carrito actual.
- [ ] Suscripción a newsletter (`POST /newsletter`): valida correo, rechaza duplicados.

### 3.2 Catálogo (`GET /productos`, `GET /categorias/{slug}`)
- [ ] Lista solo productos activos, paginados (12 por página).
- [ ] Filtra por tipo de mascota, categoría, rango de precio y "solo con stock"; los filtros se combinan.
- [ ] `precio_min > precio_max` devuelve error de validación.
- [ ] Ordena por relevancia, precio ascendente, precio descendente y mejor valorados.
- [ ] La búsqueda `?q=` busca en nombre y marca.
- [ ] Muestra el total de resultados y los filtros activos como chips.

### 3.3 Detalle de producto (`GET /productos/{slug}`)
- [ ] Producto inactivo o inexistente responde 404.
- [ ] Muestra variantes; al elegir una se usa su precio, precio anterior y stock.
- [ ] El descuento mostrado = `round((1 - precio / precio_anterior) * 100)`.
- [ ] La cantidad no puede ser menor a 1 ni mayor al stock de la variante.
- [ ] Variante sin stock: botón "Agregar al carrito" deshabilitado y etiqueta "Agotado".
- [ ] Muestra productos relacionados de la misma categoría (excluye el actual).

### 3.4 Carrito (`GET /carrito`, `POST /carrito/items`, `PATCH|DELETE /carrito/items/{id}`)
- [ ] Agregar una variante ya presente suma la cantidad en vez de crear otra línea.
- [ ] No se puede superar el stock disponible (error de validación).
- [ ] Cambiar cantidad a 0 elimina la línea.
- [ ] Subtotal = Σ(precio unitario × cantidad); total = subtotal − descuento + envío.
- [ ] Envío gratis si el subtotal supera el monto mínimo configurado.
- [ ] Cupón (`POST /carrito/cupon`): válido, vigente y con mínimo de compra cumplido; si no, mensaje de error.
- [ ] Un invitado tiene carrito por sesión; al iniciar sesión se fusiona con el del usuario.
- [ ] Carrito vacío muestra el estado vacío con enlace al catálogo.

### 3.5 Checkout (`GET /checkout`, `POST /pedidos`)
- [ ] Requiere carrito con productos; si está vacío redirige al carrito.
- [ ] Valida nombre, apellido, correo, teléfono, ciudad y dirección; referencias es opcional.
- [ ] Requiere método de pago válido y aceptar términos.
- [ ] Al confirmar crea `order` + `order_items` con los precios del momento, descuenta stock
      dentro de una transacción y vacía el carrito.
- [ ] Si el stock cambió y ya no alcanza, no crea el pedido y avisa qué producto falló.
- [ ] Dispara el evento `OrderPlaced` (correo de confirmación).

### 3.6 Ingresar / Registrarse (`GET /login`, `POST /login`, `POST /register`)
- [ ] Credenciales inválidas muestran "Las credenciales no coinciden con nuestros registros."
- [ ] Registro valida nombre, correo único, contraseña de 8+ caracteres y confirmación.
- [ ] Correo duplicado muestra "Este correo ya está registrado."
- [ ] Tras ingresar, el carrito de invitado se fusiona con el del usuario.

## 4. Orden sugerido para TDD

1. Modelos y factories: `Product`, `ProductVariant`, `Category`, `Brand` (pruebas unitarias de precio y descuento).
2. Catálogo: pruebas Feature de listado, filtros, orden y paginación.
3. Detalle de producto: 404, variantes, stock.
4. Carrito como servicio (`CartService`) con pruebas unitarias de totales, cupones y envío.
5. Checkout y creación de pedidos (transacción, stock, evento).
6. Autenticación y fusión de carritos.
