import type { NextApiRequest, NextApiResponse } from 'next';
import mongoose from 'mongoose';
import { connect } from '@/lib/mongoose';
import SwapRequest from '@/models/SwapRequest';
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
    return res.status(400).json({ error: 'Missing or invalid request id' });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { accept } = req.body || {};
  
  if (accept === undefined) {
    return res.status(400).json({ error: 'Missing accept boolean' });
  }

  const session = await mongoose.startSession();
  
  try {
    session.startTransaction();

    const swapRequest = await SwapRequest.findById(id).session(session);
    
    if (!swapRequest) {
      await session.abortTransaction();
      return res.status(404).json({ error: 'SwapRequest not found' });
    }

    // Only the owner of theirSlot (toUser) can respond
    if (String(swapRequest.toUser) !== String(user._id)) {
      await session.abortTransaction();
      return res.status(403).json({ error: 'Not authorized to respond to this request' });
    }

    const mySlot = await Event.findById(swapRequest.mySlot).session(session);
    const theirSlot = await Event.findById(swapRequest.theirSlot).session(session);

    if (!mySlot || !theirSlot) {
      await session.abortTransaction();
      return res.status(404).json({ error: 'Slots involved in request no longer exist' });
    }

    if (accept) {
      // Swap owners
      const tempOwner = mySlot.owner;
      mySlot.owner = theirSlot.owner;
      theirSlot.owner = tempOwner;
      
      mySlot.status = 'BUSY';
      theirSlot.status = 'BUSY';
      
      await mySlot.save({ session });
      await theirSlot.save({ session });

      swapRequest.status = 'ACCEPTED';
      await swapRequest.save({ session });

      await session.commitTransaction();
      session.endSession();

      return res.json({ ok: true, status: 'ACCEPTED' });
    } else {
      // Reject: reset slots to SWAPPABLE
      mySlot.status = 'SWAPPABLE';
      theirSlot.status = 'SWAPPABLE';
      
      await mySlot.save({ session });
      await theirSlot.save({ session });

      swapRequest.status = 'REJECTED';
      await swapRequest.save({ session });

      await session.commitTransaction();
      session.endSession();

      return res.json({ ok: true, status: 'REJECTED' });
    }
  } catch (err) {
    await session.abortTransaction();
    session.endSession();
    console.error(err);
    return res.status(500).json({ error: 'Server error' });
  }
}
