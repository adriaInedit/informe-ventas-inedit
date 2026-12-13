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
| Secret (opcional) | `OBJETIVOS` | Objetivos de ventas del año en JSON (ver abajo). Se guardan como secret para que no queden públicos en el repositorio |
| Variable (opcional) | `SF_DOMAIN` | `https://inedit.my.salesforce.com` (valor por defecto) |

Para cambiar la contraseña basta con cambiar el secret `PAGE_PASSWORD` y lanzar la Action.

Prueba local sin Salesforce: `npm ci && node scripts/build.mjs --sample datos.json`

### Objetivos

El secret `OBJETIVOS` contiene la previsión de ventas del año en este formato (solo se muestra si `anio` es el año en curso). Los nombres e importes de este ejemplo son inventados; los reales van solo en el secret:

```json
{"anio": 2026, "objetivos": [
  {"mercado": "País A", "paises": ["XX"], "comercial": "Nombre Apellido", "objetivo": 100000},
  {"mercado": "Otros", "paises": null, "comercial": "Nombre Apellido", "objetivo": 10000}
]}
```

`paises` son códigos ISO de 2 letras; `null` significa «resto de países» de ese comercial. El nombre del comercial debe coincidir con el propietario en Salesforce.
