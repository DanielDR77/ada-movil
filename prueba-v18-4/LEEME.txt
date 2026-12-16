# ADA v18.4 — prueba: catálogo Mercadona

**Versión de pruebas. No utilizar para determinar ni administrar dosis de insulina.**

## Qué cambia
- Búsqueda sin distinción de mayúsculas ni tildes, por palabras, marca, supermercado y EAN cuando está disponible.
- Las 52 referencias históricas de Mercadona se identifican como tales, se mantienen y no se permiten en cálculos de prueba hasta anotar una etiqueta actual.
- Se muestran los gramos (o ml, si la fuente usa volumen) equivalentes a una ración de 10 g de HC cuando existe un valor positivo por 100 g/ml. Se distingue 0 de ausencia de dato.
- El botón «Cargar catálogo Mercadona» intenta consultar las categorías de la tienda oficial. Los productos de alimentación se incorporan por identificador estable y con la referencia de origen. Se excluyen droguería, cosmética y mascotas, entre otros; en categorías mixtas se limita a subcategorías de alimentación. Las categorías desconocidas detienen la importación.
- Los productos nuevos no incorporan HC automáticamente. Muchas fichas muestran la tabla nutricional en imágenes; hay que verificar la etiqueta del producto exacto. El botón «Etiqueta» anota HC/100 g o ml y, si se indica el tamaño de porción, calcula HC por porción. Los datos anotados se guardan en ese navegador, no se sincronizan todavía.
- Las pautas, registros compartidos, Supabase y el simulador ficticio permanecen sin cambios.

## Publicación de prueba
Crear la carpeta independiente `prueba-v18-4` en la raíz del repositorio de GitHub. Subir los archivos contenidos en este ZIP (excepto el YAML y los tests, que son para configuración).
No borrar ninguna versión anterior. Abrir la nueva ruta de GitHub Pages. Entrar en Alimentos y pulsar Mercadona. Deben aparecer las referencias existentes.
Pulsar «Cargar catálogo Mercadona». Es una consulta al sitio oficial desde el navegador; si la política de conexión CORS o el servicio no lo permite, no se perderá la base previa. Deberá utilizarse el actualizador central.
El JSON inicial está vacío intencionadamente: no se ha podido realizar la descarga real del catálogo desde el entorno de creación.

## Actualización automática semanal (configuración pendiente)
1. En GitHub, crear el archivo `.github/workflows/mercadona-semanal.yml` en la raíz y copiar el contenido de `mercadona-semanal.yml`.
2. El flujo requiere permiso de escritura en el repositorio para guardar el índice y el historial mediante el token automático de GitHub Actions. Revisar la configuración de Actions y los permisos.
3. Ejecutar el flujo manualmente una vez desde Actions, comprobar el resultado y verificar que GitHub Pages actualiza la nueva carpeta.
4. Si todo funciona, el flujo se ejecutará los martes a las 05:15 UTC (06:15/07:15 en España peninsular). Su código solo compara altas, bajas y cambios de nombres, marcas, categorías y EAN; no modifica HC ni pautas. Si falla una categoría, hay una categoría sin clasificar o la reducción del número de fichas es superior al 20 %, conserva el listado previo.
5. Cada ejecución exitosa guardará `mercadona-catalog.json` y `mercadona-historial.json`, con diferencias y fecha de consulta. La aplicación intenta leer el índice publicado al abrirse.

La API web de la tienda es interna y se utiliza sin autenticación únicamente para consultar categorías públicas. Su estructura puede cambiar y debe comprobarse en una primera ejecución; no se ha probado la descarga en vivo. El surtido online puede no coincidir con todas las tiendas físicas. No hay promesa de cobertura completa de etiquetas o nutrientes. La actualización automática **de HC** y su aceptación compartida siguen pendientes.

Fuente oficial sobre información de etiquetas: https://ayuda.tienda.mercadona.es/hc/es/articles/360000840892-Ingredientes-y-al%C3%A9rgenos-d%C3%B3nde-los-encuentro
Referencia técnica comunitaria de rutas del catálogo: https://github.com/datania/mercadona-catalog/blob/main/api.md

## Pruebas
`node test-mercadona.cjs` comprueba la lógica local mediante respuestas ficticias (sin llamadas al sitio oficial ni a Supabase). Se ha comprobado la sintaxis de JavaScript. No se ha completado una prueba visual de navegador en el entorno de creación.
