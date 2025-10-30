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

  const { id } = req.query;

  if (!id || typeof id !== 'string') {
    return res.status(400).json({ error: 'Invalid event ID' });
  }

  try {
    const event = await Event.findById(id);

    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    if (String(event.owner) !== String(user._id)) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    switch (req.method) {
      case 'PATCH':
        const { status } = req.body;
        
        if (status && ['BUSY', 'SWAPPABLE', 'SWAP_PENDING'].includes(status)) {
          event.status = status;
          await event.save();
          return res.json({ event });
        } else {
          return res.status(400).json({ error: 'Invalid status' });
        }

      case 'DELETE':
        await Event.findByIdAndDelete(id);
        return res.json({ message: 'Event deleted' });

      default:
        return res.status(405).json({ error: 'Method not allowed' });
    }
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Server error' });
  }
}