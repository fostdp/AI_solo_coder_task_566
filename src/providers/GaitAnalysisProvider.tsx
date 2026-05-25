import React, { createContext, useContext, useCallback, useEffect, useRef, useState } from 'react';
import type { AccelerationPoint, GaitAnalysis, SignalProcessingResult } from '../types';
import { useSignalProcessing } from '../hooks/useSignalProcessing';

interface GaitAnalysisContextType {
  isRecording: boolean;
  isProcessing: boolean;
  isWorkerReady: boolean;
  accelerationData: AccelerationPoint[];
  currentAnalysis: GaitAnalysis | null;
  lastError: string | null;
  sampleRate: number;
  recordingStartTime: number | null;
  recordingDuration: number;
  processedPoints: number;
  
  startRecording: () => void;
  stopRecording: () => Promise<void>;
  addAccelerationData: (data: AccelerationPoint | AccelerationPoint[]) => void;
  setSampleRate: (rate: number) => void;
  clearData: () => void;
  analyzeData: (customData?: AccelerationPoint[]) => Promise<SignalProcessingResult | null>;
  resetAnalysis: () => void;
}

const GaitAnalysisContext = createContext<GaitAnalysisContextType | undefined>(undefined);

export const GaitAnalysisProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isRecording, setIsRecording] = useState(false);
  const [accelerationData, setAccelerationData] = useState<AccelerationPoint[]>([]);
  const [currentAnalysis, setCurrentAnalysis] = useState<GaitAnalysis | null>(null);
  const [lastError, setLastError] = useState<string | null>(null);
  const [sampleRate, setSampleRateState] = useState(50);
  const [recordingStartTime, setRecordingStartTime] = useState<number | null>(null);
  const [recordingDuration, setRecordingDuration] = useState(0);

  const analysisStartTimeRef = useRef<number | null>(null);

  const {
    isProcessing,
    isWorkerReady,
    lastResult,
    error: workerError,
    addData,
    setSampleRate: setWorkerSampleRate,
    setStartTime,
    clearBuffer,
    processSignal,
    pendingRequests,
    bufferSize
  } = useSignalProcessing({
    onResult: (result) => {
      console.log('[GaitAnalysis] Analysis completed:', {
        cadence: result.cadence,
        symmetry: result.symmetryScore,
        sampleRate: result.sampleRate,
        duration: result.duration,
        processingTime: analysisStartTimeRef.current 
          ? `${Date.now() - analysisStartTimeRef.current}ms` 
          : 'unknown'
      });
    },
    onError: (error) => {
      console.error('[GaitAnalysis] Worker error:', error);
      setLastError(error);
    }
  });

  useEffect(() => {
    if (lastResult) {
      setCurrentAnalysis({
        cadence: lastResult.cadence,
        averageContactTime: lastResult.averageContactTime,
        symmetryScore: lastResult.symmetryScore,
        stabilityScore: lastResult.stabilityScore,
        impactScore: lastResult.impactScore,
        regularityScore: lastResult.regularityScore,
        overallScore: lastResult.overallScore,
        cadenceDistribution: lastResult.cadenceDistribution,
        stepTimings: lastResult.stepTimings,
        leftRightRatio: lastResult.leftRightRatio,
        peakImpacts: lastResult.peakImpacts
      });
    }
  }, [lastResult]);

  useEffect(() => {
    if (workerError) {
      setLastError(workerError);
    }
  }, [workerError]);

  useEffect(() => {
    if (!isRecording || !recordingStartTime) return;

    const interval = setInterval(() => {
      setRecordingDuration(Math.floor((Date.now() - recordingStartTime) / 1000));
    }, 1000);

    return () => clearInterval(interval);
  }, [isRecording, recordingStartTime]);

  const startRecording = useCallback(() => {
    const now = Date.now();
    console.log(`[GaitAnalysis] Starting recording at ${sampleRate}Hz`);
    
    setIsRecording(true);
    setAccelerationData([]);
    setRecordingStartTime(now);
    setRecordingDuration(0);
    setLastError(null);
    setCurrentAnalysis(null);
    clearBuffer();
    setStartTime(now);
    setWorkerSampleRate(sampleRate);
  }, [sampleRate, clearBuffer, setStartTime, setWorkerSampleRate]);

  const stopRecording = useCallback(async (): Promise<void> => {
    console.log(`[GaitAnalysis] Stopping recording. Collected ${accelerationData.length} data points`);
    setIsRecording(false);
    analysisStartTimeRef.current = Date.now();

    if (accelerationData.length === 0) {
      setLastError('No data recorded');
      return;
    }

    try {
      const duration = recordingDuration > 0 ? recordingDuration : accelerationData.length / sampleRate;
      
      console.log(`[GaitAnalysis] Starting analysis with:`, {
        dataPoints: accelerationData.length,
        sampleRate,
        duration: duration.toFixed(2),
        timestampRange: accelerationData.length > 0 
          ? `${new Date(accelerationData[0].timestamp).toISOString()} - ${new Date(accelerationData[accelerationData.length - 1].timestamp).toISOString()}`
          : 'unknown'
      });

      const result = await processSignal(accelerationData, sampleRate, duration);
      
      if (result) {
        console.log(`[GaitAnalysis] Analysis successful in ${Date.now() - analysisStartTimeRef.current}ms`);
      }
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Analysis failed';
      console.error('[GaitAnalysis] Analysis error:', error);
      setLastError(errorMsg);
      throw error;
    } finally {
      analysisStartTimeRef.current = null;
    }
  }, [accelerationData, sampleRate, recordingDuration, processSignal]);

  const addAccelerationData = useCallback((data: AccelerationPoint | AccelerationPoint[]) => {
    const dataArray = Array.isArray(data) ? data : [data];
    
    setAccelerationData(prev => [...prev, ...dataArray]);
    addData(dataArray);
  }, [addData]);

  const setSampleRate = useCallback((rate: number) => {
    if (rate <= 0) {
      console.warn('[GaitAnalysis] Invalid sample rate requested:', rate);
      return;
    }
    
    console.log(`[GaitAnalysis] Sample rate changed: ${sampleRate} -> ${rate}Hz`);
    setSampleRateState(rate);
    setWorkerSampleRate(rate);
  }, [sampleRate, setWorkerSampleRate]);

  const clearData = useCallback(() => {
    setAccelerationData([]);
    setCurrentAnalysis(null);
    setLastError(null);
    setRecordingStartTime(null);
    setRecordingDuration(0);
    clearBuffer();
  }, [clearBuffer]);

  const analyzeData = useCallback(async (customData?: AccelerationPoint[]): Promise<SignalProcessingResult | null> => {
    const dataToAnalyze = customData || accelerationData;
    
    if (dataToAnalyze.length === 0) {
      setLastError('No data to analyze');
      return null;
    }

    const duration = recordingDuration > 0 ? recordingDuration : dataToAnalyze.length / sampleRate;
    
    console.log(`[GaitAnalysis] Manual analysis requested:`, {
      dataPoints: dataToAnalyze.length,
      sampleRate,
      duration: duration.toFixed(2)
    });

    analysisStartTimeRef.current = Date.now();

    try {
      const result = await processSignal(dataToAnalyze, sampleRate, duration);
      return result || null;
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Analysis failed';
      setLastError(errorMsg);
      throw error;
    } finally {
      analysisStartTimeRef.current = null;
    }
  }, [accelerationData, sampleRate, recordingDuration, processSignal]);

  const resetAnalysis = useCallback(() => {
    setCurrentAnalysis(null);
    setLastError(null);
  }, []);

  const contextValue: GaitAnalysisContextType = {
    isRecording,
    isProcessing,
    isWorkerReady,
    accelerationData,
    currentAnalysis,
    lastError,
    sampleRate,
    recordingStartTime,
    recordingDuration,
    processedPoints: bufferSize,
    
    startRecording,
    stopRecording,
    addAccelerationData,
    setSampleRate,
    clearData,
    analyzeData,
    resetAnalysis
  };

  return (
    <GaitAnalysisContext.Provider value={contextValue}>
      {children}
    </GaitAnalysisContext.Provider>
  );
};

export const useGaitAnalysis = (): GaitAnalysisContextType => {
  const context = useContext(GaitAnalysisContext);
  
  if (context === undefined) {
    throw new Error('useGaitAnalysis must be used within a GaitAnalysisProvider');
  }
  
  return context;
};
