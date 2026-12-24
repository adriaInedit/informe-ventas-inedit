# Informe de ventas Inèdit

Informe comercial interno, protegido con usuario y contraseña (el contenido se publica cifrado con AES-256; sin una contraseña válida no se pueden leer los datos).

Web: https://adriainedit.github.io/informe-ventas-inedit/

## Cómo se actualiza

La GitHub Action `Actualizar informe desde Salesforce` se ejecuta cada hora (y a demanda con **Actions → Actualizar informe desde Salesforce → Run workflow**):

1. Se conecta a Salesforce con una External Client App (flujo client credentials, solo lectura).
2. Descarga las oportunidades ganadas de los tres últimos años y genera el informe (`scripts/build.mjs`).
3. Lo cifra para cada usuario (`scripts/encrypt.mjs`) y lo publica en GitHub Pages. Los datos nunca se guardan en el repositorio.

## Filtro por producto

Usa las líneas de producto de cada oportunidad (`OpportunityLineItem`). Se puede elegir un producto de la lista o escribir una o varias palabras (por ejemplo `DTF`) para sumar todos los productos que las contienen. La parte de una venta que no tiene líneas de producto aparece como «Sin producto». Si el usuario de la integración no puede leer los productos, el informe se publica igual, sin este filtro.

## Exportar a Excel

El botón descarga todas las tablas del informe con los filtros aplicados y, además, la lista completa de ventas cerradas, una fila por venta: la del año fiscal elegido o, con «Todos los años», una hoja por cada año fiscal. Las hojas que empiezan por «Semana» recogen solo los últimos 7 días.

## Usuarios

Los usuarios y sus contraseñas están en el secret `USUARIOS` (Settings → Secrets and variables → Actions), en este formato:

```json
{"usuario1": "contraseña larga 1", "usuario2": "contraseña larga 2"}
```

- Para añadir o quitar a alguien, edita el secret y lanza la Action. Una contraseña eliminada deja de funcionar en la siguiente publicación.
- Para añadir a alguien o cambiar solo su contraseña sin reescribir toda la lista, crea o edita el secret `USUARIOS_CAMBIOS` con `{"usuario": "contraseña"}` y lanza la Action. Tiene prioridad sobre `USUARIOS`: si el usuario ya existe, cambia su contraseña; si no, se añade. Si se borra el secret, esos cambios se deshacen.
- El usuario no distingue mayúsculas; la contraseña sí.
- Usa contraseñas largas (mínimo 12 caracteres, mejor 16 o más): la página cifrada es pública y una contraseña corta se puede adivinar.
- Si `USUARIOS` no existe, se usa un único usuario `inedit` con la contraseña del secret `PAGE_PASSWORD`.

## Informe de leads

Cada actualización genera también un informe de los leads de Salesforce creados desde el 1 de enero de 2026 en adelante (`scripts/build-leads.mjs`; el primer año se cambia en la constante `ANIO`): entrada de leads, origen y campañas, estados, propietarios, países, leads abiertos por atender y ventas ganadas que empezaron como lead.

- **Sin contraseña:** se abre con un enlace largo e imposible de adivinar, que no aparece en el repositorio ni en los registros. Para obtenerlo, entra en el informe de ventas y pulsa **Informe de leads** arriba a la derecha.
- **Sin datos personales:** no incluye el nombre, el email ni el teléfono de los contactos, solo la empresa. Cada empresa enlaza al lead en Salesforce, donde hace falta iniciar sesión.
- **Exportar a Excel:** el botón descarga un archivo con la lista completa de leads y todas las tablas del informe, con los filtros aplicados. Tampoco incluye datos personales de los contactos.
- **Cambiar el enlace** (por ejemplo, si se ha compartido con quien no debía): crea o cambia el secret `LEADS_ENLACE` con cualquier texto largo y lanza la Action. El enlace anterior deja de funcionar.
- Si el paso del informe de leads falla (por ejemplo, porque el usuario de la integración no puede leer leads), el informe de ventas se publica igual, sin el botón.

