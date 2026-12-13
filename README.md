# Informe de ventas Inèdit

Informe comercial interno, protegido con contraseña (el contenido se publica cifrado con AES-256; sin la contraseña no se pueden leer los datos).

Web: https://adriainedit.github.io/informe-ventas-inedit/

## Cómo se actualiza

La GitHub Action `Actualizar informe desde Salesforce` se ejecuta cada hora (y a demanda con **Actions → Actualizar informe desde Salesforce → Run workflow**):

1. Se conecta a Salesforce con una External Client App (flujo client credentials, solo lectura).
2. Descarga las oportunidades ganadas de los tres últimos años y genera el informe (`scripts/build.mjs`).
3. Lo cifra con la contraseña (`staticrypt`) y lo publica en GitHub Pages. Los datos nunca se guardan en el repositorio.

Configuración (Settings → Secrets and variables → Actions):

| Tipo | Nombre | Valor |
|---|---|---|
| Secret | `SF_CLIENT_ID` | Consumer Key de la External Client App |
| Secret | `SF_CLIENT_SECRET` | Consumer Secret de la External Client App |
| Secret | `PAGE_PASSWORD` | Contraseña de la web |
| Variable (opcional) | `SF_DOMAIN` | `https://inedit.my.salesforce.com` (valor por defecto) |

Para cambiar la contraseña basta con cambiar el secret `PAGE_PASSWORD` y lanzar la Action.

Prueba local sin Salesforce: `npm ci && node scripts/build.mjs --sample datos.json`
