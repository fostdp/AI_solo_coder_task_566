export interface AccelerationPoint {
  timestamp: number;
  x: number;
  y: number;
  z: number;
  magnitude?: number;
}

export interface GaitAnalysis {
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
}

export interface SignalProcessingResult extends GaitAnalysis {
  sampleRate: number;
  duration: number;
  processedPoints: number;
  peakCount: number;
}

export type WorkerMessageType = 'PROCESS_SIGNAL' | 'COMPUTE_FFT' | 'PING';
export type WorkerResponseType = 'PROCESS_RESULT' | 'FFT_RESULT' | 'PONG' | 'ERROR';

export interface WorkerMessage {
  id: string;
  type: WorkerMessageType;
  payload: any;
}

export interface WorkerResponse {
  id: string;
  type: WorkerResponseType;
  payload: any;
}

export interface ProcessSignalPayload {
  accelerationData: AccelerationPoint[];
  sampleRate: number;
  duration: number;
}

export interface ComputeFFTPayload {
  data: number[];
  sampleRate: number;
}

export interface WorkerErrorPayload {
  message: string;
  stack?: string;
}

export interface RunRecord {
  _id: string;
  userId: string;
  startTime: string;
  endTime: string;
  duration: number;
  sampleRate: number;
  dataPoints: number;
  accelerationData: AccelerationPoint[];
  analysis?: GaitAnalysis;
  createdAt: string;
}

export interface UserProfile {
  _id: string;
  name: string;
  height: number;
  weight: number;
  preferredSampleRate: number;
  createdAt: string;
  updatedAt: string;
}

export interface RadarDataPoint {
  subject: string;
  score: number;
  fullMark: number;
}
