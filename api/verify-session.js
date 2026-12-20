import Stripe from 'stripe';
import { getPlanState, setPlanState } from './_lib/store.js';
import { catalog } from './_lib/catalog.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const secretKey = (process.env.STRIPE_SECRET_KEY || '').trim();
  if (!secretKey) {
    return res.status(500).json({ error: 'Falta configurar STRIPE_SECRET_KEY.' });
  }

  try {
    const sessionId = String(req.query.session_id || '').trim();
    const planId = String(req.query.plan || '').trim();
    const plan = catalog[planId];
    if (!sessionId || !plan) {
      return res.status(400).json({ error: 'Parámetros de verificación inválidos.' });
    }

    const stripe = new Stripe(secretKey);
    const session = await stripe.checkout.sessions.retrieve(sessionId);

    if (session.payment_status !== 'paid' || String(session.metadata?.planId) !== planId) {
      return res.status(402).json({ error: 'El pago aún no está confirmado para este plan.' });
    }

    const state = await getPlanState(planId);
    if (state.downloaded || (state.status === 'sold' && state.sessionId && state.sessionId !== sessionId)) {
      return res.status(200).json({
        paid: true,
        canDownload: false,
        sold: true,
        plan,
        message: 'Este plan ya fue descargado y marcado permanentemente como vendido.'
      });
    }

    if (state.status === 'available') {
      await setPlanState(planId, {
        status: 'paid_pending_download',
        downloaded: false,
        sessionId,
        paidAt: new Date().toISOString()
      });
    }

    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({
      paid: true,
      canDownload: true,
      sold: false,
      plan
    });
  } catch (err) {
    console.error('verify-session error:', err);
    return res.status(500).json({ error: err.message || 'No se pudo verificar la sesión de Stripe.' });
  }
}
