import Stripe from 'stripe';

export const config = { api: { bodyParser: false } };

async function readRawBody(req) {
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  return Buffer.concat(chunks);
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end('Method Not Allowed');
  const secretKey = (process.env.STRIPE_SECRET_KEY || '').trim();
  const webhookSecret = (process.env.STRIPE_WEBHOOK_SECRET || '').trim();
  if (!secretKey || !webhookSecret) {
    return res.status(500).json({ error: 'Configura STRIPE_SECRET_KEY y STRIPE_WEBHOOK_SECRET.' });
  }

  try {
    const stripe = new Stripe(secretKey);
    const rawBody = await readRawBody(req);
    const sig = req.headers['stripe-signature'];
    stripe.webhooks.constructEvent(rawBody, sig, webhookSecret);
    return res.status(200).json({ received: true });
  } catch (err) {
    console.error('webhook error:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }
}
