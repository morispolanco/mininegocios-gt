# Micronegocios Guatemala — 30 oportunidades (< Q5,000) con Stripe Checkout

Sitio desplegable en **Vercel** para vender en exclusiva (1 de 1) 30 planes detallados de micronegocios en Guatemala que inician con menos de **Q5,000** de capital inicial, a **Q250.00 GTQ** vía **Stripe Checkout**.

## Despliegue rápido en Vercel
1. Sube la carpeta raíz completa (con `api/`, `public/`, `private_plans/`, `package.json` y `vercel.json`) a un repositorio Git o impórtala en Vercel.
2. En **Settings → Environment Variables**, agrega `STRIPE_SECRET_KEY` y `SITE_URL`.
3. En la pestaña **Storage**, conecta **Upstash Redis** (plan gratuito) para persistir los planes marcados como `VENDIDO`.
4. Haz **Redeploy** y verifica que `https://tu-dominio.vercel.app/api/status` responda `{"sold":{}}`.
