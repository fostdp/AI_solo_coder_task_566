import mongoose from 'mongoose';

interface AccelerationPoint {
  timestamp: number;
  x: number;
  y: number;
  z: number;
  magnitude?: number;
}

export interface IRunRecord {
  _id?: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  startTime: Date;
  endTime: Date;
  duration: number;
  sampleRate: number;
  dataPoints: number;
  accelerationData: AccelerationPoint[];
  createdAt?: Date;
}

const runRecordSchema = new mongoose.Schema<IRunRecord>({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  startTime: { type: Date, required: true },
  endTime: { type: Date, required: true },
  duration: { type: Number, required: true },
  sampleRate: { type: Number, required: true },
  dataPoints: { type: Number, required: true },
  accelerationData: [{
    timestamp: Number,
    x: Number,
    y: Number,
    z: Number,
    magnitude: Number
  }],
  createdAt: { type: Date, default: Date.now }
});

export const RunRecord = mongoose.model<IRunRecord>('RunRecord', runRecordSchema);
