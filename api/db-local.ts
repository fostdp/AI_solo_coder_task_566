import type { IUser, IGaitAnalysis } from './models';
import { GaitAnalysisService } from './services';

interface RunRecord {
  _id: string;
  userId: string;
  startTime: Date;
  endTime: Date;
  duration: number;
  sampleRate: number;
  dataPoints: number;
  accelerationData: any[];
  analysis?: IGaitAnalysis;
  createdAt: Date;
}

const DEFAULT_USER_ID = '507f1f77bcf86cd799439011';

let userProfile: IUser = {
  _id: DEFAULT_USER_ID as any,
  name: 'Runner',
  height: 175,
  weight: 70,
  preferredSampleRate: 100,
  createdAt: new Date(),
  updatedAt: new Date()
};

let runHistory: RunRecord[] = [];

if (typeof window === 'undefined') {
  const demoData = GaitAnalysisService.generateDemoData(30);
  const demoAnalysis = GaitAnalysisService.analyze(demoData, 100, 30);
  
  runHistory.push({
    _id: 'demo-run-1',
    userId: DEFAULT_USER_ID,
    startTime: new Date(Date.now() - 86400000),
    endTime: new Date(Date.now() - 86400000 + 30000),
    duration: 30,
    sampleRate: 100,
    dataPoints: demoData.length,
    accelerationData: demoData,
    analysis: {
      ...demoAnalysis,
      _id: 'demo-analysis-1' as any,
      runId: 'demo-run-1' as any
    },
    createdAt: new Date(Date.now() - 86400000)
  });

  runHistory.push({
    _id: 'demo-run-2',
    userId: DEFAULT_USER_ID,
    startTime: new Date(Date.now() - 172800000),
    endTime: new Date(Date.now() - 172800000 + 35000),
    duration: 35,
    sampleRate: 100,
    dataPoints: demoData.length,
    accelerationData: demoData,
    analysis: {
      ...demoAnalysis,
      _id: 'demo-analysis-2' as any,
      runId: 'demo-run-2' as any,
      overallScore: 78,
      symmetryScore: 82
    },
    createdAt: new Date(Date.now() - 172800000)
  });
}

export const db = {
  getUser: () => userProfile,
  updateUser: (updates: Partial<IUser>) => {
    userProfile = { ...userProfile, ...updates, updatedAt: new Date() };
    return userProfile;
  },
  getRuns: () => runHistory.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()),
  getRunById: (id: string) => runHistory.find(r => r._id === id),
  createRun: (runData: any) => {
    const newRun: RunRecord = {
      _id: `run-${Date.now()}`,
      ...runData,
      createdAt: new Date()
    };
    runHistory.push(newRun);
    return newRun;
  },
  deleteRun: (id: string) => {
    const index = runHistory.findIndex(r => r._id === id);
    if (index !== -1) {
      runHistory.splice(index, 1);
      return true;
    }
    return false;
  }
};
