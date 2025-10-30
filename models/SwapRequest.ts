import mongoose, { Document, Model, Schema } from 'mongoose';

export type SwapRequestStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED';

export interface ISwapRequest extends Document {
  _id: mongoose.Types.ObjectId;
  fromUser: mongoose.Types.ObjectId;
  toUser: mongoose.Types.ObjectId;
  mySlot: mongoose.Types.ObjectId;
  theirSlot: mongoose.Types.ObjectId;
  status: SwapRequestStatus;
  createdAt: Date;
}

const SwapRequestSchema = new Schema<ISwapRequest>({
  fromUser: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  toUser: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  mySlot: { type: Schema.Types.ObjectId, ref: 'Event', required: true },
  theirSlot: { type: Schema.Types.ObjectId, ref: 'Event', required: true },
  status: {
    type: String,
    enum: ['PENDING', 'ACCEPTED', 'REJECTED'],
    default: 'PENDING'
  },
  createdAt: { type: Date, default: Date.now }
});

const SwapRequest: Model<ISwapRequest> = 
  mongoose.models.SwapRequest || mongoose.model<ISwapRequest>('SwapRequest', SwapRequestSchema);

export default SwapRequest;
