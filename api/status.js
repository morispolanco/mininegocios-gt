import { getAllSoldStatuses } from './_lib/store.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  try {
    const sold = await getAllSoldStatuses();
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({ sold });
  } catch (err) {
    console.error('status error:', err);
    return res.status(500).json({ error: 'No se pudo consultar el estado de disponibilidad.' });
  }
}
