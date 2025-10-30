import mongoose, { Document, Model, Schema } from 'mongoose';

export type EventStatus = 'BUSY' | 'SWAPPABLE' | 'SWAP_PENDING';

export interface IEvent extends Document {
  _id: mongoose.Types.ObjectId;
  title: string;
  startTime: Date;
  endTime: Date;
  status: EventStatus;
  owner: mongoose.Types.ObjectId;
}

const EventSchema = new Schema<IEvent>({
  title: { type: String, required: true },
  startTime: { type: Date, required: true },
  endTime: { type: Date, required: true },
  status: {
    type: String,
    enum: ['BUSY', 'SWAPPABLE', 'SWAP_PENDING'],
    default: 'BUSY'
  },
  owner: { type: Schema.Types.ObjectId, ref: 'User', required: true }
});

const Event: Model<IEvent> = mongoose.models.Event || mongoose.model<IEvent>('Event', EventSchema);

export default Event;
