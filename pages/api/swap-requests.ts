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

  if (req.method === 'GET') {
    try {
      // Fetch incoming and outgoing swap requests for logged-in user
      const incoming = await SwapRequest.find({ toUser: user._id })
        .populate('fromUser', 'name email')
        .populate('mySlot')
        .populate('theirSlot')
        .sort({ createdAt: -1 });

      const outgoing = await SwapRequest.find({ fromUser: user._id })
        .populate('toUser', 'name email')
        .populate('mySlot')
        .populate('theirSlot')
        .sort({ createdAt: -1 });

      return res.status(200).json({ incoming, outgoing });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ error: 'Failed to fetch requests' });
    }
  }

  if (req.method === 'POST') {
    const { mySlotId, theirSlotId } = req.body;

    if (!mySlotId || !theirSlotId) {
      return res.status(400).json({ error: 'Missing slot IDs' });
    }

    const session = await mongoose.startSession();

    try {
      session.startTransaction();

      const mySlot = await Event.findById(mySlotId).session(session);
      const theirSlot = await Event.findById(theirSlotId).session(session);

      if (!mySlot || !theirSlot) {
        await session.abortTransaction();
        return res.status(404).json({ error: 'One or both slots not found' });
      }

      if (String(mySlot.owner) !== String(user._id)) {
        await session.abortTransaction();
        return res.status(403).json({ error: 'Not authorized to use this slot' });
      }

      if (mySlot.status !== 'SWAPPABLE' || theirSlot.status !== 'SWAPPABLE') {
        await session.abortTransaction();
        return res.status(400).json({ error: 'Both slots must be SWAPPABLE' });
      }

      if (String(mySlot.owner) === String(theirSlot.owner)) {
        await session.abortTransaction();
        return res.status(400).json({ error: 'Cannot swap with yourself' });
      }

      mySlot.status = 'SWAP_PENDING';
      theirSlot.status = 'SWAP_PENDING';
      await mySlot.save({ session });
      await theirSlot.save({ session });

      const swapRequest = new SwapRequest({
        fromUser: user._id,
        toUser: theirSlot.owner,
        mySlot: mySlotId,
        theirSlot: theirSlotId,
        status: 'PENDING'
      });

      await swapRequest.save({ session });
      await session.commitTransaction();

      await swapRequest.populate('fromUser', 'name email');
      await swapRequest.populate('toUser', 'name email');
      await swapRequest.populate('mySlot');
      await swapRequest.populate('theirSlot');

      return res.status(201).json({ swapRequest });

    } catch (err) {
      await session.abortTransaction();
      console.error(err);
      return res.status(500).json({ error: 'Server error' });
    } finally {
      session.endSession();
    }
  }

  // Default fallback for unsupported methods
  return res.status(405).json({ error: 'Method not allowed' });
}
