import type { NextApiRequest, NextApiResponse } from 'next';
import { connect } from '@/lib/mongoose';
import Event from '@/models/Event';
import { getUserFromRequest } from '@/lib/auth';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  await connect();
  const user = await getUserFromRequest(req);
  
  if (!user) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const slots = await Event.find({
      status: 'SWAPPABLE',
      owner: { $ne: user._id }
    }).populate('owner', 'name email');
    
    return res.json({ slots });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Server error' });
  }
}
