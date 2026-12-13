# Informe de ventas Inèdit

Informe comercial interno, protegido con usuario y contraseña (el contenido se publica cifrado con AES-256; sin una contraseña válida no se pueden leer los datos).

Web: https://adriainedit.github.io/informe-ventas-inedit/

## Cómo se actualiza

La GitHub Action `Actualizar informe desde Salesforce` se ejecuta cada hora (y a demanda con **Actions → Actualizar informe desde Salesforce → Run workflow**):

1. Se conecta a Salesforce con una External Client App (flujo client credentials, solo lectura).
2. Descarga las oportunidades ganadas de los tres últimos años y genera el informe (`scripts/build.mjs`).
3. Lo cifra para cada usuario (`scripts/encrypt.mjs`) y lo publica en GitHub Pages. Los datos nunca se guardan en el repositorio.

## Usuarios

Los usuarios y sus contraseñas están en el secret `USUARIOS` (Settings → Secrets and variables → Actions), en este formato:

```json
{"usuario1": "contraseña larga 1", "usuario2": "contraseña larga 2"}
```

- Para añadir o quitar a alguien, edita el secret y lanza la Action. Una contraseña eliminada deja de funcionar en la siguiente publicación.
- El usuario no distingue mayúsculas; la contraseña sí.
- Usa contraseñas largas (mínimo 12 caracteres, mejor 16 o más): la página cifrada es pública y una contraseña corta se puede adivinar.
- Si `USUARIOS` no existe, se usa un único usuario `inedit` con la contraseña del secret `PAGE_PASSWORD`.
