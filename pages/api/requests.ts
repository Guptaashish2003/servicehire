import type { NextApiRequest, NextApiResponse } from 'next';
import { connect } from '@/lib/mongoose';
import SwapRequest from '@/models/SwapRequest';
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
    const incoming = await SwapRequest.find({
      toUser: user._id,
      status: 'PENDING'
    })
      .populate('fromUser', 'name email')
      .populate('mySlot')
      .populate('theirSlot');

    const outgoing = await SwapRequest.find({
      fromUser: user._id,
      status: 'PENDING'
    })
      .populate('toUser', 'name email')
      .populate('mySlot')
      .populate('theirSlot');

    return res.json({ incoming, outgoing });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Server error' });
  }
}
