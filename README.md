# Micronegocios Guatemala — 30 oportunidades (< Q5,000) con Stripe Checkout

Sitio desplegable en **Vercel** para vender 30 planes detallados de micronegocios en Guatemala que inician con menos de **Q5,000** de capital inicial, a **Q39.00 GTQ** con descarga inmediata vía **Stripe Checkout** (sin límite de exclusividad).

## Despliegue rápido en Vercel
1. Sube la carpeta raíz completa (con `api/`, `public/`, `private_plans/`, `package.json` y `vercel.json`) a un repositorio Git o impórtala en Vercel.
2. En **Settings → Environment Variables**, agrega `STRIPE_SECRET_KEY` y `SITE_URL`.
3. No necesitas base de datos ni Redis: cada comprador puede pagar y descargar cualquier plan de forma independiente.
4. Haz **Redeploy** y verifica que `https://tu-dominio.vercel.app/api/status` responda `{"sold":{}}`.
