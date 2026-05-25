import mongoose from 'mongoose';

export interface IGaitAnalysis {
  _id?: mongoose.Types.ObjectId;
  runId: mongoose.Types.ObjectId;
  cadence: number;
  averageContactTime: number;
  symmetryScore: number;
  stabilityScore: number;
  impactScore: number;
  regularityScore: number;
  overallScore: number;
  cadenceDistribution: number[];
  stepTimings: number[];
  leftRightRatio: number;
  peakImpacts: number[];
  createdAt?: Date;
}

const gaitAnalysisSchema = new mongoose.Schema<IGaitAnalysis>({
  runId: { type: mongoose.Schema.Types.ObjectId, ref: 'RunRecord', required: true, unique: true },
  cadence: { type: Number, required: true },
  averageContactTime: { type: Number, required: true },
  symmetryScore: { type: Number, required: true },
  stabilityScore: { type: Number, required: true },
  impactScore: { type: Number, required: true },
  regularityScore: { type: Number, required: true },
  overallScore: { type: Number, required: true },
  cadenceDistribution: [Number],
  stepTimings: [Number],
  leftRightRatio: Number,
  peakImpacts: [Number],
  createdAt: { type: Date, default: Date.now }
});

export const GaitAnalysis = mongoose.model<IGaitAnalysis>('GaitAnalysis', gaitAnalysisSchema);
