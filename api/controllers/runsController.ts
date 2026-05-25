import { Request, Response } from 'express';
import crypto from 'crypto';
import { RunRepository } from '../repositories/RunRepository';
import { GaitAnalysisService } from '../services';

interface ChunkData {
  uploadId: string;
  chunkIndex: number;
  totalChunks: number;
  data: any[];
  startTime: number;
  endTime: number;
  sampleRate: number;
  userId: string;
}

const uploadSessions: Map<string, {
  chunks: Map<number, any[]>;
  startTime: number;
  endTime: number;
  sampleRate: number;
  totalChunks: number;
  userId: string;
}> = new Map();

export const uploadChunk = async (req: Request, res: Response): Promise<void> => {
  try {
    const { uploadId, chunkIndex, totalChunks, data, startTime, endTime, sampleRate, userId }: ChunkData = req.body;

    if (!uploadSessions.has(uploadId)) {
      uploadSessions.set(uploadId, {
        chunks: new Map(),
        startTime,
        endTime,
        sampleRate,
        totalChunks,
        userId: userId || 'anonymous'
      });
    }

    const session = uploadSessions.get(uploadId)!;
    session.chunks.set(chunkIndex, data);

    res.json({
      success: true,
      data: {
        uploadId,
        chunkIndex,
        received: session.chunks.size,
        total: totalChunks
      }
    });
  } catch (error) {
    console.error('Error uploading chunk:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to upload chunk'
    });
  }
};

export const finalizeUpload = async (req: Request, res: Response): Promise<void> => {
  try {
    const { uploadId } = req.body;
    const session = uploadSessions.get(uploadId);

    if (!session) {
      res.status(404).json({
        success: false,
        error: 'Upload session not found'
      });
      return;
    }

    if (session.chunks.size !== session.totalChunks) {
      res.status(400).json({
        success: false,
        error: `Missing chunks: received ${session.chunks.size}/${session.totalChunks}`
      });
      return;
    }

    const accelerationData: any[] = [];
    for (let i = 0; i < session.totalChunks; i++) {
      const chunk = session.chunks.get(i);
      if (chunk) {
        accelerationData.push(...chunk);
      }
    }

    const duration = (session.endTime - session.startTime) / 1000;
    const analysis = GaitAnalysisService.analyze(accelerationData, session.sampleRate, duration);

    const runId = crypto.randomUUID();
    const userId = session.userId;

    await RunRepository.saveRun(
      runId,
      userId,
      new Date(session.startTime),
      new Date(session.endTime),
      duration,
      session.sampleRate,
      accelerationData.length
    );

    await RunRepository.saveAccelerationData(runId, userId, accelerationData);
    await RunRepository.saveAnalysis(runId, userId, analysis);

    uploadSessions.delete(uploadId);

    res.status(201).json({
      success: true,
      data: {
        runId,
        analysis
      }
    });
  } catch (error) {
    console.error('Error finalizing upload:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to finalize upload'
    });
  }
};

export const createRun = async (req: Request, res: Response): Promise<void> => {
  try {
    const { startTime, endTime, sampleRate, accelerationData, userId } = req.body;

    const duration = (new Date(endTime).getTime() - new Date(startTime).getTime()) / 1000;
    const analysis = GaitAnalysisService.analyze(accelerationData, sampleRate, duration);

    const runId = crypto.randomUUID();
    const actualUserId = userId || 'anonymous';

    await RunRepository.saveRun(
      runId,
      actualUserId,
      new Date(startTime),
      new Date(endTime),
      duration,
      sampleRate,
      accelerationData.length
    );

    await RunRepository.saveAccelerationData(runId, actualUserId, accelerationData);
    await RunRepository.saveAnalysis(runId, actualUserId, analysis);

    res.status(201).json({
      success: true,
      data: {
        runId,
        analysis
      }
    });
  } catch (error) {
    console.error('Error creating run:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create run record'
    });
  }
};

export const getRuns = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.query.userId as string || 'anonymous';
    const limit = parseInt(req.query.limit as string) || 10;
    const offset = parseInt(req.query.offset as string) || 0;

    const runs = await RunRepository.getRunsByUserId(userId, limit, offset);
    
    const runsWithAnalysis = await Promise.all(
      runs.map(async (run) => {
        const analysis = await RunRepository.getAnalysis(run.runId, run.userId);
        return { ...run, analysis };
      })
    );

    res.json({
      success: true,
      data: runsWithAnalysis
    });
  } catch (error) {
    console.error('Error getting runs:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get run records'
    });
  }
};

export const getRunById = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = req.query.userId as string || 'anonymous';
    
    const run = await RunRepository.getRunById(id, userId);
    
    if (!run) {
      res.status(404).json({
        success: false,
        error: 'Run not found'
      });
      return;
    }

    const analysis = await RunRepository.getAnalysis(id, userId);
    const accelerationData = await RunRepository.getAccelerationData(id, userId);
    
    res.json({
      success: true,
      data: {
        ...run,
        analysis,
        accelerationData: accelerationData.slice(0, 1000)
      }
    });
  } catch (error) {
    console.error('Error getting run:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get run record'
    });
  }
};

export const deleteRun = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = req.query.userId as string || 'anonymous';
    
    await RunRepository.deleteRun(id, userId);
    
    res.json({
      success: true,
      message: 'Run deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting run:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete run record'
    });
  }
};

export const analyzeDemo = async (_req: Request, res: Response): Promise<void> => {
  try {
    const duration = 30;
    const sampleRate = 100;
    const demoData = GaitAnalysisService.generateDemoData(duration);
    
    const analysis = GaitAnalysisService.analyze(demoData, sampleRate, duration);
    
    res.json({
      success: true,
      data: {
        analysis,
        sampleData: demoData.slice(0, 100)
      }
    });
  } catch (error) {
    console.error('Error analyzing demo:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to analyze demo data'
    });
  }
};
