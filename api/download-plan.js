import Stripe from 'stripe';
import fs from 'node:fs';
import path from 'node:path';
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
      return res.status(400).json({ error: 'Solicitud inválida.' });
    }

    const stripe = new Stripe(secretKey);
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    if (session.payment_status !== 'paid' || String(session.metadata?.planId) !== planId) {
      return res.status(403).json({ error: 'Pago no verificado para este plan.' });
    }

    const state = await getPlanState(planId);
    if (state.downloaded || state.status === 'sold') {
      return res.status(410).json({
        error: 'Este plan ya fue descargado, quedó marcado como vendido y ya no puede volver a descargarse.'
      });
    }

    const filePath = path.join(process.cwd(), 'private_plans', plan.filename);
    if (!fs.existsSync(filePath)) {
      return res.status(500).json({ error: 'Archivo del plan no encontrado en el servidor.' });
    }

    await setPlanState(planId, {
      status: 'sold',
      downloaded: true,
      sessionId,
      soldAt: new Date().toISOString()
    });

    const content = fs.readFileSync(filePath, 'utf-8');
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${plan.filename}"`);
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).send(content);
  } catch (err) {
    console.error('download-plan error:', err);
    return res.status(500).json({ error: err.message || 'Error al procesar la descarga exclusiva.' });
  }
}
