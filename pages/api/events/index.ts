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

  switch (req.method) {
    case 'GET':
      try {
        const events = await Event.find({ owner: user._id }).sort({ startTime: 1 });
        return res.json({ events });
      } catch (err) {
        console.error(err);
        return res.status(500).json({ error: 'Server error' });
      }

    case 'POST':
      try {
        const { title, startTime, endTime, status = 'BUSY' } = req.body;

        if (!title || !startTime || !endTime) {
          return res.status(400).json({ error: 'Missing required fields' });
        }

        const event = new Event({
          title,
          startTime: new Date(startTime),
          endTime: new Date(endTime),
          status,
          owner: user._id
        });

        await event.save();
        return res.status(201).json({ event });
      } catch (err) {
        console.error(err);
        return res.status(500).json({ error: 'Server error' });
      }

    default:
      return res.status(405).json({ error: 'Method not allowed' });
  }
}