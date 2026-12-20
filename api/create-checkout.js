import Stripe from 'stripe';
import { getPlanState } from './_lib/store.js';
import { catalog } from './_lib/catalog.js';

function normalizeOrigin(raw, req) {
  let origin = (raw || '').trim();
  if (!origin) {
    const proto = req.headers['x-forwarded-proto'] || 'https';
    const host = req.headers['x-forwarded-host'] || req.headers.host || 'localhost:3000';
    origin = `${proto}://${host}`;
  }
  if (!/^https?:\/\//i.test(origin)) {
    origin = `https://${origin}`;
  }
  return origin.replace(/\/+$/, '');
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const secretKey = (process.env.STRIPE_SECRET_KEY || '').trim();
  if (!secretKey) {
    return res.status(500).json({ error: 'Falta configurar STRIPE_SECRET_KEY en las variables de entorno de Vercel (y hacer Redeploy).' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const planId = String(body.planId || '').trim();
    const plan = catalog[planId];
    if (!plan) {
      return res.status(404).json({ error: 'Plan no encontrado.' });
    }

    const state = await getPlanState(planId);
    if (state.status === 'sold' || state.downloaded) {
      return res.status(409).json({ error: 'Este plan exclusivo ya fue vendido y no está disponible.' });
    }

    const stripe = new Stripe(secretKey);
    const origin = normalizeOrigin(process.env.SITE_URL, req);
    const currency = (process.env.STRIPE_CURRENCY || 'gtq').trim().toLowerCase();
    const unitAmount = Number(process.env.STRIPE_PRICE_CENTS || 25000);

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency,
            unit_amount: unitAmount,
            product_data: {
              name: `Plan de Micronegocio Exclusivo #${String(plan.num).padStart(2, '0')} — ${plan.brand}`,
              description: `${plan.name}. Venta única (1 de 1) con descarga exclusiva.`
            }
          },
          quantity: 1
        }
      ],
      metadata: {
        planId: String(plan.num),
        brand: plan.brand
      },
      success_url: `${origin}/exito.html?session_id={CHECKOUT_SESSION_ID}&plan=${plan.num}`,
      cancel_url: `${origin}/index.html#ficha-${String(plan.num).padStart(2, '0')}`
    });

    return res.status(200).json({ url: session.url, sessionId: session.id });
  } catch (err) {
    console.error('create-checkout error:', err);
    return res.status(500).json({ error: err.message || 'Error al iniciar el pago con Stripe.' });
  }
}
