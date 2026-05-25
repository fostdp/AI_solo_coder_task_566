import mongoose from 'mongoose';

export interface IUser {
  _id?: mongoose.Types.ObjectId;
  name: string;
  height: number;
  weight: number;
  preferredSampleRate: number;
  createdAt?: Date;
  updatedAt?: Date;
}

const userSchema = new mongoose.Schema<IUser>({
  name: { type: String, required: true },
  height: { type: Number, required: true },
  weight: { type: Number, required: true },
  preferredSampleRate: { type: Number, default: 100 },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

export const User = mongoose.model<IUser>('User', userSchema);
