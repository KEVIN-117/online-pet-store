# ADR-0003: Imágenes de catálogo generadas con IA

- **Estado:** Propuesto
- **Fecha:** 2026-12-17
- **Issue:** [ARQ-008](https://github.com/KEVIN-117/online-pet-store/issues/64)
- **Alcance:** `server/src/prisma/product-images/`, `assets/products/` (local, fuera de git)

---

## 1. Contexto

El seed (`server/src/prisma/seed-data.ts`) define 33 productos con 2 imágenes cada uno (66) que hoy apuntan a SVG de relleno. Para que el catálogo se vea verosímil necesitamos fotografías de producto, sin marcas ni derechos de terceros. Las imágenes se subirán a un bucket S3 (ARQ-007) y el seed y el client las usarán después (SRV-016, WEB-010).

## 2. Decisión

1. **Generación con IA:** las imágenes se generan con Figma AI (`generate_image`, 1024×1024, modelo por defecto) a partir de los prompts del manifiesto.
2. **Manifiesto en código:** `buildProductImageManifest()` deriva del seed 2 entradas por producto: `<slug>-1.webp` (producto completo sobre fondo neutro claro) y `<slug>-2.webp` (primer plano de material o textura). Los prompts salen de plantillas por categoría y por vista, en inglés, describen el producto por su nombre y **nunca incluyen la marca**; terminan siempre con la exclusión de logos, texto legible, marcas y personas.
3. **Formato:** WebP cuadrado, 1024×1024 px como máximo y 300 KB como máximo. `images:convert` pasa de `assets/products/raw/<slug>-<n>.(png|jpg|jpeg|webp)` a `assets/products/<slug>-<n>.webp` con `sharp` (resize `cover`) bajando la calidad de 90 en pasos de 5 hasta entrar en 300 KB.
4. **Fuera de git:** `assets/products/` está en `.gitignore`. Lo versionado es el manifiesto y el proceso, no los píxeles (la IA no reproduce el mismo resultado).
5. **Nombres:** `<slug>-<n>.webp`, con `n` = 1 (principal) o 2 (detalle).

## 3. Cómo generar o regenerar

Desde `server/`:

```bash
bun run images:prompts            # JSON con slug, fileName y prompt de las 66 imágenes
# generar cada imagen y guardarla como ../assets/products/raw/<slug>-<n>.png
bun run images:convert            # raw/ -> .webp (idempotente: omite lo que ya está al día)
bun run images:verify             # exit 0 solo con las 66 válidas; lista faltantes, sobrantes e inválidas
```

Para regenerar una imagen: reemplazar su archivo en `raw/` (el WebP se rehace porque el origen es más nuevo) y volver a correr `images:convert` e `images:verify`. Los tres comandos aceptan como argumento una ruta base distinta de `../assets/products`.

## 4. Consecuencias

- Las URLs de Figma son temporales: cada imagen se descarga al generarla.
- Cada `generate_image` consume créditos; se valida con una muestra antes de generar las 66.
- La revisión visual (sin logos, texto ni personas) sigue siendo manual; la IA puede inventar texto en empaques.
- `sharp` es una `devDependency` del server (binarios nativos); hoy sí entra en la imagen de producción: `server/Dockerfile` corre `bun install --frozen-lockfile` sin `--production`. Separar build y runtime (multi-stage o `--production` en la etapa final) queda como seguimiento fuera de este issue.
- Subir las imágenes al bucket y cambiar las URLs del seed quedan en issues aparte.
